// Durum değişiminden ses işaretleri çıkarır (saf; Node'da test edilir). 2B ve 3B görünümde aynı sesler çalar.
// Dönen dizi: 'card' (kart atıldı), 'sweep' (biten tur toplandı), 'turn' (sıra sende), 'deal' (yeni el dağıtıldı).

export function soundCues(prev, next) {
  const cues = [];
  const pv = prev?.view, nv = next?.view;
  if (!nv) return cues;
  const pPlays = pv?.trick?.plays?.length ?? 0;
  const nPlays = nv.trick?.plays?.length ?? 0;
  const sameHand = pv && pv.handNo === nv.handNo;

  if (pv && !sameHand) cues.push('deal');
  else if (!pv && nv.handNo !== undefined && nPlays === 0) cues.push('deal');

  // yeni kart: aynı elde masadaki kart sayısı arttı ya da tur bitip biten tur gösterime alındı (dördüncü kart)
  if (sameHand && nPlays > pPlays) cues.push('card');
  else if (sameHand && next.shownTrick && next.shownTrick !== prev.shownTrick) cues.push('card');

  // biten tur masadan toplanıyor
  if (prev?.shownTrick && !next.shownTrick) cues.push('sweep');

  const myTurn = (v) => !!v && v.turn === v.seat && (v.phase === 'PLAYING' || v.phase === 'CONTRACT_SELECT');
  if (myTurn(nv) && !myTurn(pv)) cues.push('turn');
  return cues;
}
