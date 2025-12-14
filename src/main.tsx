import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';
import { applyTheme, getGlobalSettings } from './stores/settings';

// Apply theme on initial load
const settings = getGlobalSettings();
applyTheme(settings.theme);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
