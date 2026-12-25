import React from 'react';
import { formatDuration } from '../data/agents';
import { ROBOT_STILLS } from '../three/robotStills';
import { Ikona } from '../vas/Ikone';
import { Gumb, Sredina } from '../vas/okna';
import * as G from '../vas/pravila';
import type { Lang } from '../types/bothq';

interface WelcomeBackModalProps { lang: Lang; awaySeconds: number; vaultRx: number; vaultLp: number; material?: string; onClaimStandard: () => void; onClose: () => void }

/** Ob vrnitvi: koliko so robotki naredili, medtem ko igralca ni bilo. */
export const WelcomeBackModal: React.FC<WelcomeBackModalProps> = ({ lang, awaySeconds, vaultRx, vaultLp, material, onClaimStandard, onClose }) => {
  const L = (a: string, b: string) => (lang === 'sl' ? a : b);
  return <Sredina n={L('Dobrodošel nazaj!', 'Welcome back!')} p={L(`robotki so delali ${formatDuration(awaySeconds)}`, `the robots worked for ${formatDuration(awaySeconds)}`)} img={ROBOT_STILLS.scout} zapri={onClose} zapriIme={L('Zapri', 'Close')}>
    <div className="d-vr"><Ikona k="mrx" c="var(--kov)" /><span><b>+{G.st(vaultRx, lang)}</b><small>{L('v sefu Kovnice', 'in the Mint vault')}{vaultLp >= 1 && `, +${G.st(vaultLp, lang)} RXP`}</small></span><em>mRX</em></div>
    {material && <p>{L('Mali robotki so naredili: ', 'Your mini robots made: ')}{material}</p>}
    <Gumb zlat ime={L('Poberi', 'Collect')} cena={<><Ikona k="mrx" c="#5a3c00" />{G.st(vaultRx, lang)}</>} f={onClaimStandard} />
  </Sredina>;
};
