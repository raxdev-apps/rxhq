/**
 * RXDEV1 spomin v klepetu (Pocket OS v RXHQ): ukazi "zapomni si ...", "pozabi: ...", "kaj veš o meni".
 * Ista logika kot v robotku na RX Portalu. Shranjuje se samo, če je uporabnik prijavljen z Google.
 */
import { rxMemory } from './memory';

type Lang = 'sl' | 'en';

/** Vrne odgovor spomina ali null, če sporočilo ni ukaz za spomin. */
export async function memoryChatReply(text: string, lang: Lang): Promise<string | null> {
  const noteMatch = text.match(/^\s*(?:prosim,?\s*)?(?:zapomni si|zapomni|remember(?: that)?)\s*[:,-]?\s*(.+)$/i);
  const unnoteMatch = text.match(/^\s*(?:pozabi|forget)\s*[:,-]\s*(.+)$/i);
  const wantsForget = /pozabi me|izbri[sš]i (moj )?spomin|forget me|delete my memory/i.test(text);
  const wantsRecall = /remember me|se me spomni|me pozna[sš]|kaj ve[sš] o meni|kdo sem|do you remember me|what do you know about me|who am i|kaj si si zapomnil|moji zapiski|what did you remember|my notes/i.test(text);
  const recallLike = /^\s*(remember me|zapomni si me|do you remember)\b/i.test(text);
  const sl = lang === 'sl';

  if (noteMatch && !recallLike && noteMatch[1].trim().length > 1) {
    const note = noteMatch[1].trim().replace(/^(da|that)\s+/i, '');
    const ok = rxMemory.addNote(note);
    if (ok) {
      const hint = note.split(' ').slice(0, 2).join(' ');
      return sl
        ? `Zapomnil sem si: "${note}". To bom vedel v vseh igrah in aplikacijah RX Portala. Za izbris napiši "pozabi: ${hint}".`
        : `Got it, I will remember: "${note}". I will know this in every RX Portal game and app. To remove it, write "forget: ${hint}".`;
    }
    return sl
      ? 'Da si te lahko zapomnim za naprej, se najprej prijavi z Google v RX Portal (gumb Prijava). Potem mi ponovi, kaj naj si zapomnim.'
      : 'To remember things about you, please sign in with Google to the RX Portal first (Sign in button). Then tell me again what to remember.';
  }
  if (unnoteMatch && !/^\s*(pozabi|forget)\s+me\b/i.test(text)) {
    const n = rxMemory.removeNote(unnoteMatch[1]);
    const what = unnoteMatch[1].trim();
    return n
      ? (sl ? `Pozabil sem ${n === 1 ? 'zapisek' : n + ' zapiske'} o "${what}".` : `I forgot ${n === 1 ? 'the note' : n + ' notes'} about "${what}".`)
      : (sl ? `O "${what}" nimam nobenega zapiska.` : `I have no note about "${what}".`);
  }
  if (wantsForget) {
    await rxMemory.forget();
    return sl ? 'Končano, vse o tebi sem pozabil. Začniva na novo!' : 'Done, I forgot everything about you. Let us start fresh!';
  }
  if (wantsRecall) {
    const m = rxMemory.get();
    const tops = rxMemory.topTopics(3);
    const notes = rxMemory.notes();
    const nm = m.name ? (sl ? `Ti si ${m.name}. ` : `You are ${m.name}. `) : '';
    const notesTxt = notes.length
      ? (sl ? ` Zapomnil sem si: ${notes.map((n) => '"' + n + '"').join(', ')}.` : ` I remember: ${notes.map((n) => '"' + n + '"').join(', ')}.`)
      : '';
    const hint = rxMemory.isSignedIn()
      ? (sl ? ' Novo stvar mi naroči z "zapomni si ...".' : ' Tell me something new with "remember ...".')
      : (sl ? ' Če se prijaviš z Google v RX Portal, si lahko zapomnim tudi tisto, kar mi izrecno naročiš.' : ' Sign in with Google to the RX Portal and I can also remember what you tell me.');
    if (rxMemory.isReturning() || notes.length) {
      return sl
        ? `${nm}To je najin ${m.visits}. obisk, obiskal si ${rxMemory.appsCount()} aplikacij RX Portala${tops.length ? ', največ te zanima: ' + tops.join(', ') : ''}.${notesTxt}${hint}`
        : `${nm}This is our visit number ${m.visits}, you have seen ${rxMemory.appsCount()} RX Portal apps${tops.length ? ', mostly into: ' + tops.join(', ') : ''}.${notesTxt}${hint}`;
    }
    return (sl ? 'Še se spoznavava. Povej, kaj te zanima.' : 'We are just getting to know each other. Tell me what you like.') + hint;
  }
  return null;
}
