import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary';
import './index.css';
import './theme/themes.css';
import './theme/controls.css';
import { applyUiTheme } from './theme/uiTheme';
import { QUESTS_STORAGE_KEY as QUESTS_KEY } from './data/questsAndAchievements';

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

// Skupna prijava in shranjevanje napredka v Google račun (assets/rx-cloud/rx-cloud.js).
const KLJUCI = ['rxhq_igra_v1', 'rxhq_vas_v1', 'raxdev_bothq_daily_meeting_day', 'rxhq_predlogi_v1', 'rxhq_predlogi_dan', 'rxhq_nagrade_v1', 'rxhq_vip_drone_next_v1', QUESTS_KEY];
const cloud = (window as { RXCloud?: { init: (o: object) => unknown } }).RXCloud;
try {
  cloud?.init({
    app: 'rxhq',
    keys: KLJUCI,
    slot: '[data-rx-slot]',
    compact: true,
    every: 45,
    isEmpty: (k: Record<string, string>) => {
      const v = JSON.parse(k.rxhq_vas_v1 || 'null');
      return !v || ((v.pis?.[0] ?? 1) <= 1 && !v.mesta?.length); // Novo mesto ni prazen napredek
    },
    describe: (k: Record<string, string>) => {
      const v = JSON.parse(k.rxhq_vas_v1 || 'null');
      const en = document.documentElement.lang === 'en';
      return v ? `${v.mesta?.length ? `${en ? 'City' : 'Mesto'} ${v.mesta.length + 1}, ` : ''}${en ? 'Mint level' : 'Kovnica raven'} ${v.kov}, ${en ? 'robots' : 'robotki'} ${v.pis.filter(Boolean).length}/6` : '';
    },
  });
} catch {
  // igra dela naprej brez oblaka
}

if (import.meta.env.VITE_RX_THEME_TEST) (await import('./vas/Preizkus')).pripravi();

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
