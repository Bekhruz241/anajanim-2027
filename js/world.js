import * as THREE from 'three';
import {
  createWoodTextures,
  createBaroqueCarvingTextures,
  createPineSprigTexture,
  createSnowTextures,
  createIceTexture,
  createLogWallTexture,
  createWarmWindowTexture,
  createGlowSpriteTexture,
  createSnowflakeSprite,
  createSmokeTexture,
  createTableTexture,
} from './textures.js';
import {
  createGlassRimShader,
  createMagicParticleMaterial,
  createWarmHaloShader,
} from './shaders.js';

export const GLOBE_CENTER = new THREE.Vector3(0, 0.45, 0);
export const GLOBE_RADIUS = 3.85;
export const GROUND_Y = -1.55;
export const TREE_HEIGHT = 3.92;
export const STAR_Y = GROUND_Y + TREE_HEIGHT + 0.14;
export const POND_CENTER = new THREE.Vector3(0.0, GROUND_Y + 0.02, 1.55);
export const POND_RX = 1.05;
export const POND_RZ = 0.56;

function makeRng(seed = 2027) {
  let s = seed % 2147483647;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Gently rolling alpine village snow terrain with flat central plaza around the Hero Tree.
 */
export function sampleTerrainY(x, z) {
  const r = Math.hypot(x, z);
  const plazaFlat = smoothstep(1.15, 2.35, r);
  const roll = (Math.sin(x * 1.1) * Math.cos(z * 1.05) * 0.11 + Math.sin((x - z) * 0.8) * 0.06) * plazaFlat;
  const edgeRise = Math.pow(Math.min(1, Math.max(0, (r - 2.3) / 1.4)), 2.2) * 0.28;

  // Shallow depression for frozen pond crescent in front-side plaza
  const px = (x - POND_CENTER.x) / (POND_RX * 1.15);
  const pz = (z - POND_CENTER.z) / (POND_RZ * 1.15);
  const pd = px * px + pz * pz;
  const pondDip = pd < 1.0 ? (1.0 - pd) * 0.11 : 0;

  return GROUND_Y + roll + edgeRise - pondDip;
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Builds the luxury 3D crystal snow globe housing a complete glowing fairytale winter village
 * wrapping 360° around a colossal, lush, photorealistic New Year Tree (Archa).
 */
export function buildSnowGlobeWorld(scene, { isMobile = false } = {}) {
  const rng = makeRng(2027);
  const refs = {
    globeGroup: new THREE.Group(),
    pedestalGroup: new THREE.Group(),
    glassGroup: new THREE.Group(),
    interiorGroup: new THREE.Group(),
    tableMesh: null,
    glassRimMat: null,
    glassBodyMat: null,
    windowMaterials: [],
    fairyMaterials: [],
    starGroup: null,
    starHalo: null,
    snowParticles: null,
    snowVel: null,
    outerSnow: null,
    chimneySmoke: [],
    skyLanterns: [],
    warmLights: [],
    cometGroup: null,
    roomBokehGroup: null,
    flakeParticles: null,
    swirlEnergy: 0.22,
    glowSprite: createGlowSpriteTexture('rgba(255,250,235,1)', 'rgba(255,200,120,0)'),
    smokeSprite: createSmokeTexture(),
    flakeTex: createSnowflakeSprite(),
    pineSprigTex: createPineSprigTexture(),
    treeTopLocal: new THREE.Vector3(0, STAR_Y, 0),
    starWorldY: GLOBE_CENTER.y + STAR_Y,
  };

  scene.add(refs.globeGroup);
  refs.globeGroup.position.copy(GLOBE_CENTER);

  const woodTex = createWoodTextures();
  const snowTex = createSnowTextures();
  const iceTex = createIceTexture();
  const logTex = createLogWallTexture();
  const winTex = createWarmWindowTexture();

  // Shared high-quality PBR materials
  const snowMat = new THREE.MeshStandardMaterial({
    map: snowTex.map,
    bumpMap: snowTex.bumpMap,
    bumpScale: 0.045,
    roughnessMap: snowTex.roughnessMap,
    roughness: 0.76,
    metalness: 0.04,
    color: new THREE.Color('#c8daf0'),
    envMapIntensity: 0.35,
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#e6bc65'),
    roughness: 0.22,
    metalness: 0.94,
    envMapIntensity: 1.5,
  });

  const darkWoodMat = new THREE.MeshStandardMaterial({
    map: woodTex.map,
    bumpMap: woodTex.bumpMap,
    bumpScale: 0.035,
    roughness: 0.3,
    metalness: 0.1,
    envMapIntensity: 0.95,
  });

  const stoneMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#5a6274'),
    roughness: 0.86,
    metalness: 0.06,
  });

  // ------------------------------------------------------------------
  // 1. Glossy Nero Marquina Black Marble Tabletop (with crisp white veins!)
  // ------------------------------------------------------------------
  const marbleTex = createTableTexture();
  const tableMesh = new THREE.Mesh(
    new THREE.CircleGeometry(24, 64),
    new THREE.MeshPhysicalMaterial({
      map: marbleTex,
      color: new THREE.Color('#ffffff'),
      roughness: 0.36,
      metalness: 0.05,
      clearcoat: 0.22,
      clearcoatRoughness: 0.26,
      envMapIntensity: 0.14,
    })
  );
  tableMesh.rotation.x = -Math.PI / 2;
  tableMesh.position.y = -4.22;
  tableMesh.receiveShadow = true;
  refs.globeGroup.add(tableMesh);
  refs.tableMesh = tableMesh;

  // Soft warm golden reflection pool directly beneath the brass pedestal rim on marble
  const underGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(8.2, 8.2),
    createWarmHaloShader('#c4984e', 0.22)
  );
  underGlow.rotation.x = -Math.PI / 2;
  underGlow.position.y = -4.212;
  refs.pedestalGroup.add(underGlow);

  // Subtle out-of-focus warm Christmas-tree room bokeh behind the globe (left & right depth!)
  const bokehGroup = new THREE.Group();
  const bokehSpecs = [
    [-5.8, 1.4, -5.2, 0.95, '#ffbe62', 0.34],
    [-6.4, 0.3, -5.6, 0.85, '#ffd98a', 0.30],
    [-5.3, -0.7, -5.0, 0.72, '#ffae4e', 0.28],
    [-6.9, 2.2, -5.8, 1.1, '#ffe29c', 0.22],
    [-5.6, -1.6, -5.3, 0.9, '#ff9c42', 0.24],
    [6.1, 0.9, -5.4, 0.92, '#ffd27a', 0.26],
    [6.7, -0.4, -5.8, 0.78, '#ffb658', 0.22],
    [5.8, -1.3, -5.2, 0.88, '#ffd98a', 0.18],
  ];
  bokehSpecs.forEach(([bx, by, bz, bs, bc, bo]) => {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: refs.glowSprite,
        color: bc,
        transparent: true,
        opacity: bo,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    sp.position.set(bx, by, bz);
    sp.scale.set(bs, bs, 1);
    bokehGroup.add(sp);
  });
  refs.pedestalGroup.add(bokehGroup);
  refs.roomBokehGroup = bokehGroup;

  // ------------------------------------------------------------------
  // 2. Sculpted Baroque Dark Walnut Pedestal + Antique Brass Ring-Pull Medallion
  // ------------------------------------------------------------------
  const lathePts = [
    new THREE.Vector2(0.0, -4.22),
    new THREE.Vector2(3.52, -4.22),
    new THREE.Vector2(3.64, -4.14),
    new THREE.Vector2(3.6, -3.96),
    new THREE.Vector2(3.38, -3.82),
    new THREE.Vector2(3.26, -3.65),
    new THREE.Vector2(2.94, -3.32),
    new THREE.Vector2(2.84, -2.92),
    new THREE.Vector2(2.94, -2.52),
    new THREE.Vector2(3.16, -2.28),
    new THREE.Vector2(3.22, -2.14),
    new THREE.Vector2(2.96, -2.06),
    new THREE.Vector2(0.0, -2.06),
  ];
  const pedestal = new THREE.Mesh(new THREE.LatheGeometry(lathePts, 64), darkWoodMat);
  pedestal.castShadow = true;
  pedestal.receiveShadow = true;
  refs.pedestalGroup.add(pedestal);

  // High-relief carved Baroque acanthus scrollwork collar around the waist!
  const baroqueTex = createBaroqueCarvingTextures();
  const carvedBand = new THREE.Mesh(
    new THREE.CylinderGeometry(2.98, 3.24, 1.02, 72, 1, true),
    new THREE.MeshStandardMaterial({
      map: baroqueTex.map,
      bumpMap: baroqueTex.bumpMap,
      bumpScale: 0.14,
      roughness: 0.42,
      metalness: 0.12,
      envMapIntensity: 0.72,
      side: THREE.DoubleSide,
    })
  );
  carvedBand.position.y = -3.02;
  refs.pedestalGroup.add(carvedBand);

  // Thin brushed antique brass inlay rings (top collar, mid trim, lower skirt)
  const collarTop = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.068, 22, 72), brassMat);
  collarTop.rotation.x = Math.PI / 2;
  collarTop.position.y = -2.14;
  refs.pedestalGroup.add(collarTop);

  const midBand = new THREE.Mesh(new THREE.TorusGeometry(3.01, 0.042, 16, 72), brassMat);
  midBand.rotation.x = Math.PI / 2;
  midBand.position.y = -2.51;
  refs.pedestalGroup.add(midBand);

  const lowBand = new THREE.Mesh(new THREE.TorusGeometry(3.56, 0.048, 16, 72), brassMat);
  lowBand.rotation.x = Math.PI / 2;
  lowBand.position.y = -4.0;
  refs.pedestalGroup.add(lowBand);

  // Iconic 3D Antique Brass Ring-Pull Medallion hanging CLEANLY in front of the carved waist!
  const pullGroup = new THREE.Group();
  pullGroup.position.set(0, -2.92, 3.24);
  const bossPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.09, 24), brassMat);
  bossPlate.rotation.x = Math.PI / 2;
  pullGroup.add(bossPlate);
  const pullRing = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.048, 18, 42), brassMat);
  pullRing.position.set(0, -0.34, 0.19);
  pullRing.rotation.x = -0.22;
  pullGroup.add(pullRing);
  const studTop = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 12), brassMat);
  studTop.position.set(0, 0.05, 0.1);
  pullGroup.add(studTop);
  refs.pedestalGroup.add(pullGroup);

  refs.globeGroup.add(refs.pedestalGroup);

  // ------------------------------------------------------------------
  // 3. True Circular Sculpted Snow Terrain (tucked cleanly INSIDE the brass collar!)
  // ------------------------------------------------------------------
  refs.globeGroup.add(refs.interiorGroup);

  const terrainRadius = 3.1; // Fits flush inside collarTop (3.19) & glass dome (3.85)!
  const radialSegs = isMobile ? 48 : 68;
  const ringSegs = 22;
  const tPos = [];
  const tUv = [];
  const tIdx = [];

  for (let rStep = 0; rStep <= ringSegs; rStep++) {
    const r = (rStep / ringSegs) * terrainRadius;
    for (let aStep = 0; aStep <= radialSegs; aStep++) {
      const ang = (aStep / radialSegs) * Math.PI * 2;
      const vx = Math.cos(ang) * r;
      const vz = Math.sin(ang) * r;
      const vy = sampleTerrainY(vx, vz);
      // Clean beveled taper right at outer perimeter to seat neatly inside the brass collar!
      const rimDrop = r > 2.86 ? ((r - 2.86) / 0.24) * 0.55 : 0;
      tPos.push(vx, vy - rimDrop, vz);
      tUv.push(vx * 0.22 + 0.5, vz * 0.22 + 0.5);
    }
  }
  const stride = radialSegs + 1;
  for (let rStep = 0; rStep < ringSegs; rStep++) {
    for (let aStep = 0; aStep < radialSegs; aStep++) {
      const a = rStep * stride + aStep;
      const b = a + stride;
      const c = b + 1;
      const d = a + 1;
      tIdx.push(a, c, b);
      tIdx.push(a, d, c);
    }
  }
  const terrainGeo = new THREE.BufferGeometry();
  terrainGeo.setAttribute('position', new THREE.Float32BufferAttribute(tPos, 3));
  terrainGeo.setAttribute('uv', new THREE.Float32BufferAttribute(tUv, 2));
  terrainGeo.setIndex(tIdx);
  terrainGeo.computeVertexNormals();
  const terrain = new THREE.Mesh(terrainGeo, snowMat);
  terrain.receiveShadow = true;
  refs.interiorGroup.add(terrain);

  // Solid base cylinder sealed cleanly INSIDE the brass collar
  const skirt = new THREE.Mesh(
    new THREE.CylinderGeometry(3.06, 2.94, 0.72, 56),
    new THREE.MeshStandardMaterial({ color: '#8ca2bd', roughness: 0.9 })
  );
  skirt.position.y = GROUND_Y - 0.52;
  refs.interiorGroup.add(skirt);

  // Cobblestone plaza ring around the grand New Year Tree
  const cobbleRing = new THREE.Mesh(
    new THREE.RingGeometry(0.68, 1.48, 40),
    new THREE.MeshStandardMaterial({ color: '#6b7284', roughness: 0.84, metalness: 0.08 })
  );
  cobbleRing.rotation.x = -Math.PI / 2;
  cobbleRing.position.y = GROUND_Y + 0.012;
  refs.interiorGroup.add(cobbleRing);

  // Subtle frozen reflective pond in front clearing
  const pondGeo = new THREE.CircleGeometry(1.0, 48);
  pondGeo.rotateX(-Math.PI / 2);
  pondGeo.scale(POND_RX, 1, POND_RZ);
  const pond = new THREE.Mesh(
    pondGeo,
    new THREE.MeshPhysicalMaterial({
      map: iceTex,
      color: new THREE.Color('#4d86bd'),
      roughness: 0.06,
      metalness: 0.28,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.9,
      transparent: true,
      opacity: 0.92,
    })
  );
  pond.position.set(POND_CENTER.x, GROUND_Y - 0.035, POND_CENTER.z);
  refs.interiorGroup.add(pond);

  // ------------------------------------------------------------------
  // 4. COLOSSAL LUSH PHOTOREALISTIC NEW YEAR TREE (Archa) AT CENTER!
  // ------------------------------------------------------------------
  const heroTree = buildLushHeroTree({ snowMat, brassMat, refs, rng, isMobile });
  heroTree.position.set(0, GROUND_Y, 0);
  refs.interiorGroup.add(heroTree);

  // Layered warm lighting illuminating the central tree softly without blowing out snow!
  const treeBaseLight = new THREE.PointLight('#ffbd5e', 1.8, 5.2, 1.8);
  treeBaseLight.position.set(0, GROUND_Y + 1.15, 1.1);
  refs.interiorGroup.add(treeBaseLight);
  refs.warmLights.push({ light: treeBaseLight, base: 1.8, phase: 0.4 });

  const treeMidLight = new THREE.PointLight('#ffd484', 1.4, 4.8, 1.9);
  treeMidLight.position.set(-0.95, GROUND_Y + 2.35, -0.75);
  refs.interiorGroup.add(treeMidLight);
  refs.warmLights.push({ light: treeMidLight, base: 1.4, phase: 1.9 });

  const treeTopLight = new THREE.PointLight('#ffe49e', 1.8, 6.0, 1.6);
  treeTopLight.position.set(0, STAR_Y + 0.1, 0.25);
  refs.interiorGroup.add(treeTopLight);
  refs.warmLights.push({ light: treeTopLight, base: 1.8, phase: 3.1 });

  // ------------------------------------------------------------------
  // 5. 360° FAIRYTALE SNOWY VILLAGE (6 Distinct Cottages & Chalets!)
  // Wide open front entrance along +Z (angle ≈ 1.57) so dive-in never clips any roof,
  // and cottages ring r ≈ 2.80–2.96 cleanly outside the camera spiral corridor (r ≈ 2.05 → 1.75)!
  // ------------------------------------------------------------------
  // Place 6 cottages cleanly inside the spherical glass dome boundary (r = 2.52–2.68)!
  const villageSpecs = [
    { angle: -0.68, r: 2.52, w: 0.88, d: 0.72, h: 0.56, roofCol: '#2e1b13', wallTint: '#c89b72' },
    { angle: -1.57, r: 2.58, w: 1.04, d: 0.78, h: 0.7,  roofCol: '#242029', wallTint: '#b48862' },
    { angle: -2.48, r: 2.5,  w: 0.84, d: 0.7,  h: 0.54, roofCol: '#382018', wallTint: '#d6ac80' },
    { angle: 2.62,  r: 2.54, w: 0.9,  d: 0.72, h: 0.6,  roofCol: '#261a14', wallTint: '#bf926c' },
    { angle: 2.15,  r: 2.52, w: 0.82, d: 0.66, h: 0.52, roofCol: '#331d19', wallTint: '#d0a378' },
    { angle: 0.62,  r: 2.52, w: 0.86, d: 0.7,  h: 0.56, roofCol: '#241e26', wallTint: '#c2956e' },
  ];

  const lampAnchors = [];
  villageSpecs.forEach((spec, idx) => {
    const cx = Math.cos(spec.angle) * spec.r;
    const cz = Math.sin(spec.angle) * spec.r;
    const cy = sampleTerrainY(cx, cz);

    const cottage = buildVillageCottage({ spec, logTex, winTex, snowMat, stoneMat, brassMat, refs, rng, idx });
    cottage.position.set(cx, cy - 0.02, cz);
    // Face inward warmly toward the glowing central New Year Tree!
    cottage.lookAt(0, cy - 0.02, 0);
    refs.interiorGroup.add(cottage);

    // Subtle warm window spill point lights on alternate cottages for crisp performance & cozy glow
    if (idx % 2 === 0) {
      const cLight = new THREE.PointLight('#ffaa48', 2.1, 3.6, 1.9);
      cLight.position.set(cx * 0.8, cy + 0.52, cz * 0.8);
      refs.interiorGroup.add(cLight);
      refs.warmLights.push({ light: cLight, base: 2.1, phase: idx * 0.9 });
    }
  });

  // ------------------------------------------------------------------
  // 6. Victorian Street Lamps + Overhead Fairytale Festoon String Lights
  // Placed cleanly outside the camera spiral corridor (r = 2.28)
  // ------------------------------------------------------------------
  const lampCount = 8;
  for (let i = 0; i < lampCount; i++) {
    const ang = (i / lampCount) * Math.PI * 2 + 0.38;
    const lr = 2.28;
    const lx = Math.cos(ang) * lr;
    const lz = Math.sin(ang) * lr;
    const ly = sampleTerrainY(lx, lz);
    const lamp = buildLampPost(brassMat, refs.glowSprite);
    lamp.position.set(lx, ly, lz);
    refs.interiorGroup.add(lamp);
    lampAnchors.push(new THREE.Vector3(lx, ly + 0.72, lz));
  }

  // Draped catenary festoon fairy-light garlands between village lamps!
  const festoonPts = [];
  for (let i = 0; i < lampAnchors.length; i++) {
    const a = lampAnchors[i];
    const b = lampAnchors[(i + 1) % lampAnchors.length];
    const mid = a.clone().lerp(b, 0.5);
    mid.y -= 0.16;
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    const wire = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 12, 0.006, 4, false),
      new THREE.MeshBasicMaterial({ color: '#1b1d24' })
    );
    refs.interiorGroup.add(wire);
    for (let k = 1; k < 7; k++) {
      festoonPts.push(curve.getPoint(k / 7));
    }
  }
  const festoonGeo = new THREE.BufferGeometry().setFromPoints(festoonPts);
  const festoonMat = new THREE.PointsMaterial({
    map: refs.glowSprite,
    size: 0.068,
    color: '#ffd984',
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  refs.interiorGroup.add(new THREE.Points(festoonGeo, festoonMat));
  refs.fairyMaterials.push(festoonMat);

  // Cute charming village details (snowman, wooden bench, gifts!)
  const snowman = buildSnowman(snowMat);
  snowman.position.set(1.18, sampleTerrainY(1.18, 1.05), 1.05);
  snowman.rotation.y = -0.65;
  refs.interiorGroup.add(snowman);

  const snowman2 = buildSnowman(snowMat);
  snowman2.scale.setScalar(0.76);
  snowman2.position.set(1.42, sampleTerrainY(1.42, 0.88), 0.88);
  snowman2.rotation.y = -0.85;
  refs.interiorGroup.add(snowman2);

  // ------------------------------------------------------------------
  // 7. Outer Enchanted Pine Forest Ring wrapping the village hillside
  // ------------------------------------------------------------------
  const pineCount = isMobile ? 28 : 42;
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#382214', roughness: 0.94 });
  const pineDark = new THREE.MeshStandardMaterial({ color: '#0f2d24', roughness: 0.86 });
  const pineMid = new THREE.MeshStandardMaterial({ color: '#173d31', roughness: 0.84 });

  for (let i = 0; i < pineCount; i++) {
    const ang = (i / pineCount) * Math.PI * 2 + (rng() - 0.5) * 0.08;
    const rad = 2.85 + rng() * 0.22;
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad;
    if (Math.hypot(x, z) > 3.05) continue;

    // Keep front +Z window clear for effortless exterior viewing & dive-in path
    if (ang > 1.15 && ang < 2.02) continue;

    const pScale = 0.54 + rng() * 0.55;
    const pine = buildForestPine(pScale, i % 2 === 0 ? pineDark : pineMid, trunkMat, snowMat);
    pine.position.set(x, sampleTerrainY(x, z) - 0.04, z);
    pine.rotation.y = rng() * Math.PI * 2;
    refs.interiorGroup.add(pine);
  }

  // ------------------------------------------------------------------
  // 8. Swirling Interior Snow & Golden Magic Dust (Dense & Film-like!)
  // ------------------------------------------------------------------
  const innerCount = isMobile ? 680 : 1200;
  const sPos = new Float32Array(innerCount * 3);
  const sCol = new Float32Array(innerCount * 3);
  const sSize = new Float32Array(innerCount);
  const sPhase = new Float32Array(innerCount);
  const sVel = new Float32Array(innerCount * 3);

  for (let i = 0; i < innerCount; i++) {
    const p = randomInSphere(GLOBE_RADIUS * 0.94, rng);
    sPos[i * 3] = p.x;
    sPos[i * 3 + 1] = Math.max(GROUND_Y + 0.08, p.y);
    sPos[i * 3 + 2] = p.z;

    const isGold = rng() < 0.32;
    const c = isGold
      ? new THREE.Color().setHSL(0.11 + rng() * 0.035, 0.9, 0.8)
      : new THREE.Color().setHSL(0.57 + rng() * 0.05, 0.25, 0.96);
    sCol[i * 3] = c.r;
    sCol[i * 3 + 1] = c.g;
    sCol[i * 3 + 2] = c.b;

    sSize[i] = isGold ? (0.55 + rng() * 1.1) : (0.65 + rng() * 1.45);
    sPhase[i] = rng();
    sVel[i * 3] = (rng() - 0.5) * 0.14;
    sVel[i * 3 + 1] = -0.16 - rng() * 0.32;
    sVel[i * 3 + 2] = (rng() - 0.5) * 0.14;
  }

  const sGeo = new THREE.BufferGeometry();
  sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  sGeo.setAttribute('aColor', new THREE.BufferAttribute(sCol, 3));
  sGeo.setAttribute('aSize', new THREE.BufferAttribute(sSize, 1));
  sGeo.setAttribute('aPhase', new THREE.BufferAttribute(sPhase, 1));

  const snowPts = new THREE.Points(sGeo, createMagicParticleMaterial({ size: 4.2, opacity: 0.72 }));
  refs.interiorGroup.add(snowPts);
  refs.snowParticles = snowPts;
  refs.snowVel = sVel;

  // Signature Sweeping Golden Magic Comet / Stardust Arc orbiting the Hero Tree!
  const cometGroup = buildMagicCometArc(refs.glowSprite, rng);
  refs.interiorGroup.add(cometGroup);
  refs.cometGroup = cometGroup;

  // Delicate crisp 6-pointed crystal snowflake sprites suspended inside the sphere!
  const flakeCount = isMobile ? 48 : 84;
  const fPos = new Float32Array(flakeCount * 3);
  for (let i = 0; i < flakeCount; i++) {
    const p = randomInSphere(GLOBE_RADIUS * 0.86, rng);
    fPos[i * 3] = p.x;
    fPos[i * 3 + 1] = Math.max(GROUND_Y + 0.35, p.y);
    fPos[i * 3 + 2] = p.z;
  }
  const flakeGeo = new THREE.BufferGeometry();
  flakeGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
  const flakePts = new THREE.Points(
    flakeGeo,
    new THREE.PointsMaterial({
      map: refs.flakeTex,
      size: 0.2,
      color: '#f2f7ff',
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  refs.interiorGroup.add(flakePts);
  refs.flakeParticles = flakePts;

  // Ambient studio bokeh snowflakes floating softly around the glass globe
  const outerCount = isMobile ? 140 : 220;
  const oPos = new Float32Array(outerCount * 3);
  for (let i = 0; i < outerCount; i++) {
    oPos[i * 3] = (rng() - 0.5) * 28;
    oPos[i * 3 + 1] = (rng() - 0.5) * 18;
    oPos[i * 3 + 2] = (rng() - 0.5) * 20 - 1.5;
  }
  const oGeo = new THREE.BufferGeometry();
  oGeo.setAttribute('position', new THREE.BufferAttribute(oPos, 3));
  refs.outerSnow = new THREE.Points(
    oGeo,
    new THREE.PointsMaterial({
      map: refs.flakeTex,
      size: 0.14,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      color: '#dcebff',
    })
  );
  scene.add(refs.outerSnow);

  // ------------------------------------------------------------------
  // 9. Thick Blown-Crystal Glass Dome
  // ------------------------------------------------------------------
  const domeGeo = new THREE.SphereGeometry(GLOBE_RADIUS, isMobile ? 52 : 76, isMobile ? 38 : 56);
  // Crisp jewel-like outer Fresnel rim shell (clear center!)
  const glassBodyMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#dceeff'),
    transparent: true,
    opacity: 0.04,
    roughness: 0.04,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    reflectivity: 0.9,
    envMapIntensity: 1.1,
    depthWrite: false,
  });
  refs.glassGroup.add(new THREE.Mesh(domeGeo, glassBodyMat));
  refs.glassBodyMat = glassBodyMat;

  const glassRimMat = createGlassRimShader();
  refs.glassGroup.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(GLOBE_RADIUS * 1.008, isMobile ? 52 : 76, isMobile ? 38 : 56),
      glassRimMat
    )
  );
  refs.glassRimMat = glassRimMat;

  refs.globeGroup.add(refs.glassGroup);

  return refs;
}

/**
 * Builds an ultra-lush, PHOTOREALISTIC evergreen New Year Tree matching luxury cinema reference!
 * Uses hundreds of feathery frosted spruce/fir needle sprig cards (InstancedMesh)
 * layered around a dark evergreen core + 300+ embedded warm golden micro fairy lights +
 * luxury crimson-red & royal-gold glass ornaments ONLY + gleaming 3D 5-pointed star!
 */
function buildLushHeroTree({ snowMat, brassMat, refs, rng, isMobile }) {
  const g = new THREE.Group();

  // Dark textured bark trunk
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.22, 0.9, 10),
    new THREE.MeshStandardMaterial({ color: '#2b180d', roughness: 0.95 })
  );
  trunk.position.y = 0.42;
  g.add(trunk);

  const maxR = 1.32;
  const minR = 0.14;
  const baseH = 0.42;
  const topH = TREE_HEIGHT - 0.12;

  // Shaded deep interior evergreen core so zero empty holes show between needles
  const coreGeo = new THREE.ConeGeometry(maxR * 0.72, topH - baseH + 0.15, 24);
  const coreMat = new THREE.MeshStandardMaterial({ color: '#092217', roughness: 0.92 });
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  coreMesh.position.y = (baseH + topH) * 0.5;
  g.add(coreMesh);

  // Hundreds of feathery frosted spruce/fir needle sprigs via InstancedMesh (smooth 60fps & ultra-realistic!)
  const sprigCount = isMobile ? 420 : 720;
  const sprigGeo = new THREE.PlaneGeometry(0.56, 0.62);
  const sprigMat = new THREE.MeshStandardMaterial({
    map: refs.pineSprigTex,
    alphaTest: 0.28,
    side: THREE.DoubleSide,
    roughness: 0.74,
    metalness: 0.04,
    envMapIntensity: 0.35,
  });
  const sprigs = new THREE.InstancedMesh(sprigGeo, sprigMat, sprigCount);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < sprigCount; i++) {
    // Concentrate slightly denser toward lower wider tiers
    const u = Math.pow(rng(), 0.78);
    const y = baseH + u * (topH - baseH);
    const rMax = THREE.MathUtils.lerp(maxR, minR, Math.pow(u, 0.95));
    const r = rMax * (0.52 + rng() * 0.48);
    const ang = rng() * Math.PI * 2;

    dummy.position.set(Math.cos(ang) * r, y, Math.sin(ang) * r);
    dummy.lookAt(Math.cos(ang) * (r + 1), y - 0.45 + (rng() - 0.5) * 0.25, Math.sin(ang) * (r + 1));
    dummy.rotateZ((rng() - 0.5) * 0.7);
    const sc = THREE.MathUtils.lerp(1.22, 0.52, u) * (0.82 + rng() * 0.36);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    sprigs.setMatrixAt(i, dummy.matrix);
  }
  sprigs.instanceMatrix.needsUpdate = true;
  g.add(sprigs);

  // Subtle glistening golden micro-light garland spiral (delicate wire, NOT thick plastic tube!)
  const garlandPts = [];
  for (let i = 0; i <= 140; i++) {
    const u = i / 140;
    const ang = u * Math.PI * 2 * 5.6;
    const y = 0.46 + u * (TREE_HEIGHT - 0.64);
    const rad = THREE.MathUtils.lerp(maxR * 0.92, 0.16, Math.pow(u, 0.94));
    garlandPts.push(new THREE.Vector3(Math.cos(ang) * rad, y, Math.sin(ang) * rad));
  }
  const garland = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(garlandPts), 140, 0.0085, 5, false),
    brassMat
  );
  g.add(garland);

  // 340+ Warm Champagne-Gold Micro Fairy Lights nestled throughout the spruce needles!
  const fairyGroups = [
    { color: '#ffe8a2', size: 0.072, pts: [] },
    { color: '#ffbd5c', size: 0.06, pts: [] },
    { color: '#fff9ea', size: 0.052, pts: [] },
  ];
  const fCount = isMobile ? 220 : 340;
  for (let i = 0; i < fCount; i++) {
    const u = Math.pow(rng(), 0.76);
    const y = 0.42 + u * (TREE_HEIGHT - 0.58);
    const r = THREE.MathUtils.lerp(maxR * 0.98, 0.16, Math.pow(u, 0.94)) * (0.82 + rng() * 0.22);
    const ang = rng() * Math.PI * 2;
    fairyGroups[i % fairyGroups.length].pts.push(new THREE.Vector3(Math.cos(ang) * r, y, Math.sin(ang) * r));
  }
  fairyGroups.forEach((fg) => {
    const geo = new THREE.BufferGeometry().setFromPoints(fg.pts);
    const mat = new THREE.PointsMaterial({
      map: refs.glowSprite,
      color: fg.color,
      size: fg.size,
      transparent: true,
      opacity: 0.98,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    g.add(new THREE.Points(geo, mat));
    refs.fairyMaterials.push(mat);
  });

  // Luxury cohesive ornament palette matching 1.mp4: Crimson Red & Royal Antique Gold glass baubles!
  const baubleCols = ['#a81828', '#e5b85c', '#c92236', '#f2cf7c'];
  const baubleCount = isMobile ? 34 : 48;
  const bGeo = new THREE.SphereGeometry(0.068, 22, 18);
  const capGeo = new THREE.CylinderGeometry(0.015, 0.019, 0.026, 8);
  const bMats = baubleCols.map(
    (col) =>
      new THREE.MeshPhysicalMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 0.16,
        roughness: 0.05,
        metalness: 0.85,
        clearcoat: 1.0,
        envMapIntensity: 1.85,
      })
  );
  for (let i = 0; i < baubleCount; i++) {
    const u = 0.05 + (i / baubleCount) * 0.82;
    const y = 0.45 + u * (TREE_HEIGHT - 0.82);
    const r = THREE.MathUtils.lerp(maxR * 0.92, 0.24, Math.pow(u, 0.94));
    const ang = i * 2.39996 + rng() * 0.25;
    const sz = 0.78 + rng() * 0.46;
    const orb = new THREE.Mesh(bGeo, bMats[i % bMats.length]);
    orb.position.set(Math.cos(ang) * r, y, Math.sin(ang) * r);
    orb.scale.setScalar(sz);
    const cap = new THREE.Mesh(capGeo, brassMat);
    cap.position.y = 0.065;
    orb.add(cap);
    g.add(orb);
  }

  // Sculpted 5-pointed Gleaming Golden 3D Star Topper!
  const starGroup = new THREE.Group();
  starGroup.position.y = TREE_HEIGHT + 0.14;
  const starShape = new THREE.Shape();
  const outer = 0.26;
  const inner = 0.105;
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const rad = i % 2 === 0 ? outer : inner;
    const sx = Math.cos(a) * rad;
    const sy = Math.sin(a) * rad;
    if (i === 0) starShape.moveTo(sx, sy);
    else starShape.lineTo(sx, sy);
  }
  starShape.closePath();
  const starGeo = new THREE.ExtrudeGeometry(starShape, {
    depth: 0.11,
    bevelEnabled: true,
    bevelThickness: 0.036,
    bevelSize: 0.022,
    bevelSegments: 2,
  });
  starGeo.center();
  const starMesh = new THREE.Mesh(
    starGeo,
    new THREE.MeshStandardMaterial({
      color: '#fff3c4',
      emissive: '#ffca52',
      emissiveIntensity: 2.2,
      roughness: 0.1,
      metalness: 0.92,
    })
  );
  // Crossed twin star keeps full 5-pointed silhouette recognizable from every 360° angle!
  const starMeshCross = starMesh.clone();
  starMeshCross.rotation.y = Math.PI / 2;
  starGroup.add(starMesh, starMeshCross);

  // Soft radiant golden star halo
  const starHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: refs.glowSprite,
      color: '#ffd97a',
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  starHalo.scale.set(0.95, 0.95, 1);
  starGroup.add(starHalo);
  g.add(starGroup);
  refs.starGroup = starGroup;
  refs.starHalo = starHalo;

  // Ring of luxury wrapped New Year gifts nestled beneath the tree
  const giftPalette = [
    ['#9e1f34', '#f7cf78'],
    ['#1d4f7c', '#ffe8b5'],
    ['#e0a93c', '#7a1925'],
    ['#206348', '#f5cb70'],
    ['#6e2c6b', '#ffdba0'],
    ['#c94938', '#fff2cf'],
  ];
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2 + rng() * 0.2;
    const gr = 0.62 + rng() * 0.34;
    const gw = 0.18 + rng() * 0.14;
    const gh = 0.14 + rng() * 0.16;
    const gd = 0.18 + rng() * 0.12;
    const [bCol, rCol] = giftPalette[i % giftPalette.length];

    const box = new THREE.Mesh(
      new THREE.BoxGeometry(gw, gh, gd),
      new THREE.MeshStandardMaterial({ color: bCol, roughness: 0.36, metalness: 0.22 })
    );
    box.position.set(Math.cos(ang) * gr, gh / 2 + 0.01, Math.sin(ang) * gr);
    box.rotation.y = rng() * Math.PI;
    const rMat = new THREE.MeshStandardMaterial({ color: rCol, roughness: 0.2, metalness: 0.8 });
    box.add(
      new THREE.Mesh(new THREE.BoxGeometry(gw + 0.012, gh + 0.012, 0.028), rMat),
      new THREE.Mesh(new THREE.BoxGeometry(0.028, gh + 0.012, gd + 0.012), rMat)
    );
    g.add(box);
  }

  return g;
}

/**
 * Distinct charming Alpine Village cottage with snow roof, glowing windows, icicles & chimney smoke.
 */
function buildVillageCottage({ spec, logTex, winTex, snowMat, stoneMat, brassMat, refs, rng, idx }) {
  const g = new THREE.Group();
  const { w, d, h, roofCol, wallTint } = spec;

  const wallMat = new THREE.MeshStandardMaterial({
    map: logTex.map,
    bumpMap: logTex.bumpMap,
    bumpScale: 0.045,
    color: new THREE.Color(wallTint),
    roughness: 0.82,
  });
  const roofMat = new THREE.MeshStandardMaterial({ color: roofCol, roughness: 0.88 });

  // Stone foundation
  const found = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.16, d + 0.1), stoneMat);
  found.position.y = 0.08;
  g.add(found);

  // Walls
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  body.position.y = 0.16 + h / 2;
  g.add(body);

  // Pitched gabled roof + heavy pillowy snow blanket
  const roofH = 0.56 + (idx % 2) * 0.12;
  const ridgeY = 0.16 + h + roofH;
  const roofLen = w + 0.24;
  const slopeLen = Math.hypot(d / 2 + 0.14, roofH);
  const slopeAng = Math.atan2(roofH, d / 2 + 0.14);

  [-1, 1].forEach((side) => {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(roofLen, 0.055, slopeLen), roofMat);
    slab.position.set(0, 0.16 + h + roofH * 0.48, side * (d * 0.28));
    slab.rotation.x = side * slopeAng;
    g.add(slab);

    const snowSlab = new THREE.Mesh(new THREE.BoxGeometry(roofLen + 0.05, 0.095, slopeLen + 0.04), snowMat);
    snowSlab.position.set(0, 0.16 + h + roofH * 0.48 + 0.055, side * (d * 0.29));
    snowSlab.rotation.x = side * slopeAng;
    g.add(snowSlab);

    const eaveRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.05, roofLen + 0.06, 10), snowMat);
    eaveRoll.rotation.z = Math.PI / 2;
    eaveRoll.position.set(0, 0.16 + h - 0.01, side * (d / 2 + 0.12));
    g.add(eaveRoll);
  });

  // Gable side triangles
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-d / 2, 0);
  gableShape.lineTo(d / 2, 0);
  gableShape.lineTo(0, roofH);
  gableShape.closePath();
  const gGeo = new THREE.ExtrudeGeometry(gableShape, { depth: w, bevelEnabled: false });
  gGeo.rotateY(Math.PI / 2);
  gGeo.translate(-w / 2, 0.16 + h, 0);
  g.add(new THREE.Mesh(gGeo, wallMat));

  // Ridge snow roll
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, roofLen + 0.06, 10), snowMat);
  ridge.rotation.z = Math.PI / 2;
  ridge.position.set(0, ridgeY + 0.04, 0);
  g.add(ridge);

  // Stone chimney + gentle rising smoke sprite pool
  const chim = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.46, 0.18), stoneMat);
  chim.position.set(-w * 0.26, ridgeY - 0.06, -d * 0.14);
  g.add(chim);
  const chimCap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.22), snowMat);
  chimCap.position.set(-w * 0.26, ridgeY + 0.19, -d * 0.14);
  g.add(chimCap);

  if (idx % 2 === 0) {
    for (let s = 0; s < 3; s++) {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: refs.smokeSprite,
          transparent: true,
          opacity: 0.2,
          color: '#dce4f5',
          depthWrite: false,
        })
      );
      sp.userData = {
        age: s / 3,
        life: 3.6 + rng() * 1.1,
        driftX: (rng() - 0.5) * 0.22,
        driftZ: (rng() - 0.5) * 0.18,
        localOrigin: new THREE.Vector3(-w * 0.26, ridgeY + 0.28, -d * 0.14),
        parent: g,
      };
      g.add(sp);
      refs.chimneySmoke.push(sp);
    }
  }

  // Warm glowing mullioned windows on front (+Z faces central New Year Tree!)
  const addWin = (wx, wy, wz, ww, wh, ry = 0) => {
    const wm = new THREE.MeshStandardMaterial({
      map: winTex,
      emissiveMap: winTex,
      emissive: new THREE.Color(idx % 3 === 0 ? '#ffbc5e' : '#ffcf76'),
      emissiveIntensity: 2.05,
      roughness: 0.2,
    });
    refs.windowMaterials.push(wm);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(ww, wh), wm);
    pane.position.set(wx, wy, wz);
    pane.rotation.y = ry;
    g.add(pane);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: refs.glowSprite,
        color: '#ffbe62',
        transparent: true,
        opacity: 0.18,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    halo.scale.set(ww * 1.8, wh * 1.8, 1);
    halo.position.set(wx + Math.sin(ry) * 0.04, wy, wz + Math.cos(ry) * 0.04);
    g.add(halo);
  };

  addWin(-w * 0.27, 0.16 + h * 0.52, d / 2 + 0.01, 0.22, 0.24, 0);
  addWin(w * 0.27, 0.16 + h * 0.52, d / 2 + 0.01, 0.22, 0.24, 0);
  addWin(w / 2 + 0.01, 0.16 + h * 0.5, 0, 0.22, 0.22, Math.PI / 2);
  addWin(-w / 2 - 0.01, 0.16 + h * 0.5, 0, 0.22, 0.22, -Math.PI / 2);
  // Warm attic dormer glow window
  addWin(0, 0.16 + h + roofH * 0.42, d * 0.34, 0.18, 0.18, 0);

  // Cozy front wooden door + porch lantern
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.36, 0.04),
    new THREE.MeshStandardMaterial({ color: '#4d2614', roughness: 0.65 })
  );
  door.position.set(0, 0.34, d / 2 + 0.008);
  g.add(door);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), brassMat);
  knob.position.set(0.06, 0.34, d / 2 + 0.036);
  g.add(knob);

  // Subtle warm porch lantern glow
  const lantern = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: refs.glowSprite,
      color: '#ffcf7a',
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  lantern.scale.set(0.18, 0.18, 1);
  lantern.position.set(0.15, 0.48, d / 2 + 0.08);
  g.add(lantern);

  return g;
}

function buildForestPine(scale, foliageMat, trunkMat, snowMat) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.065, 0.28, 6), trunkMat);
  trunk.position.y = 0.14;
  g.add(trunk);

  [
    { y: 0.42, r: 0.38, h: 0.46 },
    { y: 0.72, r: 0.3, h: 0.42 },
    { y: 1.0, r: 0.22, h: 0.36 },
    { y: 1.22, r: 0.13, h: 0.28 },
  ].forEach((t, i) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 8), foliageMat);
    cone.position.y = t.y;
    cone.rotation.y = i * 0.5;
    g.add(cone);

    const snow = new THREE.Mesh(new THREE.ConeGeometry(t.r * 0.94, t.h * 0.42, 8), snowMat);
    snow.position.y = t.y + t.h * 0.18;
    snow.rotation.y = i * 0.5 + 0.2;
    g.add(snow);
  });
  g.scale.setScalar(scale);
  return g;
}

function buildLampPost(brassMat, glowSprite) {
  const g = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: '#1b1d26', roughness: 0.35, metalness: 0.86 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.036, 0.68, 8), postMat);
  pole.position.y = 0.34;
  g.add(pole);

  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.056, 10, 10),
    new THREE.MeshBasicMaterial({ color: '#fff3c4' })
  );
  bulb.position.y = 0.72;
  g.add(bulb);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.06, 6), brassMat);
  cap.position.y = 0.785;
  g.add(cap);

  // Warm subtle glow halo around each lamp post
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowSprite,
      color: '#ffcb74',
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  halo.scale.set(0.38, 0.38, 1);
  halo.position.y = 0.72;
  g.add(halo);
  return g;
}

function buildSnowman(snowMat) {
  const g = new THREE.Group();
  const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), snowMat);
  b1.position.y = 0.09;
  const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.082, 14, 12), snowMat);
  b2.position.y = 0.23;
  const b3 = new THREE.Mesh(new THREE.SphereGeometry(0.062, 14, 12), snowMat);
  b3.position.y = 0.34;
  g.add(b1, b2, b3);

  const scarf = new THREE.Mesh(
    new THREE.TorusGeometry(0.064, 0.016, 8, 16),
    new THREE.MeshStandardMaterial({ color: '#c42b3c', roughness: 0.85 })
  );
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 0.295;
  g.add(scarf);

  const nose = new THREE.Mesh(
    new THREE.ConeGeometry(0.012, 0.058, 6),
    new THREE.MeshStandardMaterial({ color: '#f07c2e', roughness: 0.6 })
  );
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 0.34, 0.072);
  g.add(nose);

  const hatMat = new THREE.MeshStandardMaterial({ color: '#1b1d28', roughness: 0.7 });
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.012, 12), hatMat);
  brim.position.y = 0.39;
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.048, 0.072, 12), hatMat);
  crown.position.y = 0.43;
  g.add(brim, crown);
  return g;
}

export function spawnSkyLantern(refs) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: '#ffe2a2',
    emissive: '#ff9d34',
    emissiveIntensity: 2.3,
    roughness: 0.45,
    transparent: true,
    opacity: 0.94,
  });
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.075, 0.22, 12), bodyMat));

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: refs.glowSprite,
      color: '#ffbe55',
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  halo.scale.set(0.92, 0.92, 1);
  g.add(halo);

  const ang = Math.random() * Math.PI * 2;
  const r = 1.1 + Math.random() * 1.4;
  g.position.set(Math.cos(ang) * r, GROUND_Y + 0.9 + Math.random() * 1.2, Math.sin(ang) * r);
  g.userData = {
    age: 0,
    maxAge: 16,
    speedY: 0.45 + Math.random() * 0.2,
    driftX: (Math.random() - 0.5) * 0.2,
    driftZ: (Math.random() - 0.5) * 0.2,
    phase: Math.random() * Math.PI * 2,
    bodyMat,
    halo,
  };
  refs.interiorGroup.add(g);
  refs.skyLanterns.push(g);
}

/**
 * Signature sweeping golden magic comet arc & stardust spray orbiting the upper Hero Tree!
 */
function buildMagicCometArc(glowSprite, rng) {
  const g = new THREE.Group();
  const pts = [];
  const count = 210;
  for (let i = 0; i < count; i++) {
    const u = i / (count - 1);
    const ang = -0.3 + u * 2.35;
    const r = 1.65 + Math.sin(u * Math.PI) * 0.55;
    const y = GROUND_Y + 1.0 + u * 2.65;
    const spread = (1 - u * 0.65) * 0.18;
    pts.push(
      new THREE.Vector3(
        Math.cos(ang) * r + (rng() - 0.5) * spread,
        y + (rng() - 0.5) * spread,
        Math.sin(ang) * r + (rng() - 0.5) * spread
      )
    );
  }
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const dust = new THREE.Points(
    geo,
    new THREE.PointsMaterial({
      map: glowSprite,
      color: '#ffdf92',
      size: 0.095,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  g.add(dust);

  // Radiant golden comet head leading the arc
  const head = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowSprite,
      color: '#fff4cf',
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  head.position.copy(pts[pts.length - 1]);
  head.scale.set(0.45, 0.45, 1);
  g.add(head);

  return g;
}

function randomInSphere(radius, rng) {
  let x, y, z;
  do {
    x = rng() * 2 - 1;
    y = rng() * 2 - 1;
    z = rng() * 2 - 1;
  } while (x * x + y * y + z * z > 1);
  return new THREE.Vector3(x * radius, y * radius, z * radius);
}

export function updateSnowGlobeWorld(refs, dt, elapsed) {
  refs.swirlEnergy += (0.22 - refs.swirlEnergy) * Math.min(1, dt * 0.5);

  if (refs.snowParticles) {
    const pos = refs.snowParticles.geometry.attributes.position;
    const arr = pos.array;
    const vel = refs.snowVel;
    const swirl = refs.swirlEnergy;

    for (let i = 0; i < pos.count; i++) {
      const ix = i * 3;
      let x = arr[ix];
      let y = arr[ix + 1];
      let z = arr[ix + 2];

      const ang = (swirl * 1.25 + 0.1) * dt;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const nx = x * ca - z * sa;
      const nz = x * sa + z * ca;
      x = nx + vel[ix] * dt * (1 + swirl * 2.0);
      z = nz + vel[ix + 2] * dt * (1 + swirl * 2.0);
      y += (vel[ix + 1] + (swirl > 0.6 ? Math.sin(elapsed * 2.8 + i) * 0.7 * swirl : 0)) * dt;

      if (y < GROUND_Y + 0.05 || Math.hypot(x, y, z) > GLOBE_RADIUS * 0.96) {
        const theta = (i * 1.618 + elapsed) * 6.2831;
        const r = (0.2 + ((i * 37) % 100) / 100 * 0.78) * (GLOBE_RADIUS * 0.9);
        x = Math.cos(theta) * r;
        z = Math.sin(theta) * r;
        y = Math.sqrt(Math.max(0.2, (GLOBE_RADIUS * 0.92) ** 2 - x * x - z * z)) * 0.9;
      }

      arr[ix] = x;
      arr[ix + 1] = y;
      arr[ix + 2] = z;
    }
    pos.needsUpdate = true;
    refs.snowParticles.material.uniforms.uTime.value = elapsed;
  }

  if (refs.outerSnow) {
    const pos = refs.outerSnow.geometry.attributes.position;
    const arr = pos.array;
    for (let i = 0; i < pos.count; i++) {
      arr[i * 3 + 1] -= dt * (0.34 + (i % 5) * 0.08);
      arr[i * 3] += Math.sin(elapsed * 0.45 + i) * dt * 0.14;
      if (arr[i * 3 + 1] < -9) arr[i * 3 + 1] = 9;
    }
    pos.needsUpdate = true;
  }

  // Warm living fireplace flicker in village windows
  refs.windowMaterials.forEach((m, i) => {
    m.emissiveIntensity = 1.25 + Math.sin(elapsed * 2.9 + i * 1.1) * 0.14 + Math.sin(elapsed * 6.7 + i) * 0.06;
  });
  refs.warmLights.forEach((wl) => {
    wl.light.intensity = wl.base * (0.92 + Math.sin(elapsed * 2.5 + wl.phase) * 0.09);
  });

  // Gentle twinkling fairy lights on the Hero Tree & village festoons
  refs.fairyMaterials.forEach((mat, i) => {
    mat.opacity = 0.8 + Math.sin(elapsed * 3.8 + i * 2.1) * 0.18;
  });

  // Rotating golden star topper & pulsing halo
  if (refs.starGroup) {
    refs.starGroup.rotation.y = elapsed * 0.55;
  }
  if (refs.starHalo) {
    const s = 1.52 + Math.sin(elapsed * 2.4) * 0.22;
    refs.starHalo.scale.set(s, s, 1);
  }

  // Chimney smoke puffs rising smoothly above cottages
  refs.chimneySmoke.forEach((sp) => {
    const d = sp.userData;
    d.age += dt / d.life;
    if (d.age > 1) d.age -= 1;
    const t = d.age;
    sp.position.set(
      d.localOrigin.x + d.driftX * t * 2.4,
      d.localOrigin.y + t * 1.35,
      d.localOrigin.z + d.driftZ * t * 2.0
    );
    const s = 0.14 + t * 0.44;
    sp.scale.set(s, s, 1);
    sp.material.opacity = Math.sin(t * Math.PI) * 0.24;
  });

  // Floating sky lanterns
  for (let i = refs.skyLanterns.length - 1; i >= 0; i--) {
    const ln = refs.skyLanterns[i];
    const d = ln.userData;
    d.age += dt;
    ln.position.y += d.speedY * dt;
    ln.position.x += (d.driftX + Math.sin(elapsed * 1.1 + d.phase) * 0.12) * dt;
    ln.position.z += d.driftZ * dt;
    const fade = d.age > d.maxAge - 3 ? Math.max(0, (d.maxAge - d.age) / 3) : 1;
    d.bodyMat.opacity = 0.94 * fade;
    d.halo.material.opacity = 0.72 * fade;
    if (d.age >= d.maxAge) {
      refs.interiorGroup.remove(ln);
      refs.skyLanterns.splice(i, 1);
    }
  }

  // Gentle orbiting golden stardust comet arc & drifting crystal snowflakes!
  if (refs.cometGroup) {
    refs.cometGroup.rotation.y = elapsed * 0.18;
    refs.cometGroup.position.y = Math.sin(elapsed * 0.7) * 0.08;
  }
  if (refs.flakeParticles) {
    refs.flakeParticles.rotation.y = -elapsed * 0.06;
  }

  if (refs.glassRimMat) {
    refs.glassRimMat.uniforms.uTime.value = elapsed;
  }
}
