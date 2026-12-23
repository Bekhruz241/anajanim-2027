import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import { createCrystalEnvironmentMap } from './textures.js';
import { createSkyDomeMaterial } from './shaders.js';
import {
  buildSnowGlobeWorld,
  spawnSkyLantern,
  updateSnowGlobeWorld,
  GLOBE_CENTER,
  GROUND_Y,
  STAR_Y,
} from './world.js';
import { FireworksEngine } from './fireworks.js';
import { MagicAudio } from './audio.js';

// ---------------------------------------------------------------------------
// Heartfelt Karakalpak wishes shown automatically during the ascending spiral
// ---------------------------------------------------------------------------
const SPIRAL_WISHES = [
  { kicker: '2027 · Baslanıwı', text: 'Qádirli Anajan, Jańa jılıńız qutlı bolsın!' },
  { kicker: 'Eń úlken súyenish', text: 'Duwalarıńız — turmısımızdıń eń jaqtı nurı…' },
  { kicker: 'Kewil jıllılıǵı', text: 'Júzińizden hesh qashan kúlkiler arılmasın' },
  { kicker: 'Jaqsı tilek', text: 'Densawlıǵıńız bekkem, ómirińiz uzaq hám qutlı bolsın' },
  { kicker: 'Shańaraǵımızǵa', text: 'Úyimiz hámishe tınıshlıq, mehir hám bereketke tolsın' },
  { kicker: 'Sheksiz mehir', text: 'Sizdi júdá jaqsı kóremiz, mehirli Anajan! ❤️' },
];

// Journey timeline durations (seconds) — completely hands-free after one tap!
const DIVE_DUR = 2.8;
const SPIRAL_DUR = 25.2; // 4.2s per wish tier = calm, readable, cinema-paced ascent
const SUMMIT_DUR = 2.6;

// ---------------------------------------------------------------------------
// DOM References
// ---------------------------------------------------------------------------
const canvas = document.getElementById('scene-canvas');
const introVideo = document.getElementById('intro-video');
const loaderEl = document.getElementById('loader');
const loaderFill = document.getElementById('loader-fill');
const portalFlash = document.getElementById('portal-flash');
const introOverlay = document.getElementById('intro-overlay');
const tapPrompt = document.getElementById('tap-prompt');
const wishSubtitle = document.getElementById('wish-subtitle');
const wishKicker = document.getElementById('wish-kicker');
const wishLine = document.getElementById('wish-line');
const finaleOverlay = document.getElementById('finale-overlay');
const journeyProgress = document.getElementById('journey-progress');
const journeyFill = document.getElementById('journey-fill');
const btnSound = document.getElementById('btn-sound');
const btnReplay = document.getElementById('btn-replay');

// ---------------------------------------------------------------------------
// App State
// ---------------------------------------------------------------------------
const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || window.innerWidth < 768;

const state = {
  phase: 'globe', // 'globe' | 'dive' | 'spiral' | 'summit' | 'finale'
  phaseT: 0,
  elapsed: 0,
  activeWishIdx: -1,
  lanternTimer: 0,

  // Gentle exterior globe interaction
  yawTarget: 0.08,
  yaw: 0.08,
  autoOrbit: true,
  isDragging: false,
  dragMoved: 0,
  lastPX: 0,
};

const audio = new MagicAudio();

// ---------------------------------------------------------------------------
// Renderer, Scene, Camera & Post-Processing
// ---------------------------------------------------------------------------
loaderFill.style.width = '36%';

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: !isMobile,
  powerPreference: 'high-performance',
});
const maxDpr = isMobile ? 1.75 : 2.0;
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.96;
renderer.shadowMap.enabled = !isMobile;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#02040d');
scene.fog = new THREE.FogExp2('#030714', 0.012);

const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 140);

const envMap = createCrystalEnvironmentMap(renderer);
scene.environment = envMap;

loaderFill.style.width = '64%';

// Sky Dome with Stars & Flowing Aurora Borealis
const skyMat = createSkyDomeMaterial();
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(62, 48, 32), skyMat);
scene.add(skyDome);

// Studio + Moonlight Lighting Rig (rich contrast, deep velvet shadows!)
scene.add(new THREE.HemisphereLight('#6085be', '#1c120b', 0.42));

const keyLight = new THREE.DirectionalLight('#cbe0ff', 1.15);
keyLight.position.set(-6, 9, 8);
scene.add(keyLight);

const warmRim = new THREE.DirectionalLight('#ffbe6e', 0.95);
warmRim.position.set(7, 4, -4);
scene.add(warmRim);

const coolBounce = new THREE.PointLight('#4a7cc8', 0.45, 16, 1.6);
coolBounce.position.set(0, -4.4, 3.8);
scene.add(coolBounce);

// Build Luxury Snow Globe + 360° Fairytale Village + Colossal Lush Hero Tree
const world = buildSnowGlobeWorld(scene, { isMobile });

loaderFill.style.width = '84%';

// Build 3D Fireworks Engine (summit grand finale!)
const fireworks = new FireworksEngine(scene, {
  glowSprite: world.glowSprite,
  smokeSprite: world.smokeSprite,
  audio,
  isMobile,
});

// Post-Processing: Crisp ACES + Tight Luxury Bloom (only radiant highlights glow!)
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(
    Math.max(1, Math.floor(window.innerWidth * (isMobile ? 0.5 : 0.75))),
    Math.max(1, Math.floor(window.innerHeight * (isMobile ? 0.5 : 0.75)))
  ),
  0.28,
  0.34,
  1.08
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

function getGlobeDistance() {
  const aspect = window.innerWidth / Math.max(window.innerHeight, 1);
  if (aspect < 0.72) return 20.6; // Tall mobile portrait
  if (aspect < 1.0) return 18.8;  // Standard mobile
  if (aspect < 1.35) return 17.8; // Tablet / square
  return 16.4;                    // Desktop (generous sky margin for title!)
}

const curPos = new THREE.Vector3(0, 0.5, getGlobeDistance());
const curLook = new THREE.Vector3(0, 0.25, 0);
camera.position.copy(curPos);
camera.lookAt(curLook);

// ---------------------------------------------------------------------------
// Start Automatic Cinema Experience on Single Tap!
// Note: NOT async before audio.enable() so browsers ALWAYS unlock Web Audio synchronously!
// ---------------------------------------------------------------------------
function startJourney() {
  if (state.phase !== 'globe') return;
  state.phase = 'dive';
  state.phaseT = 0;
  state.activeWishIdx = -1;
  state.autoOrbit = false;
  state.yawTarget = 0;

  introOverlay.classList.add('hide');
  if (introVideo) {
    // Cinematic zoom-through crossfade from hyper-realistic intro video into the 3D snowy village!
    introVideo.classList.add('fade-out');
    setTimeout(() => {
      try { introVideo.pause(); } catch {}
    }, 1150);
  }
  btnReplay.classList.add('hidden');
  finaleOverlay.classList.remove('show');
  journeyProgress.classList.add('show');
  journeyFill.style.width = '0%';

  // Unlock & start rich New Year holiday music SYNCHRONOUSLY inside user gesture!
  const ok = audio.enable();
  if (ok) updateSoundIcon(true);
  audio.setFinaleMode(false);
  audio.playPortalDive();

  // Swirl snow & golden glitter gently during entry
  world.swirlEnergy = 2.4;

  // Shimmer flash right as camera crosses the thick crystal glass wall
  setTimeout(() => {
    portalFlash.classList.add('flash');
    setTimeout(() => portalFlash.classList.remove('flash'), 520);
  }, 1150);
}

function replayJourney() {
  fireworks.setActive(false);
  audio.setFinaleMode(false);
  finaleOverlay.classList.remove('show');
  wishSubtitle.classList.remove('show');
  btnReplay.classList.add('hidden');
  state.activeWishIdx = -1;
  state.phase = 'dive';
  state.phaseT = 0;
  bloomPass.strength = 0.28;
  bloomPass.threshold = 1.08;
  journeyProgress.classList.add('show');
  journeyFill.style.width = '0%';
  world.swirlEnergy = 2.2;
  audio.playPortalDive();
  setTimeout(() => {
    portalFlash.classList.add('flash');
    setTimeout(() => portalFlash.classList.remove('flash'), 480);
  }, 1050);
}

function setWishSubtitle(idx) {
  if (idx === state.activeWishIdx) return;
  state.activeWishIdx = idx;
  if (idx < 0 || idx >= SPIRAL_WISHES.length) {
    wishSubtitle.classList.remove('show');
    return;
  }
  // Smooth crossfade out -> update -> fade in
  wishSubtitle.classList.remove('show');
  setTimeout(() => {
    if (state.activeWishIdx !== idx) return;
    wishKicker.textContent = SPIRAL_WISHES[idx].kicker;
    wishLine.textContent = SPIRAL_WISHES[idx].text;
    wishSubtitle.classList.add('show');
  }, 240);
}

function updateSoundIcon(on) {
  btnSound.querySelector('.icon-off').classList.toggle('hidden', on);
  btnSound.querySelector('.icon-on').classList.toggle('hidden', !on);
  btnSound.classList.toggle('active', on);
  btnSound.setAttribute('aria-pressed', String(on));
}

// ---------------------------------------------------------------------------
// Minimal Interactions: Single Tap starts movie, optional mute/replay, gentle spin on exterior
// ---------------------------------------------------------------------------
tapPrompt.addEventListener('click', startJourney);
btnReplay.addEventListener('click', replayJourney);

btnSound.addEventListener('click', () => {
  const on = audio.toggle();
  updateSoundIcon(on);
});

canvas.addEventListener('pointerdown', (e) => {
  state.isDragging = true;
  state.dragMoved = 0;
  state.lastPX = e.clientX;
  if (state.phase === 'globe') state.autoOrbit = false;
});

canvas.addEventListener('pointermove', (e) => {
  if (!state.isDragging || state.phase !== 'globe') return;
  const dx = e.clientX - state.lastPX;
  state.lastPX = e.clientX;
  state.dragMoved += Math.abs(dx);
  state.yawTarget -= dx * 0.0065;
  if (Math.abs(dx) > 6) {
    world.swirlEnergy = Math.min(2.6, world.swirlEnergy + 0.06);
  }
});

canvas.addEventListener('pointerup', () => {
  if (!state.isDragging) return;
  state.isDragging = false;
  // Single tap directly on the snow globe starts the entire automatic film!
  if (state.phase === 'globe' && state.dragMoved < 10) {
    startJourney();
  }
});

window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
  bloomPass.setSize(
    Math.floor(w * (isMobile ? 0.5 : 0.75)),
    Math.floor(h * (isMobile ? 0.5 : 0.75))
  );
});

// ---------------------------------------------------------------------------
// Smooth Cinema Easing Helpers
// ---------------------------------------------------------------------------
function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}
function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

const clock = new THREE.Clock();
const tmpPos = new THREE.Vector3();
const tmpLook = new THREE.Vector3();

// World-space anchor helpers
const treeBaseY = GLOBE_CENTER.y + GROUND_Y;
const starWorldY = GLOBE_CENTER.y + STAR_Y;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  state.elapsed += dt;
  const t = state.elapsed;

  const gDist = getGlobeDistance();
  const totalDur = DIVE_DUR + SPIRAL_DUR + SUMMIT_DUR;

  if (state.phase === 'globe') {
    // Showcase the luxury crystal Snow Globe with gentle breathing orbit
    if (state.autoOrbit) {
      state.yawTarget = Math.sin(t * 0.2) * 0.28;
    }
    state.yaw += (state.yawTarget - state.yaw) * Math.min(1, dt * 4);
    const bob = Math.sin(t * 0.75) * 0.06;

    tmpPos.set(
      Math.sin(state.yaw) * gDist,
      0.85 + bob + Math.cos(t * 0.45) * 0.08,
      Math.cos(state.yaw) * gDist
    );
    tmpLook.set(0, 0.35, 0);
    curPos.lerp(tmpPos, Math.min(1, dt * 5));
    curLook.lerp(tmpLook, Math.min(1, dt * 5));

    world.pedestalGroup.visible = true;
    world.glassGroup.visible = true;
    world.tableMesh.visible = true;
    world.glassRimMat.uniforms.uOpacity.value = 0.88;
    world.glassBodyMat.opacity = 0.045;
    skyMat.uniforms.uAuroraStrength.value = 0.42;
    scene.fog.density = 0.012;
    bloomPass.strength = THREE.MathUtils.lerp(bloomPass.strength, 0.28, dt * 3);
    camera.fov = THREE.MathUtils.lerp(camera.fov, 42, dt * 2.5);
    camera.updateProjectionMatrix();
  } else if (state.phase === 'dive') {
    // Act 1: Smoothly fly through the thick crystal dome straight into the glowing village!
    state.phaseT += dt;
    const p = Math.min(1, state.phaseT / DIVE_DUR);
    const e = easeInOutCubic(p);

    const startP = new THREE.Vector3(0, 0.55, gDist);
    const endP = new THREE.Vector3(0.0, treeBaseY + 1.08, 2.48);
    curPos.lerpVectors(startP, endP, e);

    const startL = new THREE.Vector3(0, -0.35, 0);
    const endL = new THREE.Vector3(0, treeBaseY + 1.38, 0);
    curLook.lerpVectors(startL, endL, e);

    // Dissolve crystal shell & pedestal smoothly right as camera crosses glass wall
    const shellFade = Math.max(0, 1 - Math.max(0, (p - 0.36) / 0.38));
    world.glassRimMat.uniforms.uOpacity.value = shellFade;
    world.glassBodyMat.opacity = 0.085 * shellFade;
    if (shellFade <= 0.01) {
      world.glassGroup.visible = false;
      world.pedestalGroup.visible = false;
      world.tableMesh.visible = false;
    }

    skyMat.uniforms.uAuroraStrength.value = THREE.MathUtils.lerp(0.36, 0.85, e);
    scene.fog.density = THREE.MathUtils.lerp(0.018, 0.014, e);
    journeyFill.style.width = `${(state.phaseT / totalDur) * 100}%`;

    if (p >= 1) {
      state.phase = 'spiral';
      state.phaseT = 0;
      setWishSubtitle(0);
    }
  } else if (state.phase === 'spiral') {
    // Act 2: Sweeping, lush 360° ascending spiral around the colossal fairytale New Year Tree!
    state.phaseT += dt;
    const p = Math.min(1, state.phaseT / SPIRAL_DUR);
    const smoothP = easeInOutCubic(p * 0.1 + p * 0.9); // Gentle start & dreamy steady climb

    // Exactly 2 graceful full orbits (720°) framing both lush tree & village sky!
    const angle = smoothP * Math.PI * 2 * 2.0;
    const radius = THREE.MathUtils.lerp(2.48, 2.02, Math.pow(smoothP, 0.92)) + Math.sin(smoothP * Math.PI * 4) * 0.06;
    const camY = THREE.MathUtils.lerp(treeBaseY + 1.08, starWorldY + 0.28, smoothP);

    curPos.set(Math.sin(angle) * radius, camY, Math.cos(angle) * radius);

    // Look slightly upward toward the shimmering trunk/ornaments/star ahead!
    const lookY = THREE.MathUtils.lerp(treeBaseY + 1.38, starWorldY + 0.14, Math.min(1, smoothP * 1.04));
    curLook.set(0, lookY, 0);

    // Progressively show the 6 heartfelt Uzbek wishes along the climb!
    const wishIdx = Math.min(SPIRAL_WISHES.length - 1, Math.floor(p * SPIRAL_WISHES.length));
    setWishSubtitle(wishIdx);

    // Aurora brightens gently as we climb toward the night sky!
    skyMat.uniforms.uAuroraStrength.value = THREE.MathUtils.lerp(0.85, 1.45, p);
    scene.fog.density = THREE.MathUtils.lerp(0.014, 0.008, p);
    bloomPass.strength = THREE.MathUtils.lerp(bloomPass.strength, 0.36, dt * 2);
    // Subtle cinema lens breath (39° close spiral feel!)
    camera.fov = THREE.MathUtils.lerp(camera.fov, 39.5, dt * 1.4);
    camera.updateProjectionMatrix();
    journeyFill.style.width = `${((DIVE_DUR + state.phaseT) / totalDur) * 100}%`;

    // Release subtle ambient golden wish lantern halfway up the tree
    state.lanternTimer += dt;
    if (state.lanternTimer > 5.2) {
      spawnSkyLantern(world);
      state.lanternTimer = 0;
    }

    if (p >= 1) {
      state.phase = 'summit';
      state.phaseT = 0;
      wishSubtitle.classList.remove('show');
      // Swell holiday music + launch BREATHTAKING 9-shell grand salvo toward the star!
      audio.setFinaleMode(true);
      fireworks.setActive(true);
      fireworks.launchGrandSalvo(9);
      for (let k = 0; k < 4; k++) spawnSkyLantern(world);
    }
  } else if (state.phase === 'summit') {
    // Act 3: Sweeping gracefully back from the golden Star Topper (zero tree clipping!)
    state.phaseT += dt;
    const p = Math.min(1, state.phaseT / SUMMIT_DUR);
    const e = easeOutCubic(p);

    const startP = new THREE.Vector3(0, starWorldY + 0.28, 2.02);
    // Pull smoothly back in front of the golden star looking upward at fireworks + Aurora + glowing village peak
    const endP = new THREE.Vector3(0, starWorldY - 0.55, 4.35);
    curPos.lerpVectors(startP, endP, e);

    const startL = new THREE.Vector3(0, starWorldY + 0.14, 0);
    const endL = new THREE.Vector3(0, starWorldY + 1.55, -5.2);
    curLook.lerpVectors(startL, endL, e);

    // Wide cinematic lens + rich radiant high-contrast bloom for dazzling fireworks climax!
    camera.fov = THREE.MathUtils.lerp(camera.fov, 48, dt * 2.2);
    camera.updateProjectionMatrix();
    bloomPass.strength = THREE.MathUtils.lerp(bloomPass.strength, 0.46, dt * 2.0);
    bloomPass.threshold = THREE.MathUtils.lerp(bloomPass.threshold, 1.0, dt * 2.0);

    journeyFill.style.width = `${((DIVE_DUR + SPIRAL_DUR + state.phaseT) / totalDur) * 100}%`;

    if (p >= 1) {
      state.phase = 'finale';
      state.phaseT = 0;
      journeyProgress.classList.remove('show');
      finaleOverlay.classList.add('show');
      btnReplay.classList.remove('hidden');
      fireworks.launchGrandSalvo(6);
    }
  } else if (state.phase === 'finale') {
    // Peaceful breathing panorama above the glowing golden star with ongoing dazzling fireworks & Aurora!
    const swayX = Math.sin(t * 0.24) * 0.65;
    const swayY = Math.cos(t * 0.18) * 0.16;
    tmpPos.set(swayX, starWorldY - 0.55 + swayY, 4.35);
    tmpLook.set(-swayX * 0.35, starWorldY + 1.55, -5.2);
    curPos.lerp(tmpPos, Math.min(1, dt * 1.8));
    curLook.lerp(tmpLook, Math.min(1, dt * 1.8));

    bloomPass.strength = THREE.MathUtils.lerp(bloomPass.strength, 0.46, dt * 1.5);
    bloomPass.threshold = THREE.MathUtils.lerp(bloomPass.threshold, 1.0, dt * 1.5);

    state.lanternTimer += dt;
    if (state.lanternTimer > 3.2) {
      spawnSkyLantern(world);
      state.lanternTimer = 0;
    }
  }

  camera.position.copy(curPos);
  camera.lookAt(curLook);

  // Subtle camera banking during spiral gives authentic cinema Steadicam glide
  if (state.phase === 'spiral') {
    camera.rotation.z += Math.sin(state.phaseT * 0.45) * 0.018;
  }

  updateSnowGlobeWorld(world, dt, t);
  fireworks.update(dt, t);

  skyMat.uniforms.uTime.value = t;
  skyMat.uniforms.uFlash.value = fireworks.skyFlash;
  skyMat.uniforms.uFlashColor.value.copy(fireworks.skyFlashColor);

  composer.render();
}

// Make sure tap on intro overlay video ALSO launches the whole movie smoothly!
if (introVideo) {
  introVideo.addEventListener('error', () => {
    introVideo.style.display = 'none';
  });
  // Attempt immediate muted autoplay (guaranteed on iOS Safari & Chrome)
  const p = introVideo.play();
  if (p && typeof p.catch === 'function') p.catch(() => {});
}

// Start rendering immediately & fade out loader smoothly
loaderFill.style.width = '100%';
requestAnimationFrame(() => {
  animate();
  setTimeout(() => loaderEl.classList.add('done'), 500);
});
