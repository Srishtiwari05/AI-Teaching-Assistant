'use client';

import React, { useState, useEffect, useRef } from 'react';
import styles from './QuizScreen.module.css';
import { Quiz } from '@/lib/types';
import { useTextToSpeech } from '@/hooks/useTextToSpeech';

interface QuizScreenProps {
  quiz: Quiz | null;
  isProcessing: boolean;
  currentQuestionIndex: number;
  showAnswers: boolean;
  onNextQuestion: () => void;
  onShowAnswers?: () => void;
}

export default function QuizScreen({
  quiz,
  isProcessing,
  currentQuestionIndex,
  showAnswers,
  onNextQuestion,
  onShowAnswers,
}: QuizScreenProps) {
  const { speak, stop } = useTextToSpeech();
  const [timeLeft, setTimeLeft] = useState(() => quiz ? quiz.timeLimitSeconds : 120);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const speakingRef = useRef(false);

  useEffect(() => {
    if (isProcessing || !quiz || showAnswers) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isProcessing, quiz, showAnswers]);

  useEffect(() => {
    if (quiz && !isProcessing && !showAnswers) {
      const q = quiz.questions[currentQuestionIndex];
      // Only auto-read if we haven't already for this question
      if (!speakingRef.current && q) {
        speak(q.questionText, { lang: 'hi-IN', rate: 0.9 });
        speakingRef.current = true;
      }
    }
  }, [quiz, currentQuestionIndex, isProcessing, showAnswers, speak]);

  // Reset speaking ref when question changes
  useEffect(() => {
    speakingRef.current = false;
    return () => stop();
  }, [currentQuestionIndex, stop]);

  if (isProcessing || !quiz) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.loadingSpinner} />
        <p className={styles.loadingText}>Generating Quiz...</p>
      </div>
    );
  }

  const question = quiz.questions[currentQuestionIndex];
  const isLastQuestion = currentQuestionIndex === quiz.totalQuestions - 1;

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const getTimerClass = () => {
    if (timeLeft <= 10) return `${styles.timer} ${styles.danger}`;
    if (timeLeft <= 30) return `${styles.timer} ${styles.warning}`;
    return styles.timer;
  };

  // Reset selected answer when question changes
  useEffect(() => {
    setSelectedAnswer(null);
  }, [currentQuestionIndex]);

  const getOptionClass = (label: string) => {
    if (showAnswers) {
      if (label === question.correctAnswer) return `${styles.optionCard} ${styles.correct}`;
      if (label === selectedAnswer && label !== question.correctAnswer) return `${styles.optionCard} ${styles.wrong}`;
      return styles.optionCard;
    }
    if (label === selectedAnswer) return `${styles.optionCard} ${styles.selected}`;
    return styles.optionCard;
  };

  const handleOptionClick = (label: string) => {
    if (showAnswers) return; // Don't allow selection after reveal
    setSelectedAnswer(label);
    stop();
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h2 className={styles.title}>{quiz.topic} Quiz</h2>
          <p className={styles.subtitle}>Class {quiz.grade} • {quiz.subject}</p>
        </div>
        <div className={getTimerClass()}>
          ⏱️ {formatTime(timeLeft)}
        </div>
      </div>

      <div className={styles.questionCard}>
        <div className={styles.questionHeader}>
          <span className={styles.questionNumber}>Question {question.questionNumber} / {quiz.totalQuestions}</span>
          <button className={styles.readButton} onClick={() => speak(question.questionText, { lang: 'hi-IN', rate: 0.9 })} aria-label="Read aloud">
            🔊
          </button>
        </div>

        <h3 className={styles.questionText}>{question.questionText}</h3>

        <div className={styles.optionsGrid}>
          {question.options.map((opt) => (
            <div 
              key={opt.label} 
              className={getOptionClass(opt.label)}
              onClick={() => handleOptionClick(opt.label)}
              role="button"
              tabIndex={0}
              aria-label={`Option ${opt.label}: ${opt.text}`}
            >
              <span className={styles.optionLabel}>{opt.label}</span>
              <span className={styles.optionText}>{opt.text}</span>
            </div>
          ))}
        </div>

        {showAnswers && (
          <div className={styles.explanationPanel}>
            <div className={styles.explanationTitle}>
              <span>💡</span> Explanation
              <button 
                className={styles.readButton} 
                style={{ fontSize: '1.2rem', marginLeft: '8px' }}
                onClick={() => speak(question.explanation, { lang: 'hi-IN', rate: 0.9 })}
              >
                🔊
              </button>
            </div>
            <p className={styles.explanationText}>{question.explanation}</p>
          </div>
        )}
      </div>

      <div className={styles.footer}>
        <div className={styles.progressDots}>
          {Array.from({ length: quiz.totalQuestions }).map((_, idx) => (
            <div 
              key={idx} 
              className={`${styles.dot} ${idx === currentQuestionIndex ? styles.active : ''} ${idx < currentQuestionIndex ? styles.completed : ''}`} 
            />
          ))}
        </div>

        <div style={{ display: 'flex', gap: 'var(--space-md)' }}>
          {!showAnswers && onShowAnswers && (
            <button 
              className={styles.showAnswersButton} 
              onClick={onShowAnswers}
              id="show-answers-btn"
            >
              💡 Jawab Dikhao
            </button>
          )}
          {showAnswers && (
            <button className={styles.nextButton} onClick={onNextQuestion} id="next-question-btn">
              {isLastQuestion ? 'Quiz Khatam 🏁' : 'Agla Sawaal ⏭️'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
