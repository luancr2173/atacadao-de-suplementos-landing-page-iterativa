// Motor de rolagem: cada seção tem comprimento em telas (data-len). Progresso local p ∈ [0,1]
// alimenta (a) timelines GSAP pausadas (UI) e (b) uma trilha única de keyframes do pote 3D.
import { createScene } from './scene.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const portrait = () => innerWidth <= 820 || innerWidth / innerHeight < 1;
const WA = 'https://wa.me/556136863712?text=';
const wa = (t) => WA + encodeURIComponent(t);

/* ---------- conteúdo ---------- */
const CATS = [
  { n: 'Proteínas', d: 'Whey concentrado, isolado e proteína de carne para bater a meta do dia.', img: 'isobeef.webp' },
  { n: 'Creatina', d: 'Pura, em pó ou cápsula, das marcas que você já conhece.', img: 'prateleira.webp' },
  { n: 'Pré-treino', d: 'Energia e foco para o treino render.', img: 'pre-treino.webp' },
  { n: 'Termogênicos', d: 'Para quem está na fase de definição.', img: '' },
  { n: 'Aminoácidos', d: 'Glutamina, BCAA e companhia para a recuperação.', img: 'team-as.webp' },
  { n: 'Vitaminas e saúde', d: 'Multivitamínicos, ômega 3 e o básico do dia a dia.', img: 'cliente-cesta.webp' },
];
$('#ct-track').innerHTML = CATS.map((c, i) => `<a class="ct${c.img ? '' : ' solid'}" href="${wa(`Oi! Quero saber o preço do dia de ${c.n.toLowerCase()}.`)}">` +
  (c.img ? `<img src="img/${c.img}" alt="" loading="lazy" decoding="async" draggable="false">` : '<span class="big" aria-hidden="true">%</span>') +
  `<span class="num">0${i + 1}</span><h3>${c.n}</h3><p>${c.d}</p><span class="go">Pedir o preço do dia <svg><use href="#arr"/></svg></span></a>`).join('');

const STORES = [['Asa Norte', '304 Norte'], ['Asa Norte', '406/407 Norte'], ['Asa Norte', '511 Norte'], ['Asa Sul', '107 Sul']];
$('#stores').innerHTML = STORES.map(([z, n]) => `<article class="store"><span class="zone">${z}</span><h3>${n}</h3><span class="mute">Brasília, DF</span><div class="row">` +
  `<a class="btn sm" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Atacadão de Suplemento ' + n.split('/')[0] + ' Brasília')}"><svg><use href="#pin"/></svg>Como chegar</a>` +
  `<a class="btn sm ghost" href="${wa(`Oi! Quero falar com a loja da ${n}.`)}"><svg><use href="#wa"/></svg>Falar</a></div></article>`).join('');

/* ---------- seções e layout ---------- */
const secs = $$('.section').map(el => ({ el, id: el.id, len: parseFloat(el.dataset.len) || 0, top: 0, h: 0, p: -1, tl: null }));
const byId = Object.fromEntries(secs.map(s => [s.id, s]));
const TOUCH = matchMedia('(hover: none) and (pointer: coarse)').matches;
let vh = innerHeight, mob = portrait(), lastW = innerWidth;
function layout() {
  // no celular a altura só muda quando muda a largura (girar a tela); a barra de endereço não mexe no layout
  if (!TOUCH || innerWidth !== lastW || !vh) vh = innerHeight;
  lastW = innerWidth; mob = portrait();
  secs.forEach(s => { if (s.len) s.el.style.height = `${s.len * vh}px`; });
  secs.forEach(s => { const r = s.el.getBoundingClientRect(); s.top = r.top + scrollY; s.h = r.height; });
  buildKeys();
}
const span = s => Math.max(s.h - vh, vh * .5);
const progressOf = (s, y) => clamp((y - s.top) / span(s));

/* ---------- keyframes do pote ---------- */
// co: [x, y, rx, ry, rz, s] — x/y em fração da meia-tela (−1..1), s = altura do pote / altura da tela
// [seção, p, desktop, celular]; toda entrada com co traz as duas versões
const KEYS = [
  ['hero', 0, { co: [.42, .07, .06, 0, -.05, .56], b: 0, c1: 0, c2: 0, lock: 0 }, { co: [0, 0, .06, 0, -.05, 0], fit: [null, '.hero-copy', .4] }],
  ['preco', 0, { co: [.42, .07, .06, 0, -.05, .56] }, { co: [0, 0, .06, 0, -.05, 0], fit: [null, '.hero-copy', .4] }],
  ['preco', .14, { co: [0, -.2, .55, 0, .18, .44] }, { co: [0, 0, .55, 0, .18, 0], fit: [null, '#pc-head', .4] }],
  ['preco', .3, { co: [0, -.2, 0, 0, 0, .46], lock: .6 }, { co: [0, 0, 0, 0, 0, 0], fit: [null, '#pc-head', .42] }],
  ['preco', .9, { co: [0, -.2, 0, 0, 0, .46] }, { co: [0, 0, 0, 0, 0, 0], fit: [null, '#pc-head', .42] }],
  ['prateleira', .02, { co: [0, -.2, 1.2, 0, .5, 0], lock: 0 }, { co: [0, 0, 1.2, 0, .5, 0], fit: [null, '#pc-head', .42, 0] }],
  ['prateleira', 1, { co: [.5, 0, 0, 0, 0, 0] }, { co: [0, 0, 0, 0, 0, 0], fit: [null, '#pq-panel', .36, 0] }],
  ['porque', .05, { co: [.5, 0, 0, 0, 0, .58], lock: .6 }, { co: [0, 0, 0, 0, 0, 0], fit: [null, '#pq-panel', .36] }],
  ['porque', .12, { b: 1 }],
  ['porque', .3, { b: 1, co: [.5, 0, 0, 0, 0, .58] }, { co: [0, 0, 0, 0, 0, 0], fit: [null, '#pq-panel', .36] }],
  ['porque', .38, { b: 0, co: [.18, -.08, 0, 0, 0, .42] }, { co: [0, 0, 0, 0, 0, 0], fit: ['#pq-chat', '#pq-panel', .3] }],
  ['porque', .64, { co: [.18, -.08, 0, 0, 0, .42] }, { co: [0, 0, 0, 0, 0, 0], fit: ['#pq-chat', '#pq-panel', .3] }],
  ['porque', .72, { co: [.08, .25, 0, 0, 0, .36] }, { co: [0, 0, 0, 0, 0, 0], fit: ['#pq-chat', '#pq-panel', .3, 0] }],
  ['porque', .95, { co: [.08, .25, 0, 0, 0, .36] }, { co: [0, 0, 0, 0, 0, 0], fit: ['#pq-chat', '#pq-panel', .3, 0] }],
  ['leve3', .1, { co: [.04, -.12, 0, 0, 0, .34], lock: 1 }, { co: [0, 0, 0, 0, 0, 0], fit: [null, '#lv-eq', .3, 1, 'trio'] }],
  ['leve3', .25, { c1: 1 }],
  ['leve3', .42, { c2: 1 }],
  ['leve3', .92, { c1: 1, c2: 1, co: [.04, -.12, 0, 0, 0, .34] }, { co: [0, 0, 0, 0, 0, 0], fit: [null, '#lv-eq', .3, 1, 'trio'] }],
  ['categorias', .04, { c1: 0, c2: 0, lock: 0, co: [.04, -.12, 0, 0, 0, 0] }, { co: [0, 0, 0, 0, 0, 0], fit: [null, '#lv-eq', .3, 0, 'trio'] }],
  ['categorias', .92, { co: [0, -.09, 0, 0, 0, 0] }, { co: [0, 0, 0, 0, 0, 0], fit: [null, '#ob-head', .38, 0] }],
  ['objetivo', .04, { co: [0, -.09, 0, 0, 0, .38], lock: 1 }, { co: [0, 0, 0, 0, 0, 0], fit: [null, '#ob-head', .38] }],
  ['objetivo', .9, { co: [0, -.09, 0, 0, 0, .38] }, { co: [0, 0, 0, 0, 0, 0], fit: [null, '#ob-head', .38] }],
  ['objetivo', 1, { co: [0, -.09, 0, 0, 0, 0], lock: 0 }, { co: [0, 0, 0, 0, 0, 0], fit: [null, '#ob-head', .38, 0] }],
];
const CLONES = { d: { B: [.41, -.12, .34], C: [.78, -.12, .34] }, m: { B: [0, .42, .17], C: [.64, .42, .17] } };
let track = [];
// encaixa o pote (celular) entre o cabeçalho (ou um elemento) e o topo do texto da cena, medidos de verdade
const HEAD_H = 64, POT_W = .86, POT_PERSP = 1.1;
function fitCo(co, [topSel, botSel, maxS, scale = 1, mode]) {
  const H = vh, W = innerWidth, q = (sel) => $(sel);
  const top = topSel ? q(topSel).offsetTop + q(topSel).offsetHeight + 10 : HEAD_H + 6;
  const bot = q(botSel).offsetTop - 14;
  let hPx = Math.max(60, Math.min((bot - top) / POT_PERSP, maxS * H));
  if (mode === 'trio') hPx = Math.min(hPx, (W * .94 - 16) / (3 * POT_W));    // 3 potes lado a lado
  else hPx = Math.min(hPx, W * .9 / POT_W);
  const yc = top + (bot - top) / 2, s = hPx / H, y = 1 - 2 * yc / H;
  if (mode === 'trio') {
    const d = (hPx * POT_W + 8) / (W / 2);
    CLONES.m.B = [0, y, s]; CLONES.m.C = [d, y, s];
    return [-d, y, co[2], co[3], co[4], s * scale];
  }
  return [co[0], y, co[2], co[3], co[4], s * scale];
}
function buildKeys() {
  let prev = {};
  track = KEYS.map(([id, p, v, vm]) => {
    const s = byId[id];
    if (mob && vm && vm.fit) vm = { ...vm, co: fitCo(vm.co, vm.fit) };
    prev = JSON.parse(JSON.stringify({ ...prev, ...v, ...(mob && vm ? vm : {}) })); delete prev.fit;
    return { y: s.top + p * span(s), v: prev };
  });
}
const ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
function sample(y) {
  let i = 0; while (i < track.length - 1 && track[i + 1].y <= y) i++;
  const a = track[i], b = track[Math.min(i + 1, track.length - 1)];
  const t = b.y > a.y ? ease(clamp((y - a.y) / (b.y - a.y))) : 0;
  const out = {};
  for (const k in a.v) {
    const va = a.v[k], vb = b.v[k] ?? va;
    out[k] = Array.isArray(va) ? va.map((x, j) => x + (vb[j] - x) * t) : va + (vb - va) * t;
  }
  return out;
}

/* ---------- timelines de UI (duração 1 = seção inteira) ---------- */
const T = () => gsap.timeline({ paused: true, defaults: { ease: 'power2.out', duration: .06 } }).set({}, {}, 1);
const inn = (tl, sel, at, d = {}) => tl.fromTo(sel, { opacity: 0, y: 40, ...d.from }, { opacity: 1, y: 0, ...d.to }, at);
const out = (tl, sel, at) => tl.to(sel, { opacity: 0, y: -30, duration: .04 }, at);
// Rolagem decide QUAL é a cena; a transição roda sozinha, inteira, por tempo — nada fica parado pela metade.
// Presos à rolagem só ficam os movimentos contínuos (palavra que atravessa, faixa de categorias, pote).
let TRIG = [];
const trig = (sec, sel, a, b, opt = {}) => TRIG.push({ sec, sel, a, b, opt, on: null });
function buildTimelines() {
  secs.forEach(s => s.tl && s.tl.kill());
  byId.hero.tl = T().to('.hero-copy, .hero-card, #hint', { opacity: 0, y: -70, duration: .55, ease: 'power1.in' }, .1)
    .to('#bw-hero', { opacity: 0, duration: .5 }, .2);
  byId.prateleira.tl = T().fromTo('#pt-big', { x: 0 }, { x: () => -$('#pt-big').scrollWidth, ease: 'none', duration: .96 }, .02);
  byId.categorias.tl = T().fromTo('#ct-track', { x: () => innerWidth * .3 }, { x: () => -($('#ct-track').scrollWidth - innerWidth + Math.max(innerWidth * .05, 18)), ease: 'none', duration: .86 }, .06);

  TRIG.forEach(t => gsap.killTweensOf(t.sel)); TRIG = [];
  trig('preco', '#pc-head', 0, 1.01);
  if (mob) { trig('preco', '#st1', .28, .5); trig('preco', '#st2', .5, .71); trig('preco', '#st3', .71, 1.01); }
  else { trig('preco', '#st1', .26, 1.01); trig('preco', '#st2', .34, 1.01); trig('preco', '#st3', .42, 1.01); trig('preco', '#pc-hint', .5, 1.01); }
  trig('prateleira', '#pt-frame', 0, 1.01, { scale: true }); trig('prateleira', '#pt-small', 0, 1.01);
  trig('porque', '#pq-panel', 0, 1.01);
  [[0, .35], [.35, .66], [.66, 1.01]].forEach(([a, b], i) => trig('porque', `.pq-item[data-i="${i}"]`, a, b));
  trig('porque', '#pq-tag', .07, .34, { pop: true });
  trig('porque', '#pq-chat p', .38, .65, { stagger: .35 });
  trig('porque', '#pq-map', .68, 1.01, { map: true });
  trig('leve3', '#lv-copy > *', 0, 1.01, { stagger: .07 });
  trig('leve3', '#lv-eq > *', .18, 1.01, { stagger: .12 });
  trig('categorias', '#ct-head', 0, 1.01);
  trig('objetivo', '#ob-head', 0, 1.01); trig('objetivo', '#ob-form', 0, 1.01);
  trig('objetivo', '#bw-obj', .02, .97, { fade: true });
  TRIG.forEach(t => gsap.set(t.sel, { opacity: 0, y: t.opt.fade ? 0 : 40, ...(t.opt.pop ? { rotate: -6, scale: .6 } : {}), ...(t.opt.scale ? { scale: .9 } : {}) }));
  gsap.set('#pq-chat', { opacity: 1 });
  galIdx = -1;
}
function runTriggers() {
  for (const t of TRIG) {
    const p = byId[t.sec].p, on = p >= t.a && p < t.b;
    if (on === t.on) continue; t.on = on;
    if (on) {
      gsap.to(t.sel, { opacity: 1, y: 0, scale: 1, duration: t.opt.pop ? .6 : .8, ease: t.opt.pop ? 'back.out(2.2)' : 'power3.out', stagger: t.opt.stagger || 0, overwrite: true });
      if (t.opt.map) {
        gsap.fromTo('#pq-map .route', { strokeDashoffset: 100 }, { strokeDashoffset: 0, duration: 1.4, delay: .3, ease: 'power1.inOut', overwrite: true });
        gsap.fromTo('#pq-map .home', { scale: 0, transformOrigin: '50% 50%' }, { scale: 1, duration: .6, delay: 1.5, ease: 'back.out(3)', overwrite: true });
      }
    } else {
      gsap.to(t.sel, { opacity: 0, y: t.opt.fade ? 0 : (p < t.a ? 40 : -30), duration: .45, ease: 'power2.in', stagger: 0, overwrite: true });
    }
  }
  // galeria: troca de foto inteira por tempo assim que a rolagem passa do ponto
  const n = $$('#pt-track figure').length, step = .7 / (n - 1), p = byId.prateleira.p;
  let idx = 0; for (let i = 1; i < n; i++) if (p >= .14 + (i - 1) * step + .02) idx = i;
  if (idx !== galIdx) {
    galIdx = idx;
    gsap.to('#pt-track', { xPercent: -100 * idx, duration: 1.05, ease: 'power3.inOut', overwrite: true });
    $('#pt-count').textContent = `0${idx + 1} / 0${n}`;
  }
}
let galIdx = -1;

/* ---------- interações ---------- */
let scene = null;
const hover = { x: 0, y: 0, tx: 0, ty: 0 };
// tampa: um clique (ou toque) no pote abre, outro clique fecha
const lidState = { open: 0, want: 0 };
function setOpen(v) {
  if (v === lidState.want) return; lidState.want = v;
  gsap.to(lidState, { open: v, duration: v ? .75 : .55, ease: v ? 'back.out(1.4)' : 'power3.inOut', overwrite: true });
}
addEventListener('pointermove', e => {   // só o cursor avisa que dá para clicar
  if (!scene || e.pointerType !== 'mouse') return;
  const over = !e.target.closest('a,button,input,label,.ct') && scene.hit(e.clientX, e.clientY);
  document.body.style.cursor = over ? 'pointer' : '';
}, { passive: true });
const SKIP = 'a,button,input,label,.ct,#mmenu';
let lastTap = 0;
addEventListener('click', e => {           // mouse (e teclados/leitores que geram clique)
  if (!scene || performance.now() - lastTap < 700 || e.target.closest(SKIP)) return;
  if (scene.hit(e.clientX, e.clientY)) setOpen(lidState.want ? 0 : 1);
});
// toque: o Safari do iPhone não gera "click" fora de links/botões, então o toque é lido direto
let tap = null;
addEventListener('touchstart', e => { const t = e.touches[0]; tap = e.touches.length === 1 ? { x: t.clientX, y: t.clientY, t: performance.now(), sy: scrollY } : null; }, { passive: true });
addEventListener('touchend', e => {
  const t0 = tap; tap = null;
  if (!scene || !t0 || e.target.closest(SKIP)) return;
  const t = e.changedTouches[0];
  if (Math.hypot(t.clientX - t0.x, t.clientY - t0.y) > 12 || performance.now() - t0.t > 450 || Math.abs(scrollY - t0.sy) > 12) return;
  if (scene.hit(t0.x, t0.y)) { lastTap = performance.now(); openAtY = scrollY; setOpen(lidState.want ? 0 : 1); }
}, { passive: true });
let openAtY = 0;
addEventListener('scroll', () => { if (lidState.want && TOUCH && Math.abs(scrollY - openAtY) > innerHeight * .25) setOpen(0); }, { passive: true });
addEventListener('pointermove', e => {
  const p = byId.preco.p;
  if (!scene || mob || p < .3 || p > .9 || e.pointerType === 'touch') { hover.tx = hover.ty = 0; return; }
  const on = scene.hit(e.clientX, e.clientY);
  hover.tx = on ? (e.clientX / innerWidth - .5) * 2 : 0; hover.ty = on ? (e.clientY / innerHeight - .5) * 2 : 0;
});

// objetivo no rótulo
const obIn = $('#ob-in'), obGo = $('#ob-go');
function setGoal(v) {
  const t = (v || '').trim() || 'Meu objetivo';
  scene && scene.setLine(t);
  $('#bw-obj').textContent = t.toUpperCase();
  obGo.href = wa(`Oi, Atacadão! Meu objetivo é ${t.toLowerCase()}. Podem me ajudar a montar meu kit de suplementos?`);
  $$('.chip').forEach(c => c.classList.toggle('on', c.dataset.v.toLowerCase() === t.toLowerCase()));
}
obIn.addEventListener('input', () => setGoal(obIn.value));
$$('.chip').forEach(c => c.addEventListener('click', () => { obIn.value = c.dataset.v; setGoal(c.dataset.v); }));
setGoal(obIn.value);

// menu do celular
const menuBtn = $('#menu-btn');
menuBtn.addEventListener('click', () => { const o = document.body.classList.toggle('menu-open'); menuBtn.textContent = o ? 'Fechar' : 'Menu'; menuBtn.setAttribute('aria-expanded', o); });
$$('#mmenu a').forEach(a => a.addEventListener('click', () => { document.body.classList.remove('menu-open'); menuBtn.textContent = 'Menu'; menuBtn.setAttribute('aria-expanded', false); }));
addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('menu-open')) menuBtn.click(); });

/* ---------- rolagem suave + loop ---------- */
let ctDragX = false, ctWasX = false;   // arraste lateral na faixa de categorias
const lenis = (!RM && window.Lenis) ? new Lenis({ lerp: .1, smoothWheel: true, wheelMultiplier: .9, syncTouch: TOUCH, syncTouchLerp: .12, touchInertiaMultiplier: 12, virtualScroll: () => !ctDragX }) : null;
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const t = $(a.getAttribute('href')); if (!t) return; e.preventDefault();
  if (!lenis) return t.scrollIntoView();
  const y = Math.round(t.getBoundingClientRect().top + scrollY); autoTo = y;
  lenis.scrollTo(y, { duration: 1.8, onComplete: () => { autoTo = null; } });
}));

/* ---------- rolagem que continua sozinha até a próxima cena ---------- */
// pontos de parada: onde cada cena está completa. Parou no meio do caminho → segue suave até o próximo.
const STOPS_D = [['hero', 0], ['preco', .62], ['prateleira', .1], ['prateleira', .245], ['prateleira', .385], ['prateleira', .525], ['prateleira', .665], ['prateleira', .805],
  ['porque', .2], ['porque', .5], ['porque', .84], ['leve3', .6], ['categorias', 'cards'], ['objetivo', .5], ['time', 0]];
const STOPS_M = STOPS_D.flatMap(s => s[0] === 'preco' ? [['preco', .4], ['preco', .6], ['preco', .82]] : [s]);
// faixa de categorias: posição x da faixa em função do progresso p (mesma conta da timeline)
const CT = { p0: .06, p1: .92 };
const ctX0 = () => innerWidth * .3, ctX1 = () => -($('#ct-track').scrollWidth - innerWidth + Math.max(innerWidth * .05, 18));
const ctRatio = () => span(byId.categorias) * (CT.p1 - CT.p0) / (ctX0() - ctX1());   // px de rolagem por px de arraste
function cardStops() {   // p em que cada card encosta na margem esquerda
  const cards = $$('#ct-track .ct'); if (!cards.length) return [.2];
  const step = cards[1] ? cards[1].offsetLeft - cards[0].offsetLeft : cards[0].offsetWidth, x0 = ctX0(), x1 = ctX1();
  const ps = cards.map((_, i) => CT.p0 + (CT.p1 - CT.p0) * (x0 - Math.max(-i * step, x1)) / (x0 - x1));
  return ps.filter((p, i) => i === 0 || p - ps[i - 1] > .01);
}
const stopY = () => (mob ? STOPS_M : STOPS_D).flatMap(([id, p]) => p === 'cards' ? cardStops().map(q => [id, q]) : [[id, p]])
  .map(([id, p]) => Math.round(byId[id].top + (id === 'time' ? 0 : p * span(byId[id]))));
let dir = 1, idleT = 0, autoTo = null, touching = false, forceDir = 0;
function cancelGlide() { clearTimeout(idleT); if (autoTo !== null && lenis) { lenis.stop(); lenis.start(); } autoTo = null; }
function glideFrom(y0) {
  const d0 = forceDir || dir, y = lenis.targetScroll, ys = stopY();
  const base = d0 > 0 ? Math.max(y0, y - vh * .9) : Math.min(y0, y + vh * .9);   // arrasto longo: conta a partir de onde chegou
  const next = d0 > 0 ? ys.find(v => v > base + 4) : [...ys].reverse().find(v => v < base - 4);
  forceDir = 0;
  if (next === undefined) return;
  autoTo = next;
  const d = Math.abs(next - scrollY) / vh;
  lenis.scrollTo(next, { duration: clamp(.5 + d * .35, .55, 1.3), easing: t => 1 - Math.pow(1 - t, 3), onComplete: () => { autoTo = null; } });
}
function glide() {
  if (!lenis || touching || autoTo !== null || document.body.classList.contains('menu-open')) return;
  const y = scrollY, ys = stopY(), last = ys[ys.length - 1];
  if (y > last + 4) return;                                   // depois das cenas, rolagem livre
  if (ys.some(v => Math.abs(v - y) < 6)) return;              // já está numa cena completa
  const d0 = forceDir || dir; forceDir = 0;
  const next = d0 > 0 ? ys.find(v => v > y) : [...ys].reverse().find(v => v < y);
  if (next === undefined) return;
  autoTo = next;
  const d = Math.abs(next - y) / vh;
  lenis.scrollTo(next, { duration: TOUCH ? clamp(.55 + d * .3, .6, 1.4) : clamp(.7 + d * .45, .8, 2.2), easing: t => 1 - Math.pow(1 - t, 3), onComplete: () => { autoTo = null; } });
}
if (lenis) {
  lenis.on('scroll', ({ direction }) => {
    if (direction) dir = direction;
    clearTimeout(idleT);
    if (autoTo !== null && Math.abs(scrollY - autoTo) < 2) autoTo = null;
    if (!touching) idleT = setTimeout(glide, TOUCH ? 260 : 220);
  });
  // a pessoa mexeu de novo: devolve o controle na hora
  let ty0 = 0;
  // nas cenas, o Lenis controla o toque (sem inércia nativa que atravessa várias cenas); depois delas, rolagem nativa
  const inScenes = () => { const ys = stopY(); return scrollY < ys[ys.length - 1] - 4; };
  addEventListener('touchstart', e => { touching = true; ty0 = scrollY; cancelGlide(); if (lenis) lenis.options.syncTouch = TOUCH && inScenes(); }, { passive: true });
  addEventListener('touchend', () => {
    if (ctWasX) { ctWasX = false; touching = false; return; }   // a faixa de categorias já cuidou do arraste
    touching = false; clearTimeout(idleT);
    const moved = (lenis ? lenis.targetScroll : scrollY) - ty0;
    if (Math.abs(moved) <= 8) return;
    if (lenis && lenis.options.syncTouch) { forceDir = moved > 0 ? 1 : -1; requestAnimationFrame(() => { autoTo = null; glideFrom(ty0); }); }
    else idleT = setTimeout(glide, 320);
  }, { passive: true });
  addEventListener('touchcancel', () => { touching = false; }, { passive: true });
  ['wheel', 'keydown'].forEach(ev => addEventListener(ev, () => { if (autoTo !== null) cancelGlide(); }, { passive: true }));
}

/* ---------- categorias: arrastar para o lado (dedo ou mouse) move a faixa ---------- */
{
  const tr = $('#ct-track'); let drag = null, moved = false;
  const yNow = () => (lenis ? lenis.scroll : scrollY);
  const go = (y) => lenis ? lenis.scrollTo(y, { immediate: true }) : scrollTo(0, y);
  const start = (x, y) => { drag = { x, y, sy: yNow(), mode: null }; moved = false; };
  const move = (x, y, e) => {
    if (!drag) return;
    const dx = x - drag.x, dy = y - drag.y;
    if (!drag.mode && Math.hypot(dx, dy) > 6) drag.mode = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
    if (drag.mode !== 'x') return;
    ctDragX = true;
    if (e.cancelable) e.preventDefault();
    moved = true; touching = true; cancelGlide();
    const s = byId.categorias, lo = s.top + CT.p0 * span(s) - 2, hi = s.top + CT.p1 * span(s) + 2;
    const ny = clamp(drag.sy - dx * ctRatio(), lo, hi);
    drag.dir = dx < 0 ? 1 : -1; go(ny);
  };
  const end = () => {
    if (!drag) return; const wasX = drag.mode === 'x'; if (wasX) forceDir = drag.dir || 0; drag = null; touching = false; ctDragX = false; ctWasX = wasX;
    tr.classList.remove('dragging');
    if (wasX) { clearTimeout(idleT); idleT = setTimeout(glide, 60); }
  };
  tr.addEventListener('touchstart', e => start(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
  tr.addEventListener('touchmove', e => move(e.touches[0].clientX, e.touches[0].clientY, e), { passive: false });
  tr.addEventListener('touchend', end); tr.addEventListener('touchcancel', end);
  tr.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button) return; start(e.clientX, e.clientY); tr.classList.add('dragging'); });
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && drag) move(e.clientX, e.clientY, e); });
  addEventListener('pointerup', e => { if (e.pointerType === 'mouse') end(); });
  tr.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  tr.addEventListener('dragstart', e => e.preventDefault());
}

const NAV = { hero: 'hero', preco: 'hero', prateleira: 'hero', porque: 'hero', leve3: 'leve3', categorias: 'categorias', objetivo: 'categorias', time: 'lojas', lojas: 'lojas', contato: 'lojas' };
let activeNav = '';
function updateNav(y) {
  let cur = 'hero'; for (const s of secs) if (y + vh * .5 >= s.top) cur = NAV[s.id] || cur;
  if (cur === activeNav) return; activeNav = cur;
  $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.sec === cur));
  const a = $(`#nav a[data-sec="${cur}"]`), line = $('#nav-line');
  if (a && line) { line.style.width = a.offsetWidth - 28 + 'px'; line.style.transform = `translateX(${a.offsetLeft + 14}px)`; }
}

let blurIn = 1, lastIdx = -1, spin = 0, lastDi = -1;
const DOTS = $$('.pq-dots i'), HERO = $('#hero .stick'), GLOW = $('#glow'), GL = $('#gl');
let lastGx = null, lastFl = null;
const clock = { t0: performance.now() };
function frame(time) {
  lenis && lenis.raf(time);
  const y = scrollY, max = Math.max(1, document.documentElement.scrollHeight - vh);
  secs.forEach(s => {
    const p = progressOf(s, y);
    if (s.tl && p !== s.p) s.tl.progress(p);
    s.p = p;
  });
  // contador da galeria e pontos do painel
  runTriggers();
  const pp = byId.porque.p, di = pp < .35 ? 0 : pp < .66 ? 1 : 2;
  if (di !== lastDi) { lastDi = di; DOTS.forEach((d, j) => d.classList.toggle('on', j === di)); }
  const hv = byId.hero.p > .99 ? 'hidden' : ''; if (HERO.style.visibility !== hv) HERO.style.visibility = hv;
  const bar = $('#si-bar'); bar.style.transform = `translateY(${(y / max) * (vh - bar.offsetHeight)}px)`;
  updateNav(y);
  document.body.classList.toggle('solid', y > byId.time.top - 90);
  document.body.classList.toggle('hide-wa', mob && byId.objetivo.p > 0 && byId.objetivo.p < 1);
  if (scene) {
    const st = sample(y), S = scene.S;
    hover.x += (hover.tx - hover.x) * .08; hover.y += (hover.ty - hover.y) * .08;
    const lock = st.lock ?? 0, dt = Math.min(.05, (time - (clock.last || time)) / 1000); clock.last = time;
    spin += ((RM ? 0 : dt * .32) + (y - (clock.y ?? y)) * .0011) * (1 - lock); clock.y = y;
    const facing = Math.round((spin + Math.PI / 2) / Math.PI) * Math.PI - Math.PI / 2;  // painel do rótulo de frente
    spin += (facing - spin) * .08 * lock;
    S.spin = spin;
    S.co = st.co; S.b = st.b; S.c1 = st.c1; S.c2 = st.c2;
    const C = mob ? CLONES.m : CLONES.d; S.B = C.B; S.C = C.C;
    S.hover = [hover.x, hover.y]; S.open = lidState.open;
    const fl = blurIn > .01 ? `blur(${(blurIn * 22).toFixed(1)}px)` : ''; if (fl !== lastFl) { lastFl = fl; GL.style.filter = fl; }
    const gx = Math.round(st.co[0] * 50 * innerWidth / 100); if (gx !== lastGx) { lastGx = gx; GLOW.style.transform = `translate3d(${gx}px,0,0)`; }
    scene.render();
  }
  requestAnimationFrame(frame);
}

/* ---------- preloader → foco ---------- */
const bar = $('#pl-bar'), pct = $('#pl-pct'), loader = { p: 0 };
const toLoad = (v) => gsap.to(loader, { p: v, duration: .45, onUpdate: () => { bar.style.strokeDashoffset = 326.7 * (1 - loader.p); pct.textContent = Math.round(loader.p * 100); } });

layout(); buildTimelines();
let rz; addEventListener('resize', () => { if (TOUCH && innerWidth === lastW) return; clearTimeout(rz); rz = setTimeout(() => { const was = mob; layout(); if (was !== mob) buildTimelines(); else TRIG.forEach(t => t.on = null), secs.forEach(s => s.tl && s.tl.invalidate()); secs.forEach(s => s.p = -1); }, 120); });
await document.fonts.ready.catch(() => {});
layout(); secs.forEach(s => s.p = -1);
try { scene = await createScene($('#gl'), v => toLoad(v * .9)); setGoal(obIn.value); }
catch (err) { console.warn('WebGL indisponível — seguindo sem 3D', err); document.body.classList.add('no3d'); }
requestAnimationFrame(frame);
await toLoad(1);
gsap.timeline()
  .to('#preloader', { opacity: 0, duration: .8, ease: 'power2.inOut', onComplete: () => $('#preloader').remove() }, .15)
  .to({ v: 1 }, { v: 0, duration: 1.6, ease: 'power3.out', onUpdate() { blurIn = this.targets()[0].v; } }, .25)
  .add(() => document.body.classList.remove('is-loading'), .8)
  .fromTo('#hero .reveal, #top', { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1, stagger: .07, ease: 'power3.out', clearProps: 'transform,opacity' }, .7);
