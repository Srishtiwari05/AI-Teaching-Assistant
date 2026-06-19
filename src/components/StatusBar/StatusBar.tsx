'use client';

import React from 'react';
import styles from './StatusBar.module.css';

interface StatusBarProps {
  status: 'ready' | 'listening' | 'processing';
  onBack?: () => void;
  showBack?: boolean;
  sessionLabel?: string;
}

export default function StatusBar({ status, onBack, showBack = false, sessionLabel }: StatusBarProps) {
  const statusLabels = {
    ready: 'Ready',
    listening: 'Listening...',
    processing: 'Processing...',
  };

  return (
    <header className={styles.statusBar}>
      <div className={styles.leftSection}>
        {showBack && onBack && (
          <button className={styles.backButton} onClick={onBack}>
            ← Back
          </button>
        )}
        <div className={styles.logo}>
          <span className={styles.logoIcon}>🏫</span>
          AI Teaching Assistant
        </div>
      </div>
      <div className={styles.rightSection}>
        {sessionLabel && (
          <span className={styles.sessionInfo}>{sessionLabel}</span>
        )}
        <div className={styles.statusDot}>
          <span className={`${styles.dot} ${status === 'listening' ? styles.listening : ''} ${status === 'processing' ? styles.processing : ''}`} />
          {statusLabels[status]}
        </div>
      </div>
    </header>
  );
}
