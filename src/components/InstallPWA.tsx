import { Download, X } from 'lucide-react';
import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function InstallPWA() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showInstall, setShowInstall] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setShowInstall(true);
    };

    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;

    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;

    if (outcome === 'accepted') {
      console.log('✅ PWA installed');
    }

    setDeferredPrompt(null);
    setShowInstall(false);
  };

  if (!showInstall) return null;

  return (
    <div className="fixed bottom-20 left-4 right-4 z-50 rounded-[20px] border border-d70 bg-d90 p-4 text-wh shadow-toast font-body">
      <div className="flex items-center justify-between gap-3">
        <div className="flex-1">
          <h3 className="font-brand font-bold text-[17px]">Install HireHero</h3>
          <p className="font-body text-sm text-wh/70">Get faster access and work offline</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowInstall(false)}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl text-wh/70 hover:bg-wh/10 hover:text-wh transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-wh focus:ring-offset-2 focus:ring-offset-d90 active:scale-[0.98]"
            aria-label="Dismiss install prompt"
          >
            <X className="h-5 w-5" />
          </button>
          <button
            onClick={handleInstall}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-a50 px-4 py-2 font-body text-sm font-bold text-wh shadow-apoy hover:bg-a60 transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-wh focus:ring-offset-2 focus:ring-offset-d90 active:scale-[0.98]"
          >
            <Download className="h-4 w-4" />
            Install
          </button>
        </div>
      </div>
    </div>
  );
}
