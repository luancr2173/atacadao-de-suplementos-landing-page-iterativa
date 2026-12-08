// Cena WebGL única e fixa: o pote do Atacadão (+ 2 cópias para o Leve 3, pague 2).
// Tudo procedural: corpo e tampa por LatheGeometry, rótulo em CanvasTexture repetido 2x na volta.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const RED = '#E5231B', BLACK = '#0B0B0D';
const POT_H = 2.62;                       // altura total (corpo + tampa)
const LW = 3072, LH = 852, HALF = LW / 2;   // rótulo: 2 painéis iguais (legível em qualquer ângulo)

function loadImg(src) { return new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; }); }

function fitFont(g, txt, weight, max, maxW) {
  let fs = max; g.font = `italic ${weight} ${fs}px "Barlow Condensed", Impact, sans-serif`;
  while (g.measureText(txt).width > maxW && fs > 20) { fs -= 4; g.font = `italic ${weight} ${fs}px "Barlow Condensed", Impact, sans-serif`; }
  return fs;
}

// painel da marca (vermelho) ou do "grátis" (branco)
function drawPanel(g, ox, logo, mode, line) {
  const W = HALF, cx = ox + W / 2, band = 64, m = 0.1 * LH;
  const bg = mode === 'free' ? '#F4F4F2' : RED, fg = mode === 'free' ? RED : '#fff';
  g.fillStyle = bg; g.fillRect(ox, 0, W, LH);
  // faixas pretas em cima e embaixo
  g.fillStyle = BLACK; g.fillRect(ox, 0, W, band); g.fillRect(ox, LH - band, W, band);
  g.fillStyle = 'rgba(255,255,255,.75)'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '600 30px Barlow, sans-serif';
  g.fillText(mode === 'free' ? 'LEVE 3 · PAGUE 2 · QUEIMÃO DE DEZEMBRO' : 'PREÇO DE ATACADO · ENTREGA GRÁTIS NO DF', cx, band / 2 + 2);
  g.fillText('ATACADÃO DE SUPLEMENTO · BRASÍLIA', cx, LH - band / 2 + 2);
  // raios diagonais discretos
  g.save(); g.beginPath(); g.rect(ox, band, W, LH - band * 2); g.clip();
  g.fillStyle = mode === 'free' ? 'rgba(229,35,27,.07)' : 'rgba(0,0,0,.10)';
  for (let i = -2; i < 7; i++) { const x = ox + i * 260; g.beginPath(); g.moveTo(x, LH); g.lineTo(x + 120, LH); g.lineTo(x + 420, 0); g.lineTo(x + 300, 0); g.fill(); }
  g.restore();
  const top = band + m * .55, maxW = W * .62;
  if (mode === 'free') {
    fitFont(g, 'GRÁTIS', 900, 330, maxW); g.fillStyle = fg; g.fillText('GRÁTIS', cx, top + 200);
    g.fillStyle = BLACK; fitFont(g, 'O DE MENOR VALOR SAI DE GRAÇA', 800, 74, maxW); g.fillText('O DE MENOR VALOR SAI DE GRAÇA', cx, top + 420);
    return;
  }
  if (logo) { const s = 190; g.drawImage(logo, cx - s / 2, top - 6, s, s); }
  g.fillStyle = fg; fitFont(g, 'ATACADÃO', 900, 230, maxW); g.fillText('ATACADÃO', cx, top + 296);
  g.font = 'italic 800 64px "Barlow Condensed", Impact, sans-serif'; g.fillText('D E   S U P L E M E N T O', cx, top + 412);
  // pílula preta com a linha personalizável
  const txt = (line || '#TEAM AS').toUpperCase();
  const fs = fitFont(g, txt, 900, 92, maxW - 80);
  const tw = g.measureText(txt).width + 90, ph = fs + 30, py = top + 470;
  g.fillStyle = BLACK; g.beginPath(); g.roundRect(cx - tw / 2, py, tw, ph, ph / 2); g.fill();
  g.fillStyle = '#fff'; g.fillText(txt, cx, py + ph / 2 + 4);
}

function makeLabel(logo, mode) {
  const c = document.createElement('canvas'); c.width = LW; c.height = LH;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const g = c.getContext('2d');
  const set = (line) => { drawPanel(g, 0, logo, mode, line); drawPanel(g, HALF, logo, mode, line); t.needsUpdate = true; };
  set('#TEAM AS');
  return { t, set };
}

// selo amarelo "até 30% off" (o mesmo estilo de etiqueta das prateleiras da loja)
function badgeTex() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  const n = 18, R = 250, r = 205; g.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * Math.PI * 2, rr = i % 2 ? r : R; g.lineTo(256 + Math.cos(a) * rr, 256 + Math.sin(a) * rr); }
  g.closePath(); g.fillStyle = '#FFD42A'; g.fill(); g.lineWidth = 10; g.strokeStyle = RED; g.stroke();
  g.fillStyle = RED; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = 'italic 900 70px "Barlow Condensed", Impact, sans-serif'; g.fillText('ATÉ', 256, 170);
  g.font = 'italic 900 150px "Barlow Condensed", Impact, sans-serif'; g.fillText('30%', 256, 272);
  g.font = 'italic 900 72px "Barlow Condensed", Impact, sans-serif'; g.fillText('OFF', 256, 372);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function logoTex(logo) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#16161a'; g.fillRect(0, 0, 512, 512);
  if (logo) g.drawImage(logo, 106, 106, 300, 300);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// perfis (x = raio, y = altura) — tampa encaixa sobre o gargalo: nenhuma peça solta
// corpo oco (boca aberta com borda e parede interna) — o pó fica dentro; a tampa é uma casca fechada
const BODY = [[0, 0], [.9, 0], [.97, .02], [1, .08], [1, 2.06], [.99, 2.12], [.95, 2.15], [.93, 2.24], [.885, 2.24], [.88, 2.2], [.88, 1.8], [0, 1.8]];
const LID = [[0, 2.57], [.985, 2.57], [.985, 2.2], [1.0, 2.17], [1.03, 2.17], [1.055, 2.2], [1.06, 2.25], [1.06, 2.54], [1.045, 2.59], [1.0, 2.62], [0, 2.62]];
const LID_Y = 2.17; // a tampa gira a partir da própria base

// pó de creatina (branco, com sombra de grãos para não estourar) com grãos e sulcos de colher
function powderTex() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  const gr = g.createRadialGradient(256, 256, 40, 256, 256, 256); gr.addColorStop(0, '#ecebe6'); gr.addColorStop(1, '#c9c8c2');
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) { g.fillStyle = Math.random() < .5 ? 'rgba(255,255,255,.7)' : 'rgba(120,120,116,.35)'; const r = Math.random() * 2.2 + .4; g.fillRect(Math.random() * 512, Math.random() * 512, r, r); }
  g.strokeStyle = 'rgba(110,110,104,.3)'; g.lineWidth = 6;
  for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(300 - i * 30, 230 + i * 22, 70 + i * 10, .6, 2.4); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const lathe = (P, seg = 96) => { const g = new THREE.LatheGeometry(P.map(([x, y]) => new THREE.Vector2(x, y)), seg); g.computeVertexNormals(); return g; };

export async function createScene(canvas, onStep = () => {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  // resolução: teto por aparelho e ajuste automático se os quadros ficarem lentos
  const maxDpr = Math.min(devicePixelRatio, innerWidth < 768 ? 1.75 : 1.5);
  const minDpr = Math.min(maxDpr, innerWidth < 768 ? 1.5 : 1);   // nunca fica borrado
  let dpr = maxDpr; renderer.setPixelRatio(dpr);
  const perf = { t: 0, n: 0, sum: 0 };
  let changes = 0, vote = 0;
  function adapt(now) {
    const dt = perf.t ? now - perf.t : 0; perf.t = now;
    if (dt > 0 && dt < 100) { perf.sum += dt; perf.n++; }   // pausas (pote fora de cena, aba oculta) não contam como lentidão
    if (perf.n < 60 || changes >= 3) return;
    const avg = perf.sum / perf.n; perf.n = perf.sum = 0;
    // navegadores dentro de apps (WhatsApp, Instagram) rodam a 30 quadros/s de propósito: isso não é engasgo
    const want = avg > 42 ? -1 : (avg < 20 ? 1 : 0);
    vote = want && want === Math.sign(vote) ? vote + want : want;   // precisa de 2 medições seguidas concordando
    if (Math.abs(vote) < 2) return;
    const next = Math.min(maxDpr, Math.max(minDpr, dpr + .25 * Math.sign(vote))); vote = 0;
    if (next !== dpr) { dpr = next; changes++; renderer.setPixelRatio(dpr); renderer.setSize(cw, ch, false); }  // o render vem logo em seguida, no mesmo quadro
  }
  renderer.toneMapping = THREE.NoToneMapping;          // ACES desbota o vermelho para rosa
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  onStep(.2);

  const camera = new THREE.PerspectiveCamera(30, 1, .1, 100);
  const DIST = 10; camera.position.set(0, 0, DIST); camera.lookAt(0, 0, 0);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x220a08, .55));
  const key = new THREE.DirectionalLight(0xffffff, 2.1); key.position.set(-4, 5, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0xfff1ec, 1.4); rim.position.set(5, 2, -4); scene.add(rim);
  const under = new THREE.DirectionalLight(0xff5a4a, .5); under.position.set(0, -6, 2); scene.add(under);

  await document.fonts.load('italic 900 100px "Barlow Condensed"').catch(() => {});
  await document.fonts.load('600 30px Barlow').catch(() => {});
  const [logoW, logoR] = await Promise.all([loadImg('img/logo-as-white.png'), loadImg('img/logo-as.png')]);
  onStep(.45);

  const bodyGeo = lathe(BODY), lidGeo = lathe(LID);
  const labelGeo = new THREE.CylinderGeometry(1.006, 1.006, 1.74, 128, 1, true); // ~83% da altura do corpo
  const badgeGeo = new THREE.CylinderGeometry(1.014, 1.014, .66, 32, 1, true, 0, .7);
  const capGeo = new THREE.CircleGeometry(.7, 64);
  const ringGeo = new THREE.TorusGeometry(1.06, .022, 12, 128);

  const bodyMat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, color: 0x0e0e11, roughness: .3, metalness: 0, envMapIntensity: 1 });
  const lidMat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, color: 0x141418, roughness: .4, envMapIntensity: .85 });
  const ringMat = new THREE.MeshStandardMaterial({ color: 0xE5231B, roughness: .4, envMapIntensity: .4 });
  const mainLabel = makeLabel(logoW, 'brand');
  const freeLabel = makeLabel(logoW, 'free');
  const capTex = logoTex(logoR), bTex = badgeTex();
  // pó (domo baixo que encosta na parede interna) + dosador apoiado nele
  const powderGeo = lathe([[0, 2.1], [.35, 2.09], [.7, 2.06], [.88, 2.0]], 96);
  { const uv = powderGeo.attributes.uv, pos = powderGeo.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, .5 + pos.getX(i) / 1.8, .5 + pos.getZ(i) / 1.8); }
  const powderMat = new THREE.MeshStandardMaterial({ map: powderTex(), color: 0xd2d2ce, roughness: 1, envMapIntensity: .15, side: THREE.DoubleSide });
  const scoopMat = new THREE.MeshStandardMaterial({ color: 0xE5231B, roughness: .4, side: THREE.DoubleSide, envMapIntensity: .5 });
  const scoopCup = new THREE.CylinderGeometry(.2, .17, .2, 40, 1, true), scoopBase = new THREE.CircleGeometry(.17, 40), scoopHandle = new THREE.BoxGeometry(.075, .04, .62);
  onStep(.7);

  function makePot(label, withBadge) {
    const root = new THREE.Group(), g = new THREE.Group(); root.add(g); g.position.y = -POT_H / 2;
    g.add(new THREE.Mesh(bodyGeo, bodyMat), new THREE.Mesh(powderGeo, powderMat));
    const scoop = new THREE.Group();
    const cup = new THREE.Mesh(scoopCup, scoopMat); cup.position.y = .1;
    const base = new THREE.Mesh(scoopBase, scoopMat); base.rotation.x = -Math.PI / 2;
    const handle = new THREE.Mesh(scoopHandle, scoopMat); handle.position.set(0, .17, .48); handle.rotation.x = -.18;
    scoop.add(cup, base, handle); scoop.position.set(-.28, 2.03, -.12); scoop.rotation.set(.12, .8, .05); g.add(scoop); // afundado no pó
    // lidOut inclina sempre para longe da câmera; lid (dentro) desfaz o giro, então em repouso é identidade
    const lidOut = new THREE.Group(); lidOut.position.y = LID_Y; lidOut.rotation.order = 'YXZ'; g.add(lidOut);
    const lid = new THREE.Group(); lidOut.add(lid);
    const lidMesh = new THREE.Mesh(lidGeo, lidMat); lidMesh.position.y = -LID_Y; lid.add(lidMesh);
    const lab = new THREE.Mesh(labelGeo, new THREE.MeshStandardMaterial({ map: label.t, roughness: .34, envMapIntensity: .5 }));
    lab.position.y = 1.12; g.add(lab);
    const ring = new THREE.Mesh(ringGeo, ringMat); ring.rotation.x = Math.PI / 2; ring.position.y = 2.2 - LID_Y; lid.add(ring); // faz parte da tampa
    const cap = new THREE.Mesh(capGeo, new THREE.MeshStandardMaterial({ map: capTex, roughness: .5, envMapIntensity: .4 }));
    cap.rotation.x = -Math.PI / 2; cap.position.y = 2.6205 - LID_Y; lid.add(cap);
    const badges = [];
    if (withBadge) for (const a of [Math.PI / 2 + .55, Math.PI * 1.5 + .55]) {
      const b = new THREE.Mesh(badgeGeo, new THREE.MeshStandardMaterial({ map: bTex, transparent: true, roughness: .5, envMapIntensity: .3, depthWrite: false }));
      b.rotation.y = a - .35; b.position.y = .62; g.add(b); badges.push(b);
    }
    scene.add(root);
    return { root, badges, lid, lidOut };
  }
  const main = makePot(mainLabel, true), potB = makePot(mainLabel, false), potC = makePot(freeLabel, false);
  onStep(.9);

  // estado (o main.js escreve aqui a cada quadro)
  // co: [x, y, rx, ry, rz, s] → x/y em fração da meia-largura/meia-altura visíveis; s = altura do pote / altura da tela
  const S = { co: [0, 0, 0, 0, 0, .6], spin: 0, b: 0, c1: 0, c2: 0, B: [.42, -.15, .42], C: [.72, -.15, .42], hover: [0, 0], open: 0 };
  let aspect = 1, halfH = 1, halfW = 1;
  // no celular, a barra de endereço muda só a altura: o 3D mantém o tamanho (redimensionar apaga o desenho e pisca)
  const TOUCH = matchMedia('(hover: none) and (pointer: coarse)').matches;
  let cw = 0, ch = 0, ready = false, wasHidden = false;
  const resize = () => {
    const w = innerWidth;
    if (TOUCH && w === cw && ch) return;
    const h = innerHeight; cw = w; ch = h; aspect = w / h;
    if (TOUCH) canvas.style.height = h + 'px';
    renderer.setSize(w, h, false); camera.aspect = aspect; camera.updateProjectionMatrix();
    halfH = Math.tan(THREE.MathUtils.degToRad(15)) * DIST; halfW = halfH * aspect;
    if (ready) { wasHidden = false; render(); }        // repinta na hora, sem quadro vazio
  };
  addEventListener('resize', resize); resize();
  const toWorld = (s) => s * 2 * halfH / POT_H;

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function hit(x, y) {
    if (!main.root.visible) return false;
    ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
    return ray.intersectObject(main.root, true).length > 0;
  }

  function place(p, x, y, rx, ry, rz, s) {
    const sc = toWorld(s);
    p.root.visible = sc > .002;
    p.root.position.set(x * halfW, y * halfH, 0);
    p.root.rotation.set(rx, ry, rz);
    p.root.scale.setScalar(Math.max(sc, .0001));
  }
  function render() {
    const [x, y, rx, ry, rz, s] = S.co;
    // pote fora de cena: limpa uma vez e para de desenhar (alivia o celular na galeria e nas categorias)
    const hidden = s < .002 && S.c1 * S.B[2] < .002 && S.c2 * S.C[2] < .002;
    if (hidden && wasHidden) return;
    adapt(performance.now());
    wasHidden = hidden;
    const o = S.open;
    place(main, x, y - o * .12, rx + S.hover[1] * .3 + o * .42, ry + S.spin, rz - S.hover[0] * .3, s);
    // tampa: sobe, recua e inclina para trás, mostrando o pó
    const a = ry + S.spin, back = -o * .9;
    main.lidOut.position.set(-back * Math.sin(a), LID_Y + o * .22, back * Math.cos(a));
    main.lidOut.rotation.set(-o * 1.05, -a, 0);
    main.lid.rotation.y = a;
    main.badges.forEach(b => { b.material.opacity = S.b; b.visible = S.b > .01; });
    place(potB, S.B[0], S.B[1], 0, S.spin, 0, S.B[2] * S.c1);
    place(potC, S.C[0], S.C[1], 0, S.spin, 0, S.C[2] * S.c2);
    renderer.render(scene, camera);
  }
  onStep(1); ready = true;
  return { S, render, hit, setLine: (t) => mainLabel.set(t) };
}
