/**
 * Live camera QR scanner. Opens the device camera and decodes QR codes using
 * the native BarcodeDetector when available, falling back to jsQR (universal).
 * Calls onDetect once with the decoded string, then stops the stream.
 */
import { Loader2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface QrCameraScannerProps {
  open: boolean;
  onClose: () => void;
  onDetect: (value: string) => void;
  title?: string;
  hint?: string;
}

export const QrCameraScanner: React.FC<QrCameraScannerProps> = ({
  open,
  onClose,
  onDetect,
  title = 'Scan QR code',
  hint = 'Point the camera at the QR code',
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const detectedRef = useRef(false);
  const [starting, setStarting] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    detectedRef.current = false;
    setStarting(true);
    setError(null);

    let cancelled = false;
    const canvas = document.createElement('canvas');

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setStarting(false);
        setError('Camera not available on this device. Use the PIN instead.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play().catch(() => undefined);
        }
        setStarting(false);

        let detector: { detect: (v: HTMLVideoElement) => Promise<{ rawValue: string }[]> } | null =
          null;
        const BD = (window as unknown as { BarcodeDetector?: new (o: unknown) => typeof detector })
          .BarcodeDetector;
        if (BD) {
          try {
            detector = new BD({ formats: ['qr_code'] }) as unknown as typeof detector;
          } catch {
            detector = null;
          }
        }
        const jsQR = detector ? null : (await import('jsqr')).default;

        const tick = async () => {
          if (cancelled || detectedRef.current) return;
          const video = videoRef.current;
          if (video && video.readyState >= 2) {
            let value: string | null = null;
            try {
              if (detector) {
                const codes = await detector.detect(video);
                if (codes?.length) value = codes[0].rawValue;
              } else if (jsQR) {
                const w = video.videoWidth;
                const h = video.videoHeight;
                if (w && h) {
                  canvas.width = w;
                  canvas.height = h;
                  const ctx = canvas.getContext('2d', { willReadFrequently: true });
                  if (ctx) {
                    ctx.drawImage(video, 0, 0, w, h);
                    const img = ctx.getImageData(0, 0, w, h);
                    const res = jsQR(img.data, w, h, { inversionAttempts: 'dontInvert' });
                    if (res?.data) value = res.data;
                  }
                }
              }
            } catch {
              /* ignore per-frame errors */
            }
            if (value && !detectedRef.current) {
              detectedRef.current = true;
              onDetect(value);
              return;
            }
          }
          rafRef.current = requestAnimationFrame(() => void tick());
        };
        rafRef.current = requestAnimationFrame(() => void tick());
      } catch {
        if (!cancelled) {
          setStarting(false);
          setError('Could not open the camera. Allow camera access, or use the PIN instead.');
        }
      }
    }
    void start();

    return () => {
      cancelled = true;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, [open, onDetect]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[1200] flex flex-col bg-i0">
      <video
        ref={videoRef}
        playsInline
        muted
        className="absolute inset-0 h-full w-full object-cover"
      />
      {/* Dim + focus frame */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-3xl border-4 border-wh/90"
        style={{ boxShadow: '0 0 0 9999px rgba(0,0,0,0.5)' }}
      />

      <div className="relative flex items-center justify-between gap-3 px-5 pt-safe">
        <p className="font-brand text-lg font-bold text-wh">{title}</p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close scanner"
          className="flex h-11 w-11 items-center justify-center rounded-full bg-wh/15 text-wh backdrop-blur-sm active:scale-95"
        >
          <X className="h-5 w-5" aria-hidden />
        </button>
      </div>

      <div className="relative mt-auto px-6 pb-[max(2rem,env(safe-area-inset-bottom))] text-center">
        {error ? (
          <p className="mx-auto max-w-sm rounded-xl bg-neg/90 px-4 py-3 text-sm font-semibold text-wh">
            {error}
          </p>
        ) : starting ? (
          <p className="inline-flex items-center gap-2 rounded-full bg-i0/50 px-4 py-2 text-sm font-semibold text-wh">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Opening camera…
          </p>
        ) : (
          <p className="mx-auto max-w-sm rounded-full bg-i0/45 px-4 py-2 text-sm font-medium text-wh/90">
            {hint}
          </p>
        )}
      </div>
    </div>
  );
};

export default QrCameraScanner;
