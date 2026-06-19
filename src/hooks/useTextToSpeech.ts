'use client';

import { useCallback, useRef, useEffect } from 'react';

interface SpeakOptions {
  lang?: string;
  rate?: number;
  pitch?: number;
  volume?: number;
}

export function useTextToSpeech() {
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);

  // Load voices on component mount
  useEffect(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;

    const loadVoices = () => {
      voicesRef.current = window.speechSynthesis.getVoices();
    };

    // Voices might not be loaded immediately
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;

    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  const speak = useCallback((text: string, options: SpeakOptions = {}) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      console.warn('Speech synthesis not available');
      return;
    }

    const { lang = 'hi-IN', rate = 0.9, pitch = 1.0, volume = 1.0 } = options;

    // Cancel any ongoing speech
    window.speechSynthesis.cancel();

    // Handle empty text
    if (!text || text.trim().length === 0) {
      console.warn('Empty text provided to speak');
      return;
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = rate;
    utterance.pitch = pitch;
    utterance.volume = volume;

    // Voice selection priority:
    // 1. Try to find exact language match (hi-IN, en-US, etc.)
    // 2. Try to find partial language match (hi, en)
    // 3. Use system default
    let selectedVoice: SpeechSynthesisVoice | undefined = undefined;

    // First, try exact match
    selectedVoice = voicesRef.current.find(v => v.lang === lang);

    // If no exact match and lang is hi-IN, try to find any Hindi voice
    if (!selectedVoice && lang.startsWith('hi')) {
      selectedVoice = voicesRef.current.find(v => v.lang.startsWith('hi'));
    }

    // If no Hindi voice found, fall back to English
    if (!selectedVoice && lang.startsWith('hi')) {
      selectedVoice = voicesRef.current.find(v => v.lang.startsWith('en'));
    }

    // Last resort: use any available voice
    if (!selectedVoice && voicesRef.current.length > 0) {
      selectedVoice = voicesRef.current[0];
    }

    if (selectedVoice) {
      utterance.voice = selectedVoice;
    }

    utteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  }, []);

  const stop = useCallback(() => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      utteranceRef.current = null;
    }
  }, []);

  const isSpeaking = useCallback(() => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      return window.speechSynthesis.speaking;
    }
    return false;
  }, []);

  return { speak, stop, isSpeaking };
}
