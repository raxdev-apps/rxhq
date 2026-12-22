import React from 'react';
import { setUiTheme, UI_THEMES, useUiTheme } from '../theme/uiTheme';
import type { Lang } from '../types/bothq';

const isFresh = () => {
  try {
    return localStorage.getItem('rxhq_test_fresh') === '1';
  } catch {
    return false;
  }
};

/** Ponastavi testno igro; brisanje se izvede v main.tsx, da ga samodejno shranjevanje ne prepiše. */
function restartTest(fresh: boolean) {
  try {
    localStorage.setItem('rxhq_test_reset', fresh ? '1' : '0');
  } catch {
    return;
  }
  window.location.reload();
}

/** Samo za testni artifact: preklop tem je dosegljiv tudi, ko je okno odprto. */
export const ThemeTestStrip: React.FC<{ lang: Lang }> = ({ lang }) => {
  const active = useUiTheme();
  const idx = UI_THEMES.findIndex((t) => t.id === active);
  const sl = lang === 'sl';
  const fresh = isFresh();
  const next = UI_THEMES[(idx + 1) % UI_THEMES.length];
  const name = (t: (typeof UI_THEMES)[number]) => (lang === 'sl' ? t.sl : t.en);
  return (
    <div className="rx-test-strip" role="group" aria-label={lang === 'sl' ? 'Test tem' : 'Theme test'}>
      {UI_THEMES.map((t) => (
        <button key={t.id} type="button" className="rx-test-all" aria-pressed={t.id === active} onClick={() => setUiTheme(t.id)}>
          <span className="rx-swatch" style={{ background: t.swatch[0] }}>
            <i style={{ background: t.swatch[1] }} />
            <i style={{ background: t.swatch[2] }} />
          </span>
          {name(t)}
        </button>
      ))}
      <button type="button" onClick={() => restartTest(!fresh)}>
        {fresh ? (sl ? 'Napreden igralec' : 'Advanced player') : sl ? 'Nov igralec' : 'New player'}
      </button>
      <button type="button" className="rx-test-one" onClick={() => setUiTheme(next.id)}>
        <span className="rx-swatch" style={{ background: UI_THEMES[idx].swatch[0] }}>
          <i style={{ background: UI_THEMES[idx].swatch[1] }} />
          <i style={{ background: UI_THEMES[idx].swatch[2] }} />
        </span>
        {name(UI_THEMES[idx])}
      </button>
    </div>
  );
};
