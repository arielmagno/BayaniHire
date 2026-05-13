import { createRoot } from 'react-dom/client';

import 'leaflet/dist/leaflet.css';
import App from './App.tsx';
import { ToastProvider } from './components/ui';
import { TranslationProvider } from './context/TranslationContext';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <TranslationProvider>
    <ToastProvider>
      <App />
    </ToastProvider>
  </TranslationProvider>,
);
