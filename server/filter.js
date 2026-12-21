/* Filter za komentare kupaca: psovke, uvrede, mržnja i linkovi.
   Takav komentar se sačuva u bazi (označen), ali NE ide na email i kupac ne vidi razliku. */

function normalize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/đ/g, 'dj')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')            // č ć š ž → c c s z
    .replace(/[0@4]/g, m => ({ 0: 'o', '@': 'a', 4: 'a' }[m]))
    .replace(/[1!|]/g, 'i').replace(/3/g, 'e').replace(/\$/g, 's').replace(/7/g, 't')
    .replace(/(\p{L})[.\-_*'"`]+(?=\p{L})/gu, '$1')               // j.e.b.e.m → jebem, f*ck → fck
    .replace(/(\p{L})\1{2,}/gu, '$1$1');                          // fuuuuck → fuuck
}

const BAD = [
  /jeb/, /\bpi+c+k(a|e|i|u|o|ama|om|et|ica|ice|icu|ici|aro|ar\w*|etin\w*)\b/, /\bkurc\w*/, /\bkurac\w*/, /\bkurv\w*/, /\bkurb\w*/, /\bgovn\w*/,
  /sran\w*/, /\bsrat\w*/, /\busra\w*/, /\bposra\w*/, /\bdrolj\w*/, /\bpeder\w*/, /\bsupak\w*/, /\bsupci\w*/,
  /\bdebil\w*/, /\bkreten\w*/, /\bidiot\w*/, /\bglupan\w*/, /\bkoz?a?\s*ti\s*mater/, /\bmamu\s+ti\b/, /\bmater\s+ti\b/,
  /\bpusi\s+ga\b/, /\bmrs\b/, /\bsis(e|a|ice|ama)\b/, /\bbalij\w*/, /\bcetnik\w*/, /\bcetnic\w*/, /\bustas\w*/,
  /\bcigan\w*/, /\bsiptar\w*/, /\bkuc(k|ki)\w*/,
  /f+u+c*k/, /\bfck\w*/, /\bshit\w*/, /\bbitch\w*/, /\bcunt\w*/, /\bdick\w*/, /\bass+hole/, /\bwhore/, /\bslut/, /\bnigg\w*/, /\bfagg?\w*/
];
const LINK = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|ru|xyz|info|top|link|ba|hr|rs)\b|t\.me\/|bit\.ly)/i;

/** Vraća razlog ako komentar ne smije ići dalje, inače null. */
function rejectReason(...parts) {
  const raw = parts.join(' \n ');
  const t = normalize(raw);
  if (LINK.test(raw)) return 'link';
  for (const re of BAD) if (re.test(t)) return 'psovka';
  return null;
}

module.exports = { rejectReason, normalize };
