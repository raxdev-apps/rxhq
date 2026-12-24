/** Energija nekaj pomeni šele, ko je v RXHQ odprt 2× Turbo (Žaga na ravni 10 ali že Novo mesto). Do takrat je ne kažemo.
 *  Bere shranjeno vas, ker isto okno teče tudi v drugih igrah na istem naslovu. */
export function turboOdprt(): boolean {
  try {
    const v = JSON.parse(localStorage.getItem('rxhq_vas_v1') || 'null') as { post?: number[]; mesta?: unknown[] } | null;
    return Boolean(v && ((v.post?.[0] ?? 0) >= 10 || v.mesta?.length));
  } catch { return false; }
}
