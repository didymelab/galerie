/* La visite : une seule marche filmée dans la galerie (images calculées), pilotée par le défilement.
   Tous les écrans : la salle des maquettes (cadres et îlot à toucher), puis 01, 02 et 03 dans l'ordre. La caméra va toujours de gauche à droite, jamais de retour. Les films ne quittent jamais leur cadre. */
{
const { contact: CONTACT, oeuvres: CLIENTS, cadres: CADRES, nuancier: NUANCIER, offres: OFFRES, options: OPTIONS, optionsNote, note, teintes: TEINTES } = window.CONTENU;      // tout se change dans contenu.js

gsap.registerPlugin(ScrollTrigger); gsap.config({ force3D: true });
ScrollTrigger.config({ ignoreMobileResize: true });
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mix = (a, b, t) => a + (b - a) * t, borne = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---------- le contenu de contenu.js, posé dans la page ---------- */
const sur = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), liste = l => l.map(t => `<li>${sur(t)}</li>`).join('');
$$('[data-oeuvre]').forEach(el => { const o = CLIENTS[el.dataset.oeuvre]; el.insertAdjacentHTML('afterbegin', `<p class="salle-num">Salle ${sur(o.salle)}</p><h2>${sur(o.nom)}</h2><p class="quoi">${sur([o.metier, o.lieu].filter(Boolean).join(', '))}</p><p class="texte">${sur(o.texte)}</p><dl>${o.infos.map(([a, b]) => `<div><dt>${sur(a)}</dt><dd>${sur(b)}</dd></div>`).join('')}</dl><p class="actions">${o.lien ? `<a href="${sur(o.lien)}" target="_blank" rel="noopener">${sur(o.lienTexte)}</a>` : `<span>${sur(o.lienTexte)}</span>`}<button type="button" class="voir">Voir le film</button></p>`); });
$$('.offre').forEach((b, n) => { const o = OFFRES[n]; b.innerHTML = `<span class="nom">${sur(o.nom)}</span><span class="prix">${sur(o.prix)}</span><span class="phrase">${sur(o.phrase)}</span><span class="ecart">${sur(o.ecart)}</span><span class="ouvrir">Détail et options</span>`; });
/* les quatre cadres de l'entrée : visuel, légende et cartel viennent tous de contenu.js */
/* l'écriteau : la petite plaque posée à côté du cadre, lisible de loin ; le cartel complet prend le relais à l'arrêt */
['#oeuvres', '#oeuvre2'].forEach((s, k) => { const o = CLIENTS[k]; $(s + ' .cadre').insertAdjacentHTML('afterend', `<p class="ecriteau" aria-hidden="true"><b>${sur(o.nom)}</b><span>${sur(o.metier)}</span></p>`); });
/* un cadre sans film (anime: false dans contenu.js) montre son image, immobile */
['#oeuvres', '#oeuvre2'].forEach((s, k) => { if (CLIENTS[k].anime) return; const v = $(s + ' video'), i = new Image(); i.className = 'toile'; i.alt = CLIENTS[k].nom; i.src = v.getAttribute('poster'); v.replaceWith(i); });
const VISUELS = {
  image: v => `<img class="plein" alt="" src="${sur(v.src)}" style="object-position:${sur(v.cadrage || 'center')}">`,
  film: v => `<video class="plein" src="${sur(v.src)}"${v.affiche ? ` poster="${sur(v.affiche)}"` : ''} muted loop autoplay playsinline style="object-position:${sur(v.cadrage || 'center')}"></video>`,
  page: v => `<p class="ens">${sur(v.enseigne)}</p>${v.menu ? `<p class="men">${v.menu.map(sur).join(' &nbsp; ')}</p>` : ''}<img alt="" src="${sur(v.src)}"><h3>${sur(v.titre)}</h3>${v.texte ? `<p>${sur(v.texte)}</p>` : ''}${v.bouton ? `<p class="bt">${sur(v.bouton)}</p>` : ''}${v.pied ? `<p class="fil">${sur(v.pied)}</p>` : ''}`,
  esquisse: v => `<svg viewBox="0 0 90 160" preserveAspectRatio="none" aria-hidden="true"><path vector-effect="non-scaling-stroke" d="M12 14h66v132H12zM12 26h66M12 78h66M18 84h26v30H18zM50 84h22M50 90h22M50 96h14M12 14l66 64M78 14L12 78M12 124h66"/></svg><h3>${sur(v.titre)}</h3>`
}, classeVisuel = v => v.type === 'page' ? (v.plein ? 'mesure' : 'simple') : v.type === 'esquisse' ? 'vide' : '';
$('.ilot').insertAdjacentHTML('beforebegin', CADRES.map((o, k) => `<div class="cadre etude"><div class="site ${classeVisuel(o.visuel)}">${VISUELS[o.visuel.type](o.visuel)}</div><div class="voile"></div><button type="button" class="ouvre" data-cible="${k}" aria-label="Voir ${sur(o.titre)}"></button></div>`).join(''));
$('#maquettes .legendes').innerHTML = CADRES.map(o => `<p class="plaque">${sur(o.titre)}${o.prix ? ` <b>${sur(o.prix)}</b>` : ''}</p>`).join('');
$('#fiche-ilot').insertAdjacentHTML('beforebegin', CADRES.map((o, k) => `<aside class="fiche papier" data-fiche="${k}" aria-label="${sur(o.titre)}" inert><h2>${sur(o.titre)}</h2>${o.cartel.ligne ? `<p class="quoi">${sur(o.cartel.ligne)}</p>` : ''}<p class="texte">${sur(o.cartel.texte)}</p><p class="actions"><button type="button" class="retour">Retour</button>${o.cartel.lien ? `<a href="${sur(o.cartel.lien)}" target="_blank" rel="noopener">${sur(o.cartel.lienTexte)}</a>` : o.cartel.offre >= 0 ? `<button type="button" data-detail="${o.cartel.offre}">Ce qui est compris</button>` : '<a href="#contact" data-vers="contact">En parler</a>'}</p></aside>`).join(''));
$('#fiche-ilot h2').textContent = NUANCIER; $('#fiche-ilot').setAttribute('aria-label', NUANCIER);
$('#detail .deux').innerHTML = OFFRES.map(o => `<section><h3>${sur(o.nom)} <b>${sur(o.prix)}</b></h3>${o.intro ? `<p>${sur(o.intro)}</p>` : ''}<ul>${liste(o.compris)}</ul><a href="#contact" data-vers="contact" data-offre="${sur(o.nom)}">En parler</a></section>`).join('');
$('#detail .options ul').innerHTML = liste(OPTIONS); $('#detail .options p').textContent = optionsNote; $('#detail .note').textContent = note;
$('.teintes').innerHTML = TEINTES.map(t => `<li><i style="background:${sur(t.hex)}"></i>${sur(t.nom)}<span>${sur(t.role)}</span></li>`).join('');
$('.nuancier').innerHTML = TEINTES.map(t => `<p class="echantillon${t.clair ? ' clair' : ''}" style="--teinte:${sur(t.hex)}"><b>${sur(t.nom)}</b><span>${sur(t.hex)}</span></p>`).join('');

const salle = $('#salle'), toile = $('#film'), decor = window.DECOR(toile), pinceau = decor ? null : toile.getContext('2d', { alpha: false });
const nuitEl = $('.nuit'), nuitDedans = $('.nuit > div'), nuitImg = $('.nuit img'), rai = $('.faisceau'), tarifs = $('#tarifs'), barre = $('.barre'), salon = $('#salon'), liens = [...$$('.barre a')], offres = [...$$('.offre')], salleM = $('#maquettes'), bordsM = [...$$('#maquettes .bord')], murM = $('#maquettes .mur'), nuancier = $('.nuancier'), echantillons = [...$$('.echantillon')], etudes = [...$$('.etude')], plaques = [...$$('.plaque')], ilot = $('.ilot'), choix = $('.choix-cadres'), choixIlot = $('.choix-ilot'), fiches = [...$$('.fiche')], detail = $('#detail'), bordsTarifs = [...$$('#tarifs .bord')], murTarifs = $('#tarifs .mur');
const oeuvres = [$('#oeuvres'), $('#oeuvre2')].map((el, k) => ({ k, el, bords: [...el.querySelectorAll('.bord')], cadre: el.querySelector('.cadre'), mur: el.querySelector('.mur'), video: el.querySelector('.toile'), anime: CLIENTS[k].anime, ecriteau: el.querySelector('.ecriteau'), cartel: el.querySelector('.cartel'), papier: el.querySelector('.papier'), voiles: [...el.querySelectorAll('.voile')] }));

/* ce que le défilement anime */
const etat = { reveil: 0, sas: 0, lien: 0, zoom: 0, foc: 0, choix: 0, image: 0, nuit: 0, pierre: 0, film0: 0, cartel0: 0, film1: 0, cartel1: 0, survol0: 0, survol1: 0, mur: 0 }, NEUF = { ...etat };
let C, W, H, iw, ih, ox, oy, F, tel, images = [], derniere = '', avant = 0, L = 0, Lmax = 0, Lfin = 0, leves = [0, 0], arrets = [0, 0], S = 0, etroit = false, D, vises = 0, ouverte = -1, umax = [1, 1, 1, 1, 1], Lzoom = [0, 0, 0, 0, 0], Szoom = [0, 0, 0, 0, 0], vues = { salle: 0, mur: 0 }, tl, st, enSalle = true, qualite = 2;

/* ---------- images de la marche : quelques-unes d'abord, puis toutes les autres ---------- */
function charger(dossier, marche) {                  // seules les images dont la caméra se sert sont demandées
  const s0 = marche + C.nOeil, pal = C.palier, utile = i => i < marche ? !!C.cam[i * C.pas] : i >= s0 && (i < s0 + C.sas.length || i >= s0 + C.nSas), total = s0 + C.nSas + C.vers.reduce((n, v) => n + v.length - 1, 0), lot = images = Array.from({ length: total }, () => null), ordre = [s0, s0 + pal, s0 + C.ilot, s0 + C.sas.length - 1, ...C.relaisM.map(n => n / C.pas)], vu = new Set(ordre), plus = (a, b, pas) => { for (let i = a; i < b; i += pas) if (utile(i) && !vu.has(i)) { vu.add(i); ordre.push(i); } };
  plus(s0, s0 + C.sas.length, 4); plus(s0 + C.nSas, total, 2); plus(s0, total, 1);
  nMarche = marche;
  for (const pas of [marche, 16, 8, 4, 2, 1]) for (let i = 0; i < marche; i += pas) if (utile(i) && !vu.has(i)) { vu.add(i); ordre.push(i); }
  let n = 0;
  const suivante = () => {
    if (lot !== images || n >= ordre.length) return;
    const i = ordre[n++], im = new Image();
    im.onload = async () => { try { await im.decode(); } catch {} if (lot !== images) return; lot[i] = im; if (i >= marche || etat.lien < 1 || Math.abs(i - etat.image / C.pas) < 17) { derniere = ''; dessiner(); } suivante(); };
    im.onerror = suivante;
    if (window.IMAGE) window.IMAGE(dossier, i).then(u => { im.src = u; }, suivante); else im.src = `${dossier}/${String(i).padStart(3, '0')}.webp`;
  };
  for (let k = 0; k < 6; k++) suivante();
}
let nMarche = 0;
const autour = (i, pas, a = 0, b = nMarche - 1) => { while (i >= a && i <= b && !images[i]) i += pas; return i >= a && i <= b ? i : -1; };

/* la salle des maquettes a ses propres images : le trajet d'entrée, et une approche pour chaque cadre et pour l'îlot */
const ILOT = 4;                                       // les quatre cadres : 0 à 3 ; l'îlot : 4
/* une approche avance d'un pas régulier, même quand elle part de plus loin (écran étroit) : part du chemin -> rang dans la liste d'images */
function rang(v, u) { const m = v.length - 1, y = mix(v[0][1], v[m][1], u); let i = 0; while (i < m - 1 && v[i + 1][1] < y) i++; return (i + borne((y - v[i][1]) / (v[i + 1][1] - v[i][1]), 0, 1)) / m; }
const auRang = (v, u) => { const p = rang(v, u) * (v.length - 1), i = Math.min(Math.floor(p), v.length - 2); return v[i].map((a, k) => mix(a, v[i + 1][k], p - i)); };
/* où l'on s'arrête devant les quatre cadres : au plus près, à condition que tous tiennent en entier entre le menu et le bas de l'écran */
function placerPalier() {
  C.palierMax ??= C.palier; const demi = C.lm / 2 + C.deh, larg = Math.max(...C.maq.map(x => Math.abs(x - C.axe))) + demi, haut = Math.max(...C.mz) + C.hm / 2 + C.deh + .16, bas = Math.min(...C.mz) - C.hm / 2 - C.deh - .05, bord = Math.min(20, W * .028);
  let p = C.palierMax; const tient = ([, y, z]) => { const e = F / (C.ym - y); return larg * e <= W / 2 - bord && (haut - z) * e <= H / 2 - sousMenu() && (z - bas) * e <= H / 2 - (tel ? 96 : 112); };
  while (p > 3 && !tient(C.sas[p])) p--;
  /* devant l'îlot : les quatre cadres tiennent encore en entier d'un bord à l'autre, la rangée du haut reste entière sous la barre, le meuble entier au-dessus de son bouton. Le regard peut se lever un peu, dans la marge des images */
  const hi = F / (C.fo * C.hauto), marge = Math.max(0, hi * C.hor - H / 2 - 4); C.sommet = haut; C.cacheBarre = Math.max(...C.maq) + demi; C.margeHaut = marge;
  const trop = ([, y, z]) => (haut - z) * F / (C.ym - y) - (H / 2 - sousMenu() - 8), pied = ([, y, z]) => z * F / (YI - y), bouton = choixIlot.offsetTop - H / 2 - (tel ? 22 : 18);
  C.ilotMax ??= C.ilot; const i0 = tel ? 1 : 2; let i = C.ilotMax;
  while (i > 3 && (larg * F / (C.ym - C.sas[i][1]) > W / 2 - bord || trop(C.sas[i]) > marge || pied(C.sas[i]) + Math.max(0, trop(C.sas[i])) > bouton)) i--;
  C.ilot = i; C.palier = p = Math.min(p, i - i0); for (const v of C.vers.slice(0, ILOT)) v[0] = C.sas[p]; C.vers[ILOT][0] = C.sas[i];
  /* en quittant l'îlot, la caméra ne s'approche plus des cadres : elle part tout de suite vers la droite, et saute les vues où ils passeraient sous la barre */
  const a = i; let j = C.ilotMax + 1; while (j < C.sas.length - 1 && trop(C.sas[j]) > marge) j++;
  C.route = C.sas.map((_, n) => n).filter(n => n <= a || n >= j);
  /* pendant le grand pas, l'œil suit la ligne droite, mais l'image vient des vues voisines : l'îlot garde son vrai relief. On ne prend que celles qui remplissent l'écran jusqu'en haut */
  C.relais = [[0, a]]; for (let n = C.ilotMax + 1; n < j; n++) { const A = C.sas[a], B = C.sas[j], q = (C.sas[n][0] - A[0]) / (B[0] - A[0]), c = A.map((v, k) => mix(v, B[k], q)); if (q > 0 && q < 1 && (H / 2 + borne(trop(c), 0, marge)) / F * (C.ym - c[1]) < C.hor / (C.fo * C.hauto) * (C.ym - C.sas[n][1]) * .985) C.relais.push([q, n]); } C.relais.push([1, j]);
  const pasDe = (m, n) => Math.hypot(C.sas[m][0] - C.sas[n][0], C.sas[m][1] - C.sas[n][1]); C.saut = [a, pasDe(a, j) / pasDe(j, j < C.sas.length - 1 ? j + 1 : j - 1)]; C.long = C.route.length - 2 + C.saut[1];      // le grand pas compte pour sa vraie longueur : l'allure reste égale
}
/* où en est l'œil dans l'entrée, sans compter l'approche d'un cadre */
function poseSas() {
  const cams = C.route, x = Math.min(etat.sas, 1) * C.long, [a, l] = C.saut, p = Math.min(x <= a ? x : x < a + l ? a + (x - a) / l : x - l + 1, cams.length - 1), i = Math.min(Math.floor(p), cams.length - 2);
  return [0, 1, 2, 3].map(k => mix(C.sas[cams[i]][k] || 0, C.sas[cams[i + 1]][k] || 0, p - i));
}
/* de la galerie à l'œuvre 01 : toujours de gauche à droite (x ne fait que croître). Les images viennent des vues calculées les plus proches, l'œil ne passe pas par elles */
function lien() {
  const q = etat.lien, A = C.sas[C.sas.length - 1], B = C.vue[arrets[0]], s = nMarche + C.nOeil + C.sas.length - 1, f0 = [C.fo, C.hauto], f1 = [C.fi || C.f, C.hauti || C.haut];
  const l = [[0, s, A, f0], ...C.relaisM.filter(n => n < arrets[0] - 2).map(n => [(C.cam[n][1] - A[1]) / (B[1] - A[1]), n / C.pas, C.cam[n], f1]), [1, Math.floor(arrets[0] / C.pas), C.cam[Math.floor(arrets[0] / C.pas) * C.pas], f1]].filter(v => images[v[1]]);
  const c = [0, 1, 2, 3].map(k => mix(A[k] || 0, B[k] || 0, [1 - (1 - q) ** 3, q, q, q * q][k])); if (!l.length) return { c, ca: A, cb: A, a: s, b: s, t: 0, fa: f0, fb: f0 };
  let h = 0; while (h < l.length - 2 && l[h + 1][0] < q) h++; const g = l[h], d = l[h + 1] || g;
  return { c, ca: g[2], cb: d[2], a: g[1], b: d[1], t: d === g ? 0 : borne((q - g[0]) / (d[0] - g[0]), 0, 1), fa: g[3], fb: d[3], K: images[s] && { im: images[s], c: A, f: f0 } };
}
/* approcher un cadre : une seule courbe douce de l'arrêt au cadre, sans virage, et un cadre qui grandit à allure régulière (on ralentit en arrivant près du mur).
   part() donne la part du chemin faite ; le regard et la hauteur suivent exactement la même part */
const murDe = v => v < ILOT ? C.ym : YP;
function part() { const v = vises, a = murDe(v) - C.vers[v][0][1], b = murDe(v) - auRang(C.vers[v], umax[v])[1], z = borne(etat.zoom, 0, 1); return Math.abs(a - b) < .01 ? z : (a - a * (b / a) ** z) / (a - b); }
function approche(pose) {
  const v = vises, l = C.vers[v], B = auRang(l, umax[v]), q = part(), qx = q * (.55 + .45 * q), c = l[0].map((a, k) => mix(a, B[k], k ? q : qx)), s0 = nMarche + C.nOeil, d = s0 + C.nSas + C.vers.slice(0, v).reduce((n, x) => n + x.length - 1, 0);
  /* les images les plus proches de l'œil : celles de l'entrée tant qu'on est dans l'axe, puis celles de ce cadre. Le passage de l'une à l'autre est bref, sinon le meuble se voit en double */
  const n0 = v === ILOT ? C.ilot : C.palier, n1 = v === ILOT ? C.ilotMax : C.palierMax, vues = []; for (let n = n0; n <= n1; n++) vues.push([C.sas[n], s0 + n]); for (let n = 1; n < l.length; n++) if (l[n][1] > C.sas[n1][1] + .01) vues.push([l[n], d + n - 1]);
  const la = vues.filter(x => images[x[1]]); if (!la.length) return { c, ca: l[0], cb: l[0], a: s0 + n0, b: s0 + n0, t: 0 };
  let i = 0; while (i < la.length - 2 && la[i + 1][0][1] <= c[1]) i++; const g = la[i], h = la[i + 1] || g, t = g === h ? 0 : borne((c[1] - g[0][1]) / (h[0][1] - g[0][1]), 0, 1);
  return { c: c.map((x, k) => x + pose[k] - l[0][k]), ca: g[0], cb: h[0], a: g[1], b: h[1], t: lisse(borne((t - .5) / .4 + .5, 0, 1)) };      // le recul du cadre et la marche avancent en même temps
}
function piste() {
  const s0 = nMarche + C.nOeil; let cams, u, num; const pose = poseSas();
  if (etat.zoom > 0) return approche(pose);
  if (etat.sas < 1) { cams = C.route.map(n => C.sas[n]); num = i => s0 + C.route[i]; const x = etat.sas * C.long, [a, l] = C.saut; u = (x <= a ? x : x < a + l ? a + (x - a) / l : x - l + 1) / (cams.length - 1); } else return etat.lien < 1 ? lien() : null;
  const m = cams.length - 1, p = u * m, bas = Math.min(Math.floor(p), m - 1); let i = bas, j = bas + 1;
  while (i > 0 && !images[num(i)]) i--; while (j < m && !images[num(j)]) j++;
  if (!images[num(i)]) i = j; if (!images[num(j)]) j = i;
  if (bas === C.saut[0] && C.relais.length > 2) {
    const l = C.relais.filter(([, n]) => images[s0 + n]), q = p - bas; if (l.length > 1) { let h = 0; while (h < l.length - 2 && l[h + 1][0] < q) h++; const [qa, na] = l[h], [qb, nb] = l[h + 1]; return { c: cams[bas].map((v, k) => mix(v, cams[bas + 1][k], q)), ca: C.sas[na], cb: C.sas[nb], a: s0 + na, b: s0 + nb, t: borne((q - qa) / (qb - qa), 0, 1) }; }
  }
  let t = j > i ? (p - i) / (j - i) : 0; if (Math.abs(cams[i][0] - cams[j][0]) > 1) t = lisse(borne((t - .5) / .24 + .5, 0, 1));      // deux vues éloignées : l'une puis l'autre, sinon le relief des cadres se voit en double
  return { c: cams[bas].map((v, k) => mix(v, cams[bas + 1][k], p - bas)), ca: cams[i], cb: cams[j], a: num(i), b: num(j), t };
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
const HAUT = 3.56, BAS = .36, AIR = 22, arret = k => arrets[k], sousMenu = () => barre.offsetTop + barre.offsetHeight + 10;
function placerArrets() {
  W = salle.clientWidth; H = salle.clientHeight; iw = Math.max(W, H * C.ratio); F = C.f * iw;
  placerPalier();
  /* le point de vue ne recule jamais vers la gauche : son x est au plus celui de tout ce qui suit (les images, elles, gardent leur propre position) */
  let xm = 1e9; C.vue = C.cam.map(c => c && [...c]); for (let i = C.vue.length - 1; i >= 0; i--) if (C.vue[i]) C.vue[i][0] = xm = Math.min(xm, C.vue[i][0]);
  for (let i = 1, d = -1; i < C.vue.length; i++) if (C.vue[i]) { if (d >= 0) for (let j = d + 1; j < i; j++) C.vue[j] = C.vue[d].map((v, n) => mix(v, C.vue[i][n], (j - d) / (i - d))); d = i; }      // entre deux vues calculées, l'œil glisse de l'une à l'autre
  /* téléphone couché : il faut beaucoup plus de recul. On s'arrête plus tôt ; la fiche de Max passe alors à gauche de son cadre (style.css) */
  const couche = !tel && H < 480, entier = p => (HAUT - BAS) * F / (C.ym - C.cam[p][1]) <= H - sousMenu() + 5;
  if (couche) { const f0 = C.n[0] - 1, f1 = f0 + C.n[1]; let a = f0, b = f1; for (let p = f0; p > f0 - 22 && !entier(a); p--) if (C.cam[p]) a = p; for (let p = f1; p > f1 - 20 && !entier(b); p--) if (C.cam[p]) b = p; arrets = [a, b]; return; }      // certaines vues n'existent pas : on les saute
  arrets = [0, 1].map(k => { const fin = C.n[0] - 1 + k * C.n[1]; const bas = tel ? oeuvres[k].cartel.offsetHeight + AIR : 8; let p = fin; while (p > fin - (tel ? 22 : 15) && (HAUT - BAS) * F / (C.ym - C.cam[p][1]) > H - sousMenu() - bas) p--; return p; });
}
/* dans la salle des cadres, l'œil se lève juste ce qu'il faut pour que la rangée du haut reste sous la barre */
const leverEntree = c => borne((C.sommet - c[2]) * F / (C.ym - c[1]) - (H / 2 - sousMenu() - 8), 0, C.margeHaut) * (1 - lisse(borne((c[0] - C.axe) / (C.cacheBarre - C.axe + barre.offsetWidth / 2 * (C.ym - c[1]) / F) - .6, 0, .6) / .6));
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
  const bord = (c, k, sens) => ecranX(c, C.cadres[k][0] + sens * demi, C.ym) + sens * marge;
  const jeuO = Math.max(0, (iw * C.f / C.fo - W) / 2);      // l'entrée est dans l'axe de la salle : rien à recaler, l'îlot reste au milieu sur tous les écrans
  placerFiches(jeuO);
  vues = { salle: tel || jeu <= 0 ? 0 : cale(Math.max(0, -bord(C.vue[arret(0)], 0, -1))), mur: 0 };
}
function regard(pos) {
  if (etat.zoom > 0) return mix(0, Szoom[vises], part());
  if (etat.lien < 1) return mix(0, vues.salle, lisse(etat.lien));
  const f2 = C.n[0] + C.n[1], n = C.cam.length;
  if (pos <= f2 - 1) return vues.salle;
  return mix(vues.salle, vues.mur, lisse((pos - f2 + 1) / (n - f2)));
}

/* où s'arrête l'approche de chaque cadre, et où se pose sa fiche : à côté sur grand écran, en dessous sur téléphone */
const YI = 7.48, YP = 7.84, PLAQUE = { l: .36, h: .5, z: .988, x: [-.44, 0, .44] }, LP = .62;      // l'îlot (face avant) et ses trois plaques debout, en mètres
function placerFiches(jeuO) {
  const menu = sousMenu();
  C.vers.forEach((cams, k) => {
    const f = fiches[k], A = cams[0], B = cams[cams.length - 1], cadre = k < ILOT, y = cadre ? C.ym : YP, x = cadre ? C.maq[k] : C.axe, z = cadre ? C.mz[k] + .07 : PLAQUE.z, l = cadre ? C.lm + 2 * C.deh : 1.34, h = cadre ? C.hm + 2 * C.deh + .24 : .6;
    f.style.left = f.style.right = f.style.top = f.style.width = '';
    const libreH = (tel ? H - f.offsetHeight : H) - menu - 14, libreL = tel ? W - 32 : W * .54;
    let u = 1; const d = u => y - mix(A[1], B[1], u); while (u > .3 && (h * F / d(u) > libreH || l * F / d(u) > libreL)) u -= .02;
    umax[k] = u; const c = auRang(cams, u), e = F / d(u);
    Lzoom[k] = H / 2 - (z - c[2]) * e - (menu + libreH / 2);
    S = 0; if (tel) { Szoom[k] = borne(W / 2 - ecranX(c, x, y), -jeuO, jeuO); return; }      // écran peu haut : on s'arrête avant la fin du trajet, le regard finit de se tourner vers le cadre
    /* cadre et fiche forment un groupe centré ; la fiche va du côté du mur libre, jamais sur le cadre voisin */
    const trou = Math.max(22, W * .03), lf = k === 1 || k === 2 ? borne((C.maq[2] - C.maq[1] - l) * e - trou - 10, 270, 400) : Math.min(400, W * .36), g = Math.max(18, (W - l * e - trou - lf) / 2), droite = k === 0 || k === 2, X = droite ? W - g - l * e / 2 : g + l * e / 2;
    S = 0; Szoom[k] = borne(X - ecranX(c, x, y), -jeuO, jeuO); const reel = ecranX(c, x, y) + Szoom[k];
    f.style.width = lf + 'px'; f.style.left = (droite ? reel - l * e / 2 - trou - lf : reel + l * e / 2 + trou) + 'px'; f.style.top = menu + libreH / 2 + 'px';
  });
}
function mesurer() {
  W = salle.clientWidth; H = salle.clientHeight;
  const ecran = Math.min(devicePixelRatio || 1, qualite, Math.max(1, 1900 / W)); toile.width = W * ecran; toile.height = H * ecran;
  iw = Math.max(W, H * C.ratio); ih = iw / C.ratio; ox = (W - iw) / 2; oy = (H - ih) / 2; F = C.f * iw;
  const e0 = F / (C.ym - C.cam[arret(0)][1]);
  Lmax = tel ? 0 : Math.max(-Math.max(0, iw / C.haut * C.hor - H / 2), Math.min(borne(1.74 * e0 - H * .34, 0, ih * .115), H / 2 - (HAUT - 1.74) * e0 - sousMenu()));      // jamais la lampe du cadre sous le menu
  cadrer();
  const ln = iw * C.f / C.fo; Object.assign(nuitImg.style, { left: W / 2 - ln / 2 + 'px', width: ln + 'px', height: ln / C.hauto + 'px', top: H / 2 - ln / C.hauto * C.hor + 'px' });      // la pénombre, posée exactement sur la vue de départ
  const fin = C.cam[C.cam.length - 1], ep = F / (C.yq - fin[1]), bas = barre.getBoundingClientRect().bottom + 16, sommet = C.pan[0][1] + C.pan[0][3] / 2, haut = H / 2 - Lmax - (sommet - fin[2]) * ep;
  Lfin = tel ? 0 : Lmax - borne(bas - haut, 0, Math.max(0, iw / C.haut * C.hor - H / 2 + Lmax));      // écran très bas (téléphone couché) : dans L'Atelier l'œil remonte, les panneaux passent sous le menu
  if (!tel && H < 480 && haut > bas) Lfin = Lmax + borne(haut - bas, 0, Math.max(0, iw / C.haut * (1 - C.hor) - H / 2 - Lmax));      // et si les panneaux dépassent en bas, l'œil descend : les deux prix restent entiers
  S = 0; offres.forEach((o, n) => { const [px, pz, pl, ph] = C.pan[n]; Object.assign(o.style, { left: ecranX(fin, px - pl / 2, C.yq) + 'px', top: H / 2 - Lfin - (pz + ph / 2 - fin[2]) * ep + 'px', width: pl * ep + 'px', height: ph * ep + 'px' }); });      // les deux offres, écrites sur les deux panneaux debout de l'îlot
  {                                                // les cadres et les plaques de teinte sont dessinés à leur plus grande taille, celle de l'approche : jamais de texte agrandi, donc jamais flou
    const P = C.sas[C.palier], e = F / (C.ym - P[1]);
    etudes.forEach((o, k) => { const v = C.vers[k], w = C.lm * F / (C.ym - auRang(v, umax[k])[1]); o.grand = o.w = w; o.style.width = w + 'px'; o.style.height = w * C.hm / C.lm + 'px'; }); fixe = false;
    plaques.forEach((p, k) => Object.assign(p.style, { left: (!tel && H < 480 && k === 1 ? Math.min(ecranX(P, C.maq[k], C.ym), ecranX(P, C.axe - 1, YI) - p.offsetWidth / 2 - 5) : ecranX(P, C.maq[k], C.ym)) + 'px', top: H / 2 - (C.mz[k] - C.hm / 2 - C.deh - (tel ? .022 : .04) - P[2]) * e + 'px', visibility: ecranX(P, C.maq[k], C.ym) + p.offsetWidth / 2 > W - 8 ? 'hidden' : '' }));      // une légende qui ne tient pas en entier ne se montre pas
    const q = C.pres = auRang(C.vers[ILOT], umax[ILOT]), z = F / (YP - q[1]); S = Szoom[ILOT];
    echantillons.forEach((o, k) => Object.assign(o.style, { left: ecranX(q, C.axe + PLAQUE.x[k] - PLAQUE.l / 2, YP) + 'px', top: H / 2 - Lzoom[ILOT] - (PLAQUE.z + PLAQUE.h / 2 - q[2]) * z + 'px', width: PLAQUE.l * z + 'px', height: PLAQUE.h * z + 'px', fontSize: PLAQUE.l * z / 7.9 + 'px' }));
  }
  S = vues.salle;
  for (const o of oeuvres) { o.cartel.style.top = tel ? '' : Math.max(H / 2, sousMenu() + 6 + o.cartel.offsetHeight / 2) + 'px'; o.cartel.style.left = '';
    if (!tel && H < 480) { const v = C.vue[arret(o.k)], X = ecranX(v, C.cadres[o.k][0], C.ym), d = .82 * F / (C.ym - v[1]) + 24, l = o.cartel.offsetWidth; o.cartel.style.left = borne(X > W / 2 ? X - d - l : X + d, 54, W - l - 54) + 'px'; } }      // téléphone couché : la fiche se range du côté libre, tout contre le cadre
  leves = oeuvres.map(o => {                       // le film est dessiné à la taille du cadre à l'arrêt ; sur téléphone la vue monte avec le cartel, qui se range sous le cadre
    const e = F / (C.ym - C.cam[arret(o.k)][1]); o.w = C.la * e; o.cadre.style.width = o.w + 'px'; o.cadre.style.height = C.ha * e + 'px';
    return tel ? borne(H / 2 + (1.74 - BAS) * e + AIR - (H - o.cartel.offsetHeight), 0, Math.max(0, H / 2 - (HAUT - 1.74) * e - sousMenu())) : 0;
  });
  derniere = ''; dessiner();
}

/* la lumière est posée par-dessus les images : elle suit le regard, puis le pas. La salle qu'on quitte s'éteint pendant que la suivante s'allume */
function lumieres(pos) {
  const f1 = C.n[0] - 1, f2 = f1 + C.n[1], f3 = f2 + C.n[2], part = (a, b) => lisse(borne((pos - a) / (b - a), 0, 1)), jeu = k => oeuvres[k].anime ? Math.sin(Math.PI * etat['film' + k]) : 0;
  const a0 = part(f1 * .35, f1 * .95), q0 = part(f1, f1 + C.n[1] * .55), a1 = part(f1 + C.n[1] * .12, f1 + C.n[1] * .7), q1 = part(f2, f2 + C.n[2] * .55), a2 = part(f2 + C.n[2] * .4, f3);
  return { lum0: 1 - .4 * lisse(borne((etat.sas - .8) / .2, 0, 1)), oeil: 0, lum: [mix(mix(1, 1.07, a0), .5, q0), mix(mix(mix(.92, .6, a0), 1.1, a1), .5, q1), mix(.6, 1, a2)],
    spot: [a0 * (1 - q0), a1 * (1 - q1)], regl: [(mix(.1, .8, a0) + .45 * jeu(0)) * (1 - q0) + .6 * etat.survol0, a1 * (1 - q1) * (.8 + .45 * jeu(1)) + .6 * etat.survol1] };
}

const PENTE = 21; let salleEnCours = -1;
const barreSafari = $('meta[name=theme-color]'); let teinte = '';
const lisse = t => t * t * (3 - 2 * t);
const PENOMBRE = [64, 54, 47], LIN = [228, 221, 209], CHARBON = [35, 31, 27], PIERRE = [234, 228, 217];
function dessiner() {
  if (!C) return;
  const pas = C.pas, pos = borne(etat.image, arrets[0], C.cam.length - 1), eclat = pos * etat.lien, bas = Math.floor(pos), haut = Math.min(bas + 1, C.cam.length - 1), nuit = etat.nuit;
  let c = C.vue[bas].map((v, n) => mix(v, C.vue[haut][n], pos - bas)); const P = piste();
  L = Lmax * lisse(borne(pos / (C.n[0] - 1), 0, 1));                 // l'œil descend un peu : le sol prend 16 % de l'écran
  if (pos > C.n[0] + C.n[1] - 1) L = mix(Lmax, Lfin, lisse((pos - C.n[0] - C.n[1] + 1) / C.n[2]));
  if (tel) L = leves[0] * etat.cartel0 + leves[1] * etat.cartel1;
  if (P && etat.lien > 0) { c = P.c; L = mix(-leverEntree(c), L, lisse(etat.lien)); }
  else if (P) L = etat.zoom > 0 ? mix(-leverEntree(poseSas()), Lzoom[vises], part()) : -leverEntree(c = P.c);
  S = regard(pos);
  let a = autour(Math.floor(pos / pas), -1), b = autour(Math.min(Math.floor(pos / pas) + 1, nMarche - 1), 1); if (a < 0) a = b; if (b < 0) b = a; if (a < 0 && !P) return;
  let t = b > a ? (pos / pas - a) / (b - a) : 0, ca = C.cam[a * pas], cb = C.cam[b * pas], opt = [C.fi || C.f, C.hauti || C.haut], opb = opt;
  if (P) { if (!images[P.a]) return; ({ a, b, t, ca, cb, c } = P); opt = P.fa || [C.fo, C.hauto]; opb = P.fb || opt; }
  const lu = lumieres(eclat); { const v = vises; lu.foc = [v < ILOT ? C.maq[v] : C.axe, v < ILOT ? C.ym : YP, v < ILOT ? C.mz[v] : .95, etat.foc]; }
  const cle = [etat.sas, etat.lien, etat.zoom, vises, etat.foc, pos, L, nuit, a, b, etat.reveil, S, ...lu.regl].join();
  if (cle !== derniere) {
    const avance = pos >= avant ? 1 : -1; avant = pos;
    if (decor) {
      decor.peindre({ entree: !!P, A: images[a], B: images[b], ca, cb, cam: c, part: t, fa: opt, fb: opb, K: P && P.K, hor: C.hor, leve: L, cote: S, ...lu, W, H, F });
      const s = !P && images[(avance > 0 ? b : a) + avance]; if (s) decor.preparer(s);          // la suivante est prête avant qu'on en ait besoin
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
    const pres = k => P ? borne(1 - Math.abs(etat.sas - k / C.long) / (k === C.palier && etat.sas < k / C.long ? .12 : Math.min(.045, C.ilot > C.palier ? .5 * (C.ilot - C.palier) / C.long : 1)), 0, 1) * (1 - borne(etat.zoom * 4, 0, 1)) * borne(etat.reveil * 3 - 2, 0, 1) : 0, libre = pres(C.palier), libreIlot = pres(C.ilot), ensemble = C.ilot === C.palier ? borne((tl.time() - D.palier[1]) / D.approche, 0, 1) : 0;      // téléphone couché : un seul arrêt pour les cadres et l'îlot, les deux boutons se relaient
    for (const [b, v] of [[choix, libre * (1 - ensemble)], [choixIlot, C.ilot === C.palier ? libreIlot * ensemble : libreIlot]]) { b.style.opacity = v; b.style.visibility = v > .02 && enSalle ? 'visible' : 'hidden'; }
    if (ici) {
      cacher(bordsM, bg, bd);
      /* le nuancier passe devant les cadres : on retire du cadre la part qu'il cache */
      const coins = [[-LP, YP, .72], [-LP, YP, 1.238], [LP, YP, 1.238], [LP, YP, .72]].map(([x, y, z]) => { const k = (C.ym - c[1]) / (y - c[1]); return [c[0] + (C.axe + x - c[0]) * k, c[2] + (z - c[2]) * k]; });
      etudes.forEach((o, k) => {
        const LM = C.lm, HM = C.hm, ZM = C.mz[k], g = C.maq[k] - LM / 2, h = ZM + HM / 2, vu = fond(c, g, C.ym) > .3 && fond(c, g + LM, C.ym) > .3; o.style.visibility = vu ? '' : 'hidden'; if (!vu) return;
        if (c[3]) coller(o, c, g, h, LM / o.w, C.ym); else { const x0 = ecranX(c, g, C.ym); o.style.transform = `translate3d(${x0}px,${ecranY(c, h, C.ym)}px,0) scale(${(ecranX(c, g + LM, C.ym) - x0) / o.w})`; }
        const q = o.w / LM, cache = Math.min(...coins.map(p => p[0])) < g + LM && Math.max(...coins.map(p => p[0])) > g && Math.max(...coins.map(p => p[1])) > ZM - HM / 2 && c[1] < YI;
        o.style.clipPath = cache ? `polygon(evenodd,-9999px -9999px,9999px -9999px,9999px 9999px,-9999px 9999px,-9999px -9999px,${[...coins, coins[0]].map(p => `${(p[0] - g) * q}px ${(h - p[1]) * q}px`).join()},-9999px -9999px)` : '';
        o.lastElementChild.previousElementSibling.style.opacity = borne((1 - lu.lum0) + (k === vises ? 0 : etat.foc * (vises === ILOT ? .12 : .42)), 0, .7);
      });
      poser(murM, c, C.sas[C.palier], C.ym, 0, 0); murM.style.opacity = !tel && H < 480 && etat.sas > C.palier / C.long && etat.sas < C.ilot / C.long ? 1 - borne(etat.zoom * 4, 0, 1) : Math.max(libre, !tel && H < 480 ? libreIlot : 0);
      { const taille = PLAQUE.l * F / Math.max(.5, YP - c[1]) / 7.9, v = c[1] < 6 && (c[1] >= C.sas[C.palier][1] - .01) ? borne((taille - 8.5) / 1.5, 0, 1) * borne((C.axe + 3 - c[0]) / 1.5, 0, 1) : 0;      // le texte des plaques n'apparaît qu'une fois lisible
        nuancier.style.visibility = v > .01 ? '' : 'hidden'; nuancier.style.opacity = v; if (v > .01) poser(nuancier, c, C.pres, YP, Lzoom[ILOT], Szoom[ILOT]); }
      const x0 = ecranX(c, C.axe - 1, YI), x1 = ecranX(c, C.axe + 1, YI), y0 = ecranY(c, 1.24, YP), y1 = ecranY(c, 0, YI), touche = c[1] < C.sas[C.ilot][1] + .02 && etat.zoom < .05 && etat.sas <= C.ilot / C.long + .02;
      ilot.style.visibility = touche ? '' : 'hidden'; if (touche) Object.assign(ilot.style, { transform: `translate3d(${x0}px,${y0}px,0)`, width: x1 - x0 + 'px', height: y1 - y0 + 'px' });
    }
  }
  oeuvres.forEach((o, k) => {
    const la = C.la, [cx, cz] = C.cadres[k], q = etat['cartel' + k], ref = C.vue[arret(k)];
    const devant = fond(c, cx - la / 2, C.ym) > .3 && fond(c, cx + la / 2, C.ym) > .3, x0 = devant ? ecranX(c, cx - la / 2, C.ym) : 1e5, w0 = devant ? ecranX(c, cx + la / 2, C.ym) - x0 : 0;
    const [bg, bd] = visible(c, k), ici = (k || pos < f2 - 1) && bg < W && bd > 0 && bd > bg && x0 < W && x0 + w0 > -W;
    o.el.style.visibility = ici ? 'visible' : 'hidden';
    if (!ici) { if (o.anime && !o.video.paused) o.video.pause(); o.mur.style.visibility = ''; return; }
    if (o.anime && o.video.paused && !salon.open) o.video.play().catch(() => {});
    cacher(o.bords, bg, bd);
    if (c[3]) coller(o.cadre, c, cx - la / 2, cz + C.ha / 2, la / o.w, C.ym);
    else o.cadre.style.transform = `translate3d(${x0}px,${ecranY(c, cz + C.ha / 2, C.ym)}px,0) scale(${w0 / o.w})`;
    o.mur.style.visibility = q > .002 || !tel ? '' : 'hidden';
    if (!tel) poser(o.mur, c, ref, C.ym - .03, Lmax, vues.salle);
    /* micro-relief : le film glisse au fond de son cadre et s'approche à peine. Il est plus grand que son ouverture, donc jamais de vide ni de débordement */
    const creux = borne((c[0] - ref[0]) * .012, -.045, .045);
    if (o.anime) o.video.style.transform = `translate3d(${(creux * 100).toFixed(3)}%,0,0) scale(${1.004 + 2 * Math.abs(creux) + .025 * etat['film' + k]})`;
    const ombre = borne(1 - lu.lum[k], 0, .72); for (const v of o.voiles) v.style.opacity = ombre;
    {                                              // l'écriteau : à droite du cadre chez M&C, à gauche chez Max ; jamais plus petit que lisible, et il s'efface quand le cartel arrive
      const cote = k ? -1 : 1, d = fond(c, cx, C.ym), m = Math.max(.0034, d / F), l = o.ecriteau.offsetWidth * m, X = cx + cote * (la * .705 + .1) - (k ? l : 0), a = devant ? ecranX(c, X, C.ym) : -1, b = devant ? ecranX(c, X + l, C.ym) : -1;
      const place = tel ? borne(Math.min(a - Math.max(0, bg), Math.min(W, bd) - b) / 14, 0, 1) * (1 - borne(q * 2, 0, 1)) : 0;
      o.ecriteau.style.visibility = place > .01 ? '' : 'hidden'; o.ecriteau.style.opacity = place; if (place > .01) coller(o.ecriteau, c, X, 1.74 + o.ecriteau.offsetHeight * m / 2, m, C.ym);
    }
    o.papier.style.transform = tel ? `translate3d(0,${(1 - q) * 101}%,0)` : 'none';
  });
  if (pos > f2 - 1) { tarifs.style.visibility = 'visible'; cacher(bordsTarifs, visible(c, 2)[0], W); poser(murTarifs, c, C.cam[C.cam.length - 1], C.yq, Lfin); } else tarifs.style.visibility = 'hidden';
  /* menu : foncé dans la pénombre et chez Max, clair ailleurs ; la salle en cours est soulignée */
  barre.classList.toggle('sombre', enSalle && ((P ? etat.sas < .3 && etat.reveil < .55 : false) || nuit > .5));
  const ou = P ? (etat.lien > 0 || etat.sas > .97 ? 1 : 0) : !enSalle && $('#contact').getBoundingClientRect().top < H * .5 ? 4 : pos < f1 * .5 ? 0 : pos < f1 + C.n[1] * .5 ? 1 : pos < f2 + C.n[2] * .6 ? 2 : 3;
  if (ou !== salleEnCours) { salleEnCours = ou; liens.forEach((l, n) => n === ou ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current')); }
}
toile.addEventListener('webglcontextlost', e => e.preventDefault());
toile.addEventListener('webglcontextrestored', () => { decor.monter(); derniere = ''; dessiner(); });

/* ---------- le parcours ---------- */
/* longueurs en hauteurs d'écran ; petit écran : un à deux coups de pouce par étape */
const DUREES = { grand: { reveil: .9, avance: 1.2, regarde: .4, approche: .5, passage: 2.3, marche: 1.7, oeuvre: .5, glisse: 2.1, tarifs: .6, arret: .25 }, petit: { reveil: .55, avance: .9, regarde: .4, approche: .35, passage: 1.7, marche: 1.7, oeuvre: .5, glisse: 2, tarifs: .4, arret: .1 } };
/* chaque étape part et arrive en douceur, mais sans jamais s'arrêter net entre deux : on marche, on ne fait pas des bonds */
/* courbe de 0 à 1 qui part à la vitesse a et arrive à la vitesse b (1 = allure moyenne) : deux étapes qui se suivent ont la même vitesse à leur jonction */
const RELIE = (a, b) => u => { const v = 1 - u; return u * u * (3 - 2 * u) + a * u * v * v - b * u * u * v; };
const DOUX = u => .6 * u + .4 * (1 - Math.cos(Math.PI * u)) / 2;
function parcours() {
  st?.kill(); tl?.kill(); Object.assign(etat, NEUF);
  D = { ...DUREES[etroit ? 'petit' : 'grand'] }; if (etroit && !tel) Object.assign(D, { reveil: .8, avance: 1.1, regarde: .4, approche: .45, passage: 2 }); if (C.ilot === C.palier) D.approche = .2; D.oeuvre2 = tel ? D.oeuvre : D.oeuvre * 1.3;
  $('#visite').style.height = 100 + 98 * (D.reveil + D.avance + D.regarde + D.approche + D.passage + D.marche + D.oeuvre + D.oeuvre2 + 2 * D.glisse + D.tarifs) + 'vh';
  tl = gsap.timeline({ paused: true, defaults: { ease: 'none' }, onUpdate: dessiner });
  st = ScrollTrigger.create({ trigger: '#visite', start: 'top top', end: 'bottom bottom', onToggle: s => { enSalle = s.isActive || s.progress < .5; dessiner(); } });
  const fin = C.cam.length - 1; let t = D.reveil; tl.addLabel('accueil', 0);
  tl.to(etat, { reveil: 1, duration: D.reveil }, 0).fromTo('.accroche', { autoAlpha: 1 }, { autoAlpha: 0, duration: D.reveil * .3 }, 0);
  const nS = C.long;      // palier : plage où la caméra ne bouge pas devant les quatre cadres ; puis l'îlot, même chose ; puis la galerie et l'œuvre 01
  tl.to(etat, { sas: C.palier / nS, duration: D.avance, ease: DOUX }, t); t += D.avance; D.palier = [t, t + D.regarde]; tl.addLabel('maquettes', t + D.regarde * .5); t += D.regarde;
  const mA = (C.ilot - C.palier) / nS / D.approche, mP = (1 - C.ilot / nS) / D.passage, mJ = .85 * Math.min(mA, mP);      // allures moyennes avant et après l'îlot, et celle de la jonction
  tl.to(etat, { sas: C.ilot / nS, duration: D.approche, ease: RELIE(.3, mA ? mJ / mA : 0) }, t); t += D.approche; D.ilot = [t - .015, t + .015]; tl.addLabel('ilot', t);
  tl.to(etat, { sas: 1, duration: D.passage, ease: RELIE(mJ / mP, .3) }, t); t += D.passage; tl.addLabel('vue', t); D.finPassage = t;      // on ralentit devant la salle de M&C entière, sans s'arrêter
  const oeuvre = (k, t, d = D.oeuvre) => { tl.to(etat, { ['film' + k]: 1, duration: d }, t).to(etat, { ['cartel' + k]: 1, duration: d * (tel ? .55 : .3), ease: 'power1.out' }, t - d * (tel ? .6 : .08)).to(etat, { ['cartel' + k]: 0, duration: d * .2 }, t + d * .82); };
  tl.set(etat, { image: arret(0) }, 0).to(etat, { lien: 1, duration: D.marche, ease: RELIE(tel ? .03 : .15, .1) }, t); t += D.marche; tl.addLabel('oeuvres', t + D.oeuvre * .5); oeuvre(0, t); t += D.oeuvre;
  tl.to(etat, { image: arret(1), duration: D.glisse, ease: DOUX }, t).to(etat, { nuit: 1, duration: D.glisse * .4 }, t + D.glisse * .42); t += D.glisse; tl.set(etat, { pierre: 1 }, t).addLabel('oeuvre2', t + D.oeuvre2 * .5); oeuvre(1, t, D.oeuvre2); t += D.oeuvre2;
  tl.to(etat, { image: fin, duration: D.glisse, ease: DOUX }, t).to(etat, { nuit: 0, duration: D.glisse * .42 }, t + D.glisse * .22); t += D.glisse; tl.addLabel('tarifs', t + D.arret);
  tl.to(etat, { mur: 1, duration: D.tarifs }, t);
}

/* ---------- défilement doux ---------- */
let dernierElan = 0, dernierGeste = 0, perime = false, doigt = false, sens = 1, yAvant = 0, sortie = null, finir = false, ouverteT = 0;
const lenis = calme || !window.Lenis ? null : new Lenis({ lerp: .16, wheelMultiplier: 1, syncTouch: false, virtualScroll: d => {
  /* l'élan du trackpad déjà lancé AVANT le clic ne compte pas comme un geste ; tout nouveau geste, lui, compte dès son premier cran */
  if (d.event.type === 'wheel') { const t = performance.now(); if (t - dernierGeste > 120) perime = false; dernierGeste = t; if (perime && ouverte >= 0) { if (d.event.cancelable) d.event.preventDefault(); return false; } }
  if (Math.abs(d.deltaY) > 0) { saut = false; sens = Math.sign(d.deltaY); sortir(Math.sign(d.deltaY)); }
  /* un grand élan du trackpad ne doit pas faire sauter l'entrée : vitesse plafonnée jusqu'à l'œuvre 01 */
  if (d.event.type !== 'wheel' || d.event.ctrlKey || !D?.finPassage || scrollY > .98 * D.finPassage * innerHeight) return;
  const t = performance.now(), max = Math.min(150, Math.max(8, (t - dernierElan) * innerHeight * .0024)); dernierElan = t; d.deltaY = max * Math.tanh(d.deltaY / max);
} });
if (lenis) { lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
/* ---------- la vitesse de la visite ----------
   Le doigt donne une destination ; la caméra y va avec un amorti critique (départ et arrivée en douceur) et une vitesse de marche plafonnée.
   Un grand élan ne fait donc jamais sauter une salle, et un petit geste répond tout de suite. En cas de gros retard elle presse le pas. Même allure à 60 ou 120 images par seconde. */
const ALLURE = { doigt: { lissage: .25, max: 1.5 }, souris: { lissage: .3, max: 1.9 } }, tactile = matchMedia('(pointer: coarse)');
let lieu = 0, vitesse = 0, saut = false, suite = null;
/* le grand pas de l'îlot à la galerie M&C couvre 14 mètres : on y marche moins vite qu'ailleurs, avec une entrée et une sortie progressives */
const frein = () => { const a = D.ilot[1], b = D.finPassage; return mix(1, tel ? .42 : .5, lisse(borne((lieu - a + .25) / .3, 0, 1)) * (1 - lisse(borne((lieu - b + .2) / .3, 0, 1)))); };
const cible = () => {
  const t = borne((scrollY - st.start) / Math.max(1, st.end - st.start), 0, 1) * tl.duration(); if (!sortie) return t;
  const { de, vers, fin } = sortie, q = (t - de) / (fin - de); if (q < -.02 || q >= 1) { sortie = null; return t; } return mix(vers, fin, Math.max(0, q));      // on sort d'un cadre : le reste du palier est sauté, puis la position rejoint celle de la page
};
/* à l'arrêt, les cadres sont redessinés à leur taille exacte à l'écran : textes nets, même vus de loin */
let fixe = false;
function fige(v) {
  if (v === fixe) return; fixe = v; const larg = v ? etudes.map(o => o.getBoundingClientRect().width) : null;
  etudes.forEach((o, k) => { const w = v && larg[k] > 40 && etat.sas < C.ilot / C.long + .001 ? larg[k] : o.grand; o.w = w; o.style.width = w + 'px'; o.style.height = w * C.hm / C.lm + 'px'; });
  derniere = ''; dessiner();
}
function avancer(_, ms) {
  if (!tl || !st) return; reposer();
  const but = cible(), dt = Math.min(ms, 50) / 1000, a = ALLURE[tactile.matches ? 'doigt' : 'souris'], ecart = Math.abs(but - lieu);
  if (ecart < .0005 && Math.abs(vitesse) < .002) { if (lieu !== but) { lieu = but; tl.time(lieu); } vitesse = 0; if (!gsap.isTweening(etat) && !etat.zoom) fige(true); if (suite) { const f = suite; suite = null; f(); } return; }
  if (suite && ouverte >= 0) { const [a0, b0] = ouverte === ILOT ? D.ilot : D.palier; if (but >= a0 && but <= b0 && lieu >= a0 && lieu <= b0) { const f = suite; suite = null; f(); } }      // déjà devant les cadres : on part dès le clic, sans attendre l'arrêt complet
  fige(false); if (calme) { lieu = but; vitesse = 0; }
  else {
    const max = saut || scrollY > st.end ? 60 : a.max * frein() * (1 + .35 * Math.max(0, ecart - 1.4)), w = 2 / a.lissage, x = w * dt, k = 1 / (1 + x + .48 * x * x + .235 * x * x * x), bout = max * a.lissage, d = bout * Math.tanh((lieu - but) / bout), v = (vitesse + w * d) * dt;
    let n = lieu - d + (d + v) * k; vitesse = (vitesse - w * v) * k; if ((but > lieu) === (n > but)) { n = but; vitesse = 0; } lieu = n;
  }
  tl.time(lieu); mesurerFluidite(ms);
}
/* netteté : jusqu'à 2 points d'image par point d'écran ; si le téléphone peine vraiment, 1,5, et on revient à 2 si cela n'a rien changé (mode économie d'énergie) */
let temps = [], essaiNet = 0, avantNet = 0;
function mesurerFluidite(ms) {
  if (essaiNet > 1 || ms > 200) return; temps.push(ms); if (temps.length < 90) return;
  const m = temps.sort((a, b) => a - b)[45]; temps = [];
  if (!essaiNet) { if (m > 26 && (devicePixelRatio || 1) > 1.5) { essaiNet = 1; avantNet = m; qualite = 1.5; mesurer(); } }
  else { essaiNet = 2; if (m > avantNet * .85) { qualite = 2; mesurer(); } }
}
gsap.ticker.add(avancer);
/* quand un geste vient de fermer un cadre, la visite va jusqu'à l'étape suivante : un seul cran de molette suffit.
   jamais d'arrêt non plus entre l'îlot et la galerie, là où les cadres sont coupés par le bord : si le geste s'arrête là, la visite finit le pas dans le même sens */
addEventListener('scroll', () => { const y = scrollY; if (y !== yAvant) { sens = y > yAvant ? 1 : -1; yAvant = y; if (lenis?.isScrolling !== 'smooth') dernierGeste = performance.now(); } }, { passive: true });
addEventListener('touchstart', () => { doigt = true; }, { passive: true }); for (const e of ['touchend', 'touchcancel']) addEventListener(e, ev => { doigt = ev.touches.length > 0; dernierGeste = performance.now(); }, { passive: true });
function reposer() {
  if (calme || doigt || saut || ouverte >= 0 || performance.now() - dernierGeste < 160) return; const t = cible(), a = D.ilot[1], b = D.finPassage, seul = finir; finir = false; let but;
  if (t > a + .004 && t < b - .004) but = sens > 0 ? b + .02 : a - .02;
  else if (seul && t > D.palier[1] && t < D.ilot[0]) but = sens > 0 ? D.ilot[0] + .02 : D.palier[1] - .02;
  else if (seul && sens < 0 && t < D.palier[0]) but = 0;
  else return; sortie = null; const y = st.start + (st.end - st.start) * but / tl.duration();
  lenis ? lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo(0, y);
}
/* ---------- approcher un cadre ou l'îlot, puis revenir ---------- */
let avantFocus = null;
const place = nom => { const s = st; return s.start + (s.end - s.start) * tl.labels[nom] / tl.duration(); };
function approcher(k) {
  if (ouverte >= 0 || etat.zoom > .02) return; ouverte = k; sortie = null; finir = false; perime = performance.now() - dernierGeste < 120; avantFocus = document.activeElement; const zone = k === ILOT ? D.ilot : D.palier, ici = cible(), y = place(k === ILOT ? 'ilot' : 'maquettes'), loin = ici < zone[0] || ici > zone[1];
  saut = true; const partir = () => {
    saut = false; if (ouverte !== k) return; ouverteT = cible(); vises = k; fige(false);
    gsap.to(etat, { zoom: 1, foc: 1, duration: calme ? 0 : 1.6, ease: 'sine.inOut', overwrite: 'auto', onUpdate: dessiner, onComplete: dessiner });
    fiches[k].inert = false; gsap.fromTo(fiches[k], { autoAlpha: 0, yPercent: tel ? 40 : -50, y: tel ? 0 : 26 }, { autoAlpha: 1, yPercent: tel ? 0 : -50, y: 0, duration: calme ? 0 : .6, delay: calme ? 0 : tel ? 1.1 : 1.35, ease: 'power3.out', overwrite: true, onComplete: () => fiches[k].querySelector('.retour').focus({ preventScroll: true }) });
  };
  if (!loin) suite = partir; else if (lenis) lenis.scrollTo(y, { duration: .8, force: true, onComplete: () => { suite = partir; } }); else { scrollTo(0, y); suite = partir; }
}
/* le premier cran de molette ou le premier glissement du doigt ferme le cadre ET fait avancer : le palier restant est sauté, la caméra marche pendant que le cadre recule */
function sortir(vers) {
  if (ouverte < 0 || detail.open) return; const zone = ouverte === ILOT ? D.ilot : D.palier, pret = etat.zoom > 0; saut = false;
  if (pret) { const bout = vers > 0 ? zone[1] : zone[0], de = ouverteT; sortie = { de, vers: bout, fin: bout + (bout - de || vers * .1) * 1.5 }; lieu = bout; vitesse = 0; finir = true; sens = vers; }
  fermer(false, .6);
}
let doigtY = 0; addEventListener('touchstart', e => { doigtY = e.touches[0].clientY; }, { passive: true });
addEventListener('touchmove', e => { const d = doigtY - e.touches[0].clientY; if (ouverte >= 0 && Math.abs(d) > 2 && e.touches.length === 1) sortir(Math.sign(d)); }, { passive: true });
addEventListener('scroll', () => { if (ouverte >= 0 && etat.zoom > 0 && !detail.open) { const d = cible() - ouverteT; if (Math.abs(d) > .004) sortir(Math.sign(d)); } }, { passive: true });      // clavier, barre de défilement
function fermer(vite, duree = 1.2) {
  if (ouverte < 0) return; const k = ouverte; ouverte = -1; suite = null; fiches[k].inert = true;
  gsap.to(fiches[k], { autoAlpha: 0, duration: .25, delay: 0, overwrite: true });
  if (vite) { gsap.killTweensOf(etat, 'zoom,foc'); etat.zoom = etat.foc = 0; lenis?.start(); dessiner(); return; }
  fige(false); gsap.to(etat, { zoom: 0, foc: 0, duration: calme ? 0 : duree, ease: 'sine.inOut', overwrite: 'auto', onUpdate: dessiner, onComplete: () => { lenis?.start(); dessiner(); avantFocus?.focus?.({ preventScroll: true }); } });
}
$$('[data-cible]').forEach(b => {
  const k = +b.dataset.cible, eclairer = v => () => { if (ouverte >= 0) return; if (v) vises = k; gsap.to(etat, { foc: v, duration: .45, ease: 'power2.out', overwrite: 'auto', onUpdate: dessiner }); };
  b.addEventListener('click', () => approcher(k)); b.addEventListener('pointerenter', e => e.pointerType === 'mouse' && eclairer(.75)()); b.addEventListener('pointerleave', eclairer(0));
  b.addEventListener('focus', () => b.matches(':focus-visible') && eclairer(.75)()); b.addEventListener('blur', eclairer(0));
});
$$('.retour').forEach(b => b.addEventListener('click', () => fermer()));
addEventListener('keydown', e => { if (e.key === 'Escape' && !detail.open && !salon.open) fermer(); });

/* ---------- ce que comprend chaque offre ---------- */
const parts = [...detail.querySelectorAll('.deux section')];
$$('[data-detail]').forEach(b => b.addEventListener('click', () => { const n = +b.dataset.detail; parts.forEach((p, k) => p.classList.toggle('choisie', k === n)); lenis?.stop(); detail.showModal(); detail.scrollTop = 0; }));
detail.addEventListener('click', e => { if (e.target === detail || e.target.closest('.fermer')) detail.close(); });
detail.addEventListener('close', () => { ouverteT = cible(); lenis?.start(); });

function aller(nom) {
  fermer(true); sortie = null; finir = false; let y = 0;
  if (nom === 'contact') y = $('#contact').getBoundingClientRect().top + scrollY;
  else if (nom !== 'accueil') y = place(nom);
  saut = true;
  lenis ? lenis.scrollTo(y, { duration: 2.2, easing: t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2, onComplete: () => { saut = false; } }) : scrollTo(0, y);
}
$$('[data-vers]').forEach(l => l.addEventListener('click', e => { e.preventDefault(); if (detail.open) { detail.close(); lenis?.start(); } if (l.dataset.offre) $('#offre').value = l.dataset.offre; aller(l.dataset.vers); }));

/* ---------- voir un film en grand, lumière au survol, formulaire ---------- */
const grandFilm = salon.querySelector('video');
oeuvres.forEach(o => {
  const ouvrir = () => { oeuvres.forEach(x => x.anime && x.video.pause()); grandFilm.src = CLIENTS[o.k].film + (innerWidth < 900 ? '-mobile.mp4' : '.mp4'); grandFilm.poster = o.video.poster || o.video.src; grandFilm.setAttribute('aria-label', 'Film ' + CLIENTS[o.k].nom); lenis?.stop(); salon.showModal(); grandFilm.play().catch(() => {}); };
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
let retour = null;
const revenir = () => { if (!retour) return; ScrollTrigger.refresh(); const y = st.start + (st.end - st.start) * tl.labels[retour] / tl.duration(); saut = true; lenis ? (lenis.resize(), lenis.scrollTo(y, { immediate: true, force: true })) : scrollTo(0, y); };      // la barre de Safari bouge encore après la rotation : on se recale
['touchstart', 'wheel', 'keydown'].forEach(e => addEventListener(e, () => { retour = null; }, { passive: true }));
function installer() {
  const ici = tl && lieu > 0 && enSalle ? Object.entries(tl.labels).reduce((m, x) => Math.abs(x[1] - lieu) < Math.abs(m[1] - lieu) ? x : m)[0] : null;      // téléphone tourné : on retrouve la même salle
  fermer(true); tel = format.matches; etroit = petit.matches; const f = tel ? 'tel' : 'ordi';
  C = window.CAMERAS[!tel && etroit ? 'etroit' : f];
  decor?.placer(f);
  etat.image = 0; charger('marche-' + (tel ? 'mobile' : etroit ? 'etroit' : f), Math.floor((C.cam.length - 1) / C.pas) + 1); oeuvres.forEach(o => [o.cartel, o.papier, o.mur].forEach(e => e.removeAttribute('style'))); derniere = '';
  placerArrets(); parcours(); mesurer(); ScrollTrigger.refresh(); lieu = -1;
  if (ici) { retour = ici; revenir(); [350, 900, 1500].forEach(t => setTimeout(revenir, t)); setTimeout(() => { retour = null; }, 1600); }
}
let largeur = innerWidth;
addEventListener('resize', () => { if (C && (innerWidth !== largeur || !tel)) { largeur = innerWidth; fermer(true); const avant = arrets.join() + [C.palier, C.ilot]; placerArrets(); if (arrets.join() + [C.palier, C.ilot] !== avant) { parcours(); ScrollTrigger.refresh(); lieu = -1; } mesurer(); } });
format.addEventListener('change', installer); petit.addEventListener('change', installer);
installer();
{
  document.fonts?.ready.then(() => { mesurer(); ScrollTrigger.refresh(); });
  ScrollTrigger.create({ trigger: '#contact', start: 'top 50%', onToggle: () => dessiner() });      // le menu ne souligne Contact qu'une fois le formulaire à l'écran
  gsap.from('.contact .l i', { yPercent: 140, duration: 1.3, ease: 'power4.out', stagger: .12, clearProps: 'all', scrollTrigger: { trigger: '.contact', start: 'top 65%' } });
}
}
