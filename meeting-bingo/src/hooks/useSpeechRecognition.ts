import { useState, useEffect, useCallback, useRef } from 'react';
import type { SpeechRecognitionState } from '../types';

interface SpeechRecognitionEvent extends Event {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
}

/** Minimal interface for the browser SpeechRecognition instance. */
interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}

/** Constructor type for the browser SpeechRecognition API. */
interface SpeechRecognitionConstructor {
  new (): SpeechRecognitionInstance;
}

/** Typed reference to the vendor-prefixed or standard SpeechRecognition constructor. */
const SpeechRecognitionAPI = (
  (window as Window & { SpeechRecognition?: SpeechRecognitionConstructor }).SpeechRecognition ||
  (window as Window & { webkitSpeechRecognition?: SpeechRecognitionConstructor }).webkitSpeechRecognition
) as SpeechRecognitionConstructor | undefined;

const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) &&
  !!(window as Window & { webkitSpeechRecognition?: SpeechRecognitionConstructor }).webkitSpeechRecognition;

const MAX_RETRIES = 3;

/**
 * React hook wrapping the browser Web Speech API.
 * Runs in continuous + interimResults mode. Auto-restarts on unexpected stops
 * with exponential back-off (max {@link MAX_RETRIES} retries). On iOS, exposes
 * an `isIOS` flag so callers can show a manual "Tap to resume" button instead.
 */
export function useSpeechRecognition() {
  const [state, setState] = useState<SpeechRecognitionState>({
    isSupported: !!SpeechRecognitionAPI,
    isListening: false,
    transcript: '',
    interimTranscript: '',
    error: null,
    retryCount: 0,
  });

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const onResultCallback = useRef<((transcript: string) => void) | null>(null);
  const lastEventWasError = useRef(false);
  const retryCountRef = useRef(0);
  const isListeningRef = useRef(false);

  useEffect(() => {
    if (!SpeechRecognitionAPI) return;

    const recognition = new SpeechRecognitionAPI();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let interim = '';
      let final = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          final += result[0].transcript;
        } else {
          interim += result[0].transcript;
        }
      }

      setState(prev => ({
        ...prev,
        transcript: prev.transcript + final,
        interimTranscript: interim,
      }));

      if (final && onResultCallback.current) {
        onResultCallback.current(final);
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      lastEventWasError.current = true;
      setState(prev => ({
        ...prev,
        error: event.error,
        isListening: false,
      }));
      isListeningRef.current = false;
    };

    recognition.onend = () => {
      // Only auto-restart if: still meant to be listening, last event wasn't an error,
      // not on iOS (requires user gesture), and under max retries
      if (
        isListeningRef.current &&
        !lastEventWasError.current &&
        !isIOS &&
        retryCountRef.current < MAX_RETRIES
      ) {
        const delay = Math.pow(2, retryCountRef.current) * 200;
        retryCountRef.current += 1;
        setState(prev => ({ ...prev, retryCount: retryCountRef.current }));
        setTimeout(() => {
          try { recognition.start(); } catch { /* already running */ }
        }, delay);
      } else if (retryCountRef.current >= MAX_RETRIES) {
        setState(prev => ({
          ...prev,
          isListening: false,
          error: 'max-retries',
        }));
        isListeningRef.current = false;
      } else {
        setState(prev => ({ ...prev, isListening: false }));
        isListeningRef.current = false;
      }
    };

    recognitionRef.current = recognition;
    return () => { recognition.stop(); };
  }, []);

  const startListening = useCallback((onResult?: (transcript: string) => void) => {
    if (!recognitionRef.current) return;
    lastEventWasError.current = false;
    retryCountRef.current = 0;
    onResultCallback.current = onResult ?? null;
    isListeningRef.current = true;

    setState(prev => ({
      ...prev,
      isListening: true,
      transcript: '',
      interimTranscript: '',
      error: null,
      retryCount: 0,
    }));

    try { recognitionRef.current.start(); } catch { /* already running */ }
  }, []);

  const stopListening = useCallback(() => {
    if (!recognitionRef.current) return;
    isListeningRef.current = false;
    setState(prev => ({ ...prev, isListening: false }));
    recognitionRef.current.stop();
    onResultCallback.current = null;
  }, []);

  const resetTranscript = useCallback(() => {
    setState(prev => ({ ...prev, transcript: '', interimTranscript: '' }));
  }, []);

  return { ...state, isIOS, startListening, stopListening, resetTranscript };
}
