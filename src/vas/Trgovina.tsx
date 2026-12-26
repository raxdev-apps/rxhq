/* Trgovina: isti izdelki kot v RX Portalu, razvrščeni v štiri police. Diamante porabi šele drugi dotik. */
import React, { useState } from 'react';
import { RAXDEV_SHOP_ITEMS, getShopItemDesc, getShopItemName, type ShopItem } from '../data/evolutionAndShop';
import type { RaxdevBridgeState } from '../services/raxdevBridge';
import type { Lang } from '../types/bothq';
import * as G from './pravila';
import { Ikona } from './Ikone';
import { N, Zav } from './okna';
import { danesKupljeno } from '../services/serverShop';
import p1 from '../assets/paketi/p1.webp';
import p5 from '../assets/paketi/p5.webp';
import p20 from '../assets/paketi/p20.webp';

const PAKET: Record<number, string> = { 1: p1, 5: p5, 20: p20 };

export interface TrgovinaProps {
  lang: Lang; rx: number; gems: number; most: RaxdevBridgeState; pospesek: number;
  kupi: (x: ShopItem) => void;
}
/** V novi igri nimata več okna, ki bi ju uporabljalo: navodila Arhitekta in dodatne shrambe. Zato se ne prodajajo. */
const VRSTA: Record<string, string> = { paketi: 'paketi', boosters: 'boosters', practical: 'vas', themes: 'videz', skins: 'videz', badges: 'badges' };
const SLIKE = import.meta.glob('../assets/okraski/*.webp', { eager: true, import: 'default' }) as Record<string, string>;
const OKVIR: Record<string, string> = { oled_black: '#d9a441', emerald_matrix: '#35d07f', cyber_cobalt: '#3d9bf5' };
const IK: Record<string, string> = { themes: 'cop', skins: 'rob', badges: 'znac', practical: 'zarn', boosters: 'gor' };

export const Trgovina: React.FC<TrgovinaProps> = ({ lang, rx, gems, most, pospesek, kupi }) => {
  const L = (a: string, b: string) => (lang === 'sl' ? a : b), st = (n: number) => G.st(n, lang);
  const [zav, setZav] = useState('boosters'), [potrdi, setPotrdi] = useState('');
  const l = RAXDEV_SHOP_ITEMS.filter((x) => VRSTA[x.category] === zav);
  const vrsta = (x: ShopItem) => {
    const ima = !x.consumable && (x.price === 0 || most.ownedShopItems.includes(x.id));
    const nosi = (x.themeId && most.activePortalTheme === x.themeId) || (x.skinId && most.equippedRxdev1Skin === x.skinId) || (x.badgeId && most.equippedBadge === x.badgeId);
    const dia = x.currency !== 'rx', dovolj = (dia ? gems : rx) >= x.price, ce = <><Ikona k={dia ? 'dia' : 'rx'} c={dovolj ? (dia ? '#0b4b66' : '#0b5b31') : 'currentColor'} />{st(x.price)}</>;
    const polno = Boolean(x.naDan && danesKupljeno(x.id) >= x.naDan);
    return <article className={`t-iz${x.category === 'practical' ? ' okr' : ''}${x.mrx ? ' pak' : ''}`} key={x.id}>{x.mrx ? <img src={PAKET[x.price]} alt="" /> : x.category === 'practical' ? <img src={SLIKE[`../assets/okraski/${x.id}.webp`]} alt="" /> : <i className={x.themeId ? 'okv' : ''} style={{ '--c': x.themeId ? OKVIR[x.themeId] ?? 'var(--tir)' : x.previewColor } as React.CSSProperties}><N k={x.boosterEffect === 'full_energy' ? 'str' : x.boosterEffect ? 'ura' : IK[x.category]} s={27} /></i>}<span><b>{getShopItemName(x, lang)}</b><small>{getShopItemDesc(x, lang)}</small>{x.naDan && <small className="t-dan">{polno ? L('Jutri spet na voljo', 'Available again tomorrow') : L(`danes še ${x.naDan - danesKupljeno(x.id)} od ${x.naDan}`, `${x.naDan - danesKupljeno(x.id)} of ${x.naDan} left today`)}</small>}</span>
      {ima ? (x.themeId || x.skinId || x.badgeId ? <button type="button" className={nosi ? 'je' : 'ima'} aria-pressed={Boolean(nosi)} onClick={() => kupi(x)}>{nosi ? L('V rabi', 'In use') : L('Uporabi', 'Use')}</button> : <em><N k="kl" s={17} w={3} />{L('Tvoje', 'Yours')}</em>)
        : potrdi === x.id ? <button type="button" className="pot" onClick={() => { setPotrdi(''); kupi(x); }}>{L('Potrdi', 'Confirm')}</button>
          : <button type="button" className={dia ? 'dia' : 'rx'} disabled={!dovolj || polno} aria-label={`${L('Kupi', 'Buy')} ${getShopItemName(x, lang)}, ${st(x.price)} ${dia ? L('diamantov', 'diamonds') : 'RX'}`} onClick={() => (dia ? setPotrdi(x.id) : kupi(x))}>{ce}</button>}</article>;
  };
  return <>
    <Zav ime={L('Trgovina', 'Shop')} k={zav} f={(k) => { setZav(k); setPotrdi(''); }} l={[['boosters', L('Pospeški', 'Boosts')], ['paketi', 'mRX'], ['vas', L('Vas', 'Village')], ['videz', L('Videz', 'Looks')], ['badges', L('Značke', 'Badges')]]} />
    {zav === 'boosters' ? <>
      <h3>{L('Za vedno', 'Forever')}</h3>{l.filter((x) => !x.consumable).map(vrsta)}
      <h3>{L('Za danes', 'For today')}{pospesek > 0 && <em>{L('teče še', 'on for')} {G.cas(pospesek, lang)}</em>}</h3>{l.filter((x) => x.consumable).map(vrsta)}</> : zav === 'videz' ? <>
      <h3>{L('Okvir vmesnika', 'Interface frame')}</h3>{l.filter((x) => x.themeId).map(vrsta)}
      <h3>{L('Videz Mojstra', 'Craftsman’s look')}</h3>{l.filter((x) => x.skinId).map(vrsta)}</> : l.map(vrsta)}
    <p className="v-m sr">{zav === 'paketi' ? L('mRX dobiš takoj in ga porabiš za nadgradnje v RXHQ.', 'You get the mRX right away and use it for upgrades in RXHQ.') : L('Trajni nakupi se shranijo v tvoj Google račun.', 'Permanent purchases are saved to your Google account.')}</p>
  </>;
};
