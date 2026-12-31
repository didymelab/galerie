/* La visite : une seule marche filmée dans la galerie (images calculées), pilotée par le défilement.
   Ordinateur : la caméra regarde droit devant. Téléphone : elle va d'abord chez Max, tourne la tête, revient chez Cécile, puis sort vers L'Atelier. */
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
const nuitEl = $('.nuit'), nuitDedans = $('.nuit > div'), nuitImg = $('.nuit img'), rai = $('.faisceau'), tarifs = $('#tarifs'), barre = $('.barre'), liens = [...$$('.barre a')], offres = [...$$('.offre')], bordsTarifs = [...$$('#tarifs .bord')], murTarifs = $('#tarifs .mur');
const oeuvres = [$('#oeuvres'), $('#oeuvre2')].map((el, k) => ({ k, el, bords: [...el.querySelectorAll('.bord')], noir: el.querySelector('.noir'), cadre: el.querySelector('.cadre'), mur: el.querySelector('.mur'), video: el.querySelector('video'), cartel: el.querySelector('.cartel'), papier: el.querySelector('.papier'), son: el.querySelector('.son') }));

/* ce que le défilement anime */
const etat = { reveil: 0, image: 0, nuit: 0, pierre: 0, large0: 0, cartel0: 0, large1: 0, cartel1: 0, mur: 0 };
let C, W, H, iw, ih, ox, oy, F, tel, images = [], derniere = '', avant = 0, L = 0, Lmax = 0, Lfin = 0, S = 0, loin = true, etroit = false, D, vues = { depart: 0, salle: 0, vitrine: 0, mesure: 0 }, tl, enSalle = true;

/* ---------- images de la marche : quelques-unes d'abord, puis toutes les autres ---------- */
function charger(dossier, total) {
  const lot = images = Array.from({ length: total }, () => null), ordre = [], vu = new Set();
  for (const pas of [total, 16, 8, 4, 2, 1]) for (let i = 0; i < total; i += pas) if (!vu.has(i)) { vu.add(i); ordre.push(i); }
  let n = 0;
  const suivante = () => {
    if (lot !== images || n >= ordre.length) return;
    const i = ordre[n++], im = new Image();
    im.onload = async () => { try { await im.decode(); } catch {} if (lot !== images) return; lot[i] = im; if (Math.abs(i - etat.image / (C.pas || 1)) < 17) { derniere = ''; dessiner(); } suivante(); };
    im.onerror = suivante;
    if (window.IMAGE) window.IMAGE(dossier, i).then(u => { im.src = u; }, suivante); else im.src = `${dossier}/${String(i).padStart(3, '0')}.webp`;
  };
  for (let k = 0; k < 6; k++) suivante();
}
const autour = (i, pas) => { while (i >= 0 && i < images.length && !images[i]) i += pas; return images[i] ? i : -1; };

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
/* où la marche s'arrête devant l'œuvre k (0 : Cécile, 1 : Max) */
const retour = () => !!C.ordre, arret = k => C.n[0] - 1 + (retour() === !k ? C.n[1] : 0);
/* bords des murs qui passent devant l'œuvre k : [bord gauche visible, bord droit visible] */
function visible(c, k) {
  let g = -1e4, d = 1e5; const pres = C.ym - 4, loin = C.ym;
  const X = (x, y) => fond(c, x, y) > .05 ? ecranX(c, x, y) : null;
  const murs = [[null, 7.88], [8.32, 18.88], [19.32, null]][k];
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
  if (tel || jeu <= 0) { vues = { depart: 0, salle: 0, vitrine: 0, mesure: 0 }; return; }
  const g0 = bord(d, 0, -1), g1 = bord(d, 1, -1), d1 = bord(d, 1, 1);
  const depart = d1 - g0 <= W ? borne(0, -g0, W - d1) : Math.max(W * .34 - ecranX(d, C.cadres[0][0], C.ym), W - g1, -g0);
  const e = F / (C.ym - fin[1]), tient = (26.62 - 23.38 + 2.75) * e + 2 * marge <= W;
  vues = { depart: cale(depart), salle: cale(Math.max(0, -bord(C.cam[arret(0)], 0, -1))), vitrine: tient ? 0 : cale((fin[0] - 23.38) * e), mesure: tient ? 0 : cale((fin[0] - 26.62) * e) };
}
function regard(pos) {
  const f1 = C.n[0], f2 = f1 + C.n[1], n = C.cam.length;
  if (pos <= f1 - 1) return mix(vues.depart, vues.salle, lisse(pos / (f1 - 1)));
  if (pos <= f2 - 1) return vues.salle;
  return mix(vues.salle, mix(vues.vitrine, vues.mesure, lisse(borne((etat.mur - .3) / .4, 0, 1))), lisse((pos - f2 + 1) / (n - f2)));
}

function mesurer() {
  W = salle.clientWidth; H = salle.clientHeight;
  const ecran = Math.min(devicePixelRatio || 1, 2, Math.max(1, 1900 / W)); toile.width = W * ecran; toile.height = H * ecran;
  iw = Math.max(W, H * C.ratio); ih = iw / C.ratio; ox = (W - iw) / 2; oy = (H - ih) / 2; F = C.f * iw;
  Lmax = tel ? 0 : borne(C.cam[C.n[0] - 1][2] * F / (C.ym - C.cam[C.n[0] - 1][1]) - H * .34, 0, ih * .115);
  cadrer();
  Object.assign(nuitImg.style, { left: ox + vues.depart + 'px', width: iw + 'px', height: iw / C.haut + 'px', top: H / 2 - iw / C.haut * C.hor + 'px' });      // la pénombre, posée exactement sur la vue de départ
  const fin = C.cam[C.cam.length - 1], bas = barre.getBoundingClientRect().bottom + 14, haut = H / 2 - Lmax - (2.12 + .875 - fin[2]) * F / (C.ym - fin[1]);
  Lfin = tel ? Lmax : Lmax - borne(bas - haut, 0, Math.max(0, iw / C.haut * C.hor - H / 2 + Lmax));                // écran très bas (téléphone couché) : dans L'Atelier l'œil remonte, les offres passent sous le menu
  offres.forEach((o, n) => {                       // les deux offres, écrites sur les dalles de pierre
    const [px, pz, pl, ph] = (tel ? [[24.98, 2.62, 2.15, 1.12], [24.98, 1.26, 2.15, 1.12]] : [[23.38, 2.12, 2.75, 1.75], [26.62, 2.12, 2.75, 1.75]])[n], e = F / (C.ym - fin[1]);
    const h = Lfin; Object.assign(o.style, { left: ecranX(fin, px - pl / 2, C.ym) + 'px', top: H / 2 - h - (pz + ph / 2 - fin[2]) * e + 'px', width: pl * e + 'px', height: ph * e + 'px' });
  });
  S = vues.salle;
  for (const o of oeuvres) {                      // place finale du film, une fois agrandi
    const papier = tel ? o.papier.offsetHeight : 0, c = C.cam[arret(o.k)];
    const place = (milieu, bois, w) => borne(milieu - w / 2, Math.max(0, milieu - bois / 2), Math.max(0, W * .56 - w));   // sans jamais découvrir le cadre en bois
    const h = H - papier, w = tel ? Math.min(h / .92 * 9 / 16, W) : Math.min(h * 9 / 16, W * .5), hv = w * 16 / 9;   // toujours 9:16
    o.fin = { w, x: tel ? (W - w) / 2 : place(ecranX(c, C.cadres[o.k][0], C.ym), C.la * 1.41 * F / (C.ym - c[1]), w), y: (h - hv) / 2 };
    o.cadre.style.width = w + 'px'; o.cadre.style.height = hv + 'px';
  }
  S = vues.depart; const m = oeuvres[1], r = C.cam[arret(1)];                  // vue d'ensemble : le cartel de Max ne se montre que s'il tient en entier
  loin = tel || ecranX(C.cam[0], r[0] + (m.cartel.offsetLeft + m.cartel.offsetWidth - W / 2 - vues.salle) * (C.ym - r[1]) / F, C.ym) <= W - 8;
  derniere = ''; dessiner();
}

/* sous 900 px, la lumière suit le pas : la salle qu'on quitte s'éteint pendant que la suivante s'allume */
function lumieres(pos) {
  if (!etroit && !retour()) return { lum: [1, 1, 1], spot: [0, 0], file: [0, 0] };
  const f1 = C.n[0] - 1, f2 = f1 + C.n[1], f3 = f2 + C.n[2], part = (a, b) => lisse(borne((pos - a) / (b - a), 0, 1));
  if (retour()) {                                  // une seule galerie calculée, la lumière est posée par-dessus : spot chaud chez Max, lumière claire chez Cécile
    const n1 = C.n[1], n2 = C.n[2], versMax = part(f1 * .3, f1 * .95), quitteMax = part(f1, f1 + n1 * .5), versCecile = part(f1 + n1 * .3, f1 + n1 * .95), quitteCecile = part(f2, f2 + n2 * .5), versAtelier = part(f2 + n2 * .4, f3);
    return { lum: [mix(mix(1, .62, versMax), mix(1, .75, quitteCecile), versCecile), mix(mix(.72, 1.06, versMax), .9, quitteMax), mix(.72, 1, versAtelier)], spot: [versCecile * (1 - quitteCecile), versMax * (1 - quitteMax * .75)],
      file: [mix(12.6, 4, part(f1 + n1 * .08, f1 + n1 * .8)), part(f1, f1 + n1 * .22) * (1 - part(f1 + n1 * .5, f1 + n1 * .85))] };
  }
  const arrive = part(f1 * .45, f1), q1 = part(f1, f1 + C.n[1] * .7), a1 = part(f1 + C.n[1] * .2, f2 - 6), q2 = part(f2, f2 + C.n[2] * .7), a2 = part(f2 + C.n[2] * .3, f3);
  return { lum: [mix(1, .66, q1), pos <= f1 ? mix(1, .7, part(0, f1)) : mix(mix(.7, 1, a1), .6, q2), mix(.72, 1, a2)], spot: [arrive * (1 - q1), a1 * (1 - q2)], file: [0, 0] };
}

const PENTE = 21; let salleEnCours = -1;
const barreSafari = $('meta[name=theme-color]'); let teinte = '';
const lisse = t => t * t * (3 - 2 * t);
const PENOMBRE = [64, 54, 47], LIN = [228, 221, 209], CHARBON = [35, 31, 27], PIERRE = [234, 228, 217];
function dessiner() {
  if (!C) return;
  const pas = C.pas || 1, pos = borne(etat.image, 0, C.cam.length - 1), bas = Math.floor(pos), haut = Math.min(bas + 1, C.cam.length - 1), c = C.cam[bas].map((v, n) => mix(v, C.cam[haut][n], pos - bas)), nuit = etat.nuit;
  L = Lmax * lisse(borne(pos / (C.n[0] - 1), 0, 1));                 // l'œil descend un peu : le sol prend 16 % de l'écran
  if (pos > C.n[0] + C.n[1] - 1) L = mix(Lmax, Lfin, lisse((pos - C.n[0] - C.n[1] + 1) / C.n[2]));
  S = regard(pos);
  let a = autour(Math.floor(pos / pas), -1), b = autour(Math.min(Math.floor(pos / pas) + 1, images.length - 1), 1); if (a < 0) a = b; if (b < 0) b = a; if (a < 0) return;
  const cle = [pos, nuit, a, b, etat.reveil, S].join();
  if (cle !== derniere) {
    const t = b > a ? (pos / pas - a) / (b - a) : 0, avance = pos >= avant ? 1 : -1; avant = pos;
    if (decor) {
      decor.peindre({ A: images[a], B: images[b], ca: C.cam[a * pas], cb: C.cam[b * pas], cam: c, part: t, f: C.fi || C.f, haut: C.hauti || C.haut, hor: C.hor, leve: L, cote: S, ...lumieres(pos), W, H, F });
      const s = images[(avance > 0 ? b : a) + avance]; if (s) decor.preparer(s);          // la suivante est prête avant qu'on en ait besoin
    } else {
      const n = t < .5 ? a : b, r = C.cam[n * pas], d = (c[1] < -2.5 ? C.mur : C.ym) - c[1], s = (d + c[1] - r[1]) / d * C.f / (C.fi || C.f), e = toile.width / W;
      pinceau.drawImage(images[n], (W / 2 + S - iw / 2 * s + (r[0] - c[0]) * F / d) * e, (H / 2 - L - iw / (C.hauti || C.haut) * C.hor * s + (c[2] - r[2]) * F / d) * e, iw * s * e, iw / (C.hauti || C.haut) * s * e);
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
  oeuvres.forEach((o, k) => {
    const la = C.la, [cx, cz] = C.cadres[k], q = etat['cartel' + k], g = etat['large' + k], ref = C.cam[arret(k)];
    const devant = fond(c, cx - la / 2, C.ym) > .3 && fond(c, cx + la / 2, C.ym) > .3, x0 = devant ? ecranX(c, cx - la / 2, C.ym) : 1e5, y0 = ecranY(c, cz + C.ha / 2, C.ym), w0 = c[3] && devant ? ecranX(c, cx + la / 2, C.ym) - x0 : la * F / (C.ym - c[1]);
    const [bg, bd] = g > .002 ? [0, W] : visible(c, k), ici = (k || retour() || pos < f2 - 1) && bg < W && bd > 0 && bd > bg && x0 < W && x0 + w0 > -W;
    o.el.style.visibility = ici ? 'visible' : 'hidden';
    if (!ici) { if (!o.video.paused) o.video.pause(); if (!o.video.muted) couper(o); o.mur.style.visibility = ''; return; }
    if (o.video.paused) o.video.play().catch(() => {});
    cacher(o.bords, bg, bd);
    if (c[3] && g < .002) coller(o.cadre, c, cx - la / 2, cz + C.ha / 2, la / o.fin.w, C.ym);
    else o.cadre.style.transform = `translate3d(${mix(x0, o.fin.x, g)}px,${mix(y0, o.fin.y, tel ? lisse(borne((g - .15) / .85, 0, 1)) : g)}px,0) scale(${mix(w0, o.fin.w, g) / o.fin.w})`;
    o.noir.style.opacity = tel ? lisse(borne(g / .4, 0, 1)) : 0;                                                // sur téléphone le mur devient uni autour du film : lin chez Cécile, charbon chez Max
    o.mur.style.visibility = q > .002 || !tel ? '' : 'hidden';
    if (!tel) poser(o.mur, c, ref, C.ym - (etroit ? .1 : 0), Lmax, vues.salle);
    const creux = etroit ? borne((c[0] - cx) * .012, -.05, .05) * (1 - g) : 0;                                  // le film est au fond du cadre : il glisse un peu derrière le passe-partout quand on marche
    o.video.style.transform = creux ? `translate3d(${creux * 100}%,0,0) scale(${1 + 2 * Math.abs(creux)})` : 'none';
    if (k) o.cartel.style.visibility = loin || pos >= (retour() ? f1 * .4 : f1 - 1) ? '' : 'hidden';
    o.papier.style.transform = tel ? `translate3d(0,${(1 - q) * 101}%,0)` : 'none';
  });
  if (pos > f2 - 1) { tarifs.style.visibility = 'visible'; cacher(bordsTarifs, visible(c, 2)[0], W); poser(murTarifs, c, C.cam[C.cam.length - 1], C.ym, Lfin); } else tarifs.style.visibility = 'hidden';
  /* menu : foncé dans la pénombre et chez Max, clair ailleurs ; la salle en cours est soulignée */
  barre.classList.toggle('sombre', enSalle && (etat.reveil < .55 || nuit > .5));
  const T = tl ? tl.time() : 0, ou = !enSalle && $('#contact').getBoundingClientRect().top < H * .5 ? 4 : tl && retour() ? (T < tl.labels.vue + D.marche / 2 ? 0 : T < tl.labels.repart + D.glisse * .32 ? 2 : T < tl.labels.sort + D.sortie / 2 ? 1 : 3) : !tl || T < tl.labels.vue + D.marche / 2 ? 0 : T < tl.labels.oeuvre2 - 1.1 * D.oeuvre / 2.1 - D.glisse / 2 ? 1 : T < tl.labels.tarifs - D.arret - D.glisse * .36 ? 2 : 3;
  if (ou !== salleEnCours) { salleEnCours = ou; liens.forEach((l, n) => n === ou ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current')); }
}
toile.addEventListener('webglcontextlost', e => e.preventDefault());
toile.addEventListener('webglcontextrestored', () => { decor.monter(); derniere = ''; dessiner(); });

/* ---------- le parcours ---------- */
/* longueurs en hauteurs d'écran ; petit écran : un à deux coups de pouce par étape */
const DUREES = { grand: { reveil: .55, marche: 1.6, oeuvre: 2.1, glisse: 1.8, tarifs: 1.1, arret: .25 }, petit: { reveil: .45, marche: .9, oeuvre: 1.25, glisse: .95, tarifs: .4, arret: .08 } };
/* téléphone : 0 → 45 % vers Max, 45 → 85 % retour chez Cécile, 85 → 100 % sortie vers L'Atelier ; le décor bouge toujours, jamais de fondu d'un bloc à l'autre */
function parcoursRetour() {
  tl?.scrollTrigger?.kill(); tl?.kill();
  D = { reveil: .45, marche: 1.15, oeuvre: 0, glisse: 1.3, sortie: tel ? .72 : .6 }; const TOTAL = tel ? 6.6 : 7.2, a = TOTAL * .45, b = TOTAL * .85, halteMax = a - D.reveil - D.marche, halteCecile = b - a - D.glisse;
  $('#visite').style.height = 100 + 98 * TOTAL + 'vh';
  const [n0, n1, n2] = C.n; Object.assign(etat, { mur: 0, reveil: 0, image: 0, nuit: 0, pierre: 0, large0: 0, cartel0: 0, large1: 0, cartel1: 0 });
  tl = gsap.timeline({ defaults: { ease: 'none' }, onUpdate: dessiner, scrollTrigger: { trigger: '#visite', start: 'top top', end: 'bottom bottom', scrub: calme ? true : .6, onToggle: s => { enSalle = s.isActive || s.progress < .5; dessiner(); } } });
  const oeuvre = (k, t, d) => tl.to(etat, { ['large' + k]: 1, duration: d * .27, ease: 'power1.out' }, t + d * .1).to(etat, { ['cartel' + k]: 1, duration: d * .2, ease: 'power1.out' }, t + d * .2)
    .to(etat, { ['cartel' + k]: 0, duration: d * .16 }, t + d * .74).to(etat, { ['large' + k]: 0, duration: d * .25, ease: 'power1.out' }, t + d * .72);
  let t = D.reveil; tl.addLabel('accueil', 0).addLabel('vue', t);
  tl.to(etat, { reveil: 1, duration: D.reveil }, 0).fromTo('.accroche', { autoAlpha: 1 }, { autoAlpha: 0, duration: D.reveil * .3 }, 0);
  tl.to(etat, { image: n0 - 1, duration: D.marche }, t).to(etat, { nuit: 1, duration: D.marche * .3 }, t + D.marche * .55); t += D.marche;
  tl.addLabel('oeuvre2', t + halteMax * .55); oeuvre(1, t, halteMax);
  tl.addLabel('repart', a).to(etat, { image: n0 + n1 - 1, duration: D.glisse }, a).to(etat, { nuit: 0, duration: D.glisse * .3 }, a + D.glisse * .35); t = a + D.glisse;
  tl.addLabel('oeuvres', t + halteCecile * .55); oeuvre(0, t, halteCecile);
  tl.addLabel('sort', b).to(etat, { image: n0 + n1 + n2 - 1, duration: D.sortie }, b).set(etat, { pierre: 1 }, b + D.sortie * .6).addLabel('tarifs', b + D.sortie + .02);
  tl.to(etat, { mur: 1, duration: TOTAL - b - D.sortie }, b + D.sortie);
}
function parcours() {
  if (retour()) return parcoursRetour();
  tl?.scrollTrigger?.kill(); tl?.kill();
  D = { ...DUREES[etroit ? 'petit' : 'grand'] }; if (etroit && !tel) D.tarifs = .9;        // demi-écran : le temps de passer d'une offre à l'autre
  $('#visite').style.height = etroit ? 100 + 98 * (D.reveil + D.marche + 2 * (D.oeuvre + D.glisse) + D.tarifs) + 'vh' : '';
  const [a, b, c] = C.n; Object.assign(etat, { mur: 0, reveil: 0, image: 0, nuit: 0, pierre: 0, large0: 0, cartel0: 0, large1: 0, cartel1: 0 });
  tl = gsap.timeline({ defaults: { ease: 'none' }, onUpdate: dessiner, scrollTrigger: { trigger: '#visite', start: 'top top', end: 'bottom bottom', scrub: calme ? true : .6, onToggle: s => { enSalle = s.isActive || s.progress < .5; dessiner(); } } });
  const u = D.oeuvre / 2.1, oeuvre = (k, t) => {
    tl.to(etat, { ['large' + k]: 1, duration: .6 * u, ease: 'power1.out' }, t)
      .to(etat, { ['cartel' + k]: 1, duration: .45 * u, ease: 'power1.out' }, t + (tel ? .25 : .4) * u)
      .to(etat, { ['cartel' + k]: 0, duration: tel ? .3 * u : .01, ease: 'none' }, t + (tel ? 1.45 : 3) * u)
      .to(etat, { ['large' + k]: 0, duration: .5 * u, ease: 'power1.out' }, t + 1.4 * u);
  };
  const nuit = (v, t) => tl.to(etat, { nuit: v, duration: D.glisse * (v ? .5 : .42) }, t + D.glisse * (v ? .5 : .16));   // vers Max : seconde moitié de la marche ; vers les tarifs : plus tôt, pour lire les prix en arrivant
  let t = D.reveil; tl.addLabel('accueil', 0).addLabel('vue', t);
  tl.to(etat, { reveil: 1, duration: D.reveil }, 0).fromTo('.accroche', { autoAlpha: 1 }, { autoAlpha: 0, duration: D.reveil * .3 }, 0);
  tl.to(etat, { image: a - 1, duration: D.marche }, t); t += D.marche; tl.addLabel('oeuvres', t + 1.1 * u); oeuvre(0, t + .25 * u); t += D.oeuvre;
  tl.to(etat, { image: a + b - 1, duration: D.glisse }, t); nuit(1, t); t += D.glisse; tl.set(etat, { pierre: 1 }, t).addLabel('oeuvre2', t + 1.1 * u); oeuvre(1, t + .25 * u); t += D.oeuvre;
  tl.to(etat, { image: a + b + c - 1, duration: D.glisse }, t); nuit(0, t); t += D.glisse; tl.addLabel('tarifs', t + D.arret);
  tl.to(etat, { mur: 1, duration: D.tarifs }, t);
}

/* ---------- défilement doux ---------- */
const lenis = calme || !window.Lenis ? null : new Lenis({ lerp: .12, wheelMultiplier: .9, syncTouch: false });
if (lenis) { lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
function aller(nom) {
  let y = 0;
  if (nom === 'contact') y = $('#contact').getBoundingClientRect().top + scrollY;
  else if (nom !== 'accueil') { const s = tl.scrollTrigger; y = s.start + (s.end - s.start) * tl.labels[nom] / tl.duration(); }
  lenis ? lenis.scrollTo(y, { duration: 2.2, easing: t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2 }) : scrollTo(0, y);
}
$$('[data-vers]').forEach(l => l.addEventListener('click', e => { e.preventDefault(); if (l.dataset.offre) $('#offre').value = l.dataset.offre; aller(l.dataset.vers); }));

/* ---------- son, lumière, formulaire ---------- */
function couper(o) { o.video.muted = true; o.son.textContent = 'Activer le son'; o.son.setAttribute('aria-pressed', 'false'); }
oeuvres.forEach(o => o.son.addEventListener('click', () => {
  if (!o.video.muted) return couper(o);
  o.video.muted = false; o.video.currentTime = 0; o.video.play().catch(() => couper(o)); o.son.textContent = 'Couper le son'; o.son.setAttribute('aria-pressed', 'true');
}));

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
const format = matchMedia('(max-aspect-ratio: 85/100)'), petit = matchMedia('(max-width: 899px)');
function installer() {
  tel = format.matches; etroit = petit.matches; const f = tel ? 'tel' : 'ordi';
  C = window.CAMERAS[!tel && etroit ? 'etroit' : f];
  decor?.placer(OBJETS[f]);
  etat.image = 0; charger('marche-' + (tel ? 'mobile' : etroit ? 'etroit' : f), Math.floor((C.cam.length - 1) / (C.pas || 1)) + 1); oeuvres.forEach(o => [o.cartel, o.papier, o.mur].forEach(e => e.removeAttribute('style'))); derniere = '';
  parcours(); mesurer(); ScrollTrigger.refresh();
}
let largeur = innerWidth;
addEventListener('resize', () => { if (C && (innerWidth !== largeur || !tel)) { largeur = innerWidth; mesurer(); } });
format.addEventListener('change', installer); petit.addEventListener('change', installer);
installer();
{
  document.fonts?.ready.then(() => { mesurer(); ScrollTrigger.refresh(); });
  ScrollTrigger.create({ trigger: '#contact', start: 'top 50%', onToggle: () => dessiner() });      // le menu ne souligne Contact qu'une fois le formulaire à l'écran
  gsap.from('.contact .l i', { yPercent: 140, duration: 1.3, ease: 'power4.out', stagger: .12, clearProps: 'all', scrollTrigger: { trigger: '.contact', start: 'top 65%' } });
}
}
