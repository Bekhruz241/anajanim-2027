import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// Deterministic pseudo-random helper for clean repeatable textures
function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Rich carved dark walnut wood texture + bump map for the snow globe pedestal.
 */
export function createWoodTextures() {
  const w = 512, h = 512;
  const albedoC = makeCanvas(w, h);
  const bumpC = makeCanvas(w, h);
  const ctx = albedoC.getContext('2d');
  const bCtx = bumpC.getContext('2d');
  const rnd = seededRandom(42);

  ctx.fillStyle = '#24140d';
  ctx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, w, h);

  // Flowing horizontal grain bands
  for (let y = 0; y < h; y++) {
    const wave = Math.sin(y * 0.045) * 0.5 + Math.sin(y * 0.13 + 1.2) * 0.35 + Math.sin(y * 0.31) * 0.15;
    const tone = Math.floor(24 + (wave + 1) * 14 + (rnd() - 0.5) * 6);
    const r = Math.min(255, tone + 28);
    const g = Math.min(255, Math.floor(tone * 0.68) + 12);
    const b = Math.min(255, Math.floor(tone * 0.42) + 5);
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(0, y, w, 1);

    const bVal = Math.floor(110 + (wave + 1) * 20);
    bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
    bCtx.fillRect(0, y, w, 1);
  }

  // Fine dark wood pores
  for (let i = 0; i < 1600; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const len = 18 + rnd() * 68;
    ctx.fillStyle = `rgba(12, 6, 3, ${0.14 + rnd() * 0.25})`;
    ctx.fillRect(x, y, len, 1.2);
    bCtx.fillStyle = `rgba(40, 40, 40, 0.35)`;
    bCtx.fillRect(x, y, len, 1.2);
  }

  const map = new THREE.CanvasTexture(albedoC);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.repeat.set(2, 1);

  const bumpMap = new THREE.CanvasTexture(bumpC);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 1);

  return { map, bumpMap };
}

/**
 * Engraved antique brass plaque for the front of the snow globe pedestal.
 */
export function createBrassPlaqueTexture(textTop = 'ONAJONGA', textBottom = '2027') {
  const w = 512, h = 256;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const rnd = seededRandom(77);

  // Brushed gold gradient
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#c89b46');
  grad.addColorStop(0.28, '#ffe29c');
  grad.addColorStop(0.5, '#d19e45');
  grad.addColorStop(0.75, '#f6d482');
  grad.addColorStop(1, '#8c6222');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Fine brushed streaks
  for (let i = 0; i < 420; i++) {
    const y = rnd() * h;
    ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,250,220,0.08)' : 'rgba(60,38,10,0.08)';
    ctx.fillRect(0, y, w, 1);
  }

  // Ornate inner border
  ctx.strokeStyle = '#5c3c11';
  ctx.lineWidth = 6;
  ctx.strokeRect(18, 18, w - 36, h - 36);
  ctx.strokeStyle = 'rgba(255,244,200,0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 28, w - 56, h - 56);

  // Corner screws
  [[38, 38], [w - 38, 38], [38, h - 38], [w - 38, h - 38]].forEach(([sx, sy]) => {
    ctx.beginPath();
    ctx.arc(sx, sy, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#6c4714';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(sx - 4, sy);
    ctx.lineTo(sx + 4, sy);
    ctx.strokeStyle = '#2b1a04';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  });

  // Engraved lettering
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = '600 44px Georgia, serif';
  ctx.fillStyle = 'rgba(255,242,200,0.5)';
  ctx.fillText(textTop, w / 2, h * 0.38 + 2);
  ctx.fillStyle = '#3b2407';
  ctx.fillText(textTop, w / 2, h * 0.38);

  ctx.font = '700 66px Georgia, serif';
  ctx.fillStyle = 'rgba(255,242,200,0.5)';
  ctx.fillText(textBottom, w / 2, h * 0.67 + 2);
  ctx.fillStyle = '#2e1b04';
  ctx.fillText(textBottom, w / 2, h * 0.67);

  // Decorative tiny stars
  ctx.font = '24px Georgia, serif';
  ctx.fillStyle = '#4a2e09';
  ctx.fillText('✦', w * 0.22, h * 0.66);
  ctx.fillText('✦', w * 0.78, h * 0.66);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Crystalline sparkling snow albedo + bump/glint maps.
 */
export function createSnowTextures() {
  const s = 512;
  const aC = makeCanvas(s, s);
  const bC = makeCanvas(s, s);
  const rC = makeCanvas(s, s);
  const aCtx = aC.getContext('2d');
  const bCtx = bC.getContext('2d');
  const rCtx = rC.getContext('2d');
  const rnd = seededRandom(123);

  aCtx.fillStyle = '#d9e6f6';
  aCtx.fillRect(0, 0, s, s);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, s, s);
  rCtx.fillStyle = '#b4b4b4';
  rCtx.fillRect(0, 0, s, s);

  // Soft drifted mounds
  for (let i = 0; i < 120; i++) {
    const x = rnd() * s;
    const y = rnd() * s;
    const rad = 28 + rnd() * 75;
    const g = aCtx.createRadialGradient(x, y, 0, x, y, rad);
    const bright = rnd() > 0.4;
    g.addColorStop(0, bright ? 'rgba(248, 252, 255, 0.24)' : 'rgba(176, 198, 228, 0.22)');
    g.addColorStop(1, 'rgba(217, 230, 246, 0)');
    aCtx.fillStyle = g;
    aCtx.fillRect(x - rad, y - rad, rad * 2, rad * 2);

    const bg = bCtx.createRadialGradient(x, y, 0, x, y, rad);
    bg.addColorStop(0, bright ? 'rgba(200,200,200,0.22)' : 'rgba(70,70,70,0.22)');
    bg.addColorStop(1, 'rgba(128,128,128,0)');
    bCtx.fillStyle = bg;
    bCtx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // Micro crystalline ice sparkles (tiny sharp bright dots in roughness = glossy!)
  for (let i = 0; i < 2400; i++) {
    const x = rnd() * s;
    const y = rnd() * s;
    const sz = rnd() < 0.8 ? 1 : 2;
    aCtx.fillStyle = `rgba(255,255,255,${0.35 + rnd() * 0.6})`;
    aCtx.fillRect(x, y, sz, sz);
    rCtx.fillStyle = rnd() > 0.35 ? '#1e1e1e' : '#666666';
    rCtx.fillRect(x, y, sz, sz);
    bCtx.fillStyle = `rgba(245,245,245,${0.5 + rnd() * 0.4})`;
    bCtx.fillRect(x, y, sz, sz);
  }

  const map = new THREE.CanvasTexture(aC);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(5, 5);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bC);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(5, 5);

  const roughnessMap = new THREE.CanvasTexture(rC);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(5, 5);

  return { map, bumpMap, roughnessMap };
}

/**
 * Frozen alpine pond texture with faint radial cracks and frost rim.
 */
export function createIceTexture() {
  const s = 512;
  const c = makeCanvas(s, s);
  const ctx = c.getContext('2d');
  const rnd = seededRandom(301);

  const grad = ctx.createRadialGradient(s / 2, s / 2, 20, s / 2, s / 2, s / 2);
  grad.addColorStop(0, '#13284a');
  grad.addColorStop(0.55, '#1d3b66');
  grad.addColorStop(0.84, '#4c739d');
  grad.addColorStop(1, '#c8dff2');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, s, s);

  // Subtle internal ice cracks
  for (let i = 0; i < 26; i++) {
    let x = s * 0.2 + rnd() * s * 0.6;
    let y = s * 0.2 + rnd() * s * 0.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    const segs = 3 + Math.floor(rnd() * 5);
    for (let j = 0; j < segs; j++) {
      x += (rnd() - 0.5) * 65;
      y += (rnd() - 0.5) * 65;
      ctx.lineTo(x, y);
    }
    ctx.strokeStyle = `rgba(215, 238, 255, ${0.14 + rnd() * 0.24})`;
    ctx.lineWidth = 0.8 + rnd() * 1.4;
    ctx.stroke();
  }

  // Soft snow dust near edge
  for (let i = 0; i < 160; i++) {
    const ang = rnd() * Math.PI * 2;
    const rad = s * (0.36 + rnd() * 0.14);
    const x = s / 2 + Math.cos(ang) * rad;
    const y = s / 2 + Math.sin(ang) * rad;
    const r = 10 + rnd() * 28;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(220, 236, 252, 0.32)');
    g.addColorStop(1, 'rgba(220, 236, 252, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Alpine timber log wall texture for the fairytale cottage.
 */
export function createLogWallTexture() {
  const s = 512;
  const c = makeCanvas(s, s);
  const bC = makeCanvas(s, s);
  const ctx = c.getContext('2d');
  const bCtx = bC.getContext('2d');
  const rnd = seededRandom(55);

  const logs = 9;
  const lh = s / logs;
  for (let i = 0; i < logs; i++) {
    const y = i * lh;
    const grad = ctx.createLinearGradient(0, y, 0, y + lh);
    grad.addColorStop(0, '#1e100a');
    grad.addColorStop(0.18, '#5a3620');
    grad.addColorStop(0.5, '#7c4c2c');
    grad.addColorStop(0.84, '#4c2c18');
    grad.addColorStop(1, '#1a0d08');
    ctx.fillStyle = grad;
    ctx.fillRect(0, y, s, lh);

    const bg = bCtx.createLinearGradient(0, y, 0, y + lh);
    bg.addColorStop(0, '#101010');
    bg.addColorStop(0.5, '#e8e8e8');
    bg.addColorStop(1, '#101010');
    bCtx.fillStyle = bg;
    bCtx.fillRect(0, y, s, lh);

    // Subtle grain lines
    for (let k = 0; k < 22; k++) {
      ctx.fillStyle = `rgba(30,14,6,${0.08 + rnd() * 0.16})`;
      ctx.fillRect(rnd() * s * 0.5, y + 6 + rnd() * (lh - 12), 80 + rnd() * 200, 1.5);
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bC);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  return { map, bumpMap };
}

/**
 * Warm glowing mullioned cottage window texture (used with emissiveMap for realistic cozy interior depth).
 */
export function createWarmWindowTexture() {
  const s = 256;
  const c = makeCanvas(s, s);
  const ctx = c.getContext('2d');

  // Warm fireplace interior gradient
  const grad = ctx.createRadialGradient(s * 0.5, s * 0.62, 10, s * 0.5, s * 0.5, s * 0.65);
  grad.addColorStop(0, '#fff9dc');
  grad.addColorStop(0.32, '#ffd076');
  grad.addColorStop(0.7, '#e2882c');
  grad.addColorStop(1, '#6f320d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, s, s);

  // Subtle frost corners
  [[0, 0], [s, 0], [0, s], [s, s]].forEach(([x, y]) => {
    const fg = ctx.createRadialGradient(x, y, 0, x, y, 86);
    fg.addColorStop(0, 'rgba(225, 240, 255, 0.55)');
    fg.addColorStop(1, 'rgba(225, 240, 255, 0)');
    ctx.fillStyle = fg;
    ctx.fillRect(0, 0, s, s);
  });

  // Soft hint of curtains on sides
  ctx.fillStyle = 'rgba(130, 56, 22, 0.34)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(64, 0);
  ctx.quadraticCurveTo(22, s * 0.45, 42, s);
  ctx.lineTo(0, s);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(s, 0);
  ctx.lineTo(s - 64, 0);
  ctx.quadraticCurveTo(s - 22, s * 0.45, s - 42, s);
  ctx.lineTo(s, s);
  ctx.closePath();
  ctx.fill();

  // Wooden window crossbars
  ctx.fillStyle = '#2d180e';
  ctx.fillRect(0, 0, s, 18);
  ctx.fillRect(0, s - 18, s, 18);
  ctx.fillRect(0, 0, 18, s);
  ctx.fillRect(s - 18, 0, 18, s);
  ctx.fillRect(s / 2 - 7, 0, 14, s);
  ctx.fillRect(0, s / 2 - 7, s, 14);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Soft glowing particle sprite (snowflakes, gold dust, fairy lights, fireworks).
 */
export function createGlowSpriteTexture(coreColor = '#ffffff', edgeColor = 'rgba(255,255,255,0)') {
  const s = 128;
  const c = makeCanvas(s, s);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, coreColor);
  g.addColorStop(0.24, coreColor);
  g.addColorStop(0.55, 'rgba(255, 255, 255, 0.28)');
  g.addColorStop(1, edgeColor);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(c);
  return tex;
}

/**
 * Delicate crystalline 6-point snowflake sprite.
 */
export function createSnowflakeSprite() {
  const s = 128;
  const c = makeCanvas(s, s);
  const ctx = c.getContext('2d');
  ctx.translate(s / 2, s / 2);

  // Soft outer glow
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, s * 0.48);
  g.addColorStop(0, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.35, 'rgba(220,238,255,0.45)');
  g.addColorStop(1, 'rgba(200,225,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(-s / 2, -s / 2, s, s);

  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.rotate((Math.PI / 3) * i);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -40);
    ctx.moveTo(0, -18);
    ctx.lineTo(-10, -28);
    ctx.moveTo(0, -18);
    ctx.lineTo(10, -28);
    ctx.moveTo(0, -30);
    ctx.lineTo(-7, -36);
    ctx.moveTo(0, -30);
    ctx.lineTo(7, -36);
    ctx.stroke();
    ctx.restore();
  }

  return new THREE.CanvasTexture(c);
}

/**
 * Soft billowy smoke puff sprite for chimney & fireworks.
 */
export function createSmokeTexture() {
  const s = 128;
  const c = makeCanvas(s, s);
  const ctx = c.getContext('2d');
  const rnd = seededRandom(99);
  for (let i = 0; i < 18; i++) {
    const x = s / 2 + (rnd() - 0.5) * 34;
    const y = s / 2 + (rnd() - 0.5) * 34;
    const r = 24 + rnd() * 26;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(220, 228, 244, 0.22)');
    g.addColorStop(1, 'rgba(200, 212, 232, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  }
  return new THREE.CanvasTexture(c);
}

/**
 * Generates a high-contrast procedural HDR-like environment map via PMREMGenerator
 * so the crystal snow globe glass, brass pedestal, and glass baubles show hyper-realistic
 * studio softbox arcs, warm amber cabin bounce, and starry zenith highlights.
 */
export function createCrystalEnvironmentMap(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#071026');

  // Overhead cool moonlight softbox strip
  const topLightGeo = new THREE.PlaneGeometry(18, 6);
  const topLightMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 3.1, 4.2), side: THREE.DoubleSide });
  const topLight = new THREE.Mesh(topLightGeo, topLightMat);
  topLight.position.set(-4, 12, 6);
  topLight.lookAt(0, 0, 0);
  envScene.add(topLight);

  // Side tall curved-like crisp specular highlight (classic glass photography strip!)
  const sideStripGeo = new THREE.PlaneGeometry(3.2, 16);
  const sideStripMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.6, 3.9, 4.8), side: THREE.DoubleSide });
  const sideStrip = new THREE.Mesh(sideStripGeo, sideStripMat);
  sideStrip.position.set(-13, 3, 7);
  sideStrip.lookAt(0, 0, 0);
  envScene.add(sideStrip);

  // Opposite warm amber rim light (gives gorgeous gold edge on crystal & brass)
  const warmGeo = new THREE.PlaneGeometry(6, 12);
  const warmMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.8, 2.5, 1.1), side: THREE.DoubleSide });
  const warmStrip = new THREE.Mesh(warmGeo, warmMat);
  warmStrip.position.set(13, 2, 5);
  warmStrip.lookAt(0, 0, 0);
  envScene.add(warmStrip);

  // Cool teal aurora band behind
  const auroraGeo = new THREE.PlaneGeometry(24, 5);
  const auroraMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.6, 2.2, 2.0), side: THREE.DoubleSide });
  const auroraPanel = new THREE.Mesh(auroraGeo, auroraMat);
  auroraPanel.position.set(0, 7, -14);
  auroraPanel.lookAt(0, 0, 0);
  envScene.add(auroraPanel);

  // Warm floor bounce
  const floorGeo = new THREE.CircleGeometry(18, 24);
  const floorMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.32, 0.22, 0.14), side: THREE.DoubleSide });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = Math.PI / 2;
  floor.position.y = -10;
  envScene.add(floor);

  const envRT = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return envRT.texture;
}

/**
 * Radial dark velvet table reflection map beneath the snow globe pedestal.
 */
export function createTableTexture() {
  const s = 512;
  const c = makeCanvas(s, s);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(s / 2, s / 2, 16, s / 2, s / 2, s / 2);
  g.addColorStop(0, '#1f2338');
  g.addColorStop(0.28, '#101529');
  g.addColorStop(0.62, '#060a18');
  g.addColorStop(1, '#02040b');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
