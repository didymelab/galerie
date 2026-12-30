/* La visite : une seule marche filmée dans la galerie (images calculées), pilotée par le défilement.
   La caméra regarde toujours droit devant : chaque cadre reste un rectangle, on peut donc y poser une vraie vidéo. */
{
/* ---------- À REMPLIR AVANT LA MISE EN LIGNE ---------- */
const CONTACT = { mail: '', whatsapp: '' };          // whatsapp : format international sans le +, ex. 33612345678

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mix = (a, b, t) => a + (b - a) * t, borne = (v, a, b) => Math.min(b, Math.max(a, v));

const salle = $('#salle'), toile = $('#film'), pinceau = toile.getContext('2d', { alpha: false });
const accueil = $('#accueil'), tarifs = $('#tarifs'), barre = $('.barre'), invite = $('#invite');
const oeuvres = [$('#oeuvres'), $('#oeuvre2')].map((el, k) => ({ k, el, prise: el.querySelector('.prise'), video: el.querySelector('video'), cartel: el.querySelector('.cartel'), papier: el.querySelector('.papier'), son: el.querySelector('.son') }));

/* ce que le défilement anime */
const etat = { image: 0, voir0: 0, large0: 0, cartel0: 0, voir1: 0, large1: 0, cartel1: 0, mur: 0 };
let C, W, H, iw, ih, ox, oy, F, tel, images = [], derniere = '', tl, enSalle = true;

/* ---------- images de la marche : quelques-unes d'abord, puis toutes les autres ---------- */
function charger(dossier, total) {
  const lot = images = Array.from({ length: total }, () => null), ordre = [], vu = new Set();
  for (const pas of [total, 16, 8, 4, 2, 1]) for (let i = 0; i < total; i += pas) if (!vu.has(i)) { vu.add(i); ordre.push(i); }
  let n = 0;
  const suivante = () => {
    if (lot !== images || n >= ordre.length) return;
    const i = ordre[n++], im = new Image();
    im.onload = () => { lot[i] = im; if (Math.abs(i - etat.image) < 17) { derniere = ''; dessiner(); } suivante(); };
    im.onerror = suivante;
    if (window.IMAGE) window.IMAGE(dossier, i).then(u => { im.src = u; }, suivante); else im.src = `${dossier}/${String(i).padStart(3, '0')}.webp`;
  };
  for (let k = 0; k < 6; k++) suivante();
}
function proche(i) { for (let d = 0; d < images.length; d++) { if (images[i - d]) return i - d; if (images[i + d]) return i + d; } return -1; }

/* ---------- perspective ---------- */
const ecranX = (c, x, y) => ox + iw / 2 + (x - c[0]) * F / (y - c[1]);
const ecranY = (c, z, y) => oy + ih / 2 - (z - c[2]) * F / (y - c[1]);
/* bords des murs qui passent devant l'œuvre k : [bord gauche visible, bord droit visible] */
function visible(c, k) {
  let g = -1e4, d = 1e5; const pres = C.ym - 4, loin = C.ym;
  const X = (x, y) => y > c[1] + .05 ? ecranX(c, x, y) : null;
  if (k === 0 && c[1] < .4) for (const y of [0, .42]) { const a = X(.55, y), b = X(3.85, y); if (a !== null) { g = Math.max(g, a); d = Math.min(d, b); } }
  const murs = [[null, 7.88], [8.32, 18.88], [19.32, null]][k];
  if (c[1] > .4) for (const y of [pres, loin]) { if (murs[0] !== null) g = Math.max(g, X(murs[0], y)); if (murs[1] !== null) d = Math.min(d, X(murs[1], y)); }
  return [g, d];
}
/* une couche de texte dessinée pour l'image « ref » reste collée au mur (distance y) quand la caméra bouge */
function coller(el, c, ref, y) {
  const a = ref[1], k = (y - a) / (y - c[1]);
  if (y - c[1] < .3) { el.style.visibility = 'hidden'; return false; }
  const x = (ref[0] - c[0]) * F / (y - c[1]), v = (c[2] - ref[2]) * F / (y - c[1]);
  el.style.visibility = 'visible'; el.style.transformOrigin = `${ox + iw / 2}px ${oy + ih / 2}px`;
  el.style.transform = `translate3d(${x}px,${v}px,0) scale(${k})`;
  return x;
}

function mesurer() {
  W = salle.clientWidth; H = salle.clientHeight;
  const ecran = Math.min(devicePixelRatio || 1, 2, Math.max(1, 1900 / W)); toile.width = W * ecran; toile.height = H * ecran;
  iw = Math.max(W, H * C.ratio); ih = iw / C.ratio; ox = (W - iw) / 2; oy = (H - ih) / 2; F = C.f * iw;
  for (const o of oeuvres) {                      // place finale du film, une fois agrandi
    const papier = tel ? o.papier.offsetHeight : 0, c = C.cam[o.k ? C.n[0] + C.n[1] - 1 : C.n[0] - 1];
    const h = H - papier, w = Math.min(tel ? h / .92 * 9 / 16 : h * 9 / 16, tel ? W : W * .5), centre = ecranX(c, C.cadres[o.k][0], C.ym);
    const lv = Math.max(w, h * 9 / 16), hv = lv * 16 / 9;       // le film garde toujours ses proportions 9:16
    o.fin = { w, h, lv, hv, x: tel ? (W - w) / 2 : borne(centre - w / 2, 0, W * .56 - w), y: 0 };
    o.video.style.width = lv + 'px'; o.video.style.height = hv + 'px';
  }
  derniere = ''; dessiner();
}

function dessiner() {
  if (!C) return;
  const pos = borne(etat.image, 0, C.cam.length - 1), i = Math.round(pos), j = proche(i);
  if (j < 0) return;
  /* caméra exacte, même entre deux images : l'image la plus proche est recalée sur le mur que l'on regarde */
  const bas = Math.floor(pos), haut = Math.min(bas + 1, C.cam.length - 1), c = C.cam[bas].map((v, n) => mix(v, C.cam[haut][n], pos - bas));
  const plan = c[1] < -2.5 ? C.mur : C.ym, cle = pos + '/' + j;
  const recale = n => { const a = C.cam[n], d = plan - c[1]; return { s: (plan - a[1]) / d, x: (a[0] - c[0]) * F / d, y: (c[2] - a[2]) * F / d }; };
  const R = recale(j), versEcran = x => ox + iw / 2 + (x - ox - iw / 2) * R.s + R.x;
  if (cle !== derniere) {
    const e = toile.width / W; pinceau.imageSmoothingQuality = 'high';
    const poser = n => { const t = recale(n); pinceau.drawImage(images[n], (ox + iw / 2 * (1 - t.s) + t.x) * e, (oy + ih / 2 * (1 - t.s) + t.y) * e, iw * t.s * e, ih * t.s * e); };
    const voisine = pos > j ? j + 1 : j - 1;
    if (pos !== j && images[voisine]) poser(voisine);   // comble le bord découvert
    poser(j); derniere = cle;
    for (let d = 1; d < 9; d++) images[j + d]?.decode?.().catch(() => {});
  }
  coller(accueil, c, C.cam[0], C.mur); barre.style.setProperty('--voile', tel && accueil.style.visibility === 'visible' ? borne(pos / 14, 0, 1) : 0);
  const f1 = C.n[0], f2 = f1 + C.n[1];
  oeuvres.forEach((o, k) => {
    const ref = C.cam[k ? f2 - 1 : f1 - 1], la = C.la, ha = C.ha, [cx, cz] = C.cadres[k];
    const x0 = ecranX(c, cx - la / 2, C.ym), y0 = ecranY(c, cz + ha / 2, C.ym), w0 = la * F / (C.ym - c[1]), h0 = ha * F / (C.ym - c[1]);
    const la_ = x0 + w0 > 0 && x0 < W, ici = la_ && (k === 0 || i >= f1), v = etat['voir' + k], g = etat['large' + k], q = etat['cartel' + k];
    o.el.style.visibility = ici ? 'visible' : 'hidden';
    if (!ici) { if (!o.video.paused) o.video.pause(); if (!o.video.muted) couper(o); return; }
    if (o.video.paused) o.video.play().catch(() => {});
    const [bg, bd] = visible(C.cam[j], k).map(versEcran), libre = g > .02;
    o.el.style.clipPath = libre ? 'none' : `inset(0 ${Math.max(0, W - bd)}px 0 ${Math.max(0, bg)}px)`;
    const x = mix(x0, o.fin.x, g), y = mix(y0, o.fin.y, g), w = mix(w0, o.fin.w, g), h = mix(h0, o.fin.h, g);
    if (tel) o.prise.style.background = `rgba(26,20,15,${(g * .86).toFixed(3)})`;       // la salle s'éteint, comme au cinéma
    const { lv, hv } = o.fin, e = Math.max(w / lv, h / hv), mx = Math.max(0, lv - w / e) / 2, my = Math.max(0, hv - h / e) / 2 + (1 - v) * h / e / 2;
    o.video.style.transform = `translate3d(${x + (w - lv * e) / 2}px,${y + (h - hv * e) / 2}px,0) scale(${e})`;
    o.video.style.clipPath = `inset(${my}px ${mx}px)`;
    o.video.style.visibility = v > .002 ? '' : 'hidden';
    const dx = (ref[0] - c[0]) * F / (C.ym - c[1]);
    o.cartel.style.visibility = q > .002 ? '' : 'hidden';
    if (tel) o.cartel.style.transform = `translate3d(0,${(1 - q) * 101}%,0)`;
    else { o.cartel.style.transform = `translate3d(${dx + (1 - q) * 70}px,-50%,0)`; o.cartel.style.clipPath = `inset(-10% ${(1 - q) * 100}% -10% 0)`; }
  });
  const fin = C.cam[C.cam.length - 1];
  if (i > f2) {
    const dx = coller(tarifs, c, fin, C.ym), g = versEcran(visible(C.cam[j], 2)[0]);
    tarifs.style.clipPath = `inset(0 -200vw 0 ${Math.max(0, g - dx)}px)`;
  } else tarifs.style.visibility = 'hidden';
  invite.style.opacity = borne(1 - etat.image / 6, 0, 1);
  /* menu blanc seulement quand du bois ou un film passe derrière lui */
  const [boisG, boisD] = i > f1 ? visible(C.cam[j], 1).map(versEcran) : [1e5, 0], film = tel && enSalle && Math.max(etat.large0, etat.large1) > .55;
  const surBois = x => enSalle && boisG < x && boisD > x;
  barre.style.setProperty('--nuit', film ? 1 : 0); barre.classList.toggle('clair-g', film || surBois(120)); barre.classList.toggle('clair-d', film || surBois(tel ? W / 2 : W - 190));
}

/* ---------- le parcours ---------- */
const DUREE = { marche: 3, oeuvre: 1.9, glisse: 1.35, tarifs: 1.1 };
function parcours() {
  tl?.scrollTrigger?.kill(); tl?.kill();
  const [a, b, c] = C.n; Object.assign(etat, { image: 0, voir0: 0, large0: 0, cartel0: 0, voir1: 0, large1: 0, cartel1: 0 });
  tl = gsap.timeline({ defaults: { ease: 'none' }, onUpdate: dessiner, scrollTrigger: { trigger: '#visite', start: 'top top', end: 'bottom bottom', scrub: calme ? true : .35, onToggle: s => { enSalle = s.isActive; } } });
  const oeuvre = (k, t) => {
    tl.to(etat, { ['voir' + k]: 1, duration: .45, ease: 'power2.inOut' }, t - .4)
      .to(etat, { ['large' + k]: 1, duration: .6, ease: 'power2.inOut' }, t)
      .to(etat, { ['cartel' + k]: 1, duration: .45, ease: 'power2.out' }, t + (tel ? .25 : .4))
      .to(etat, { ['cartel' + k]: 0, duration: tel ? .3 : .01, ease: 'power2.in' }, t + (tel ? 1.45 : 3))
      .to(etat, { ['large' + k]: 0, duration: .5, ease: 'power2.inOut' }, t + 1.4);
  };
  let t = 0; tl.addLabel('accueil', 0);
  tl.to(etat, { image: a - 1, duration: DUREE.marche }, t); t += DUREE.marche; tl.addLabel('oeuvres', t + .95); oeuvre(0, t); t += DUREE.oeuvre;
  tl.to(etat, { image: a + b - 1, duration: DUREE.glisse }, t); t += DUREE.glisse; oeuvre(1, t); t += DUREE.oeuvre;
  tl.to(etat, { image: a + b + c - 1, duration: DUREE.glisse }, t); t += DUREE.glisse; tl.addLabel('tarifs', t + .25);
  tl.to(etat, { mur: 1, duration: DUREE.tarifs }, t);
}

/* ---------- défilement doux ---------- */
const lenis = calme || !window.Lenis ? null : new Lenis({ lerp: .09, wheelMultiplier: .9, syncTouch: false });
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
addEventListener('pointermove', e => { tarifs.style.setProperty('--lx', e.clientX + 'px'); tarifs.style.setProperty('--ly', e.clientY + 'px'); }, { passive: true });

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
const format = matchMedia('(max-aspect-ratio: 85/100)');
function installer() {
  tel = format.matches; const f = tel ? 'tel' : 'ordi';
  C = window.CAMERAS[f];
  etat.image = 0; charger('marche-' + f, C.cam.length); oeuvres.forEach(o => o.cartel.removeAttribute('style')); tarifs.removeAttribute('style'); oeuvres.forEach(o => o.prise.removeAttribute('style'));
  parcours(); mesurer(); ScrollTrigger.refresh();
}
let largeur = innerWidth;
addEventListener('resize', () => { if (C && (innerWidth !== largeur || !tel)) { largeur = innerWidth; mesurer(); } });
format.addEventListener('change', installer);
installer();
{
  if (!calme) gsap.from('#accueil .l i', { yPercent: 140, duration: 1.5, ease: 'power4.out', stagger: .13, delay: .15 });
  document.fonts?.ready.then(() => { mesurer(); ScrollTrigger.refresh(); });
  gsap.from('.contact .l i', { yPercent: 140, duration: 1.3, ease: 'power4.out', stagger: .12, scrollTrigger: { trigger: '.contact', start: 'top 65%' } });
}
}
