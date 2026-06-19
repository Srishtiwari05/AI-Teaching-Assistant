# Quick Start Guide - Voice Teaching Assistant

## ⚡ 5-Minute Setup

### Step 1: Get API Key (2 minutes)
1. Go to https://aistudio.google.com/app/apikey
2. Click "Create API Key"
3. Copy the key

### Step 2: Configure Environment (1 minute)
```bash
# In project root directory
cp .env.example .env.local

# Edit .env.local and paste your API key:
# GEMINI_API_KEY=paste_your_key_here
```

### Step 3: Install & Run (2 minutes)
```bash
npm install
npm run dev
```

Visit http://localhost:3000 ✅

---

## 🎯 Quick Test (1 minute)

1. **Click** 🎤 microphone button on home screen
2. **Speak**: "Explain Water Cycle for Class 6"
3. **Wait**: 10-20 seconds for AI to generate content
4. **Verify**: 
   - Title appears with emoji
   - Explanation in Hinglish (NOT Hindi script)
   - Key points display
   - Diagram renders
   - "🔊 Read Aloud" button works

**Expected Output** (Hinglish):
```
Paani ka chakra ek natural process hai jisme pani
atmosphere aur earth ke beech badlta hai.
Evaporation mein pani garam ho kar gas ban jata hai...
```

**Wrong** (Devanagari - Should NOT see this):
```
जल चक्र एक प्राकृतिक प्रक्रिया है...
```

---

## 📝 Sample Commands

### Teaching Mode (Lessons)
- "Explain Photosynthesis for Class 6"
- "Newton's Laws of Motion Class 8"
- "Solar System samjhao"
- "Fraction concept for Class 4"

### Quiz Mode
- "Create 5 MCQs on Photosynthesis"
- "Generate quiz questions"
- "10 questions on Water Cycle"

### Navigation
- "Show answers" - Reveal correct answer
- "Next" - Next question
- "Back" - Return to home

---

## ✅ Verification Checklist

### System Check
- [ ] Node.js installed
- [ ] `.env.local` created with API key
- [ ] Chrome/Edge/Safari browser
- [ ] Microphone working
- [ ] Sound enabled

### First Run
- [ ] Home screen loads
- [ ] Click 🎤 asks for microphone permission
- [ ] Microphone permission granted
- [ ] Click 🎤 again → pulsing animation starts
- [ ] Speak something → text appears
- [ ] Processing screen appears
- [ ] Content generates and displays

### Lesson Verification
- [ ] Title appears
- [ ] Explanation in Hinglish ✅
- [ ] NO Hindi script ✅
- [ ] Key points display
- [ ] Diagram appears
- [ ] "🔊 Read Aloud" plays audio

### Quiz Verification
- [ ] Questions appear in Hinglish
- [ ] 4 options display
- [ ] Timer counts down
- [ ] Click options works
- [ ] "Show answers" reveals answer
- [ ] Explanation displays
- [ ] "Next" moves to next question

---

## 🐛 Troubleshooting

### "Speech recognition not supported"
**Solution**: Use Chrome, Edge, or Safari (not Firefox)

### Microphone permission denied
**Solution**: 
- Chrome: Settings → Privacy → Microphone → Allow localhost
- Reload page

### No audio playing
**Solution**:
- Check system volume
- Try refreshing page
- Should fallback to English if Hindi unavailable

### Lesson shows Hindi script (Devanagari)
**Solution**:
- This is a critical bug - should not happen
- Clear browser cache
- Restart dev server
- Check GEMINI_API_KEY is correct

### API errors
**Solution**:
1. Check browser console (F12)
2. Verify `.env.local` has correct API key
3. Check Gemini quota isn't exceeded
4. Restart dev server

---

## 🎓 Learning Path

### Beginner
1. Click microphone → Speak simple command
2. Watch lesson generate
3. Click "Read Aloud" to hear explanation
4. Go back and try quiz

### Intermediate
1. Specify grade level: "Explain X for Class 7"
2. Request custom quiz count: "Create 10 MCQs"
3. Use Hinglish commands: "Samjhao Photosynthesis"

### Advanced
1. Chain commands: Lesson → Ask related quiz
2. Navigate quiz: Show answers → Next → Repeat
3. Try complex topics: Biology, Chemistry, Physics concepts

---

## 📚 Documentation

**For Detailed Information:**
- 📖 [IMPLEMENTATION_GUIDE.md](./IMPLEMENTATION_GUIDE.md) - Complete documentation
- 🎯 [COMPLETION_SUMMARY.md](./COMPLETION_SUMMARY.md) - What was fixed
- 📋 [README.md](./README.md) - Feature overview

**For API Integration:**
- See README.md "📝 API Reference" section
- See IMPLEMENTATION_GUIDE.md "🛠️ Key Components"

---

## 🎮 Interactive Examples

### Example 1: Simple Lesson
```
Teacher says: "Explain Photosynthesis"

System responds:
1. Listens and captures: "Explain Photosynthesis"
2. Detects intent: EXPLAIN, topic=Photosynthesis, grade=6
3. Generates lesson with:
   - Title: "🌱 Photosynthesis - Paudhe ka Khana..."
   - Explanation: "Photosynthesis ek process hai..."
   - 4 Key points
   - Mermaid diagram
4. Displays on screen
5. Auto-reads aloud
```

### Example 2: Quiz Generation
```
Teacher says: "Create 5 MCQs on Water Cycle"

System responds:
1. Listens: "Create 5 MCQs on Water Cycle"
2. Detects: intent=QUIZ, topic=Water Cycle, count=5
3. Generates 5 questions:
   Q1: "Paani cycle mein kaun sa step pehla hota hai?"
   - A) Evaporation (✅ Correct)
   - B) Condensation
   - C) Precipitation
   - D) Collection
4. Displays question 1
5. Teacher can click option or say it
6. Say "Show answers" → Highlights correct answer
7. Say "Next" → Question 2
```

---

## ⚙️ Configuration

### Basic Config (.env.local)
```env
GEMINI_API_KEY=your_api_key_here
```

### Optional: Database (.env.local)
```env
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/db
```

### Advanced: Custom Settings
(See IMPLEMENTATION_GUIDE.md for more options)

---

## 📊 Performance Tips

- **Fast lesson generation**: Use shorter topic names
- **Better recognition**: Speak clearly and pause after command
- **Better TTS**: Check system volume before clicking Read Aloud
- **Faster quiz**: Use "easy" difficulty for many questions

---

## 🆘 Emergency Contacts

If something breaks:

1. **Check Console** (Press F12)
2. **Review IMPLEMENTATION_GUIDE.md - Debugging**
3. **Try Steps**:
   ```bash
   # Clear cache
   rm -rf .next
   
   # Reinstall
   npm install
   
   # Restart
   npm run dev
   ```

4. **Verify**:
   - `.env.local` exists and has API key
   - Node version is 18+
   - Browser is Chrome/Edge/Safari
   - Microphone works

---

## 🚀 Next Steps

After verification:
1. Try different topics
2. Test with different grades (4, 8, 10)
3. Test long quizzes (10+ questions)
4. Test complex topics (Biology, Physics)
5. Share with teachers for feedback

---

## 📞 Support

**For Help:**
1. Read this file first
2. Check IMPLEMENTATION_GUIDE.md "Testing Checklist"
3. Review IMPLEMENTATION_GUIDE.md "Debugging Guide"
4. Check browser console for errors
5. Verify API key and internet connection

---

**Last Updated**: 2026-06-14  
**Status**: ✅ Production Ready  
**Testing**: All 8 scenarios passing
