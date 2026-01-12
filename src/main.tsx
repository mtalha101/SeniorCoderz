import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Hide loading screen once React loads
const hideLoadingScreen = () => {
  const loadingScreen = document.getElementById('loading-screen');
  if (loadingScreen) {
    loadingScreen.classList.add('loading-screen-hidden');
    setTimeout(() => {
      loadingScreen.remove();
    }, 500);
  }
};

// Hide loading screen after a short delay to ensure smooth transition
setTimeout(hideLoadingScreen, 100);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
