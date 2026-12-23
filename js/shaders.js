import * as THREE from 'three';

/**
 * Deep starry night sky dome with flowing emerald-gold-violet Aurora Borealis.
 * Becomes richer and wider when diving inside the snow globe.
 */
export function createSkyDomeMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uAuroraStrength: { value: 0.45 },
      uFlash: { value: 0.0 },
      uFlashColor: { value: new THREE.Color('#ffdca2') },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uAuroraStrength;
      uniform float uFlash;
      uniform vec3 uFlashColor;
      varying vec3 vWorldPos;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p *= 2.04;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y, -0.25, 1.0);

        // Rich velvety midnight-indigo sky gradient (tuned in linear space for ACES + sRGB!)
        vec3 zenith = vec3(0.0018, 0.0038, 0.018);
        vec3 midSky = vec3(0.0055, 0.012, 0.042);
        vec3 horizon = vec3(0.012, 0.025, 0.068);
        vec3 col = mix(horizon, midSky, smoothstep(-0.06, 0.30, h));
        col = mix(col, zenith, smoothstep(0.24, 0.88, h));

        // Subtle warm firelight horizon kiss
        float hBand = exp(-abs(h - 0.02) * 10.0);
        col += vec3(0.032, 0.018, 0.012) * hBand * 0.5;

        // Flowing emerald-sapphire-gold Aurora Borealis ribbons
        if (h > 0.02) {
          float az = atan(dir.z, dir.x);
          vec2 uv1 = vec2(az * 2.2 + uTime * 0.028, h * 3.8);
          vec2 uv2 = vec2(az * 3.5 - uTime * 0.02, h * 4.5 + 4.1);
          float w1 = fbm(uv1);
          float w2 = fbm(uv2);
          float ribbon = smoothstep(0.40, 0.80, w1 * 0.72 + w2 * 0.36);
          float curtain = smoothstep(0.06, 0.30, h) * (1.0 - smoothstep(0.45, 0.84, h));
          float verticalStreaks = 0.65 + 0.35 * sin(az * 28.0 + w2 * 8.0 + uTime * 0.6);

          vec3 aurCol1 = vec3(0.08, 0.78, 0.62);
          vec3 aurCol2 = vec3(0.38, 0.28, 0.92);
          vec3 aurCol3 = vec3(0.96, 0.68, 0.30);
          vec3 aurCol = mix(aurCol1, aurCol2, smoothstep(0.16, 0.55, h));
          aurCol = mix(aurCol, aurCol3, smoothstep(0.55, 0.95, w2) * 0.32);

          col += aurCol * ribbon * curtain * verticalStreaks * uAuroraStrength * 0.36;
        }

        // Luminous Fairytale Full Moon perched high in the winter sky
        vec3 moonDir = normalize(vec3(-0.38, 0.42, -0.82));
        float mDot = dot(dir, moonDir);
        float moonDisk = smoothstep(0.9986, 0.9991, mDot);
        float moonGlow = pow(max(mDot, 0.0), 36.0) * 0.34 + pow(max(mDot, 0.0), 6.0) * 0.06;
        col += vec3(1.0, 0.96, 0.86) * moonDisk * 1.45;
        col += vec3(0.55, 0.76, 1.0) * moonGlow;

        // Crisp multi-scale twinkling stars
        if (h > 0.0) {
          vec2 st = vec2(atan(dir.z, dir.x) * 48.0, asin(clamp(dir.y, -1.0, 1.0)) * 48.0);
          vec2 grid = floor(st);
          vec2 f = fract(st) - 0.5;
          float rnd = hash(grid);
          if (rnd > 0.942) {
            vec2 offset = vec2(hash(grid + 7.1), hash(grid + 13.7)) - 0.5;
            float d = length(f - offset * 0.55);
            float twinkle = 0.58 + 0.42 * sin(uTime * (1.8 + rnd * 3.0) + rnd * 62.8);
            float star = smoothstep(0.12, 0.015, d) * twinkle * smoothstep(0.02, 0.22, h);
            vec3 starCol = mix(vec3(0.82, 0.91, 1.0), vec3(1.0, 0.92, 0.76), hash(grid + 3.2));
            col += starCol * star * 1.35;
          }
        }

        // Crisp subtle sky ambient lift when fireworks burst (keeps night velvet rich!)
        col += uFlashColor * uFlash * 0.055 * smoothstep(-0.05, 0.65, h);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

/**
 * Thick crystal rim Fresnel glass shell — creates hyper-realistic thick blown-glass
 * rim refraction highlight, sapphire edge depth, and crisp studio reflection glints
 * while keeping the miniature cabin & trees crystal-clear inside!
 */
export function createGlassRimShader() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 1.0 },
      uInnerGlow: { value: new THREE.Color('#88c8ff') },
      uWarmRim: { value: new THREE.Color('#ffd38b') },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vNormalW = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uOpacity;
      uniform vec3 uInnerGlow;
      uniform vec3 uWarmRim;
      varying vec3 vNormalW;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;

      void main() {
        float ndotv = clamp(dot(normalize(vNormalW), normalize(vViewDir)), 0.0, 1.0);
        float fresnel = pow(1.0 - ndotv, 2.8);
        float thickRim = pow(1.0 - ndotv, 6.2);

        // Two-tone jewel-like crystal edge: cool sapphire + warm antique gold on opposite side
        float sideMix = smoothstep(-0.8, 0.8, vNormalW.x);
        vec3 rimCol = mix(uInnerGlow, uWarmRim, sideMix * 0.72);

        // Subtle curved studio softbox reflection arcs across the dome
        vec3 rDir = reflect(-normalize(vViewDir), normalize(vNormalW));
        float arc1 = smoothstep(0.92, 0.992, dot(normalize(rDir), normalize(vec3(-0.55, 0.65, 0.52))));
        float arc2 = smoothstep(0.96, 0.998, dot(normalize(rDir), normalize(vec3(0.68, 0.32, 0.65))));
        float strip = smoothstep(0.86, 0.97, 1.0 - abs(rDir.x + 0.58)) * smoothstep(-0.15, 0.75, rDir.y) * smoothstep(-0.1, 0.9, rDir.z);

        // Subtle lower thick-glass base meniscus glow (kept very light!)
        float baseMist = smoothstep(-0.55, -0.96, normalize(vLocalPos).y) * 0.12;

        // Faint rainbow chromatic edge dispersion (like real crystal glass!)
        vec3 chroma = vec3(
          pow(1.0 - ndotv, 4.8) * 0.35,
          pow(1.0 - ndotv, 5.4) * 0.22,
          pow(1.0 - ndotv, 3.8) * 0.48
        ) * 0.28;

        vec3 col = rimCol * (fresnel * 0.42 + thickRim * 0.85);
        col += vec3(0.92, 0.97, 1.0) * (arc1 * 0.72 + strip * 0.24);
        col += vec3(1.0, 0.88, 0.68) * arc2 * 0.52;
        col += vec3(0.75, 0.88, 1.0) * baseMist;
        col += chroma;

        float alpha = (fresnel * 0.24 + thickRim * 0.42 + arc1 * 0.38 + arc2 * 0.26 + strip * 0.12 + baseMist * 0.15) * uOpacity;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.68));
      }
    `,
  });
}

/**
 * Custom soft glowing point-particle shader for swirling snow, gold dust, and fireflies.
 */
export function createMagicParticleMaterial({ size = 16, opacity = 0.9 } = {}) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uBaseSize: { value: size },
      uOpacity: { value: opacity },
    },
    vertexShader: /* glsl */ `
      attribute float aSize;
      attribute float aPhase;
      attribute vec3 aColor;
      uniform float uTime;
      uniform float uPixelRatio;
      uniform float uBaseSize;
      varying vec3 vColor;
      varying float vTwinkle;

      void main() {
        vColor = aColor;
        vTwinkle = 0.55 + 0.45 * sin(uTime * 2.2 + aPhase * 6.2831);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        // Soft luminous particle size clamped cleanly so snow NEVER washes out the scene!
        gl_PointSize = uBaseSize * aSize * uPixelRatio * (9.5 / max(-mvPos.z, 1.5));
        gl_PointSize = clamp(gl_PointSize, 1.2, 11.0);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec3 vColor;
      varying float vTwinkle;

      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float d = length(c) * 2.0;
        if (d > 1.0) discard;
        float core = exp(-d * d * 5.2);
        float halo = pow(1.0 - d, 2.2) * 0.45;
        float a = (core + halo) * vTwinkle * uOpacity;
        gl_FragColor = vec4(vColor * (1.0 + core * 0.4), a);
      }
    `,
  });
}

/**
 * Glowing warm halo disc shader for fairy lights, porch lantern, and window bloom spill.
 */
export function createWarmHaloShader(colorHex = '#ffbe66', intensity = 0.7) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uIntensity: { value: intensity },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uIntensity;
      varying vec2 vUv;
      void main() {
        float d = length(vUv - 0.5) * 2.0;
        float falloff = pow(max(1.0 - d, 0.0), 2.8);
        gl_FragColor = vec4(uColor * uIntensity * falloff, falloff * uIntensity);
      }
    `,
  });
}
