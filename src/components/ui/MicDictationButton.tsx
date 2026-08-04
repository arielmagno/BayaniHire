import { Capacitor } from '@capacitor/core';
import { Mic, MicOff } from 'lucide-react';
import React, { useCallback, useState } from 'react';
import { useTranslation } from '../../context/TranslationContext';
import { cn } from '../../lib/utils';
import { useErrorToast, useInfoToast } from './Toast';

/** Minimal ctor typing — full `SpeechRecognition` types not in project TS libs. */
type SpeechRecognitionCtor = new () => {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((ev: Event) => void) | null;
  onerror: ((ev: Event) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
};

function transcriptFromSpeechResultEvent(event: Event): string {
  const ev = event as unknown as {
    results: Array<{ 0?: { transcript?: string }; length?: number }>;
  };
  const text = ev.results[0]?.[0]?.transcript?.trim() ?? '';
  return text;
}

/** Prefer Tagalog/Filipino, fall back to English-PH for broader engine support. */
function speechLang(appLang: string): string {
  return appLang === 'tl' ? 'fil-PH' : 'en-PH';
}

interface MicDictationButtonProps {
  onTranscript: (text: string) => void;
  className?: string;
  label?: string;
  disabled?: boolean;
}

async function startNativeDictation(
  language: string,
  onTranscript: (text: string) => void,
): Promise<'ok' | 'unavailable' | 'denied' | 'error'> {
  try {
    const { SpeechRecognition } = await import(
      '@capacitor-community/speech-recognition'
    );
    const avail = await SpeechRecognition.available();
    if (!avail?.available) return 'unavailable';

    const perm = await SpeechRecognition.requestPermissions();
    if (perm.speechRecognition !== 'granted') return 'denied';

    const result = await SpeechRecognition.start({
      language,
      maxResults: 1,
      prompt: 'Speak now',
      partialResults: false,
      popup: false,
    });
    const text = result.matches?.[0]?.trim();
    if (text) onTranscript(text);
    return 'ok';
  } catch (err) {
    console.warn('[MicDictation] native STT failed', err);
    return 'error';
  }
}

function startWebDictation(
  language: string,
  onTranscript: (text: string) => void,
  onListening: (v: boolean) => void,
  onFail: (reason: 'unsupported' | 'error') => void,
): void {
  if (typeof window === 'undefined') {
    onFail('unsupported');
    return;
  }
  const W = window as Window &
    typeof globalThis & {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
  const Ctor = W.SpeechRecognition ?? W.webkitSpeechRecognition;
  if (!Ctor) {
    onFail('unsupported');
    return;
  }
  const rec = new Ctor();
  rec.lang = language;
  rec.interimResults = false;
  rec.continuous = false;
  rec.onresult = (event: Event) => {
    const text = transcriptFromSpeechResultEvent(event);
    if (text) onTranscript(text);
    onListening(false);
  };
  rec.onerror = () => {
    onListening(false);
    onFail('error');
  };
  rec.onend = () => onListening(false);
  try {
    rec.start();
    onListening(true);
  } catch {
    onListening(false);
    onFail('error');
  }
}

export const MicDictationButton: React.FC<MicDictationButtonProps> = ({
  onTranscript,
  className,
  label,
  disabled = false,
}) => {
  const { t, language } = useTranslation();
  const errorToast = useErrorToast();
  const infoToast = useInfoToast();
  const [listening, setListening] = useState(false);
  const [unsupported, setUnsupported] = useState(false);
  const a11yLabel = label ?? t('mic.speak');

  const start = useCallback(() => {
    void (async () => {
      if (listening || disabled) return;
      const lang = speechLang(language);

      if (Capacitor.isNativePlatform()) {
        setListening(true);
        const status = await startNativeDictation(lang, onTranscript);
        setListening(false);
        if (status === 'ok') return;
        if (status === 'denied') {
          errorToast(t('mic.deniedTitle'), t('mic.deniedDesc'));
          return;
        }
        // Native unavailable / error → try WebView Web Speech as last resort
        const { ensureMicrophonePermission } = await import('../../lib/nativePermissions');
        const mic = await ensureMicrophonePermission();
        if (mic === 'denied') {
          errorToast(t('mic.deniedTitle'), t('mic.deniedDesc'));
          return;
        }
        startWebDictation(
          lang,
          onTranscript,
          setListening,
          (reason) => {
            if (reason === 'unsupported') {
              setUnsupported(true);
              infoToast(t('mic.unsupportedTitle'), t('mic.unsupportedDesc'));
            } else {
              errorToast(t('mic.errorTitle'), t('mic.errorDesc'));
            }
          },
        );
        return;
      }

      const { ensureMicrophonePermission } = await import('../../lib/nativePermissions');
      const mic = await ensureMicrophonePermission();
      if (mic === 'denied') {
        errorToast(t('mic.deniedTitle'), t('mic.deniedDesc'));
        return;
      }
      startWebDictation(
        lang,
        onTranscript,
        setListening,
        (reason) => {
          if (reason === 'unsupported') {
            setUnsupported(true);
            infoToast(t('mic.unsupportedTitle'), t('mic.unsupportedDesc'));
          } else {
            errorToast(t('mic.errorTitle'), t('mic.errorDesc'));
          }
        },
      );
    })();
  }, [disabled, language, listening, onTranscript, errorToast, infoToast, t]);

  if (unsupported) {
    return (
      <span
        className={cn('font-body text-xs text-i3', className)}
        title={t('mic.unsupportedDesc')}
      >
        {t('mic.unsupportedShort')}
      </span>
    );
  }

  return (
    <button
      type="button"
      disabled={disabled || listening}
      onClick={start}
      aria-label={a11yLabel}
      aria-busy={listening}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-xl border-2 border-d60/40 bg-d5 px-3 py-2.5 font-body font-bold text-d60 min-h-[48px] min-w-[48px] hover:bg-d10 active:scale-[0.97] disabled:opacity-50 transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2',
        listening && 'border-pos text-pos',
        className,
      )}
    >
      {listening ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
      <span className="sr-only">{a11yLabel}</span>
    </button>
  );
};
