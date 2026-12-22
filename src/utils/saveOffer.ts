/** Ponudba prijave gostu (portal: assets/rx-cloud/rx-offer.js). Besedila in pogostost se urejajo samo tam. */
const URL = 'https://raxdev-apps.github.io/assets/rx-cloud/rx-offer.js';
interface Offer { show: (o: { lang: 'sl' | 'en'; reason: 'gem' | 'time'; signIn: () => void }) => boolean }

export function offerSignIn(lang: 'sl' | 'en', signIn: () => void): void {
  const w = window as Window & { RXOffer?: Offer };
  const show = () => w.RXOffer?.show({ lang, reason: 'gem', signIn });
  if (w.RXOffer) {
    show();
    return;
  }
  const s = document.createElement('script');
  s.src = URL;
  s.onload = show;
  document.head.appendChild(s);
}
