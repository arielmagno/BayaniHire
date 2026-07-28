import { Mic, MicOff } from 'lucide-react';
import React, { useCallback, useState } from 'react';
import { cn } from '../../lib/utils';

/** Minimal ctor typing — full `SpeechRecognition` types not in project TS libs. */
type SpeechRecognitionCtor = new () => {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((ev: Event) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start(): void;
};

function transcriptFromSpeechResultEvent(event: Event): string {
  const ev = event as unknown as {
    results: Array<{ 0?: { transcript?: string }; length?: number }>;
  };
  const text = ev.results[0]?.[0]?.transcript?.trim() ?? '';
  return text;
}

interface MicDictationButtonProps {
  onTranscript: (text: string) => void;
  className?: string;
  label?: string;
  disabled?: boolean;
}

export const MicDictationButton: React.FC<MicDictationButtonProps> = ({
  onTranscript,
  className,
  label = 'Speak',
  disabled = false,
}) => {
  const [listening, setListening] = useState(false);
  const [unsupported, setUnsupported] = useState(false);

  const start = useCallback(() => {
    void (async () => {
      const { ensureMicrophonePermission } = await import('../../lib/nativePermissions');
      const mic = await ensureMicrophonePermission();
      if (mic === 'denied') {
        setUnsupported(true);
        return;
      }
      if (typeof window === 'undefined') return;
      const W = window as Window &
        typeof globalThis & {
          SpeechRecognition?: SpeechRecognitionCtor;
          webkitSpeechRecognition?: SpeechRecognitionCtor;
        };
      const Ctor = W.SpeechRecognition ?? W.webkitSpeechRecognition;
      if (!Ctor) {
        setUnsupported(true);
        return;
      }
      const rec = new Ctor();
      rec.lang = 'tl-PH';
      rec.interimResults = false;
      rec.continuous = false;
      rec.onresult = (event: Event) => {
        const text = transcriptFromSpeechResultEvent(event);
        if (text) onTranscript(text);
        setListening(false);
      };
      rec.onerror = () => setListening(false);
      rec.onend = () => setListening(false);
      try {
        rec.start();
        setListening(true);
      } catch {
        setListening(false);
      }
    })();
  }, [onTranscript]);

  if (unsupported) {
    return (
      <span
        className={cn('font-body text-xs text-i3', className)}
        title="Speech recognition not supported in this browser"
      >
        No speech-to-text
      </span>
    );
  }

  return (
    <button
      type="button"
      disabled={disabled || listening}
      onClick={start}
      aria-label={label}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-xl border-2 border-d60/40 bg-d5 px-3 py-2.5 font-body font-bold text-d60 min-h-[48px] min-w-[48px] hover:bg-d10 active:scale-[0.97] disabled:opacity-50 transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2',
        listening && 'border-pos text-pos',
        className,
      )}
    >
      {listening ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
      <span className="sr-only">{label}</span>
    </button>
  );
};
