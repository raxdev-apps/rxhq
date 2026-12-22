import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary';
import './index.css';
import './theme/themes.css';
import './theme/controls.css';
import { applyUiTheme } from './theme/uiTheme';

applyUiTheme();

if (import.meta.env.VITE_RX_THEME_TEST) {
  try {
    const reset = localStorage.getItem('rxhq_test_reset');
    if (reset !== null) {
      const theme = localStorage.getItem('rxhq_ui_theme_v2');
      localStorage.clear();
      if (theme) localStorage.setItem('rxhq_ui_theme_v2', theme);
      if (reset === '1') localStorage.setItem('rxhq_test_fresh', '1');
    }
  } catch {
    // brez shrambe
  }
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
