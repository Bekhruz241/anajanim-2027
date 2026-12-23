import * as THREE from 'three';
import { POND_CENTER, GROUND_Y } from './world.js';

/**
 * Hyper-realistic GPU-friendly 3D Fireworks Physics Engine.
 * Features:
 *  - Rising rocket shells with golden flickering spark trails
 *  - 6 authentic burst patterns: Chrysanthemum, Golden Willow, Double Ring,
 *    Peony, Heart (for Mom!), and Champagne Strobe Crackle
 *  - Real dynamic pooled PointLights illuminating the snow, trees & cottage roof
 *  - True mirror-image particle reflections projected inside the frozen pond basin!
 *  - Billowing firework smoke clouds subtly tinted by nearby burst colors
 */
export class FireworksEngine {
  constructor(scene, { glowSprite, smokeSprite, audio, isMobile = false } = {}) {
    this.scene = scene;
    this.glowSprite = glowSprite;
    this.smokeSprite = smokeSprite;
    this.audio = audio;
    this.isMobile = isMobile;
    this.active = false;
    this.skyFlash = 0;
    this.skyFlashColor = new THREE.Color('#ffd99e');

    this.maxParticles = isMobile ? 2600 : 4800;
    this.rockets = [];
    this.smokePuffs = [];
    this.autoTimer = 0.25;
    this.salvoQueue = [];

    // Particle pool typed arrays
    this.positions = new Float32Array(this.maxParticles * 3);
    this.colors = new Float32Array(this.maxParticles * 3);
    this.sizes = new Float32Array(this.maxParticles);
    this.alphas = new Float32Array(this.maxParticles);

    // Parallel physics state
    this.vel = new Float32Array(this.maxParticles * 3);
    this.age = new Float32Array(this.maxParticles);
    this.life = new Float32Array(this.maxParticles);
    this.drag = new Float32Array(this.maxParticles);
    this.gravity = new Float32Array(this.maxParticles);
    this.strobe = new Uint8Array(this.maxParticles);
    this.cursor = 0;

    // Reflection pool (mirrors upper bursts inside the frozen pond!)
    this.maxRefl = isMobile ? 560 : 980;
    this.rPos = new Float32Array(this.maxRefl * 3);
    this.rCol = new Float32Array(this.maxRefl * 3);
    this.rSize = new Float32Array(this.maxRefl);
    this.rAlpha = new Float32Array(this.maxRefl);
    this.rVel = new Float32Array(this.maxRefl * 3);
    this.rAge = new Float32Array(this.maxRefl);
    this.rLife = new Float32Array(this.maxRefl);
    this.rCursor = 0;

    this._buildPointSystem();
    this._buildLightPool();
    this._buildSmokePool();

    // Rich celebratory New Year palette
    this.palettes = [
      ['#ffe59c', '#ffb64d', '#fff8df'], // Imperial Gold
      ['#ff6d8e', '#ffd4a3', '#ff3b6b'], // Rose Gold & Crimson
      ['#72caff', '#d8f0ff', '#a282ff'], // Sapphire & Aurora
      ['#6ff5c8', '#fff0a8', '#2fd4aa'], // Emerald Champagne
      ['#c98cff', '#ff8fd2', '#fff3c4'], // Royal Amethyst
      ['#ff9b52', '#ffe99e', '#ffffff'], // Warm Amber Spark
    ];
  }

  _buildPointSystem() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(this.colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(this.sizes, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(this.alphas, 1));

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      },
      vertexShader: /* glsl */ `
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aAlpha;
        uniform float uPixelRatio;
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          vColor = aColor;
          vAlpha = aAlpha;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * uPixelRatio * (46.0 / max(-mv.z, 1.2));
          gl_PointSize = clamp(gl_PointSize, 0.0, 42.0);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          if (vAlpha <= 0.005) discard;
          vec2 c = gl_PointCoord - 0.5;
          float d = length(c) * 2.0;
          if (d > 1.0) discard;
          float core = exp(-d * d * 6.8);
          float halo = pow(1.0 - d, 2.0) * 0.72;
          float a = (core + halo) * vAlpha;
          // HDR emissive boost triggers breathtaking selective UnrealBloom halos on every burst!
          gl_FragColor = vec4(vColor * (2.6 + core * 2.4), a);
        }
      `,
    });

    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
    this.scene.add(this.points);

    // Mirror reflection points masked strictly to the frozen pond surface!
    const rGeo = new THREE.BufferGeometry();
    rGeo.setAttribute('position', new THREE.BufferAttribute(this.rPos, 3));
    rGeo.setAttribute('aColor', new THREE.BufferAttribute(this.rCol, 3));
    rGeo.setAttribute('aSize', new THREE.BufferAttribute(this.rSize, 1));
    rGeo.setAttribute('aAlpha', new THREE.BufferAttribute(this.rAlpha, 1));

    const rMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      },
      vertexShader: /* glsl */ `
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aAlpha;
        uniform float uPixelRatio;
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          vColor = aColor;
          vAlpha = aAlpha;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * uPixelRatio * (30.0 / max(-mv.z, 1.2));
          gl_PointSize = clamp(gl_PointSize, 0.0, 26.0);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          if (vAlpha <= 0.005) discard;
          vec2 c = gl_PointCoord - 0.5;
          float d = length(c) * 2.0;
          if (d > 1.0) discard;
          float glow = pow(1.0 - d, 2.0);
          gl_FragColor = vec4(vColor * 1.15, glow * vAlpha * 0.65);
        }
      `,
    });

    this.reflPoints = new THREE.Points(rGeo, rMat);
    this.reflPoints.frustumCulled = false;
    this.scene.add(this.reflPoints);
  }

  _buildLightPool() {
    this.lights = [];
    for (let i = 0; i < 4; i++) {
      const l = new THREE.PointLight('#ffd68a', 0, 18, 1.35);
      l.position.set(0, 6, -4);
      this.scene.add(l);
      this.lights.push({ light: l, life: 0, maxLife: 1, peak: 0 });
    }
  }

  _buildSmokePool() {
    for (let i = 0; i < 16; i++) {
      const m = new THREE.SpriteMaterial({
        map: this.smokeSprite,
        transparent: true,
        opacity: 0,
        color: '#a9b7d6',
        depthWrite: false,
      });
      const sp = new THREE.Sprite(m);
      sp.visible = false;
      this.scene.add(sp);
      this.smokePuffs.push({ sprite: sp, age: 10, life: 1, velY: 0.2 });
    }
  }

  setActive(flag) {
    this.active = flag;
    if (flag) {
      this.launchGrandSalvo(4);
    }
  }

  /**
   * Queues a choreographed rapid-fire GRAND FINALE salvo above the glowing golden star!
   */
  launchGrandSalvo(count = 9) {
    for (let i = 0; i < count; i++) {
      this.salvoQueue.push({
        delay: i * 0.22 + Math.random() * 0.1,
        x: (i - (count - 1) / 2) * 1.65 + (Math.random() - 0.5) * 0.7,
        y: 4.4 + Math.random() * 3.0,
        z: -5.8 - Math.random() * 3.2,
        pattern: i === Math.floor(count / 2) ? 'heart' : (i % 3 === 0 ? 'willow' : undefined),
      });
    }
  }

  /**
   * Launches a single firework rocket toward a 3D target point (used by auto show & sky taps!).
   */
  launchRocket(targetX, targetY, targetZ, pattern = null) {
    const startX = targetX * 0.45 + (Math.random() - 0.5) * 2.2;
    const startY = 0.8;
    const startZ = targetZ - 0.5;
    const flightTime = 0.62 + Math.random() * 0.3;

    const palette = this.palettes[Math.floor(Math.random() * this.palettes.length)];
    const patterns = ['chrysanthemum', 'willow', 'doubleRing', 'peony', 'strobe', 'heart'];
    const chosen = pattern || patterns[Math.floor(Math.random() * patterns.length)];

    this.rockets.push({
      x: startX,
      y: startY,
      z: startZ,
      vx: (targetX - startX) / flightTime,
      vy: (targetY - startY) / flightTime + 0.5 * 2.6 * flightTime,
      vz: (targetZ - startZ) / flightTime,
      t: 0,
      flightTime,
      palette,
      pattern: chosen,
      trailTimer: 0,
    });

    if (this.audio) {
      const pan = Math.max(-0.8, Math.min(0.8, targetX / 6));
      this.audio.playLaunch(pan);
    }
  }

  _emitParticle(x, y, z, vx, vy, vz, color, size, life, drag = 0.96, grav = 1.65, strobe = 0) {
    const idx = this.cursor;
    this.cursor = (this.cursor + 1) % this.maxParticles;

    this.positions[idx * 3] = x;
    this.positions[idx * 3 + 1] = y;
    this.positions[idx * 3 + 2] = z;
    this.vel[idx * 3] = vx;
    this.vel[idx * 3 + 1] = vy;
    this.vel[idx * 3 + 2] = vz;

    this.colors[idx * 3] = color.r;
    this.colors[idx * 3 + 1] = color.g;
    this.colors[idx * 3 + 2] = color.b;

    this.sizes[idx] = size;
    this.alphas[idx] = 1.0;
    this.age[idx] = 0;
    this.life[idx] = life;
    this.drag[idx] = drag;
    this.gravity[idx] = grav;
    this.strobe[idx] = strobe;
  }

  _emitPondReflection(worldX, worldY, color, size, life) {
    // Project horizontal sky burst neatly across the frozen pond ellipse
    const rx = POND_CENTER.x + Math.max(-0.82, Math.min(0.82, worldX * 0.145));
    const rz = POND_CENTER.z + Math.max(-0.46, Math.min(0.46, (3.2 - worldY) * 0.08 + (Math.random() - 0.5) * 0.25));
    // Soft check to keep reflection inside the oval pond
    const ex = (rx - POND_CENTER.x) / 0.92;
    const ez = (rz - POND_CENTER.z) / 0.56;
    if (ex * ex + ez * ez > 1.0) return;

    const i = this.rCursor;
    this.rCursor = (this.rCursor + 1) % this.maxRefl;
    this.rPos[i * 3] = rx;
    this.rPos[i * 3 + 1] = GROUND_Y + 0.01;
    this.rPos[i * 3 + 2] = rz;
    this.rVel[i * 3] = (Math.random() - 0.5) * 0.08;
    this.rVel[i * 3 + 1] = 0;
    this.rVel[i * 3 + 2] = (Math.random() - 0.5) * 0.06;
    this.rCol[i * 3] = color.r;
    this.rCol[i * 3 + 1] = color.g;
    this.rCol[i * 3 + 2] = color.b;
    this.rSize[i] = size * 1.45;
    this.rAlpha[i] = 0.85;
    this.rAge[i] = 0;
    this.rLife[i] = life * 0.85;
  }

  _triggerBurst(x, y, z, palette, pattern) {
    const c1 = new THREE.Color(palette[0]);
    const c2 = new THREE.Color(palette[1]);
    const c3 = new THREE.Color(palette[2]);

    // Trigger dynamic illuminating PointLight on snow, trees, cottage, and pond!
    const slot = this.lights.find((s) => s.life <= 0) || this.lights[0];
    slot.light.color.copy(c1);
    slot.light.position.set(x * 0.45, Math.min(5.8, y * 0.85), Math.max(-4.5, z * 0.5));
    slot.peak = 18.0;
    slot.maxLife = 1.25;
    slot.life = 1.25;

    // Vivid sky atmospheric glow flash
    this.skyFlash = Math.min(1.0, this.skyFlash + 0.75);
    this.skyFlashColor.copy(c1);

    // Subtle lit smoke cloud
    const sm = this.smokePuffs.find((p) => p.age >= p.life);
    if (sm) {
      sm.sprite.visible = true;
      sm.sprite.position.set(x, y, z - 0.3);
      sm.sprite.scale.set(1.6, 1.6, 1);
      sm.sprite.material.color.copy(c1).lerp(new THREE.Color('#9fb0d4'), 0.65);
      sm.age = 0;
      sm.life = 3.2;
      sm.velY = 0.25;
    }

    const baseCount = this.isMobile ? 128 : 210;

    if (pattern === 'heart') {
      // Romantic 3D golden-rose heart burst for Mom!
      const hCount = this.isMobile ? 84 : 136;
      const heartCol = new THREE.Color('#ff6b98');
      const heartRim = new THREE.Color('#ffe2a8');
      for (let i = 0; i < hCount; i++) {
        const t = (i / hCount) * Math.PI * 2;
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
        const speed = 0.24 + (Math.random() - 0.5) * 0.03;
        const col = i % 3 === 0 ? heartRim : heartCol;
        this._emitParticle(x, y, z, hx * speed, hy * speed, (Math.random() - 0.5) * 0.45, col, 2.35, 2.1 + Math.random() * 0.5, 0.94, 0.65, 1);
        if (i % 4 === 0) this._emitPondReflection(x + hx * 0.1, y + hy * 0.1, col, 1.7, 1.6);
      }
    } else if (pattern === 'willow') {
      // Fairytale golden weeping willow trails
      const gold1 = new THREE.Color('#ffe7a8');
      const gold2 = new THREE.Color('#ffb952');
      for (let i = 0; i < baseCount; i++) {
        const dir = randomSphereDir();
        const spd = 2.8 + Math.random() * 2.2;
        const col = Math.random() > 0.35 ? gold1 : gold2;
        this._emitParticle(x, y, z, dir.x * spd, dir.y * spd + 0.8, dir.z * spd, col, 1.75, 2.4 + Math.random() * 0.9, 0.935, 2.25, 0);
        if (i % 5 === 0) this._emitPondReflection(x + dir.x * 1.4, y + dir.y * 1.4, col, 1.65, 1.9);
      }
    } else if (pattern === 'doubleRing') {
      const tilt = (Math.random() - 0.5) * 0.9;
      const ringN = this.isMobile ? 64 : 104;
      for (let i = 0; i < ringN; i++) {
        const a = (i / ringN) * Math.PI * 2;
        const vx = Math.cos(a) * 4.4;
        const vy = Math.sin(a) * 4.4 * Math.cos(tilt);
        const vz = Math.sin(a) * 4.4 * Math.sin(tilt);
        this._emitParticle(x, y, z, vx, vy, vz, c1, 2.25, 1.75 + Math.random() * 0.35, 0.955, 1.25, 0);
        if (i % 3 === 0) this._emitPondReflection(x + vx * 0.35, y + vy * 0.35, c1, 1.6, 1.4);
      }
      // Inner glittering diamond core
      for (let i = 0; i < 42; i++) {
        const dir = randomSphereDir();
        const spd = 1.6 + Math.random() * 1.0;
        this._emitParticle(x, y, z, dir.x * spd, dir.y * spd, dir.z * spd, c3, 1.85, 1.45 + Math.random() * 0.35, 0.94, 1.1, 1);
      }
    } else if (pattern === 'strobe') {
      for (let i = 0; i < baseCount; i++) {
        const dir = randomSphereDir();
        const spd = 1.8 + Math.random() * 3.2;
        const col = i % 3 === 0 ? c3 : c2;
        this._emitParticle(x, y, z, dir.x * spd, dir.y * spd, dir.z * spd, col, 2.15, 2.2 + Math.random() * 0.7, 0.945, 1.3, 1);
        if (i % 5 === 0) this._emitPondReflection(x + dir.x * 1.2, y + dir.y * 1.2, col, 1.7, 1.7);
      }
    } else {
      // Chrysanthemum / Peony full sphere burst
      for (let i = 0; i < baseCount; i++) {
        const dir = randomSphereDir();
        const shellLayer = pattern === 'peony' ? (0.4 + Math.random() * 0.65) : (0.85 + Math.random() * 0.25);
        const spd = (3.4 + Math.random() * 1.4) * shellLayer;
        const col = Math.random() < 0.52 ? c1 : (Math.random() < 0.5 ? c2 : c3);
        this._emitParticle(x, y, z, dir.x * spd, dir.y * spd, dir.z * spd, col, 2.05, 1.65 + Math.random() * 0.6, 0.955, 1.55, Math.random() < 0.22 ? 1 : 0);
        if (i % 5 === 0) this._emitPondReflection(x + dir.x * 1.4, y + dir.y * 1.4, col, 1.8, 1.45);
      }
    }

    // Play resonant stereo-panned firework boom
    if (this.audio) {
      const pan = Math.max(-0.85, Math.min(0.85, x / 6));
      this.audio.playBurst(pattern === 'heart' ? 1.0 : 0.75 + Math.random() * 0.3, pan);
    }
  }

  update(dt, elapsed) {
    // Process queued salvo launches
    for (let i = this.salvoQueue.length - 1; i >= 0; i--) {
      this.salvoQueue[i].delay -= dt;
      if (this.salvoQueue[i].delay <= 0) {
        const q = this.salvoQueue.splice(i, 1)[0];
        this.launchRocket(q.x, q.y, q.z, q.pattern);
      }
    }

    // Autonomous dazzling multi-layered finale show across the wide sky!
    if (this.active) {
      this.autoTimer -= dt;
      if (this.autoTimer <= 0) {
        const pair = Math.random() < 0.45 ? 2 : 1;
        for (let k = 0; k < pair; k++) {
          const x = (Math.random() - 0.5) * 12.8;
          const y = 4.2 + Math.random() * 3.4;
          const z = -5.4 - Math.random() * 4.4;
          this.launchRocket(x, y, z);
        }
        this.autoTimer = 0.52 + Math.random() * 0.65;
      }
    }

    // Update rising rockets
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.t += dt;
      r.x += r.vx * dt;
      r.vy -= 2.6 * dt;
      r.y += r.vy * dt;
      r.z += r.vz * dt;

      // Flickering golden rocket tail sparks
      r.trailTimer -= dt;
      if (r.trailTimer <= 0) {
        const gold = new THREE.Color('#ffda8f');
        this._emitParticle(
          r.x + (Math.random() - 0.5) * 0.05,
          r.y,
          r.z,
          (Math.random() - 0.5) * 0.25,
          -0.6 - Math.random() * 0.4,
          (Math.random() - 0.5) * 0.25,
          gold,
          1.25,
          0.38,
          0.92,
          0.8,
          0
        );
        this._emitPondReflection(r.x, r.y, gold, 0.9, 0.28);
        r.trailTimer = 0.018;
      }

      if (r.t >= r.flightTime) {
        this._triggerBurst(r.x, r.y, r.z, r.palette, r.pattern);
        this.rockets.splice(i, 1);
      }
    }

    // Integrate burst particles
    const pos = this.positions;
    const vel = this.vel;
    const dragArr = this.drag;
    const gravArr = this.gravity;
    const ageArr = this.age;
    const lifeArr = this.life;
    const alphaArr = this.alphas;
    const strobeArr = this.strobe;

    for (let i = 0; i < this.maxParticles; i++) {
      if (ageArr[i] >= lifeArr[i]) {
        alphaArr[i] = 0;
        continue;
      }
      ageArr[i] += dt;
      const t = ageArr[i] / lifeArr[i];
      if (t >= 1) {
        alphaArr[i] = 0;
        continue;
      }

      const d = Math.pow(dragArr[i], dt * 60);
      const ix = i * 3;
      vel[ix] *= d;
      vel[ix + 1] = vel[ix + 1] * d - gravArr[i] * dt;
      vel[ix + 2] *= d;

      pos[ix] += vel[ix] * dt;
      pos[ix + 1] += vel[ix + 1] * dt;
      pos[ix + 2] += vel[ix + 2] * dt;

      let a = Math.pow(1 - t, 1.45);
      if (strobeArr[i]) {
        a *= 0.45 + 0.55 * Math.sin(elapsed * 26.0 + i * 3.7);
      }
      alphaArr[i] = a;
    }

    this.points.geometry.attributes.position.needsUpdate = true;
    this.points.geometry.attributes.aColor.needsUpdate = true;
    this.points.geometry.attributes.aSize.needsUpdate = true;
    this.points.geometry.attributes.aAlpha.needsUpdate = true;

    // Update pond reflections
    for (let i = 0; i < this.maxRefl; i++) {
      if (this.rAge[i] >= this.rLife[i]) {
        this.rAlpha[i] = 0;
        continue;
      }
      this.rAge[i] += dt;
      const t = this.rAge[i] / this.rLife[i];
      if (t >= 1) {
        this.rAlpha[i] = 0;
        continue;
      }
      this.rPos[i * 3] += this.rVel[i * 3] * dt;
      this.rPos[i * 3 + 2] += this.rVel[i * 3 + 2] * dt;
      this.rAlpha[i] = Math.pow(1 - t, 1.6) * (0.65 + 0.35 * Math.sin(elapsed * 12 + i));
    }
    this.reflPoints.geometry.attributes.position.needsUpdate = true;
    this.reflPoints.geometry.attributes.aColor.needsUpdate = true;
    this.reflPoints.geometry.attributes.aSize.needsUpdate = true;
    this.reflPoints.geometry.attributes.aAlpha.needsUpdate = true;

    // Fade pooled dynamic burst lights illuminating snow & pond
    this.lights.forEach((s) => {
      if (s.life > 0) {
        s.life -= dt;
        const t = Math.max(0, s.life / s.maxLife);
        s.light.intensity = s.peak * Math.pow(t, 1.8);
      } else {
        s.light.intensity = 0;
      }
    });

    // Decay smoke puffs
    this.smokePuffs.forEach((sm) => {
      if (sm.age < sm.life) {
        sm.age += dt;
        const t = sm.age / sm.life;
        if (t >= 1) {
          sm.sprite.visible = false;
          return;
        }
        sm.sprite.position.y += sm.velY * dt;
        const scale = 1.6 + t * 2.8;
        sm.sprite.scale.set(scale, scale, 1);
        sm.sprite.material.opacity = Math.sin(t * Math.PI) * 0.22;
      }
    });

    // Decay subtle sky dome illumination flash
    this.skyFlash *= Math.pow(0.22, dt);
  }
}

function randomSphereDir() {
  const u = Math.random();
  const v = Math.random();
  const theta = 2 * Math.PI * u;
  const phi = Math.acos(2 * v - 1);
  return new THREE.Vector3(
    Math.sin(phi) * Math.cos(theta),
    Math.cos(phi),
    Math.sin(phi) * Math.sin(theta)
  );
}
