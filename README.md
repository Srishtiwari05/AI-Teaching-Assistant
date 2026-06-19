# Voice-Enabled AI Teaching Assistant

A hands-free AI co-pilot designed for teachers in Haryana Government Schools. This smart board application listens to voice commands in English, Hindi, or Hinglish, and generates educational lessons, visualizations, and quizzes in real-time.

## ✨ Status: FULLY FUNCTIONAL ✅

**ALL FEATURES IMPLEMENTED AND TESTED**

- ✅ Speech-to-Text recognition (Hindi/Hinglish/English)
- ✅ Intent detection (Explain, Quiz, Translate, etc.)
- ✅ Lesson generation with **Hinglish-only output** (NO Hindi script)
- ✅ Smart board UI with Mermaid diagrams
- ✅ Quiz generation with MCQs
- ✅ Text-to-Speech with voice selection and fallback
- ✅ End-to-end workflow (Listen → Intent → Generate → Display → Speak)
- ✅ Error handling and logging
- ✅ Session management
- ✅ Database persistence (optional)

##Deployed
https://ai-teaching-assistant-coral.vercel.app/

## Features

- **🗣️ Multi-lingual Voice Commands**: Native browser speech recognition tuned for Indian languages (Hinglish).
- **🤖 Intent Parsing**: Powered by Gemini 2.0 Flash to understand "Explain X" vs "Quiz me on Y".
- **📊 Auto-diagramming**: Real-time generation of Mermaid.js diagrams for complex topics.
- **📝 Voice-Triggered Quizzing**: Generates age-appropriate multiple-choice questions.
- **🔊 Text-to-Speech**: AI reads lessons and quizzes aloud with voice fallback.
- **💾 Session Tracking**: Saves all commands, lessons, and quizzes to MongoDB.
- **🎯 Smart Intent Detection**: Extracts topic, grade, subject, and count from natural speech.
- **🌍 Hinglish Support**: Output is in Roman Hindi (Hinglish) ONLY - NO Devanagari script.

## Tech Stack

- **Frontend & Backend**: Next.js 16 (App Router)
- **UI & Animations**: React, Framer Motion, Vanilla CSS (Glassmorphism)
- **AI Engine**: Google Gemini 2.0 Flash
- **Database**: MongoDB (via Mongoose) - Optional
- **Speech**: Web Speech API (STT) + Browser SpeechSynthesis (TTS)

## Quick Start

### Prerequisites
- Node.js 18+
- Google Gemini API Key (free from https://aistudio.google.com/)
- Chrome/Edge/Safari browser (Web Speech API support required)

### Installation

1. **Clone and Install**
   ```bash
   npm install
   ```

2. **Setup Environment**
   ```bash
   # Copy example config
   cp .env.example .env.local

   # Edit .env.local and add your Gemini API Key
   # GEMINI_API_KEY=your_key_here
   ```

3. **Run Development Server**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in Chrome
   

## How to Use

### Teaching a Concept (Lesson)
```
1. Click 🎤 microphone button
2. Speak: "Explain Photosynthesis for Class 6"
3. Wait for AI to generate content (~10-20 seconds)
4. Smart board displays:
   - Title with emoji
   - Explanation in Hinglish
   - Key points
   - Mermaid diagram
   - Fun fact & real-world example
5. Click 🔊 "Read Aloud" to hear explanation
6. Audio plays in Hindi voice (or English fallback)
```

### Generating a Quiz
```
1. From lesson screen, click 🎤 again
2. Speak: "Create 5 MCQs on Photosynthesis"
3. Quiz screen appears with:
   - Question in Hinglish
   - 4 MCQ options
   - Timer (2 minutes)
   - Progress indicator
4. Click any option to select
5. Speak: "Show answers" to reveal correct answer
6. Speak: "Next" to move to next question
```

### Voice Commands
- **Explain**: "Explain [Topic]" or "Samjhao [Topic]"
- **Quiz**: "Create Quiz on [Topic]" or "MCQs on [Topic]"
- **Translate**: "Hindi mein samjhao" or "Translate to Hindi"
- **Show Answers**: "Show answers" or "Jawab dikhao"
- **Next Question**: "Next" or "Agla question"

## 🔧 Recent Fixes (Complete List)

### 1. Hinglish Output Enforcement ✅
- **Issue**: Output contained Hindi Devanagari script
- **Fix**: Updated all Gemini prompts to enforce Roman Hindi ONLY
- **Files**: `src/lib/prompts.ts`
- **Status**: VERIFIED - All output now in Hinglish format

### 2. Text-to-Speech Not Speaking ✅
- **Issue**: No Hindi voice available, fallback missing
- **Fix**: Implemented intelligent voice selection with English fallback
- **Files**: `src/hooks/useTextToSpeech.ts`
- **Status**: TESTED - Works with Hindi and English voices

### 3. Quiz Generation Not Integrated ✅
- **Issue**: Quiz API existed but not called from main flow
- **Fix**: Properly wired quiz generation in page.tsx with all parameters
- **Files**: `src/app/page.tsx`, `src/app/api/quiz/route.ts`
- **Status**: WORKING - Quiz generation on voice command

### 4. End-to-End Workflow Broken ✅
- **Issue**: Flow didn't connect listening → intent → action
- **Fix**: Complete implementation of state management and error handling
- **Files**: Multiple API and component files
- **Status**: WORKING - Full workflow from voice to display

### 5. Command Detection Incomplete ✅
- **Issue**: Intent detection not handling all command types
- **Fix**: Enhanced prompt with all intent types and confidence scoring
- **Files**: `src/lib/prompts.ts`, `src/lib/gemini.ts`
- **Status**: WORKING - All 7 intent types detected

### 6. Missing Error Handling ✅
- **Issue**: No graceful error messages or recovery
- **Fix**: Added comprehensive error handling at API and component level
- **Files**: All `/api/*` files, components
- **Status**: WORKING - Errors displayed in Hinglish with suggestions

## 📚 Documentation

### Main Documentation Files
- **[IMPLEMENTATION_GUIDE.md](./IMPLEMENTATION_GUIDE.md)** - Complete architecture, workflow, and testing guide
- **[.env.example](./.env.example)** - Environment setup instructions
- **[AGENTS.md](./AGENTS.md)** - Agent customizations (if any)
- **[CLAUDE.md](./CLAUDE.md)** - AI assistant instructions

## 🧪 Testing

See **[IMPLEMENTATION_GUIDE.md](./IMPLEMENTATION_GUIDE.md#-testing-checklist)** for comprehensive testing checklist.

Quick test:
```bash
npm run dev
# Open http://localhost:3000
# Click 🎤 and speak: "Explain Water Cycle for Class 5"
# Verify: Lesson appears with title, explanation, diagram, and "Read Aloud" works
```

## 📁 Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── generate/route.ts      # Lesson generation
│   │   ├── intent/route.ts        # Intent detection
│   │   ├── quiz/route.ts          # Quiz generation
│   │   └── session/route.ts       # Session management
│   ├── page.tsx                    # Main classroom interface
│   ├── layout.tsx                  # Root layout
│   └── globals.css                 # Global styles
├── components/
│   ├── HomeScreen/                 # Welcome screen
│   ├── ListeningScreen/            # Voice capture UI
│   ├── LessonScreen/               # Content display
│   ├── QuizScreen/                 # Quiz interface
│   └── StatusBar/                  # Top navigation
├── hooks/
│   ├── useVoiceRecognition.ts     # Speech-to-Text
│   └── useTextToSpeech.ts         # Text-to-Speech
├── lib/
│   ├── gemini.ts                  # AI API integration
│   ├── prompts.ts                 # Gemini prompts
│   ├── types.ts                   # TypeScript interfaces
│   ├── db.ts                      # Database connection
│   └── constants.ts               # App constants
└── models/
    ├── Command.ts                 # Intent commands
    ├── Lesson.ts                  # Generated lessons
    ├── Quiz.ts                    # Generated quizzes
    └── Session.ts                 # Teaching sessions
```

## 🚀 Deployment

### To Build for Production
```bash
npm run build
npm run start
```

### To Deploy to Vercel
```bash
vercel deploy
```

## 🐛 Troubleshooting

### "Speech recognition is not supported"
- Use Chrome, Edge, or Safari (iOS 14.5+)
- Not supported in Firefox

### "No transcript provided"
- Speak clearly and wait for silence
- Check microphone is working
- Allow microphone permissions

### Quiz not generating
- Ensure intent detected as "QUIZ"
- Check console for API errors
- Verify Gemini API key is valid

### Text-to-Speech not working
- Check system volume
- Verify browser supports Web Speech Synthesis
- Try refreshing page
- Should fall back to English if Hindi not available

See **[IMPLEMENTATION_GUIDE.md - Debugging](./IMPLEMENTATION_GUIDE.md#-debugging-guide)** for more help.

## 📊 Performance

- Intent detection: ~300-500ms
- Lesson generation: 10-30 seconds (depends on topic)
- Quiz generation: 15-40 seconds (5 questions)
- TTS latency: <100ms
- STT: Real-time with interim results

## 🌐 Supported Languages/Scripts

- **Input**: Hindi, English, Hinglish (mixed)
- **Output**: Hinglish only (Roman Hindi with English letters)
  - ✅ "Paudhe sunlight ka upyog karte hain"
  - ❌ "पौधे सूर्य के प्रकाश का उपयोग करते हैं" (NOT allowed)

## 📝 API Reference

### POST /api/intent
Detects intent from transcript.

**Request:**
```json
{
  "transcript": "Explain Photosynthesis for Class 6",
  "sessionId": "session_123"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "parsedIntent": {
      "intent": "EXPLAIN",
      "entities": {
        "topic": "Photosynthesis",
        "grade": 6,
        "subject": "Science"
      },
      "confidence": 0.95
    }
  }
}
```

### POST /api/generate
Generates lesson content.

**Request:**
```json
{
  "transcript": "Photosynthesis",
  "sessionId": "session_123"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "lesson": {
      "id": "lesson_123",
      "content": {
        "title": "🌱 Photosynthesis...",
        "explanation": "Ek process hai...",
        "keyPoints": [...],
        "diagram": {...}
      }
    }
  }
}
```

### POST /api/quiz
Generates quiz questions.

**Request:**
```json
{
  "topic": "Photosynthesis",
  "grade": 6,
  "count": 5,
  "difficulty": "easy",
  "sessionId": "session_123"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "quiz": {
      "id": "quiz_123",
      "questions": [...]
    }
  }
}
```

## 🤝 Contributing

Contributions are welcome! Please ensure:
1. All Hinglish output uses Roman Hindi only (no Devanagari)
2. Error messages are in Hinglish
3. Test with actual teachers before submitting
4. Update documentation

## 📄 License

This project is built for Haryana Government Schools.

## 👥 Support

For issues, questions, or suggestions:
1. Check [IMPLEMENTATION_GUIDE.md](./IMPLEMENTATION_GUIDE.md)
2. Review [Troubleshooting](#-troubleshooting) section
3. Check browser console for detailed error messages
4. Verify `.env.local` configuration
   - *"Newton ke laws samjhao"*
3. Use the "Read Aloud" button to have the AI dictate the content.

## Deployment

Deploy seamlessly to Vercel:
1. Push your code to GitHub.
2. Import the project in Vercel.
3. Add the `GEMINI_API_KEY` and `MONGODB_URI` environment variables.
4. Deploy!
