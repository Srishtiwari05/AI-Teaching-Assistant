'use client';

import React, { useEffect, useRef } from 'react';
import mermaid from 'mermaid';
import styles from './LessonScreen.module.css';
import { Lesson } from '@/lib/types';
import { useTextToSpeech } from '@/hooks/useTextToSpeech';

interface LessonScreenProps {
  lesson: Lesson | null;
  isProcessing: boolean;
  onQuizFromLesson?: () => void;
}

export default function LessonScreen({ lesson, isProcessing, onQuizFromLesson }: LessonScreenProps) {
  const { speak, stop, isSpeaking } = useTextToSpeech();
  const mermaidRef = useRef<HTMLDivElement>(null);
  const speakingRef = useRef(false);

  useEffect(() => {
    mermaid.initialize({
      startOnLoad: true,
      theme: 'dark',
      securityLevel: 'loose',
      fontFamily: 'Inter',
    });
  }, []);

  useEffect(() => {
    if (lesson?.content?.diagram?.mermaidCode && mermaidRef.current) {
      mermaidRef.current.innerHTML = '';
      const renderDiagram = async () => {
        try {
          const { svg } = await mermaid.render(`mermaid-${lesson.id}`, lesson.content.diagram.mermaidCode!);
          if (mermaidRef.current) {
            mermaidRef.current.innerHTML = svg;
          }
        } catch (err) {
          console.error('Mermaid render error:', err);
        }
      };
      renderDiagram();
    }
  }, [lesson]);

  useEffect(() => {
    // Auto-read aloud when lesson loads
    if (lesson && !isProcessing && !speakingRef.current) {
      const textToRead = `${lesson.content.title}. ${lesson.content.explanation}`;
      speak(textToRead, { lang: 'hi-IN', rate: 0.9 });
      speakingRef.current = true;
    }
  }, [lesson, isProcessing, speak]);

  // Reset speaking ref when lesson changes
  useEffect(() => {
    speakingRef.current = false;
    return () => stop();
  }, [lesson?.id, stop]);

  if (isProcessing || !lesson) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.loadingSpinner} />
        <p className={styles.loadingText}>Generating Lesson...</p>
      </div>
    );
  }

  const { content } = lesson;

  return (
    <div className={styles.container}>
      <div className={styles.leftColumn}>
        <div className={styles.headerCard}>
          <div>
            <h2 className={styles.title}>{content.title}</h2>
            <p className={styles.subtitle}>Class {lesson.grade} • {lesson.subject}</p>
          </div>
          <div className={styles.actions}>
            <button 
              className={`${styles.actionButton} ${isSpeaking() ? styles.active : ''}`}
              onClick={() => isSpeaking() ? stop() : speak(`${content.title}. ${content.explanation}`, { lang: 'hi-IN', rate: 0.9 })}
            >
              {isSpeaking() ? '🛑 Stop' : '🔊 Read Aloud'}
            </button>
            {onQuizFromLesson && (
              <button
                className={styles.actionButton}
                onClick={onQuizFromLesson}
                id="quiz-from-lesson-btn"
              >
                📝 Quiz Banao
              </button>
            )}
          </div>
        </div>

        <div className={styles.explanationCard}>
          <div className={styles.explanationText}>
            {content.explanation.split('\n').map((paragraph, idx) => (
              paragraph.trim() && <p key={idx}>{paragraph}</p>
            ))}
          </div>
        </div>
        
        <div className={styles.extrasRow}>
          {content.funFact && (
            <div className={styles.extraCard}>
              <div className={styles.cardTitle}>💡 Fun Fact</div>
              <p className={styles.extraText}>{content.funFact}</p>
            </div>
          )}
          {content.realWorldExample && (
            <div className={styles.extraCard}>
              <div className={styles.cardTitle}>🌍 Real World Example</div>
              <p className={styles.extraText}>{content.realWorldExample}</p>
            </div>
          )}
        </div>
      </div>

      <div className={styles.rightColumn}>
        {content.diagram && content.diagram.mermaidCode && (
          <div className={styles.diagramCard}>
            <div className={styles.diagramContainer} ref={mermaidRef} />
            <p className={styles.diagramDescription}>{content.diagram.description}</p>
          </div>
        )}

        <div className={styles.keyPointsCard}>
          <div className={styles.cardTitle}>🔑 Key Points</div>
          <ul className={styles.keyPointsList}>
            {content.keyPoints.map((point, idx) => (
              <li key={idx} className={styles.keyPointItem}>{point}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
