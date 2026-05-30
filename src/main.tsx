import { createRoot } from 'react-dom/client';

import 'leaflet/dist/leaflet.css';
import './index.css';

import { ToastProvider } from './components/ui';
import { TranslationProvider } from './context/TranslationContext';
import { firebaseBootstrap } from './lib/firebase';

void firebaseBootstrap.then(async () => {
  const { default: App } = await import('./App.tsx');
  createRoot(document.getElementById('root')!).render(
    <TranslationProvider>
      <ToastProvider>
        <App />
      </ToastProvider>
    </TranslationProvider>,
  );
});
