'use client';

import React from 'react';
import styles from './ListeningScreen.module.css';
import { ParsedIntent } from '@/lib/types';
import { INTENT_LABELS } from '@/lib/constants';

interface ListeningScreenProps {
  transcript: string;
  interimTranscript: string;
  parsedIntent: ParsedIntent | null;
  onCancel: () => void;
}

export default function ListeningScreen({
  transcript,
  interimTranscript,
  parsedIntent,
  onCancel,
}: ListeningScreenProps) {
  // Determine if we should show intent badges based on what's typed so far
  const showIntent = parsedIntent && parsedIntent.intent !== 'UNKNOWN';

  return (
    <div className={styles.container}>
      <div className={styles.waveContainer}>
        <div className={styles.bar} />
        <div className={styles.bar} />
        <div className={styles.bar} />
        <div className={styles.bar} />
        <div className={styles.bar} />
        <div className={styles.bar} />
        <div className={styles.bar} />
      </div>

      <div className={styles.transcriptBox}>
        {transcript || interimTranscript ? (
          <p className={styles.transcriptText}>
            {transcript} <span className={styles.interimText}>{interimTranscript}</span>
            <span className={styles.blink}>|</span>
          </p>
        ) : (
          <p className={styles.placeholderText}>Listening...<span className={styles.blink}>|</span></p>
        )}
      </div>

      <div className={styles.intentsContainer}>
        {showIntent && (
          <>
            <div className={styles.intentBadge} style={{ borderColor: INTENT_LABELS[parsedIntent.intent].color }}>
              <span>{INTENT_LABELS[parsedIntent.intent].emoji}</span>
              {INTENT_LABELS[parsedIntent.intent].label}
            </div>
            
            {parsedIntent.entities?.topic && (
              <div className={styles.intentBadge}>
                <span>🎯</span> {parsedIntent.entities.topic}
              </div>
            )}
            
            {parsedIntent.entities?.grade && (
              <div className={styles.intentBadge}>
                <span>📚</span> Class {parsedIntent.entities.grade}
              </div>
            )}
          </>
        )}
      </div>

      <button className={styles.cancelButton} onClick={onCancel}>
        Cancel
      </button>
    </div>
  );
}
