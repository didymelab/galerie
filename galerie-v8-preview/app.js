/* La visite : une seule marche filmée dans la galerie (images calculées), pilotée par le défilement.
   Tous les écrans : la salle des maquettes (cadres et îlot à toucher), un regard vers la salle de Max, retour, puis 01, 02 et 03 dans l'ordre. Les films ne quittent jamais leur cadre. */
{
/* ---------- À REMPLIR AVANT LA MISE EN LIGNE ---------- */
const CONTACT = { mail: '', whatsapp: '' };          // whatsapp : format international sans le +, ex. 33612345678

gsap.registerPlugin(ScrollTrigger); gsap.config({ force3D: true });
ScrollTrigger.config({ ignoreMobileResize: true });
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mix = (a, b, t) => a + (b - a) * t, borne = (v, a, b) => Math.min(b, Math.max(a, v));

const salle = $('#salle'), toile = $('#film'), OBJETS = { ordi: [[3.4, -.6, .37, 5.7, -.08, .46], [22.84, 6.65, 0, 27.16, 7.37, .87]], tel: [[-.6, 1.2, .37, 1.7, 1.72, .46], [90, 90, 0, 91, 91, 1]] }, decor = window.DECOR(toile, OBJETS.ordi), pinceau = decor ? null : toile.getContext('2d', { alpha: false });
const nuitEl = $('.nuit'), nuitDedans = $('.nuit > div'), nuitImg = $('.nuit img'), rai = $('.faisceau'), tarifs = $('#tarifs'), barre = $('.barre'), salon = $('#salon'), liens = [...$$('.barre a')], offres = [...$$('.offre')], rangee = $('.rangee'), bascule = [...$$('.bascule button')], salleM = $('#maquettes'), bordsM = [...$$('#maquettes .bord')], murM = $('#maquettes .mur'), etudes = [...$$('.etude')], plaques = [...$$('.plaque')], ilot = $('.ilot'), choix = $('.choix'), fiches = [...$$('.fiche')], detail = $('#detail'), bordsTarifs = [...$$('#tarifs .bord')], murTarifs = $('#tarifs .mur');
const oeuvres = [$('#oeuvres'), $('#oeuvre2')].map((el, k) => ({ k, el, bords: [...el.querySelectorAll('.bord')], cadre: el.querySelector('.cadre'), mur: el.querySelector('.mur'), video: el.querySelector('video'), cartel: el.querySelector('.cartel'), papier: el.querySelector('.papier'), voiles: [...el.querySelectorAll('.voile')] }));

/* ce que le défilement anime */
const etat = { reveil: 0, sas: 0, zoom: 0, foc: 0, choix: 0, image: 0, oeil: 0, nuit: 0, pierre: 0, film0: 0, cartel0: 0, film1: 0, cartel1: 0, survol0: 0, survol1: 0, mur: 0 }, NEUF = { ...etat };
let C, W, H, iw, ih, ox, oy, F, tel, images = [], derniere = '', avant = 0, L = 0, Lmax = 0, Lfin = 0, leves = [0, 0], arrets = [0, 0], S = 0, loin = true, etroit = false, D, vises = 0, ouverte = -1, umax = [1, 1, 1, 1], Lzoom = [0, 0, 0, 0], Szoom = [0, 0, 0, 0], vues = { depart: 0, salle: 0, vitrine: 0, mesure: 0 }, tl, enSalle = true;

/* ---------- images de la marche : quelques-unes d'abord, puis toutes les autres ---------- */
function charger(dossier, marche) {                  // après la marche viennent les images de l'appel d'œil ; elles servent tôt, donc elles passent devant
  const s0 = marche + C.oeil.length, pal = C.palier, total = s0 + C.sas.length + C.vers.reduce((n, v) => n + v.length - 1, 0), lot = images = Array.from({ length: total }, () => null), ordre = [s0, s0 + pal, s0 + C.sas.length - 1, 0], vu = new Set(ordre), plus = (a, b, pas) => { for (let i = a; i < b; i += pas) if (!vu.has(i)) { vu.add(i); ordre.push(i); } };
  plus(s0, s0 + C.sas.length, 4); plus(s0 + C.sas.length, total, 2); plus(marche, s0, 2); plus(s0, total, 1); plus(marche, s0, 1);
  nMarche = marche;
  for (const pas of [marche, 16, 8, 4, 2, 1]) for (let i = 0; i < marche; i += pas) if (!vu.has(i)) { vu.add(i); ordre.push(i); }
  let n = 0;
  const suivante = () => {
    if (lot !== images || n >= ordre.length) return;
    const i = ordre[n++], im = new Image();
    im.onload = async () => { try { await im.decode(); } catch {} if (lot !== images) return; lot[i] = im; if (i >= marche || Math.abs(i - etat.image / C.pas) < 17) { derniere = ''; dessiner(); } suivante(); };
    im.onerror = suivante;
    if (window.IMAGE) window.IMAGE(dossier, i).then(u => { im.src = u; }, suivante); else im.src = `${dossier}/${String(i).padStart(3, '0')}.webp`;
  };
  for (let k = 0; k < 6; k++) suivante();
}
let nMarche = 0;
const autour = (i, pas, a = 0, b = nMarche - 1) => { while (i >= a && i <= b && !images[i]) i += pas; return i >= a && i <= b ? i : -1; };

/* la salle des maquettes a ses propres images : le trajet d'entrée, et une approche pour chaque cadre et pour l'îlot */
function piste() {
  const s0 = nMarche + C.oeil.length; let cams, u, num;
  if (etat.zoom > 0) { const v = vises; cams = C.vers[v]; const d = s0 + C.sas.length + C.vers.slice(0, v).reduce((n, x) => n + x.length - 1, 0); num = i => i ? d + i - 1 : s0 + C.palier; u = etat.zoom * umax[v]; }
  else if (etat.sas < 1) { cams = C.sas; num = i => s0 + i; u = etat.sas; } else return null;
  const m = cams.length - 1, p = u * m, bas = Math.min(Math.floor(p), m - 1); let i = bas, j = bas + 1;
  while (i > 0 && !images[num(i)]) i--; while (j < m && !images[num(j)]) j++;
  if (!images[num(i)]) i = j; if (!images[num(j)]) j = i;
  return { c: cams[bas].map((v, k) => mix(v, cams[bas + 1][k], p - bas)), ca: cams[i], cb: cams[j], a: num(i), b: num(j), t: j > i ? (p - i) / (j - i) : 0 };
}
/* ---------- perspective ---------- */
const tete = c => [Math.cos(c[3] || 0), Math.sin(c[3] || 0)], fond = (c, x, y) => { const [k, s] = tete(c); return (x - c[0]) * s + (y - c[1]) * k; };      // distance devant l'œil
const ecranX = (c, x, y) => { const [k, s] = tete(c); return ox + iw / 2 + S + ((x - c[0]) * k - (y - c[1]) * s) * F / fond(c, x, y); };
const ecranY = (c, z, y) => H / 2 - L - (z - c[2]) * F / (y - c[1]);
/* tête tournée : pose un élément à plat sur le mur, coin en (X, Z), k mètres par pixel, en vraie perspective */
function coller(el, c, X, Z, k, y) {
  const [cs, sn] = tete(c), dx = X - c[0], dy = y - c[1], d = dx * sn + dy * cs, X0 = ox + iw / 2 + S, Y0 = H / 2 - L, n = v => (v / d).toFixed(9);
  el.style.transformOrigin = '0 0';
  el.style.transform = `matrix3d(${n(k * (sn * X0 + F * cs))},${n(k * sn * Y0)},0,${n(k * sn)},0,${n(k * F)},0,0,0,0,1,0,${n(X0 * d + F * (dx * cs - dy * sn))},${n(Y0 * d - F * (Z - c[2]))},0,1)`;
}
/* où la marche s'arrête devant l'œuvre k (0 : Cécile, 1 : Max). Le cadre, sa lampe et son bas doivent tenir sous le menu : sur un écran très bas, on s'arrête un peu avant */
const HAUT = 3.56, BAS = .36, arret = k => arrets[k], sousMenu = () => barre.offsetTop + barre.offsetHeight + 10;
function placerArrets() {
  W = salle.clientWidth; H = salle.clientHeight; iw = Math.max(W, H * C.ratio); F = C.f * iw;
  arrets = [0, 1].map(k => { const fin = C.n[0] - 1 + k * C.n[1]; const bas = tel ? oeuvres[k].papier.offsetHeight + 16 : 8; let p = fin; while (p > fin - (tel ? 22 : 15) && (HAUT - BAS) * F / (C.ym - C.cam[p][1]) > H - sousMenu() - bas) p--; return p; });
}
/* bords des murs qui passent devant l'œuvre k : [bord gauche visible, bord droit visible] */
function visible(c, k) {
  let g = -1e4, d = 1e5; const pres = C.ym - 4, loin = C.ym;
  const X = (x, y) => fond(c, x, y) > .05 ? ecranX(c, x, y) : null;
  const murs = [[-6.68, 7.88], [8.32, 18.88], [19.32, null], [-20.5, -7.12]][k];
  for (const y of [pres, loin]) {
    const a = murs[0] === null ? null : X(murs[0], y), b = murs[1] === null ? null : X(murs[1], y);
    if (a !== null) g = Math.max(g, a); if (b !== null) d = Math.min(d, b);
  }
  return [g, d];
}
/* un texte écrit pour la vue « ref » reste collé à son mur (à la distance y) quand la caméra bouge : translate3d + scale, rien d'autre */
function poser(el, c, ref, y, l, s = 0) {
  if (c[0] === ref[0] && c[1] === ref[1] && c[2] === ref[2] && l === L && s === S) { el.style.transform = 'none'; return; }      // à l'arrêt : du texte ordinaire, dessiné d'un bloc
  if (c[3]) { const k = (y - ref[1]) / F; return coller(el, c, ref[0] - (W / 2 + s) * k, ref[2] + (H / 2 - l) * k, k, y); }
  const x = (ref[0] - c[0]) * F / (y - c[1]) + S - s, v = (c[2] - ref[2]) * F / (y - c[1]) + l - L;
  el.style.transformOrigin = `${W / 2 + s}px ${H / 2 - l}px`; el.style.transform = `translate3d(${x}px,${v}px,0) scale(${(y - ref[1]) / (y - c[1])})`;
}
/* un mur passe devant : trois calques qui glissent cachent le bord, sans jamais découper à chaque image */
function cacher([a, b, d], g, dr) {
  g = Math.max(0, Math.min(W, g)); const r = Math.max(0, Math.min(W, W - dr));
  a.style.transform = `translate3d(${g}px,0,0)`; b.style.transform = `translate3d(${-g - r}px,0,0)`; d.style.transform = `translate3d(${r}px,0,0)`;
}

/* Fenêtre étroite (demi-écran, tablette) : l'image est plus large que l'écran. On tourne le regard de côté, en pixels, pour qu'un cadre ne soit jamais
   coupé : au départ les deux œuvres si elles tiennent, sinon M&C seule et entière ; dans L'Atelier, une offre puis l'autre, comme un carrousel. */
function cadrer() {
  S = 0; const jeu = (iw - W) / 2, cale = v => borne(v, -jeu, jeu), demi = C.la * .705, marge = Math.min(28, W * .03);
  const bord = (c, k, sens) => ecranX(c, C.cadres[k][0] + sens * demi, C.ym) + sens * marge, d = C.cam[0], fin = C.cam[C.cam.length - 1];
  /* salle des maquettes : le regard se cale sur les cadres quand la fenêtre est plus étroite que l'image */
  const jeuO = Math.max(0, (iw * C.f / C.fo - W) / 2), caleO = v => borne(v, -jeuO, jeuO), centrer = (c, x) => W / 2 >= iw / 2 - 1 ? 0 : caleO(W / 2 - ecranX(c, x, C.ym)), E = C.sas[0], P = C.sas[C.palier], demiP = W / 2 * (C.ym - P[1]) / F;
  vues.entree = tel ? 0 : centrer(E, -15); vues.palier = tel ? 0 : centrer(P, Math.min(-13.1, -18.7 + demiP));
  placerFiches(jeuO);
  const garde = { entree: vues.entree, palier: vues.palier };
  if (tel || jeu <= 0) { vues = { depart: 0, oeil: 0, salle: 0, mur: 0, ...garde }; return; }
  const g0 = bord(d, 0, -1), g1 = bord(d, 1, -1), d1 = bord(d, 1, 1);
  const depart = d1 - g0 <= W ? borne(0, -g0, W - d1) : Math.max(W * .34 - ecranX(d, C.cadres[0][0], C.ym), W - g1, -g0);
    S = cale(depart); const o = C.oeil[C.oeil.length - 1], jeuOeil = (iw * C.f / C.fo - W) / 2, versMax = borne(S + Math.min(0, W * (etroit && !tel ? .74 : 1) - bord(o, 1, 1)), -jeuOeil, jeuOeil); S = 0;      // l'appel d'œil : le cadre de Max entier, même sur un écran étroit
  vues = { ...garde, depart: cale(depart), oeil: versMax, salle: cale(Math.max(0, -bord(C.cam[arret(0)], 0, -1))), mur: 0 };
}
function regard(pos) {
  if (etat.zoom > 0) return mix(vues.palier, Szoom[vises], lisse(etat.zoom));
  if (etat.sas < 1) { const p = C.palier / (C.sas.length - 1); return etat.sas < p ? mix(vues.entree, vues.palier, lisse(etat.sas / p)) : mix(vues.palier, vues.depart, lisse((etat.sas - p) / (1 - p))); }
  const f1 = C.n[0], f2 = f1 + C.n[1], n = C.cam.length;
  if (etat.oeil > 0) return mix(vues.depart, vues.oeil, etat.oeil);
  if (pos <= f1 - 1) return mix(vues.depart, vues.salle, lisse(pos / (f1 - 1)));
  if (pos <= f2 - 1) return vues.salle;
  return mix(vues.salle, vues.mur, lisse((pos - f2 + 1) / (n - f2)));
}

/* où s'arrête l'approche de chaque cadre, et où se pose sa fiche : à côté sur grand écran, en dessous sur téléphone */
const MAQ = [-17.6, -15.1, -8.6], ZM = 1.95, LM = 1.15, HM = LM * 16 / 9, DEH = .2, ILOT = [-12.4, 4.58, 1.18];
function placerFiches(jeuO) {
  const menu = sousMenu();
  C.vers.forEach((cams, k) => {
    const f = fiches[k], A = cams[0], B = cams[cams.length - 1], y = k < 3 ? C.ym : ILOT[1], x = k < 3 ? MAQ[k] : ILOT[0], z = k < 3 ? ZM + .07 : ILOT[2], l = k < 3 ? LM + 2 * DEH : 1.06, h = k < 3 ? HM + 2 * DEH + .24 : .66;
    f.style.left = f.style.right = f.style.top = f.style.width = '';
    const libreH = (tel ? H - f.offsetHeight : H) - menu - 14, libreL = tel ? W - 32 : W * .54;
    let u = 1; const d = u => y - mix(A[1], B[1], u); while (u > .3 && (h * F / d(u) > libreH || l * F / d(u) > libreL)) u -= .02;
    umax[k] = u; const m = cams.length - 1, n = Math.min(Math.floor(u * m), m - 1), c = cams[n].map((v, i) => mix(v, cams[n + 1][i], u * m - n)), e = F / d(u);
    Lzoom[k] = H / 2 - (z - c[2]) * e - (menu + libreH / 2);
    S = 0; if (tel) { Szoom[k] = borne(W / 2 - ecranX(c, x, y), -jeuO, jeuO); return; }      // écran peu haut : on s'arrête avant la fin du trajet, le regard finit de se tourner vers le cadre
    /* cadre et fiche forment un groupe centré ; la fiche va du côté du mur libre, jamais sur le cadre voisin */
    const lf = Math.min(400, W * .40), trou = Math.max(22, W * .03), g = Math.max(18, (W - l * e - trou - lf) / 2), droite = k === 0 || k === 2, X = droite ? W - g - l * e / 2 : g + l * e / 2;
    S = 0; Szoom[k] = borne(X - ecranX(c, x, y), -jeuO, jeuO); const reel = ecranX(c, x, y) + Szoom[k];
    f.style.width = lf + 'px'; f.style.left = (droite ? reel - l * e / 2 - trou - lf : reel + l * e / 2 + trou) + 'px'; f.style.top = menu + libreH / 2 + 'px';
  });
}
/* la rangée d'offres : écrite sur les dalles au-dessus de 1023 px, une seule carte centrée à la fois en dessous */
const uneCarte = () => tel || etroit;
function choisirOffre(n, doux = true) { rangee.scrollTo({ left: n * rangee.clientWidth, behavior: doux && !calme ? 'smooth' : 'auto' }); }
rangee.addEventListener('scroll', () => { const n = Math.round(rangee.scrollLeft / Math.max(1, rangee.clientWidth)); bascule.forEach((b, k) => b.setAttribute('aria-pressed', k === n)); }, { passive: true });
bascule.forEach((b, n) => b.addEventListener('click', () => choisirOffre(n)));

function mesurer() {
  W = salle.clientWidth; H = salle.clientHeight;
  const ecran = Math.min(devicePixelRatio || 1, 2, Math.max(1, 1900 / W)); toile.width = W * ecran; toile.height = H * ecran;
  iw = Math.max(W, H * C.ratio); ih = iw / C.ratio; ox = (W - iw) / 2; oy = (H - ih) / 2; F = C.f * iw;
  const e0 = F / (C.ym - C.cam[arret(0)][1]);
  Lmax = tel ? 0 : Math.max(-Math.max(0, iw / C.haut * C.hor - H / 2), Math.min(borne(1.74 * e0 - H * .34, 0, ih * .115), H / 2 - (HAUT - 1.74) * e0 - sousMenu()));      // jamais la lampe du cadre sous le menu
  cadrer();
  const ln = iw * C.f / C.fo; Object.assign(nuitImg.style, { left: W / 2 - ln / 2 + vues.entree + 'px', width: ln + 'px', height: ln / C.hauto + 'px', top: H / 2 - ln / C.hauto * C.hor + 'px' });      // la pénombre, posée exactement sur la vue de départ
  const fin = C.cam[C.cam.length - 1], bas = barre.getBoundingClientRect().bottom + 14, haut = H / 2 - Lmax - (2.12 + .875 - fin[2]) * F / (C.ym - fin[1]);
  Lfin = uneCarte() ? Lmax : Lmax - borne(bas - haut, 0, Math.max(0, iw / C.haut * C.hor - H / 2 + Lmax));                // écran très bas (téléphone couché) : dans L'Atelier l'œil remonte, les offres passent sous le menu
  salle.classList.toggle('une', uneCarte()); if (uneCarte()) { offres.forEach(o => o.removeAttribute('style')); rangee.style.top = sousMenu() + 'px'; }
  else offres.forEach((o, n) => {                       // les deux offres, écrites sur les dalles de pierre
    const [px, pz, pl, ph] = [[23.38, 2.12, 2.75, 1.75], [26.62, 2.12, 2.75, 1.75]][n], e = F / (C.ym - fin[1]);
    const h = Lfin; Object.assign(o.style, { left: ecranX(fin, px - pl / 2, C.ym) + 'px', top: H / 2 - h - (pz + ph / 2 - fin[2]) * e + 'px', width: pl * e + 'px', height: ph * e + 'px' });
  });
  {                                                // les trois cadres de la salle des maquettes, dessinés à leur plus grande taille ; leurs plaques, à la taille du palier
    const P = C.sas[C.palier], e = F / (C.ym - P[1]); S = vues.palier;
    etudes.forEach((o, k) => { const v = C.vers[k], w = LM * F / (C.ym - mix(P[1], v[v.length - 1][1], umax[k])); o.w = w; o.style.width = w + 'px'; o.style.height = w * 16 / 9 + 'px'; });
    plaques.forEach((p, k) => Object.assign(p.style, { left: ecranX(P, MAQ[k], C.ym) + 'px', top: H / 2 - (.60 - P[2]) * e + 'px' }));
  }
  S = vues.salle;
  for (const o of oeuvres) o.cartel.style.top = tel ? '' : Math.max(H / 2, sousMenu() + 6 + o.cartel.offsetHeight / 2) + 'px';
  leves = oeuvres.map(o => {                       // le film est dessiné à la taille du cadre à l'arrêt ; sur téléphone la vue monte avec le cartel, qui se range sous le cadre
    const e = F / (C.ym - C.cam[arret(o.k)][1]); o.w = C.la * e; o.cadre.style.width = o.w + 'px'; o.cadre.style.height = C.ha * e + 'px';
    return tel ? borne(H / 2 + (1.74 - BAS) * e + 16 - (H - o.papier.offsetHeight), 0, Math.max(0, H / 2 - (HAUT - 1.74) * e - sousMenu())) : 0;
  });
  S = vues.depart; const m = oeuvres[1], r = C.cam[arret(1)];                  // vue d'ensemble : le cartel de Max ne se montre que s'il tient en entier
  loin = tel || ecranX(C.cam[0], r[0] + (m.cartel.offsetLeft + m.cartel.offsetWidth - W / 2 - vues.salle) * (C.ym - r[1]) / F, C.ym) <= W - 8;
  derniere = ''; dessiner();
}

/* la lumière est posée par-dessus les images : elle suit le regard, puis le pas. La salle qu'on quitte s'éteint pendant que la suivante s'allume */
function lumieres(pos, e) {
  const f1 = C.n[0] - 1, f2 = f1 + C.n[1], f3 = f2 + C.n[2], part = (a, b) => lisse(borne((pos - a) / (b - a), 0, 1)), jeu = k => Math.sin(Math.PI * etat['film' + k]);
  const a0 = part(f1 * .35, f1 * .95), q0 = part(f1, f1 + C.n[1] * .55), a1 = part(f1 + C.n[1] * .12, f1 + C.n[1] * .7), q1 = part(f2, f2 + C.n[2] * .55), a2 = part(f2 + C.n[2] * .4, f3);
  return { lum0: 1 - .4 * lisse(borne((etat.sas - .72) / .28, 0, 1)), oeil: e, lum: [mix(mix(1, 1.07, a0), .5, q0) * (1 - .52 * e), mix(mix(mix(.92, .6, a0), 1.1, a1), .5, q1) * (1 + .7 * e), mix(.6, 1, a2) * (1 - .45 * e)],
    spot: [a0 * (1 - q0), Math.max(a1 * (1 - q1), e * .45)], regl: [(mix(.1, .8, a0) + .45 * jeu(0)) * (1 - q0) * (1 - e) + .6 * etat.survol0, a1 * (1 - q1) * (.8 + .45 * jeu(1)) + .5 * e + .6 * etat.survol1] };
}

const PENTE = 21; let salleEnCours = -1;
const barreSafari = $('meta[name=theme-color]'); let teinte = '';
const lisse = t => t * t * (3 - 2 * t);
const PENOMBRE = [64, 54, 47], LIN = [228, 221, 209], CHARBON = [35, 31, 27], PIERRE = [234, 228, 217];
function dessiner() {
  if (!C) return;
  const pas = C.pas, pos = borne(etat.image, 0, C.cam.length - 1), bas = Math.floor(pos), haut = Math.min(bas + 1, C.cam.length - 1), nuit = etat.nuit;
  let c = C.cam[bas].map((v, n) => mix(v, C.cam[haut][n], pos - bas)); const P = piste();
  L = Lmax * lisse(borne(pos / (C.n[0] - 1), 0, 1));                 // l'œil descend un peu : le sol prend 16 % de l'écran
  if (pos > C.n[0] + C.n[1] - 1) L = mix(Lmax, Lfin, lisse((pos - C.n[0] - C.n[1] + 1) / C.n[2]));
  if (tel) L = leves[0] * etat.cartel0 + leves[1] * etat.cartel1;
  if (P) L = etat.zoom > 0 ? Lzoom[vises] * lisse(etat.zoom) : 0;
  S = regard(pos);
  let a = autour(Math.floor(pos / pas), -1), b = autour(Math.min(Math.floor(pos / pas) + 1, nMarche - 1), 1); if (a < 0) a = b; if (b < 0) b = a; if (a < 0 && !P) return;
  let t = b > a ? (pos / pas - a) / (b - a) : 0, ca = C.cam[a * pas], cb = C.cam[b * pas], opt = [C.fi || C.f, C.hauti || C.haut], e = 0;
  if (etat.oeil > 0) {                             // l'appel d'œil : ses propres images, plus larges
    const m = C.oeil.length - 1, u = etat.oeil * m, n = nMarche, i = autour(n + Math.floor(u), -1, n, n + m), j = autour(Math.min(n + Math.floor(u) + 1, n + m), 1, n, n + m);
    if (i >= 0 && j >= 0) { a = i; b = j; ca = C.oeil[a - n]; cb = C.oeil[b - n]; t = b > a ? (u - a + n) / (b - a) : 0; opt = [C.fo, C.hauto]; e = etat.oeil; c = C.oeil[0].map((v, k) => mix(v, C.oeil[m][k], e)); }
  }
  if (P) { if (!images[P.a]) return; ({ a, b, t, ca, cb, c } = P); opt = [C.fo, C.hauto]; }
  const lu = lumieres(pos, lisse(e)); { const v = vises; lu.foc = [v < 3 ? MAQ[v] : ILOT[0], v < 3 ? C.ym : ILOT[1], v < 3 ? ZM : 1.1, etat.foc]; }
  const cle = [etat.sas, etat.zoom, vises, etat.foc, pos, e, L, nuit, a, b, etat.reveil, S, ...lu.regl].join();
  if (cle !== derniere) {
    const avance = pos >= avant ? 1 : -1; avant = pos;
    if (decor) {
      decor.peindre({ A: images[a], B: images[b], ca, cb, cam: c, part: t, fa: opt, fb: opt, hor: C.hor, leve: L, cote: S, ...lu, W, H, F });
      const s = !e && !P && images[(avance > 0 ? b : a) + avance]; if (s) decor.preparer(s);          // la suivante est prête avant qu'on en ait besoin
    } else {
      const n = t < .5 ? a : b, r = t < .5 ? ca : cb, d = (c[1] < -2.5 ? C.mur : C.ym) - c[1], s = (d + c[1] - r[1]) / d * C.f / opt[0], z = toile.width / W;
      pinceau.drawImage(images[n], (W / 2 + S - iw / 2 * s + (r[0] - c[0]) * F / d) * z, (H / 2 - L - iw / opt[1] * C.hor * s + (c[2] - r[2]) * F / d) * z, iw * s * z, iw / opt[1] * s * z);
    }
    const fond = etroit ? `rgb(${PENOMBRE})` : `rgb(${LIN.map((v, n) => Math.round(mix(PENOMBRE[n], mix(mix(v, PIERRE[n], etat.pierre), CHARBON[n], nuit), etat.reveil)))})`;
    /* sur téléphone Safari fige la teinte de ses barres au premier glissement : une seule teinte, sombre, du début à la fin */
    if (fond !== teinte) { document.documentElement.style.backgroundColor = document.body.style.backgroundColor = fond; barreSafari.content = fond; teinte = fond; }
    derniere = cle;
  }
  /* le réveil de la verrière : la pénombre glisse vers la droite derrière un rai de soleil ; l'image, elle, ne bouge pas */
  const v = etat.reveil; nuitEl.style.visibility = rai.style.visibility = v < 1 ? 'visible' : 'hidden';
  if (v < 1) { const x = mix(Math.max(-.6 * W, .226 * W - .384 * H), 1.6 * W, v); nuitEl.style.transform = `translate3d(${x}px,0,0) skewX(${PENTE}deg)`; nuitDedans.style.transform = `skewX(${-PENTE}deg) translate3d(${-x}px,0,0)`; rai.style.transform = `translate3d(${x}px,0,0) skewX(${PENTE}deg)`; rai.style.opacity = Math.sin(Math.PI * v) * .9; }
  const f1 = C.n[0], f2 = f1 + C.n[1];
  /* la salle des maquettes */
  { const [bg, bd] = visible(c, 3), ici = !!P && bg < W && bd > 0 && bd > bg; salleM.style.visibility = ici ? 'visible' : 'hidden';
    const pr = P ? borne(1 - Math.abs(etat.sas - C.palier / (C.sas.length - 1)) / .10, 0, 1) : 0, libre = pr * (1 - borne(etat.zoom * 4, 0, 1)) * borne(etat.reveil * 3 - 2, 0, 1);
    choix.style.opacity = libre; choix.style.visibility = libre > .02 && enSalle ? 'visible' : 'hidden';
    if (ici) {
      cacher(bordsM, bg, bd);
      /* le nuancier passe devant les cadres : on retire du cadre la part qu'il cache */
      const coins = [[-.5, 4.5, .9], [-.5, 4.66, 1.46], [.5, 4.66, 1.46], [.5, 4.5, .9]].map(([x, y, z]) => { const k = (C.ym - c[1]) / (y - c[1]); return [c[0] + (ILOT[0] + x - c[0]) * k, c[2] + (z - c[2]) * k]; });
      etudes.forEach((o, k) => {
        const g = MAQ[k] - LM / 2, h = ZM + HM / 2, vu = fond(c, g, C.ym) > .3 && fond(c, g + LM, C.ym) > .3; o.style.visibility = vu ? '' : 'hidden'; if (!vu) return;
        if (c[3]) coller(o, c, g, h, LM / o.w, C.ym); else { const x0 = ecranX(c, g, C.ym); o.style.transform = `translate3d(${x0}px,${ecranY(c, h, C.ym)}px,0) scale(${(ecranX(c, g + LM, C.ym) - x0) / o.w})`; }
        const q = o.w / LM, cache = Math.min(...coins.map(p => p[0])) < g + LM && Math.max(...coins.map(p => p[0])) > g && Math.max(...coins.map(p => p[1])) > ZM - HM / 2 && c[1] < 4;
        o.style.clipPath = cache ? `polygon(evenodd,-9999px -9999px,9999px -9999px,9999px 9999px,-9999px 9999px,-9999px -9999px,${[...coins, coins[0]].map(p => `${(p[0] - g) * q}px ${(h - p[1]) * q}px`).join()},-9999px -9999px)` : '';
        o.lastElementChild.previousElementSibling.style.opacity = borne((1 - lu.lum0) + (k === vises ? 0 : etat.foc * .42), 0, .7);
      });
      poser(murM, c, C.sas[C.palier], C.ym, 0, vues.palier); murM.style.opacity = libre;
      const x0 = ecranX(c, ILOT[0] - 1.16, 4.2), x1 = ecranX(c, ILOT[0] + 1.16, 4.2), y0 = ecranY(c, 1.46, 4.5), y1 = ecranY(c, 0, 4.2);
      const pres = c[1] < 1 && etat.zoom < .05; ilot.style.visibility = pres ? '' : 'hidden'; if (pres) Object.assign(ilot.style, { transform: `translate3d(${x0}px,${y0}px,0)`, width: x1 - x0 + 'px', height: y1 - y0 + 'px' });
    }
  }
  oeuvres.forEach((o, k) => {
    const la = C.la, [cx, cz] = C.cadres[k], q = etat['cartel' + k], ref = C.cam[arret(k)];
    const devant = fond(c, cx - la / 2, C.ym) > .3 && fond(c, cx + la / 2, C.ym) > .3, x0 = devant ? ecranX(c, cx - la / 2, C.ym) : 1e5, w0 = devant ? ecranX(c, cx + la / 2, C.ym) - x0 : 0;
    const [bg, bd] = visible(c, k), ici = (k || pos < f2 - 1) && bg < W && bd > 0 && bd > bg && x0 < W && x0 + w0 > -W;
    o.el.style.visibility = ici ? 'visible' : 'hidden';
    if (!ici) { if (!o.video.paused) o.video.pause(); o.mur.style.visibility = ''; return; }
    if (o.video.paused && !salon.open) o.video.play().catch(() => {});
    cacher(o.bords, bg, bd);
    if (c[3]) coller(o.cadre, c, cx - la / 2, cz + C.ha / 2, la / o.w, C.ym);
    else o.cadre.style.transform = `translate3d(${x0}px,${ecranY(c, cz + C.ha / 2, C.ym)}px,0) scale(${w0 / o.w})`;
    o.mur.style.visibility = q > .002 || !tel ? '' : 'hidden';
    if (!tel) poser(o.mur, c, ref, C.ym - .03, Lmax, vues.salle);
    /* micro-relief : le film glisse au fond de son cadre et s'approche à peine. Il est plus grand que son ouverture, donc jamais de vide ni de débordement */
    const creux = borne((c[0] - ref[0]) * .012, -.045, .045);
    o.video.style.transform = `translate3d(${(creux * 100).toFixed(3)}%,0,0) scale(${1.004 + 2 * Math.abs(creux) + .025 * etat['film' + k]})`;
    const ombre = borne(1 - lu.lum[k] * (k ? 1 : 1 - .3 * lisse(e)), 0, .72); for (const v of o.voiles) v.style.opacity = ombre;
    if (k) o.cartel.style.visibility = loin || pos >= f1 - 1 ? '' : 'hidden';
    o.papier.style.transform = tel ? `translate3d(0,${(1 - q) * 101}%,0)` : 'none';
  });
  if (pos > f2 - 1) { tarifs.style.visibility = 'visible'; cacher(bordsTarifs, visible(c, 2)[0], W); poser(murTarifs, c, C.cam[C.cam.length - 1], C.ym, Lfin); } else tarifs.style.visibility = 'hidden';
  /* menu : foncé dans la pénombre et chez Max, clair ailleurs ; la salle en cours est soulignée */
  barre.classList.toggle('sombre', enSalle && ((P ? etat.sas < .3 && etat.reveil < .55 : false) || nuit > .5 || etat.oeil > .45));
  const ou = P ? 0 : !enSalle && $('#contact').getBoundingClientRect().top < H * .5 ? 4 : pos < f1 * .5 ? 0 : pos < f1 + C.n[1] * .5 ? 1 : pos < f2 + C.n[2] * .6 ? 2 : 3;
  if (ou !== salleEnCours) { salleEnCours = ou; liens.forEach((l, n) => n === ou ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current')); }
}
toile.addEventListener('webglcontextlost', e => e.preventDefault());
toile.addEventListener('webglcontextrestored', () => { decor.monter(); derniere = ''; dessiner(); });

/* ---------- le parcours ---------- */
/* longueurs en hauteurs d'écran ; petit écran : un à deux coups de pouce par étape */
const DUREES = { grand: { reveil: .9, avance: 1.2, regarde: .9, passage: 2.2, pose: .2, oeil: 3.4, marche: 1.5, oeuvre: 1.05, glisse: 1.8, tarifs: .8, arret: .25 }, petit: { reveil: .55, avance: .7, regarde: .6, passage: 1.4, pose: .1, oeil: 1.8, marche: .85, oeuvre: .95, glisse: 1.05, tarifs: .4, arret: .08 } };
function parcours() {
  tl?.scrollTrigger?.kill(); tl?.kill(); Object.assign(etat, NEUF);
  D = { ...DUREES[etroit ? 'petit' : 'grand'] }; if (etroit && !tel) Object.assign(D, { tarifs: .4, reveil: .8, avance: 1, regarde: .8, passage: 1.9, pose: .2, oeil: 3 }); D.tenue = .28; D.aller = .46; D.retour = .25; D.oeuvre2 = tel ? D.oeuvre : D.oeuvre * 1.5;      // tenue : la part du regard où l'on reste devant la salle entière        // demi-écran : le temps de passer d'une offre à l'autre
  $('#visite').style.height = 100 + 98 * (D.reveil + D.avance + D.regarde + D.passage + D.pose + D.oeil + D.marche + D.oeuvre + D.oeuvre2 + 2 * D.glisse + D.tarifs) + 'vh';
  tl = gsap.timeline({ defaults: { ease: 'none' }, onUpdate: dessiner, scrollTrigger: { trigger: '#visite', start: 'top top', end: 'bottom bottom', scrub: calme ? true : .6, onToggle: s => { enSalle = s.isActive || s.progress < .5; dessiner(); } } });
  const fin = C.cam.length - 1; let t = D.reveil; tl.addLabel('accueil', 0);
  tl.to(etat, { reveil: 1, duration: D.reveil }, 0).fromTo('.accroche', { autoAlpha: 1 }, { autoAlpha: 0, duration: D.reveil * .3 }, 0);
  /* l'appel d'œil : la tête se tourne vers la salle de Max, le spot chaud monte, puis on revient exactement au point de départ */
  const palier = C.palier / (C.sas.length - 1);
  tl.to(etat, { sas: palier, duration: D.avance, ease: 'sine.inOut' }, t); t += D.avance; tl.addLabel('maquettes', t + D.regarde * .4); t += D.regarde;
  tl.to(etat, { sas: 1, duration: D.passage, ease: 'sine.inOut' }, t); t += D.passage; tl.addLabel('vue', t + D.pose * .5);
  t += D.pose;                                          // la galerie allumée se pose un instant avant que la tête tourne
  if (!calme) tl.to(etat, { oeil: 1, duration: D.oeil * D.aller, ease: 'sine.inOut' }, t).to(etat, { oeil: 0, duration: D.oeil * D.retour, ease: 'sine.inOut' }, t + D.oeil * (D.aller + D.tenue)); D.finRegard = t += D.oeil;
  const oeuvre = (k, t, d = D.oeuvre) => { tl.to(etat, { ['film' + k]: 1, duration: d }, t).to(etat, { ['cartel' + k]: 1, duration: d * .3, ease: 'power1.out' }, t - d * .08).to(etat, { ['cartel' + k]: 0, duration: d * .2 }, t + d * .82); };
  tl.to(etat, { image: arret(0), duration: D.marche }, t); t += D.marche; tl.addLabel('oeuvres', t + D.oeuvre * .5); oeuvre(0, t); t += D.oeuvre;
  tl.to(etat, { image: arret(1), duration: D.glisse }, t).to(etat, { nuit: 1, duration: D.glisse * .4 }, t + D.glisse * .42); t += D.glisse; tl.set(etat, { pierre: 1 }, t).addLabel('oeuvre2', t + D.oeuvre2 * .5); oeuvre(1, t, D.oeuvre2); t += D.oeuvre2;
  tl.to(etat, { image: fin, duration: D.glisse }, t).to(etat, { nuit: 0, duration: D.glisse * .42 }, t + D.glisse * .22); t += D.glisse; tl.addLabel('tarifs', t + D.arret);
  tl.to(etat, { mur: 1, duration: D.tarifs }, t);
}

/* ---------- défilement doux ---------- */
let dernierElan = 0;
const lenis = calme || !window.Lenis ? null : new Lenis({ lerp: .12, wheelMultiplier: .9, syncTouch: false, virtualScroll: d => {
  /* un grand élan du trackpad ne doit pas faire sauter l'entrée : vitesse plafonnée jusqu'à la fin du regard vers Max */
  if (d.event.type !== 'wheel' || d.event.ctrlKey || !D?.finRegard || scrollY > .98 * D.finRegard * innerHeight) return;
  const t = performance.now(), max = Math.min(110, (t - dernierElan) * innerHeight * .0017); dernierElan = t; d.deltaY = Math.sign(d.deltaY) * Math.min(Math.abs(d.deltaY), max);
} });
if (lenis) { lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
/* ---------- approcher un cadre ou l'îlot, puis revenir ---------- */
let avantFocus = null;
const place = nom => { const s = tl.scrollTrigger; return s.start + (s.end - s.start) * tl.labels[nom] / tl.duration(); };
function approcher(k) {
  if (ouverte >= 0) return; ouverte = k; avantFocus = document.activeElement; const y = place('maquettes'), loin = Math.abs(scrollY - y) > 4;
  if (lenis) lenis.scrollTo(y, { duration: loin ? .7 : 0, immediate: !loin, lock: true, force: true }); else scrollTo(0, y);
  gsap.delayedCall(loin ? .95 : 0, () => {
    if (ouverte !== k) return; tl.scrollTrigger.getTween?.()?.progress(1); lenis?.stop(); document.documentElement.classList.add('arret'); vises = k;
    gsap.to(etat, { zoom: 1, foc: 1, duration: calme ? 0 : 1.7, ease: 'power2.inOut', overwrite: 'auto', onUpdate: dessiner, onComplete: dessiner });
    fiches[k].inert = false; gsap.fromTo(fiches[k], { autoAlpha: 0, yPercent: tel ? 40 : -50, y: tel ? 0 : 26 }, { autoAlpha: 1, yPercent: tel ? 0 : -50, y: 0, duration: calme ? 0 : .7, delay: calme ? 0 : 1, ease: 'power3.out', overwrite: true, onComplete: () => fiches[k].querySelector('.retour').focus({ preventScroll: true }) });
  });
}
function fermer(vite) {
  if (ouverte < 0) return; const k = ouverte; ouverte = -1; fiches[k].inert = true; document.documentElement.classList.remove('arret');
  gsap.to(fiches[k], { autoAlpha: 0, duration: .25, delay: 0, overwrite: true });
  if (vite) { gsap.killTweensOf(etat, 'zoom,foc'); etat.zoom = etat.foc = 0; lenis?.start(); dessiner(); return; }
  gsap.to(etat, { zoom: 0, foc: 0, duration: calme ? 0 : 1.2, ease: 'power2.inOut', overwrite: 'auto', onUpdate: dessiner, onComplete: () => { lenis?.start(); dessiner(); avantFocus?.focus?.({ preventScroll: true }); } });
}
$$('[data-cible]').forEach(b => {
  const k = +b.dataset.cible, eclairer = v => () => { if (ouverte >= 0) return; if (v) vises = k; gsap.to(etat, { foc: v, duration: .45, ease: 'power2.out', overwrite: 'auto', onUpdate: dessiner }); };
  b.addEventListener('click', () => approcher(k)); b.addEventListener('pointerenter', e => e.pointerType === 'mouse' && eclairer(.75)()); b.addEventListener('pointerleave', eclairer(0));
  b.addEventListener('focus', () => b.matches(':focus-visible') && eclairer(.75)()); b.addEventListener('blur', eclairer(0));
});
addEventListener('touchmove', e => { if (ouverte >= 0 && !detail.open) e.preventDefault(); }, { passive: false });      // l'iPhone ne doit pas faire glisser la page derrière la fiche
$$('.retour').forEach(b => b.addEventListener('click', () => fermer()));
addEventListener('keydown', e => { if (e.key === 'Escape' && !detail.open && !salon.open) fermer(); });

/* ---------- ce que comprend chaque offre ---------- */
const parts = [...detail.querySelectorAll('.deux section')];
$$('[data-detail]').forEach(b => b.addEventListener('click', () => { const n = +b.dataset.detail; parts.forEach((p, k) => p.classList.toggle('choisie', k === n)); lenis?.stop(); detail.showModal(); detail.scrollTop = 0; }));
detail.addEventListener('click', e => { if (e.target === detail || e.target.closest('.fermer')) detail.close(); });
detail.addEventListener('close', () => { if (ouverte < 0) lenis?.start(); });

function aller(nom) {
  fermer(true); let y = 0;
  if (nom === 'contact') y = $('#contact').getBoundingClientRect().top + scrollY;
  else if (nom !== 'accueil') { const s = tl.scrollTrigger; y = s.start + (s.end - s.start) * tl.labels[nom] / tl.duration(); }
  lenis ? lenis.scrollTo(y, { duration: 2.2, easing: t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2 }) : scrollTo(0, y);
}
$$('[data-vers]').forEach(l => l.addEventListener('click', e => { e.preventDefault(); if (detail.open) detail.close(); if (l.dataset.offre) $('#offre').value = l.dataset.offre; aller(l.dataset.vers); }));

/* ---------- voir un film en grand, lumière au survol, formulaire ---------- */
const grandFilm = salon.querySelector('video');
oeuvres.forEach(o => {
  const ouvrir = () => { oeuvres.forEach(x => x.video.pause()); grandFilm.src = o.video.currentSrc; grandFilm.poster = o.video.poster; grandFilm.setAttribute('aria-label', o.video.getAttribute('aria-label')); lenis?.stop(); salon.showModal(); grandFilm.play().catch(() => {}); };
  o.el.querySelectorAll('.voir').forEach(b => b.addEventListener('click', ouvrir));
  const eclairer = v => () => gsap.to(etat, { ['survol' + o.k]: v, duration: .5, ease: 'power2.out', overwrite: 'auto', onUpdate: dessiner });
  for (const e of [o.cadre, liens[o.k + 1]]) { e.addEventListener('pointerenter', v => v.pointerType === 'mouse' && eclairer(1)()); e.addEventListener('pointerleave', eclairer(0)); e.addEventListener('focusin', eclairer(1)); e.addEventListener('focusout', eclairer(0)); }
});
salon.addEventListener('click', e => { if (e.target !== grandFilm) salon.close(); });
salon.addEventListener('close', () => { grandFilm.pause(); grandFilm.removeAttribute('src'); grandFilm.load(); lenis?.start(); dessiner(); });

$('#formulaire').addEventListener('submit', e => {
  e.preventDefault(); const f = e.target, dit = $('#etat'); let premier = null;
  for (const c of f.querySelectorAll('[required]')) { const vide = !c.value.trim(); c.setAttribute('aria-invalid', vide); if (vide) premier ??= c; }
  if (premier) { dit.textContent = 'Il manque une information : ' + premier.closest('label').firstChild.textContent.trim().toLowerCase() + '.'; premier.focus(); return; }
  const d = new FormData(f), texte = `Bonjour, je suis ${d.get('nom')}.\nMon activité : ${d.get('activite')}\nCe qui me tente : ${d.get('offre')}\nPour me joindre : ${d.get('joindre')}\n\n${d.get('message')}`.trim();
  const wa = e.submitter?.value === 'whatsapp', cible = wa ? CONTACT.whatsapp : CONTACT.mail;
  if (!cible) { dit.textContent = 'Version d’essai : rien n’est envoyé, l’adresse et le numéro ne sont pas encore branchés.'; return; }
  location.href = wa ? `https://wa.me/${cible}?text=${encodeURIComponent(texte)}` : `mailto:${cible}?subject=${encodeURIComponent('Un site pour ' + d.get('activite'))}&body=${encodeURIComponent(texte)}`;
});

/* ---------- démarrage, et passage ordinateur / téléphone ---------- */
const format = matchMedia('(max-aspect-ratio: 85/100)'), petit = matchMedia('(max-width: 1023px)');
function installer() {
  fermer(true); tel = format.matches; etroit = petit.matches; const f = tel ? 'tel' : 'ordi';
  C = window.CAMERAS[!tel && etroit ? 'etroit' : f];
  decor?.placer(OBJETS[f]);
  etat.image = 0; charger('marche-' + (tel ? 'mobile' : etroit ? 'etroit' : f), Math.floor((C.cam.length - 1) / C.pas) + 1); oeuvres.forEach(o => [o.cartel, o.papier, o.mur].forEach(e => e.removeAttribute('style'))); derniere = '';
  placerArrets(); parcours(); mesurer(); choisirOffre(0, false); ScrollTrigger.refresh();
}
let largeur = innerWidth;
addEventListener('resize', () => { if (C && (innerWidth !== largeur || !tel)) { largeur = innerWidth; fermer(true); const avant = arrets.join(); placerArrets(); if (arrets.join() !== avant) { parcours(); ScrollTrigger.refresh(); } mesurer(); } });
format.addEventListener('change', installer); petit.addEventListener('change', installer);
installer();
{
  document.fonts?.ready.then(() => { mesurer(); ScrollTrigger.refresh(); });
  ScrollTrigger.create({ trigger: '#contact', start: 'top 50%', onToggle: () => dessiner() });      // le menu ne souligne Contact qu'une fois le formulaire à l'écran
  gsap.from('.contact .l i', { yPercent: 140, duration: 1.3, ease: 'power4.out', stagger: .12, clearProps: 'all', scrollTrigger: { trigger: '.contact', start: 'top 65%' } });
}
}
