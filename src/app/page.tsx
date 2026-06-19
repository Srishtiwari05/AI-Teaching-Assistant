'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import StatusBar from '@/components/StatusBar/StatusBar';
import HomeScreen from '@/components/HomeScreen/HomeScreen';
import ListeningScreen from '@/components/ListeningScreen/ListeningScreen';
import LessonScreen from '@/components/LessonScreen/LessonScreen';
import QuizScreen from '@/components/QuizScreen/QuizScreen';
import { useVoiceRecognition } from '@/hooks/useVoiceRecognition';
import { ClassroomState, ParsedIntent } from '@/lib/types';
import { useTextToSpeech } from '@/hooks/useTextToSpeech';

type AppState = ClassroomState & {
  sessionId?: string;
};

export default function ClassroomPage() {
  const {
    isListening,
    transcript,
    interimTranscript,
    startListening,
    stopListening,
    resetTranscript,
    error: voiceError,
  } = useVoiceRecognition();

  const { stop: stopTts } = useTextToSpeech();

  const [state, setState] = useState<AppState>({
    screen: 'home',
    isListening: false,
    transcript: '',
    interimTranscript: '',
    parsedIntent: null,
    currentLesson: null,
    currentQuiz: null,
    currentQuestionIndex: 0,
    showAnswers: false,
    isProcessing: false,
    error: null,
    sessionHistory: [],
    sessionId: undefined,
  });

  // ─── Use a ref so async callbacks always read fresh state ───
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // ─── Session init ───────────────────────────────────────────
  useEffect(() => {
    const initSession = async () => {
      try {
        const res = await fetch('/api/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ subject: 'General', grade: 6 }),
        });
        const data = await res.json();
        if (data.success) {
          setState(prev => ({ ...prev, sessionId: data.data.sessionId }));
        }
      } catch (err) {
        console.warn('Could not initialize session:', err);
      }
    };
    initSession();
  }, []);

  // ─── Spacebar shortcut ──────────────────────────────────────
  const handleStartListening = useCallback(() => {
    stopTts();
    setState(prev => ({ ...prev, screen: 'listening', error: null }));
    startListening();
  }, [startListening, stopTts]);

  const handleCancelListening = useCallback(() => {
    stopListening();
    resetTranscript();
    setState(prev => ({
      ...prev,
      screen: prev.currentLesson ? 'lesson' : prev.currentQuiz ? 'quiz' : 'home',
    }));
  }, [stopListening, resetTranscript]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (e.code === 'Space' && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'BUTTON') {
        e.preventDefault();
        const s = stateRef.current.screen;
        if (s === 'home' || s === 'lesson' || s === 'quiz') {
          handleStartListening();
        } else if (s === 'listening') {
          handleCancelListening();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleStartListening, handleCancelListening]);

  // ─── Core: when STT stops, process transcript ───────────────
  // Use a ref so this effect doesn't re-run on state changes
  const transcriptRef = useRef('');
  useEffect(() => {
    transcriptRef.current = transcript;
  }, [transcript]);

  useEffect(() => {
    if (isListening) return; // still recording — wait

    const captured = transcriptRef.current;

    if (captured && captured.trim().length > 0) {
      // We got something — process it
      handleTranscriptComplete(captured.trim());
      resetTranscript();
    } else if (stateRef.current.screen === 'listening') {
      // Mic stopped but nothing was heard — go back silently
      setState(prev => ({
        ...prev,
        screen: prev.currentLesson ? 'lesson' : prev.currentQuiz ? 'quiz' : 'home',
      }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isListening]);

  // ─── Main flow ──────────────────────────────────────────────
  const handleTranscriptComplete = async (finalTranscript: string) => {
    setState(prev => ({ ...prev, screen: 'processing', isProcessing: true, error: null }));

    try {
      // Step 1: Detect Intent
      const intentRes = await fetch('/api/intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transcript: finalTranscript,
          sessionId: stateRef.current.sessionId,
        }),
      });
      const intentData = await intentRes.json();

      if (!intentData.success) {
        throw new Error(intentData.error?.message || 'Intent detection failed');
      }

      const parsedIntent: ParsedIntent = intentData.data.parsedIntent;
      setState(prev => ({ ...prev, parsedIntent }));

      // Step 2: Route by intent
      if (parsedIntent.intent === 'EXPLAIN') {
        await doGenerateLesson(parsedIntent);

      } else if (parsedIntent.intent === 'QUIZ') {
        await doGenerateQuiz(parsedIntent);

      } else if (parsedIntent.intent === 'SHOW_ANSWERS') {
        if (stateRef.current.currentQuiz) {
          setState(prev => ({ ...prev, showAnswers: true, screen: 'quiz', isProcessing: false }));
        } else {
          setState(prev => ({ ...prev, screen: 'home', isProcessing: false, error: 'Abhi koi quiz nahi chal raha.' }));
        }

      } else if (parsedIntent.intent === 'NEXT') {
        if (stateRef.current.currentQuiz && stateRef.current.showAnswers) {
          doNextQuestion();
          setState(prev => ({ ...prev, isProcessing: false }));
        } else {
          setState(prev => ({
            ...prev,
            screen: prev.currentLesson ? 'lesson' : prev.currentQuiz ? 'quiz' : 'home',
            isProcessing: false,
            error: null,
          }));
        }

      } else if (parsedIntent.intent === 'REPEAT') {
        // Re-show current lesson/quiz
        setState(prev => ({
          ...prev,
          screen: prev.currentLesson ? 'lesson' : prev.currentQuiz ? 'quiz' : 'home',
          isProcessing: false,
        }));

      } else {
        // UNKNOWN intent — go back, show a friendly nudge
        setState(prev => ({
          ...prev,
          screen: prev.currentLesson ? 'lesson' : prev.currentQuiz ? 'quiz' : 'home',
          isProcessing: false,
          error: 'Samjha nahi. Phir se bolein — jaise "Explain photosynthesis for class 6"',
        }));
      }
    } catch (error) {
      console.error('[Page] Flow error:', error);
      setState(prev => ({
        ...prev,
        screen: prev.currentLesson ? 'lesson' : prev.currentQuiz ? 'quiz' : 'home',
        isProcessing: false,
        error: error instanceof Error ? error.message : 'Kuch galat ho gaya. Dobara try karein.',
      }));
    }
  };

  // ─── Lesson generation ──────────────────────────────────────
  const doGenerateLesson = async (intent: ParsedIntent) => {
    const topic = intent.entities?.topic || 'General Science';
    const grade = intent.entities?.grade || 6;
    const subject = intent.entities?.subject || 'Science';

    const res = await fetch('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        transcript: topic,
        sessionId: stateRef.current.sessionId || 'offline_session',
      }),
    });

    const data = await res.json();

    if (!res.ok || !data.success) {
      throw new Error(data.error?.message || 'Lesson generate nahi ho saka. API key check karein.');
    }

    setState(prev => ({
      ...prev,
      screen: 'lesson',
      currentLesson: data.data.lesson,
      isProcessing: false,
      sessionHistory: [
        ...prev.sessionHistory,
        { type: 'lesson', topic: data.data.lesson.topic, timestamp: new Date().toISOString() },
      ],
    }));
  };

  // ─── Quiz generation ────────────────────────────────────────
  const doGenerateQuiz = async (intent: ParsedIntent) => {
    const topic = intent.entities?.topic || 'General Science';
    const grade = intent.entities?.grade || 6;
    const subject = intent.entities?.subject || 'Science';
    const count = intent.entities?.count || 5;
    const difficulty = intent.entities?.difficulty || 'easy';

    const res = await fetch('/api/quiz', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        topic,
        grade,
        subject,
        count,
        difficulty,
        sessionId: stateRef.current.sessionId || 'offline_session',
      }),
    });

    const data = await res.json();

    if (!res.ok || !data.success) {
      throw new Error(data.error?.message || 'Quiz generate nahi ho saka. API key check karein.');
    }

    setState(prev => ({
      ...prev,
      screen: 'quiz',
      currentQuiz: data.data.quiz,
      currentQuestionIndex: 0,
      showAnswers: false,
      isProcessing: false,
      sessionHistory: [
        ...prev.sessionHistory,
        { type: 'quiz', topic: data.data.quiz.topic, timestamp: new Date().toISOString() },
      ],
    }));
  };

  // ─── Quiz controls ──────────────────────────────────────────
  const handleShowAnswers = useCallback(() => {
    setState(prev => ({ ...prev, showAnswers: true }));
  }, []);

  const doNextQuestion = () => {
    setState(prev => {
      if (!prev.currentQuiz) return prev;
      const isLast = prev.currentQuestionIndex === prev.currentQuiz.totalQuestions - 1;
      if (isLast) {
        return { ...prev, screen: 'home', currentQuiz: null, showAnswers: false, error: null };
      }
      return { ...prev, currentQuestionIndex: prev.currentQuestionIndex + 1, showAnswers: false };
    });
  };

  const handleNextQuestion = useCallback(() => {
    doNextQuestion();
  }, []);

  // ─── Quick quiz from current lesson ────────────────────────
  const handleQuizFromLesson = useCallback(() => {
    if (!stateRef.current.currentLesson) return;
    const lesson = stateRef.current.currentLesson;
    doGenerateQuiz({
      intent: 'QUIZ',
      entities: {
        topic: lesson.topic,
        grade: lesson.grade,
        subject: lesson.subject,
        count: 5,
        difficulty: 'easy',
      },
      confidence: 1,
    });
    setState(prev => ({ ...prev, screen: 'processing', isProcessing: true }));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const getStatus = () => {
    if (state.isProcessing) return 'processing';
    if (isListening || state.screen === 'listening') return 'listening';
    return 'ready';
  };

  // Auto-clear error after 5 seconds
  useEffect(() => {
    if (!state.error && !voiceError) return;
    const t = setTimeout(() => {
      setState(prev => ({ ...prev, error: null }));
      // We can't directly clear voiceError from here without exposing a method,
      // but it clears automatically on next startListening.
    }, 5000);
    return () => clearTimeout(t);
  }, [state.error, voiceError]);

  const displayError = state.error || voiceError;

  return (
    <main style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <StatusBar
        status={getStatus()}
        onBack={() => { stopTts(); setState(prev => ({ ...prev, screen: 'home', error: null })); }}
        showBack={state.screen !== 'home' && state.screen !== 'listening' && state.screen !== 'processing'}
        sessionLabel={
          state.currentLesson
            ? `Class ${state.currentLesson.grade} • ${state.currentLesson.subject}`
            : state.currentQuiz
            ? `Quiz: ${state.currentQuiz.topic}`
            : undefined
        }
      />

      {displayError && (
        <div
          style={{
            padding: '12px 24px',
            background: 'linear-gradient(135deg, rgba(255,107,107,0.9), rgba(255,107,107,0.7))',
            backdropFilter: 'blur(10px)',
            color: 'white',
            textAlign: 'center',
            fontSize: '1rem',
            fontWeight: 500,
            borderBottom: '1px solid rgba(255,107,107,0.3)',
          }}
        >
          ⚠️ {displayError}
        </div>
      )}

      <div style={{ flex: 1, position: 'relative' }}>
        {state.screen === 'home' && (
          <HomeScreen
            isListening={isListening}
            onStartListening={handleStartListening}
            onStopListening={stopListening}
          />
        )}

        {(state.screen === 'listening' || state.screen === 'processing') && (
          <ListeningScreen
            transcript={transcript}
            interimTranscript={interimTranscript}
            parsedIntent={state.parsedIntent}
            onCancel={handleCancelListening}
          />
        )}

        {state.screen === 'lesson' && (
          <LessonScreen
            lesson={state.currentLesson}
            isProcessing={state.isProcessing}
            onQuizFromLesson={handleQuizFromLesson}
          />
        )}

        {state.screen === 'quiz' && (
          <QuizScreen
            quiz={state.currentQuiz}
            isProcessing={state.isProcessing}
            currentQuestionIndex={state.currentQuestionIndex}
            showAnswers={state.showAnswers}
            onNextQuestion={handleNextQuestion}
            onShowAnswers={handleShowAnswers}
          />
        )}
      </div>

      {/* Floating mic button — visible on lesson and quiz screens */}
      {(state.screen === 'lesson' || state.screen === 'quiz') && (
        <button
          id="floating-mic-btn"
          onClick={handleStartListening}
          title="Speak a command (or press Space)"
          style={{
            position: 'fixed',
            bottom: '32px',
            right: '32px',
            width: '72px',
            height: '72px',
            borderRadius: '50%',
            background: 'var(--gradient-mic)',
            border: 'none',
            fontSize: '1.75rem',
            cursor: 'pointer',
            boxShadow: '0 8px 32px rgba(108,99,255,0.5)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white',
            transition: 'transform 0.2s, box-shadow 0.2s',
          }}
          onMouseEnter={e => {
            (e.currentTarget as HTMLButtonElement).style.transform = 'scale(1.1)';
          }}
          onMouseLeave={e => {
            (e.currentTarget as HTMLButtonElement).style.transform = 'scale(1)';
          }}
          aria-label="Start listening"
        >
          🎤
        </button>
      )}
    </main>
  );
}
