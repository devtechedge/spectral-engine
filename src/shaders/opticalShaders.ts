import * as THREE from 'three';

/**
 * Soft additive volumetric light shaft material for the ceiling daylight beam
 * entering the central Spectral Engine apparatus.
 */
export function createLightShaftMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(0xfff4dc) },
      uOpacity: { value: 0.125 },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vec3 viewDir = normalize(vViewPos);
        float edge = pow(abs(dot(vNormal, viewDir)), 1.65);
        float vertFade = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.08, vUv.y);
        float shimmer = 0.92 + 0.08 * sin(vUv.y * 18.0 - uTime * 0.65);
        float alpha = edge * vertFade * uOpacity * shimmer;
        gl_FragColor = vec4(uColor * (0.9 + 0.2 * vUv.y), alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

/**
 * Subtle prismatic caustic ring projection shader beneath the monumental prism.
 */
export function createCausticProjectionMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.36 },
      uPrismAngle: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uIntensity;
      uniform float uPrismAngle;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        float a = atan(p.y, p.x) + uPrismAngle;
        float ring1 = exp(-pow((r - 0.36) * 14.0, 2.0));
        float ring2 = exp(-pow((r - 0.62) * 11.0, 2.0));
        float petal = 0.5 + 0.5 * cos(a * 3.0 + sin(uTime * 0.35 + r * 4.0) * 0.25);
        float radialMask = smoothstep(1.0, 0.2, r);
        vec3 warm = vec3(1.0, 0.86, 0.55);
        vec3 spec = 0.5 + 0.5 * cos(vec3(0.0, 2.094, 4.188) + r * 5.2 + a * 0.6);
        vec3 col = mix(warm, spec, 0.55) * (ring1 * 0.75 + ring2 * 0.45 * petal) * radialMask;
        float alpha = (ring1 * 0.5 + ring2 * 0.3 * petal) * radialMask * uIntensity;
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
}

/**
 * Radial additive spot/band shader for real-time light projections on screens.
 */
export function createScreenGlowCanvasTexture(): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  texture: THREE.CanvasTexture;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return { canvas, ctx, texture };
}
