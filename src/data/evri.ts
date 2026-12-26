/** Diamanti za evre. EDINO mesto s cenami v evrih; igre poznajo samo diamante.
 *  Zaenkrat brez spletnega plačila: igralec pošlje naročilo po e-pošti, plačilo se uredi po dogovoru. */
export const EVRI = true;
export const NAROCILA = 'janez.rakovec28@gmail.com';
export interface EvroPaket { dia: number; centi: number }
export const EVRO_PAKETI: EvroPaket[] = [{ dia: 17, centi: 200 }, { dia: 45, centi: 500 }, { dia: 100, centi: 1000 }, { dia: 220, centi: 2000 }];
export const evro = (centi: number, lang: 'sl' | 'en') => new Intl.NumberFormat(lang === 'sl' ? 'sl-SI' : 'en-IE', { style: 'currency', currency: 'EUR' }).format(centi / 100);
/** Pripravljeno sporočilo. Google naslov je v njem zato, da se diamanti pripišejo pravemu računu. */
export const narocilo = (p: EvroPaket, racun: string | null, lang: 'sl' | 'en') => {
  const sl = lang === 'sl', cena = evro(p.centi, lang);
  const zadeva = sl ? `Naročilo: ${p.dia} diamantov (${cena})` : `Order: ${p.dia} diamonds (${cena})`;
  const besedilo = (sl
    ? ['Pozdravljeni,', '', `naročam ${p.dia} diamantov za ${cena}.`, `Moj Google račun v igri: ${racun ?? '(vpiši svoj Gmail)'}`, '', 'Prosim za navodila za plačilo.', '', 'Hvala']
    : ['Hello,', '', `I would like to order ${p.dia} diamonds for ${cena}.`, `My Google account in the game: ${racun ?? '(enter your Gmail)'}`, '', 'Please send me payment instructions.', '', 'Thank you']).join('\r\n');
  return { zadeva, besedilo, url: `mailto:${NAROCILA}?subject=${encodeURIComponent(zadeva)}&body=${encodeURIComponent(besedilo)}` };
};
