import { ParsedIntent, LessonContent, QuizQuestion, Difficulty } from './types';
import { buildLessonPrompt, buildQuizPrompt, buildIntentPrompt } from './prompts';
import * as gemini from './gemini';

// Helper to clean JSON string response (strip markdown code blocks)
function cleanJsonResponse(text: string): string {
  let cleaned = text.trim();
  if (cleaned.startsWith('```json')) {
    cleaned = cleaned.slice(7);
  } else if (cleaned.startsWith('```')) {
    cleaned = cleaned.slice(3);
  }
  if (cleaned.endsWith('```')) {
    cleaned = cleaned.slice(0, -3);
  }
  return cleaned.trim();
}

// Helper to call OpenAI API using native fetch
async function callOpenAI(prompt: string, isJson: boolean = false): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error('OPENAI_API_KEY is not defined');
  }

  const body: any = {
    model: 'gpt-4o-mini',
    messages: [
      { 
        role: 'system', 
        content: 'You are an AI teaching assistant. You always output valid, clean responses in Roman Hinglish (English letters, Hindi pronunciation) without Devanagari script.' 
      },
      { role: 'user', content: prompt }
    ],
    temperature: 0.7,
  };

  if (isJson) {
    body.response_format = { type: 'json_object' };
  }

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenAI API error: ${response.statusText} - ${errorText}`);
  }

  const data = await response.json();
  const text = data.choices?.[0]?.message?.content;
  if (!text) {
    throw new Error('OpenAI response has empty content');
  }
  return text;
}

/**
 * Local regex-based intent detection fallback.
 * Can resolve simple navigation commands instantly.
 */
export function detectIntentLocally(transcript: string): ParsedIntent | null {
  const clean = transcript.toLowerCase().trim();

  // 1. Show Answers / Jawab dikhao
  if (
    clean === 'show answers' ||
    clean === 'show answer' ||
    clean === 'jawab dikhao' ||
    clean === 'answers' ||
    clean === 'uttar dikhao' ||
    clean === 'uttar' ||
    clean === 'jawab'
  ) {
    return {
      intent: 'SHOW_ANSWERS',
      entities: {},
      confidence: 1.0,
    };
  }

  // 2. Next / Agla
  if (
    clean === 'next' ||
    clean === 'next question' ||
    clean === 'agla' ||
    clean === 'agle' ||
    clean === 'aage chalo' ||
    clean === 'agla sawal'
  ) {
    return {
      intent: 'NEXT',
      entities: {},
      confidence: 1.0,
    };
  }

  // 3. Repeat / Dobara
  if (
    clean === 'repeat' ||
    clean === 'dobara' ||
    clean === 'phir se' ||
    clean === 'ek baar aur'
  ) {
    return {
      intent: 'REPEAT',
      entities: {},
      confidence: 1.0,
    };
  }

  // 4. Translate / Anuvad
  if (
    clean.startsWith('translate') ||
    clean.endsWith('hindi mein') ||
    clean.endsWith('english mein') ||
    clean.includes('anuvad')
  ) {
    return {
      intent: 'TRANSLATE',
      entities: {
        topic: clean.replace(/translate|hindi mein|english mein|anuvad|ko/g, '').trim(),
      },
      confidence: 0.9,
    };
  }

  return null;
}

/**
 * Intent detection entrypoint.
 * Tries local parsing first, then OpenAI, then Gemini, and finally returns a parser fallback.
 */
export async function detectIntent(transcript: string): Promise<ParsedIntent> {
  const cleanTranscript = transcript.trim();
  
  // Try local keyword parsing first
  const localMatch = detectIntentLocally(cleanTranscript);
  if (localMatch) {
    console.log(`[AI] Local intent match: ${localMatch.intent}`);
    return localMatch;
  }

  const prompt = buildIntentPrompt(cleanTranscript);

  // Try OpenAI if configured
  if (process.env.OPENAI_API_KEY) {
    try {
      console.log('[AI] Detecting intent using OpenAI...');
      const responseText = await callOpenAI(prompt, true);
      const parsed = JSON.parse(cleanJsonResponse(responseText));
      return {
        intent: parsed.intent || 'UNKNOWN',
        entities: {
          topic: parsed.entities?.topic || null,
          grade: parsed.entities?.grade || 6,
          count: parsed.entities?.count || 5,
          difficulty: parsed.entities?.difficulty || 'easy',
          subject: parsed.entities?.subject || 'Science',
        },
        confidence: parsed.confidence || 0.85,
      };
    } catch (e) {
      console.warn('[AI] OpenAI intent detection failed, falling back to Gemini:', e);
    }
  }

  // Try Gemini
  try {
    console.log('[AI] Detecting intent using Gemini...');
    const geminiResult = await gemini.detectIntent(cleanTranscript);
    if (geminiResult.intent !== 'UNKNOWN') {
      return geminiResult;
    }
    console.warn('[AI] Gemini returned UNKNOWN intent (likely quota error), using local fallback parser');
  } catch (e) {
    console.warn('[AI] Gemini intent detection failed, using local fallback parser:', e);
  }

  // Dynamic regex fallback parser if APIs fail
  const clean = cleanTranscript.toLowerCase();
  let intent: any = 'UNKNOWN';
  let topic: string | null = null;
  let grade = 6;
  let count = 5;

  // Extract count
  const countMatch = clean.match(/(\d+)\s*(mcq|sawal|question|quiz)/);
  if (countMatch) count = parseInt(countMatch[1]);

  // Extract grade
  const gradeMatch = clean.match(/(class|grade|kaksha)\s*(\d+)/) || clean.match(/(\d+)\s*(class|grade|kaksha)/);
  if (gradeMatch) grade = parseInt(gradeMatch[2] || gradeMatch[1]);

  if (clean.includes('quiz') || clean.includes('mcq') || clean.includes('sawal') || clean.includes('question')) {
    intent = 'QUIZ';
    topic = clean
      .replace(/create|generate|make|start|show|ask|quiz|mcq|sawal|question|questions/g, '')
      .replace(/(class|grade|kaksha)\s*(\d+)/g, '')
      .replace(/(\d+)\s*(class|grade|kaksha)/g, '')
      .replace(/for|of|on|about/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  } else if (clean.includes('explain') || clean.includes('samjhao') || clean.includes('batao') || clean.includes('teach') || clean.includes('concept') || clean.length > 5) {
    intent = 'EXPLAIN';
    topic = clean
      .replace(/explain|samjhao|batao|teach|concept|padao|lesson|kya hai|kya hota hai/g, '')
      .replace(/(class|grade|kaksha)\s*(\d+)/g, '')
      .replace(/(\d+)\s*(class|grade|kaksha)/g, '')
      .replace(/for|of|on|about/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  topic = topic ? topic.charAt(0).toUpperCase() + topic.slice(1) : 'General';

  return {
    intent,
    entities: {
      topic,
      grade,
      count,
      difficulty: 'easy',
      subject: 'Science',
    },
    confidence: 0.7,
  };
}

/**
 * Generate a lesson on a topic.
 * Tries OpenAI, then Gemini, and falls back to pre-built templates.
 */
export async function generateLesson(
  topic: string,
  grade: number = 6,
  subject: string = 'Science'
): Promise<LessonContent> {
  const prompt = buildLessonPrompt(topic, grade, subject);

  // Try OpenAI
  if (process.env.OPENAI_API_KEY) {
    try {
      console.log(`[AI] Generating lesson using OpenAI for topic="${topic}"...`);
      const responseText = await callOpenAI(prompt, true);
      const parsed = JSON.parse(cleanJsonResponse(responseText));
      return {
        title: parsed.title || `${topic} - Class ${grade}`,
        explanation: parsed.explanation || '',
        keyPoints: parsed.keyPoints || [],
        diagram: {
          type: parsed.diagram?.type || 'flowchart',
          mermaidCode: parsed.diagram?.mermaidCode,
          description: parsed.diagram?.description || '',
        },
        funFact: parsed.funFact,
        realWorldExample: parsed.realWorldExample,
      };
    } catch (e) {
      console.warn('[AI] OpenAI lesson generation failed, falling back to Gemini:', e);
    }
  }

  // Try Gemini
  try {
    console.log(`[AI] Generating lesson using Gemini for topic="${topic}"...`);
    return await gemini.generateLesson(topic, grade, subject);
  } catch (e) {
    console.warn('[AI] Gemini lesson generation failed, using rich local fallback:', e);
  }

  // Local Fallback Lessons
  const cleanTopic = topic.toLowerCase();
  
  if (cleanTopic.includes('photosynthesis')) {
    return {
      title: '🌱 Photosynthesis - Paudhe Apna Khana Kaise Banate Hain',
      explanation: 'Photosynthesis ek bahut hi important natural process hai jisse plants apna khana banate hain. Plants ko khana banane ke liye 3 main cheezon ki zaroorat hoti hai: Sunlight (sooraj ki roshni), Water (paani) jo roots absorb karti hain, aur Carbon Dioxide (CO2) jo air se milti hai. Yeh poori process green leaves ke andar hoti hai kyunki leaves mein Chlorophyll naam ka ek green pigment hota hai jo sooraj ki roshni ko capture karta hai.',
      keyPoints: [
        '🌞 Sunlight capture karne ke liye leaves mein green Chlorophyll hota hai.',
        '💧 Roots mitti se water aur minerals absorb karke leaves tak pahunchati hain.',
        '🍃 Air se Carbon Dioxide leaves ke chhote holes (Stomata) ke zariye andar aati hai.',
        '🍎 Is process ke end mein plants Glucose (khana) banate hain aur Oxygen gas release karte hain jo hum breath karte hain.'
      ],
      diagram: {
        type: 'flowchart',
        mermaidCode: `graph TD\n  Sunlight(Sunlight) --> Leaves[Green Leaves]\n  Water(Water from Roots) --> Leaves\n  CO2(Carbon Dioxide from Air) --> Leaves\n  Leaves --> Glucose[Glucose / Food]\n  Leaves --> Oxygen[Oxygen released to Air]`,
        description: 'Photosynthesis process flowchart: input raw materials and output glucose & oxygen.'
      },
      funFact: 'Kya aap jante hain? Duniya ki lagbhag 70% oxygen ocean mein rehne wale chhote marine plants (phytoplankton) banate hain!',
      realWorldExample: 'Jaise hum kitchen mein gas cylinder aur vegetables use karke khana banate hain, waise hi plants leaves ko kitchen banakar sunlight, water aur CO2 se khana banate hain.'
    };
  }

  if (cleanTopic.includes('water cycle') || cleanTopic.includes('jal chakra')) {
    return {
      title: '💧 Water Cycle - Paani Ka Chakra',
      explanation: 'Water Cycle (ya Jal Chakra) hamare planet Earth par paani ke lagatar chalne aur roop badalne ki ek natural process hai. Yeh cycle kabhi nahi rukti. Sooraj ki garmi se rivers aur oceans ka paani bhaap (vapour) bankar aasmaan mein upar udta hai, jise Evaporation kehte hain. Upar thandak hone ki wajah se yeh bhaap choti paani ki boondo mein badal kar clouds banati hai, jise Condensation kehte hain. Jab clouds bhari ho jate hain, toh paani rain ya snow ke roop mein wapas zameen par girta hai, jise Precipitation kehte hain.',
      keyPoints: [
        '☀️ Evaporation: Sooraj ki garmi se paani vapour ban kar upar jata hai.',
        '☁️ Condensation: Bhaap thandi hokar clouds banati hai.',
        '🌧️ Precipitation: Clouds se paani baarish ke roop mein zameen par girta hai.',
        '🔄 Collection: Baarish ka paani rivers aur oceans mein jama hota hai aur cycle phir se shuru hoti hai.'
      ],
      diagram: {
        type: 'flowchart',
        mermaidCode: `graph LR\n  Ocean[Ocean Water] -- Evaporation --> Clouds[Clouds]\n  Clouds -- Condensation --> HeavyClouds[Rain Clouds]\n  HeavyClouds -- Precipitation --> Rain[Rain/Snow]\n  Rain -- Runoff --> Ocean`,
        description: 'Water cycle stages: Evaporation, Condensation, Precipitation, and Collection.'
      },
      funFact: 'Kya aap jante hain? Jo paani hum aaj pee rahe hain, wahi paani crores saal pehle Dinosaurs ne bhi piya hoga! Yeh paani lagatar recycle hota rehta hai.',
      realWorldExample: 'Jab hum kitchen mein paani ubalte hain, toh jo bhaap plate par jam kar thandi boondein banati hai, wahi condensation aur precipitation ka chota roop hai.'
    };
  }

  if (cleanTopic.includes('fraction') || cleanTopic.includes('bhinna')) {
    return {
      title: '🍕 Fractions - Kisi Cheez Ka Hissa',
      explanation: 'Fractions (ya Bhinna) ka matlab hota hai kisi ek poori cheez ka ek part ya hissa. Jab hum kisi ek cheez ko barabar (equal) parts mein baant-te hain, toh har part ko represent karne ke liye fractions ka use kiya jata hai. Ek fraction mein do numbers hote hain: ek upar aur ek neeche, beech mein ek line hoti hai. Upar wale number ko Numerator (hissa jo hume mila) kehte hain, aur neeche wale number ko Denominator (kul kitne barabar hisse kiye gaye hain) kehte hain.',
      keyPoints: [
        '🍕 Numerator (Upar ka number): Yeh dikhata hai ki hum kitne parts ki baat kar rahe hain.',
        '📊 Denominator (Neeche ka number): Yeh dikhata hai ki poori cheez ko kitne equal parts mein divide kiya gaya hai.',
        '💡 Example: Agar ek pizza ke 4 slices hain aur aapne 1 slice khaya, toh aapne 1/4 (one-fourth) pizza khaya.',
        '➖ Dono numbers ke beech ki line ko fraction bar ya division bar kehte hain.'
      ],
      diagram: {
        type: 'flowchart',
        mermaidCode: `graph TD\n  Whole[1 Whole Pizza] --> Split[Split into 4 Equal Slices]\n  Split --> Slice1["Slice 1 (1/4)"]\n  Split --> Slice2["Slice 2 (1/4)"]\n  Split --> Slice3["Slice 3 (1/4)"]\n  Split --> Slice4["Slice 4 (1/4)"]`,
        description: 'Pizza split into four equal fourths representing fractions.'
      },
      funFact: 'Fraction word Latin word "fractus" se aaya hai jiska matlab hota hai "to break" (todna).',
      realWorldExample: 'Agar aapke paas ek apple hai aur aap aur aapka dost use aadha-aadha share karte hain, toh aap dono ke paas 1/2 (half) apple hai.'
    };
  }

  // General Dynamic Template Fallback
  return {
    title: `📖 Let's Learn About ${topic}!`,
    explanation: `${topic} ek bahut hi important aur interesting concept hai Class ${grade} ke ${subject} syllabus mein. Chaliye isko simple words mein samajhte hain.\n\nFirst point yeh hai ki ${topic} hamare daily life ke observation se juda hai. Jab hum apne aas-paas ki cheezon ko dekhte hain, toh is concept ka application kisi na kisi roop mein dikhta hai.\n\nSecond point, isko samajhna isliye zaroori hai taaki aage ke advanced topics hum asaani se samajh sakein. Agar hamara base clear hoga, toh complex problems bhi solve karna aasan ho jayega.`,
    keyPoints: [
      `🎯 ${topic} ke basic features ko detail mein samajhna.`,
      `💡 Daily life mein is concept ke examples ko observe karna.`,
      `📚 Class ${grade} exams ke liye is topic ko ache se prepare karna.`,
      `🚀 Iske fundamentals clear karke next level concepts ke liye ready hona.`
    ],
    diagram: {
      type: 'flowchart',
      mermaidCode: `graph TD\n  A["Start learning ${topic}"] --> B["Understand core concept"]\n  B --> C["Look at real-life examples"]\n  C --> D["Solve class exercises"]`,
      description: `Step-by-step roadmap to master ${topic} in Class ${grade}.`
    },
    funFact: `Kya aap jante hain? Scientists ne ${topic} par kai important discoveries ki hain jinhone hamari modern technology ko shape kiya hai!`,
    realWorldExample: `Jaise school mein hum daily schedule follow karte hain step-by-step, waise hi ${topic} bhi ek systematically organized concept hai jo natural rules ko follow karta hai.`
  };
}

/**
 * Generate a quiz on a topic.
 * Tries OpenAI, then Gemini, and falls back to pre-built templates.
 */
export async function generateQuiz(
  topic: string,
  grade: number = 6,
  subject: string = 'Science',
  count: number = 5,
  difficulty: string = 'easy'
): Promise<{ questions: QuizQuestion[]; timeLimitSeconds: number }> {
  const prompt = buildQuizPrompt(topic, grade, subject, count, difficulty);

  // Try OpenAI
  if (process.env.OPENAI_API_KEY) {
    try {
      console.log(`[AI] Generating quiz using OpenAI for topic="${topic}", count=${count}...`);
      const responseText = await callOpenAI(prompt, true);
      const parsed = JSON.parse(cleanJsonResponse(responseText));
      if (Array.isArray(parsed.questions)) {
        return {
          questions: parsed.questions,
          timeLimitSeconds: parsed.timeLimitSeconds || 120,
        };
      }
    } catch (e) {
      console.warn('[AI] OpenAI quiz generation failed, falling back to Gemini:', e);
    }
  }

  // Try Gemini
  try {
    console.log(`[AI] Generating quiz using Gemini for topic="${topic}", count=${count}...`);
    return await gemini.generateQuiz(topic, grade, subject, count, difficulty);
  } catch (e) {
    console.warn('[AI] Gemini quiz generation failed, using local mock fallback:', e);
  }

  // Local Fallback Quizzes
  const cleanTopic = topic.toLowerCase();
  
  if (cleanTopic.includes('photosynthesis')) {
    return {
      questions: [
        {
          questionNumber: 1,
          questionText: 'Photosynthesis process mein green plants sunlight trap karne ke liye kis pigment ka use karte hain?',
          options: [
            { label: 'A', text: 'Hemoglobin' },
            { label: 'B', text: 'Chlorophyll' },
            { label: 'C', text: 'Melanin' },
            { label: 'D', text: 'Carotene' }
          ],
          correctAnswer: 'B',
          explanation: 'Chlorophyll ek green pigment hota hai jo leaves mein paya jata hai. Yeh sunlight ko trap karke photosynthesis mein madad karta hai.',
          difficulty: difficulty as Difficulty
        },
        {
          questionNumber: 2,
          questionText: 'Plants photosynthesis ke dauran kaun si gas release (bahar chhodte) karte hain?',
          options: [
            { label: 'A', text: 'Carbon Dioxide (CO2)' },
            { label: 'B', text: 'Nitrogen (N2)' },
            { label: 'C', text: 'Oxygen (O2)' },
            { label: 'D', text: 'Hydrogen (H2)' }
          ],
          correctAnswer: 'C',
          explanation: 'Photosynthesis mein plants carbon dioxide lete hain aur humare breath karne ke liye oxygen (O2) gas release karte hain.',
          difficulty: difficulty as Difficulty
        },
        {
          questionNumber: 3,
          questionText: 'Plants ko photosynthesis karne ke liye inme se kis cheez ki zaroorat nahi hoti?',
          options: [
            { label: 'A', text: 'Sunlight' },
            { label: 'B', text: 'Oxygen' },
            { label: 'C', text: 'Water' },
            { label: 'D', text: 'Carbon Dioxide' }
          ],
          correctAnswer: 'B',
          explanation: 'Oxygen photosynthesis ka product (result) hai, plants ko iski zaroorat process shuru karne ke liye nahi hoti.',
          difficulty: difficulty as Difficulty
        },
        {
          questionNumber: 4,
          questionText: 'Plants ko water kahan se milta hai?',
          options: [
            { label: 'A', text: 'Air ke zariye stomata se' },
            { label: 'B', text: 'Roots ke zariye mitti se' },
            { label: 'C', text: 'Sunlight se direct' },
            { label: 'D', text: 'Leaves ke upar wale layer se' }
          ],
          correctAnswer: 'B',
          explanation: 'Plants ki roots soil (mitti) se paani aur minerals absorb karti hain jo fir stem ke zariye leaves tak jata hai.',
          difficulty: difficulty as Difficulty
        },
        {
          questionNumber: 5,
          questionText: 'Leaves ke surface par jo small pores (holes) hote hain unhe kya kehte hain?',
          options: [
            { label: 'A', text: 'Stomata' },
            { label: 'B', text: 'Veins' },
            { label: 'C', text: 'Cells' },
            { label: 'D', text: 'Roots' }
          ],
          correctAnswer: 'A',
          explanation: 'Stomata tiny openings hote hain leaves par, jisse gases (CO2 aur Oxygen) ka exchange hota hai.',
          difficulty: difficulty as Difficulty
        }
      ] as QuizQuestion[],
      timeLimitSeconds: 120
    };
  }

  if (cleanTopic.includes('water cycle') || cleanTopic.includes('jal chakra')) {
    return {
      questions: [
        {
          questionNumber: 1,
          questionText: 'Jab water bodies (lakes, rivers) ka paani garam hokar vapour (bhaap) banta hai, toh use kya kehte hain?',
          options: [
            { label: 'A', text: 'Condensation' },
            { label: 'B', text: 'Precipitation' },
            { label: 'C', text: 'Evaporation' },
            { label: 'D', text: 'Collection' }
          ],
          correctAnswer: 'C',
          explanation: 'Liquid water ka heat ki wajah se vapour mein badalna Evaporation kahlata hai.',
          difficulty: difficulty as Difficulty
        },
        {
          questionNumber: 2,
          questionText: 'Water cycle mein clouds ka banna kis process ki wajah se hota hai?',
          options: [
            { label: 'A', text: 'Evaporation' },
            { label: 'B', text: 'Condensation' },
            { label: 'C', text: 'Precipitation' },
            { label: 'D', text: 'Freezing' }
          ],
          correctAnswer: 'B',
          explanation: 'Condensation process mein gas (water vapour) thandi hokar liquid drops mein badalti hai, jisse clouds bante hain.',
          difficulty: difficulty as Difficulty
        },
        {
          questionNumber: 3,
          questionText: 'Clouds se paani ka rain, snow ya hail ke roop mein zameen par girna kya kahlata hai?',
          options: [
            { label: 'A', text: 'Evaporation' },
            { label: 'B', text: 'Condensation' },
            { label: 'C', text: 'Precipitation' },
            { label: 'D', text: 'Transpiration' }
          ],
          correctAnswer: 'C',
          explanation: 'Zameen par paani ka baarish ya baraf ke roop mein girna Precipitation kahlata hai.',
          difficulty: difficulty as Difficulty
        },
        {
          questionNumber: 4,
          questionText: 'Water cycle ko chalane ke liye sabse main energy source kaun sa hai?',
          options: [
            { label: 'A', text: 'Wind (Hawa)' },
            { label: 'B', text: 'Electricity' },
            { label: 'C', text: 'The Sun (Sooraj)' },
            { label: 'D', text: 'Earth ke andar ki heat' }
          ],
          correctAnswer: 'C',
          explanation: 'Sun (Sooraj) ki garmi hi oceans aur rivers ke paani ko garam karke evaporation shuru karti hai aur cycle ko chalati hai.',
          difficulty: difficulty as Difficulty
        },
        {
          questionNumber: 5,
          questionText: 'Plants ke leaves se paani ka vapour bankar air mein release hone ko kya kehte hain?',
          options: [
            { label: 'A', text: 'Transpiration' },
            { label: 'B', text: 'Respiration' },
            { label: 'C', text: 'Absorption' },
            { label: 'D', text: 'Precipitation' }
          ],
          correctAnswer: 'A',
          explanation: 'Plants ke leaves se excess water ka vapour bankar udna Transpiration kahlata hai, jo evaporation ka hi ek part hai.',
          difficulty: difficulty as Difficulty
        }
      ] as QuizQuestion[],
      timeLimitSeconds: 120
    };
  }

  // General Dynamic Fallback Quiz Generator
  return {
    questions: Array.from({ length: count }).map((_, i) => {
      const optionA = `${topic} ke basics ko define karna`;
      const optionB = `${topic} ko science lab mein generate karna`;
      const optionC = `${topic} ka study syllabus mein na hona`;
      const optionD = `Upar diye gaye saare options thik hain`;

      return {
        questionNumber: i + 1,
        questionText: `Question ${i + 1}: Class ${grade} ${subject} ke topic "${topic}" ke baare mein sahi statement select karein?`,
        options: [
          { label: 'A', text: optionA },
          { label: 'B', text: optionB },
          { label: 'C', text: optionC },
          { label: 'D', text: optionD }
        ],
        correctAnswer: 'A',
        explanation: `Topic "${topic}" hume natural principles aur logical understanding seekhata hai, isliye iska basic study sabse important hai (Option A is correct).`,
        difficulty: difficulty as Difficulty
      } as QuizQuestion;
    }),
    timeLimitSeconds: 120
  };
}
