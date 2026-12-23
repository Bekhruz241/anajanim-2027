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
 * Radial dark Nero Marquina black marble tabletop texture with crisp natural white/silver veining
 * (inspired by luxury heirloom snow globe photography).
 */
export function createTableTexture() {
  const s = 1024;
  const c = makeCanvas(s, s);
  const ctx = c.getContext('2d');
  const rnd = seededRandom(808);

  // Rich glossy jet-black obsidian base with subtle cool-blue moonlight falloff
  const g = ctx.createRadialGradient(s / 2, s / 2, 24, s / 2, s / 2, s / 2);
  g.addColorStop(0, '#0f131c');
  g.addColorStop(0.32, '#080b12');
  g.addColorStop(0.68, '#04060b');
  g.addColorStop(1, '#010205');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);

  // Soft smoky grey marble mineral clouds
  for (let i = 0; i < 42; i++) {
    const x = rnd() * s;
    const y = rnd() * s;
    const r = 60 + rnd() * 140;
    const cg = ctx.createRadialGradient(x, y, 0, x, y, r);
    cg.addColorStop(0, 'rgba(65, 78, 98, 0.08)');
    cg.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = cg;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Crisp dramatic white/silver marble veins branching naturally across the jet-black slab
  for (let v = 0; v < 28; v++) {
    let x = rnd() * s;
    let y = rnd() * s;
    let ang = rnd() * Math.PI * 2;
    const steps = 26 + Math.floor(rnd() * 36);
    const alpha = 0.28 + rnd() * 0.42;
    const width = 1.0 + rnd() * 2.6;

    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let k = 0; k < steps; k++) {
      ang += (rnd() - 0.5) * 0.65;
      const stepLen = 10 + rnd() * 26;
      x += Math.cos(ang) * stepLen;
      y += Math.sin(ang) * stepLen;
      ctx.lineTo(x, y);
      // Occasional delicate secondary fork vein
      if (rnd() < 0.14) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(x, y);
        let fx = x, fy = y, fa = ang + (rnd() > 0.5 ? 0.55 : -0.55);
        for (let f = 0; f < 6; f++) {
          fa += (rnd() - 0.5) * 0.5;
          fx += Math.cos(fa) * 14;
          fy += Math.sin(fa) * 14;
          ctx.lineTo(fx, fy);
        }
        ctx.strokeStyle = `rgba(195, 208, 224, ${alpha * 0.5})`;
        ctx.lineWidth = Math.max(0.5, width * 0.45);
        ctx.stroke();
        ctx.restore();
        ctx.beginPath();
        ctx.moveTo(x, y);
      }
    }
    ctx.strokeStyle = `rgba(218, 226, 238, ${alpha})`;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Deeply sculpted Baroque acanthus scrollwork relief bump + albedo map for the carved walnut pedestal!
 */
export function createBaroqueCarvingTextures() {
  const w = 1024, h = 256;
  const aC = makeCanvas(w, h);
  const bC = makeCanvas(w, h);
  const aCtx = aC.getContext('2d');
  const bCtx = bC.getContext('2d');
  const rnd = seededRandom(303);

  // Rich deeply stained dark mahogany-walnut base
  aCtx.fillStyle = '#24140d';
  aCtx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#404040';
  bCtx.fillRect(0, 0, w, h);

  // Horizontal fine wood grain fibers
  for (let y = 0; y < h; y++) {
    const gVal = Math.sin(y * 0.14) * 5 + (rnd() - 0.5) * 4;
    const r = Math.max(12, Math.min(72, Math.floor(38 + gVal)));
    const gr = Math.max(6, Math.min(44, Math.floor(21 + gVal * 0.6)));
    const bl = Math.max(4, Math.min(28, Math.floor(13 + gVal * 0.35)));
    aCtx.fillStyle = `rgb(${r},${gr},${bl})`;
    aCtx.fillRect(0, y, w, 1);
  }

  // Repeating ornate baroque acanthus leaf & spiral scrollwork reliefs around circumference
  const repeats = 8;
  const cellW = w / repeats;
  for (let i = 0; i < repeats; i++) {
    const cx = i * cellW + cellW / 2;
    const cy = h * 0.5;

    const drawScroll = (ctx, strokeStyle, lw) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = lw;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      [-1, 1].forEach((s) => {
        ctx.save();
        ctx.scale(s, 1);
        // Main sweeping acanthus S-scroll
        ctx.beginPath();
        ctx.moveTo(0, -14);
        ctx.bezierCurveTo(22, -68, 56, -54, 48, -16);
        ctx.bezierCurveTo(42, 14, 14, 8, 22, -14);
        ctx.stroke();

        // Lower curling volute
        ctx.beginPath();
        ctx.moveTo(4, 16);
        ctx.bezierCurveTo(26, 72, 60, 56, 48, 18);
        ctx.bezierCurveTo(38, -8, 16, 4, 24, 22);
        ctx.stroke();

        // Leaf lobes radiating out
        ctx.beginPath();
        ctx.moveTo(14, -40);
        ctx.quadraticCurveTo(38, -74, 62, -52);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(14, 40);
        ctx.quadraticCurveTo(38, 74, 62, 52);
        ctx.stroke();

        // Outer floral crest connecting motifs
        ctx.beginPath();
        ctx.moveTo(52, 0);
        ctx.quadraticCurveTo(64, -22, 62, -40);
        ctx.moveTo(52, 0);
        ctx.quadraticCurveTo(64, 22, 62, 40);
        ctx.stroke();
        ctx.restore();
      });

      // Center carved diamond medallion
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(14, 0);
      ctx.lineTo(0, 24);
      ctx.lineTo(-14, 0);
      ctx.closePath();
      ctx.stroke();

      ctx.restore();
    };

    // Deep recessed dark crevice shadow in albedo
    drawScroll(aCtx, 'rgba(10, 4, 2, 0.85)', 14);
    // Warm burnished highlight ridge in albedo
    drawScroll(aCtx, 'rgba(98, 62, 36, 0.72)', 6);
    drawScroll(aCtx, 'rgba(138, 92, 56, 0.35)', 2.5);

    // High-relief height map for genuine directional light beveling!
    drawScroll(bCtx, '#161616', 16);
    drawScroll(bCtx, '#b8b8b8', 9);
    drawScroll(bCtx, '#f5f5f5', 4);
  }

  const map = new THREE.CanvasTexture(aC);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bC);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;

  return { map, bumpMap };
}

/**
 * High-res (256x256) ultra-fine feathery realistic spruce/fir needle sprig sprite
 * with organic branching sub-twigs and delicate frost tips (zero zebra striping up close!).
 */
export function createPineSprigTexture() {
  const s = 256;
  const c = makeCanvas(s, s);
  const ctx = c.getContext('2d');
  const rnd = seededRandom(404);

  ctx.clearRect(0, 0, s, s);

  const drawTwig = (x0, y0, angle, length, depth) => {
    const x1 = x0 + Math.cos(angle) * length;
    const y1 = y0 + Math.sin(angle) * length;

    // Fine slender needles radiating densely along twig
    const nCount = Math.floor(length * (depth === 0 ? 0.95 : 1.05));
    for (let i = 0; i < nCount; i++) {
      const t = i / Math.max(1, nCount - 1);
      const bx = x0 + (x1 - x0) * t;
      const by = y0 + (y1 - y0) * t;
      const nLen = (1 - t * 0.55) * (depth === 0 ? 28 : 19) * (0.7 + rnd() * 0.5);
      [-1, 1].forEach((side) => {
        const na = angle + side * (0.58 + rnd() * 0.42);
        const nx = bx + Math.cos(na) * nLen;
        const ny = by + Math.sin(na) * nLen;
        const shade = rnd();
        const isTipFrost = t > 0.72 && rnd() < 0.16;
        if (isTipFrost) {
          ctx.strokeStyle = `rgba(210, 224, 236, ${0.42 + rnd() * 0.25})`;
        } else if (shade < 0.35) {
          ctx.strokeStyle = '#0b2518';
        } else if (shade < 0.72) {
          ctx.strokeStyle = '#143c28';
        } else {
          ctx.strokeStyle = '#1e4f34';
        }
        ctx.lineWidth = 1.6 + rnd() * 1.1;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(nx, ny);
        ctx.stroke();
      });
    }

    // Subtle dark woody twig center
    ctx.strokeStyle = '#24180f';
    ctx.lineWidth = depth === 0 ? 3.2 : 1.8;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();

    // Branch out delicate secondary spruce sub-twigs!
    if (depth === 0) {
      for (let k = 0; k < 5; k++) {
        const t = 0.2 + k * 0.15;
        const sx = x0 + (x1 - x0) * t;
        const sy = y0 + (y1 - y0) * t;
        const subLen = (1 - t * 0.58) * 76;
        drawTwig(sx, sy, angle - 0.62 - rnd() * 0.18, subLen, 1);
        drawTwig(sx, sy, angle + 0.62 + rnd() * 0.18, subLen, 1);
      }
    }
  };

  drawTwig(s / 2, s - 12, -Math.PI / 2, s - 34, 0);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
