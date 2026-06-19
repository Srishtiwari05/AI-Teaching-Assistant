'use client';

import React from 'react';
import styles from './HomeScreen.module.css';
import { QUICK_ACTIONS, SAMPLE_COMMANDS } from '@/lib/constants';

interface HomeScreenProps {
  isListening: boolean;
  onStartListening: () => void;
  onStopListening: () => void;
}

export default function HomeScreen({ isListening, onStartListening, onStopListening }: HomeScreenProps) {
  return (
    <div className={styles.container}>
      <div className={styles.welcome}>
        <h1 className={styles.welcomeTitle}>Welcome, Teacher!</h1>
        <p className={styles.welcomeSubtitle}>Tap the microphone or say &quot;Assistant&quot; to begin</p>
      </div>

      <div className={styles.micWrapper}>
        <button
          className={`${styles.micButton} ${isListening ? styles.listening : ''}`}
          onClick={isListening ? onStopListening : onStartListening}
          aria-label={isListening ? 'Stop listening' : 'Start listening'}
        >
          {isListening ? '🎤' : '🎙️'}
        </button>
        {isListening && (
          <>
            <div className={styles.pulseRing} />
            <div className={styles.pulseRing} />
            <div className={styles.pulseRing} />
          </>
        )}
      </div>

      <div className={styles.quickActions}>
        {QUICK_ACTIONS.map(action => (
          <div key={action.id} className={styles.actionCard} style={{ background: action.gradient }}>
            <span className={styles.actionIcon}>{action.icon}</span>
            <h3 className={styles.actionTitle}>{action.title}</h3>
            <p className={styles.actionSubtitle}>{action.subtitle}</p>
          </div>
        ))}
      </div>

      <div className={styles.sampleCommands}>
        <p className={styles.sampleLabel}>Try saying:</p>
        <div className={styles.sampleList}>
          {SAMPLE_COMMANDS.map((cmd, idx) => (
            <span key={idx} className={styles.sampleChip}>&quot;{cmd}&quot;</span>
          ))}
        </div>
      </div>
    </div>
  );
}
