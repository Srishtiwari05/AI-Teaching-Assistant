'use client';

import { useState, useCallback, useRef, useEffect } from 'react';

interface VoiceRecognitionState {
  isListening: boolean;
  transcript: string;
  interimTranscript: string;
  error: string | null;
  isSupported: boolean;
}

interface VoiceRecognitionActions {
  startListening: () => void;
  stopListening: () => void;
  resetTranscript: () => void;
}

export function useVoiceRecognition(): VoiceRecognitionState & VoiceRecognitionActions {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  
  const [isSupported] = useState(() => {
    if (typeof window !== 'undefined') {
      return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
    }
    return true;
  });

  const [error, setError] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SpeechRecognition) {
        return 'Speech recognition is not supported in this browser. Please use Chrome.';
      }
    }
    return null;
  });

  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const interimRef = useRef('');

  const startListening = useCallback(() => {
    setError(null);
    setTranscript('');
    setInterimTranscript('');
    interimRef.current = '';

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError('Speech recognition not supported');
      return;
    }

    // Stop any existing recognition
    if (recognitionRef.current) {
      recognitionRef.current.abort();
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false; // continuous=true can cause Chrome to hang/not respond
    recognition.interimResults = true;
    recognition.lang = 'en-IN'; // en-IN: keeps English in Latin script, handles Hinglish well
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let finalTranscript = '';
      let interim = '';

      for (let i = 0; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          finalTranscript += result[0].transcript + ' ';
        } else {
          interim += result[0].transcript;
        }
      }

      if (finalTranscript) {
        setTranscript(prev => (prev + finalTranscript).trim());
      }
      setInterimTranscript(interim);
      interimRef.current = interim;
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      console.warn('Speech recognition error:', event.error);
      if (event.error === 'no-speech') {
        setError('Aawaz nahi aayi. Kripya phir se mic tap karke bolein.');
        setIsListening(false);
        return;
      } else if (event.error === 'audio-capture') {
        setError('Microphone accessible nahi hai. Kripya permission dein.');
      } else if (event.error === 'not-allowed') {
        setError('Microphone permission denied. Kripya browser settings mein allow karein.');
      } else if (event.error === 'aborted') {
        // Aborted by user/code — not an error
        return;
      } else {
        setError(`Recognition error: ${event.error}`);
      }
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
      if (interimRef.current) {
        setTranscript(prev => (prev + ' ' + interimRef.current).trim());
      }
      interimRef.current = '';
      setInterimTranscript('');
    };

    recognitionRef.current = recognition;
    recognition.start();
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsListening(false);
    interimRef.current = '';
    setInterimTranscript('');
  }, []);

  const resetTranscript = useCallback(() => {
    setTranscript('');
    setInterimTranscript('');
    interimRef.current = '';
    setError(null);
  }, []);

  return {
    isListening,
    transcript,
    interimTranscript,
    error,
    isSupported,
    startListening,
    stopListening,
    resetTranscript,
  };
}
