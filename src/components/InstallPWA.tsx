import { useState, useEffect } from 'react';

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
    <div className="fixed bottom-20 left-4 right-4 bg-teal-500 text-white p-4 rounded-lg shadow-2xl z-50">
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <h3 className="font-bold text-lg">Install BayaniHire</h3>
          <p className="text-sm opacity-90">Get faster access & work offline</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowInstall(false)}
            className="px-3 py-2 text-sm rounded hover:bg-white/10 transition"
          >
            Later
          </button>
          <button
            onClick={handleInstall}
            className="bg-white text-teal-500 px-4 py-2 rounded font-bold hover:bg-gray-100 transition"
          >
            Install
          </button>
        </div>
      </div>
    </div>
  );
}
