import React from 'react';
import { soundEngine } from '../services/sound';
import { setUiTheme, UI_THEMES, useUiTheme } from '../theme/uiTheme';
import type { Lang } from '../types/bothq';

/** Izbira videza oken: vrstica z vzorci tem. */
export const ThemePicker: React.FC<{ lang: Lang; className?: string }> = ({ lang, className = '' }) => {
  const active = useUiTheme();
  return (
    <div className={`rx-theme-picker ${className}`} role="group" aria-label={lang === 'sl' ? 'Videz oken' : 'Window theme'}>
      {UI_THEMES.map((th) => (
        <button
          key={th.id}
          type="button"
          aria-pressed={active === th.id}
          onClick={() => {
            soundEngine.playTap();
            setUiTheme(th.id);
          }}
        >
          <span aria-hidden="true" className="rx-swatch" style={{ background: th.swatch[0] }}>
            <i style={{ background: th.swatch[1] }} />
            <i style={{ background: th.swatch[2] }} />
          </span>
          {lang === 'sl' ? th.sl : th.en}
        </button>
      ))}
    </div>
  );
};
