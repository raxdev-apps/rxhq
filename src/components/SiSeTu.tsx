import React, { useEffect, useState } from 'react';
import { SI_TU_EVENT, semTu } from '../services/activity';
import type { Lang } from '../types/bothq';

/** Vprašanje po dveh urah igranja. Vsakič je drugje, igre ne ustavi in je ne zakrije. */
export const SiSeTu: React.FC<{ lang: Lang }> = ({ lang }) => {
  const sl = lang === 'sl', [m, setM] = useState<{ x: number; y: number } | null>(null);
  useEffect(() => {
    const f = (e: Event) => {
      if (e.type === 'resize') { setM(null); return; }
      setM((p) => p ?? { x: 10 + Math.random() * Math.max(0, window.innerWidth - 230), y: 120 + Math.random() * Math.max(0, window.innerHeight - 430) });
    };
    window.addEventListener(SI_TU_EVENT, f); window.addEventListener('resize', f);
    return () => { window.removeEventListener(SI_TU_EVENT, f); window.removeEventListener('resize', f); };
  }, []);
  if (!m) return null;
  return <div className="v-situ" role="status" style={{ left: m.x, top: m.y }}>
    <b>{sl ? 'Si še tu?' : 'Still there?'}</b>
    <p>{sl ? 'Potrdi, da se ti minute igranja štejejo naprej.' : 'Confirm so your play minutes keep counting.'}</p>
    <button type="button" onClick={(e) => { if (!e.isTrusted) return; semTu(); setM(null); }}>{sl ? 'Tukaj sem' : 'I’m here'}</button>
  </div>;
};
