import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Register service worker for offline cache & installable iPhone PWA
registerSW({
  immediate: true,
  onOfflineReady() {
    console.info('PUCHITO OS listo para uso sin conexión.');
  },
});

createRoot(document.getElementById('root')!).render(<App />);
