'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createProceduralTextures } from '../scene/textures';
import { createMaterialLibrary } from '../scene/materials';
import { buildArtDecoGallery } from '../scene/gallery';
import { buildOpticalInstruments } from '../scene/instruments';
import { createRayRenderer } from '../scene/rayRenderer';
import { buildWaveStation } from '../scene/departments/waveStation';
import { buildPolarizationStation } from '../scene/departments/polarizationStation';
import { buildPhotonicsStation } from '../scene/departments/photonicsStation';
import { buildImagingStation } from '../scene/departments/imagingStation';
import { useLabStore } from '../state/useLabStore';
import { getCameraPreset } from '../cameras/presets';
import { getDepartment } from '../labs/registry';
import { OPTICAL_GLASS_PRESETS, type OpticalComponentId } from '../optics/types';
import { WebGLFallback } from './WebGLFallback';

interface LabelItem {
  id: OpticalComponentId;
  text: string;
  x: number;
  y: number;
  visible: boolean;
}

const INSTRUMENT_LABELS: Record<OpticalComponentId, string> = {
  source: 'Collimator Source',
  prism: 'Dispersion Prism',
  lens: 'Optical Lens',
  mirrorA: 'Plane Mirror A',
  mirrorB: 'Plane Mirror B',
  concaveMirror: 'Concave Mirror',
  screenA: 'Screen I · Spectrum',
  screenB: 'Screen II · Focus',
  screenC: 'Screen III · Target',
};

const _projVec = new THREE.Vector3();

function detectSoftwareGl(): { available: boolean; isSoftwareGl: boolean } {
  if (typeof document === 'undefined') return { available: false, isSoftwareGl: true };
  const probe = document.createElement('canvas');
  const gl = probe.getContext('webgl2');
  if (!gl) return { available: false, isSoftwareGl: true };
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param) || '');
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  return { available: true, isSoftwareGl };
}

export function SpectralViewport() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [labels, setLabels] = useState<LabelItem[]>([]);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const reportWebglError = (msg: string) => {
      queueMicrotask(() => {
        setWebglError(msg);
        useLabStore.getState().setSceneReady(true);
      });
    };

    const probe = detectSoftwareGl();
    if (!probe.available) {
      reportWebglError('WebGL2 is disabled or unsupported in this browser.');
      return;
    }

    const isSoftwareGl = probe.isSoftwareGl;
    const isNarrow = window.innerWidth < 768;
    const prefersReducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      reportWebglError('Unable to create WebGL2 rendering context.');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, isNarrow ? 1.5 : 2)
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.setAttribute('data-testid', 'spectral-canvas');
    renderer.domElement.setAttribute('aria-label', 'Interactive 3D Spectral Engine Optical Laboratory');
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('WebGL graphics context was lost. Click retry to restore the laboratory.');
    };
    const onContextRestored = () => {
      setWebglError(null);
      requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // Scene & Fog matched to midnight Prussian blue gallery shadow tone
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a1320);
    scene.fog = new THREE.FogExp2(0x0a1320, 0.022);

    // Mandatory Studio Environment Reflections (RoomEnvironment) on EVERY device
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.72;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Camera & Bounded OrbitControls
    const initialPreset = getCameraPreset(useLabStore.getState().activeCamera);
    const camera = new THREE.PerspectiveCamera(
      initialPreset.fov,
      (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight),
      0.1,
      60
    );
    camera.position.set(...initialPreset.position);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...initialPreset.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.0;
    controls.maxDistance = 6.55;
    controls.minPolarAngle = 0.14;
    controls.maxPolarAngle = Math.PI / 2 - 0.05;
    controls.enablePan = true;
    controls.update();

    // Warm/Cool Architectural 3-Point Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0x7ca2cf, 0x201811, 0.78);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.35);
    keyLight.position.set(1.6, 7.6, 2.4);
    keyLight.target.position.set(0, 1.4, 0);
    scene.add(keyLight, keyLight.target);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(isNarrow ? 1024 : 2048, isNarrow ? 1024 : 2048);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 16;
      keyLight.shadow.camera.left = -6.5;
      keyLight.shadow.camera.right = 6.5;
      keyLight.shadow.camera.top = 5.5;
      keyLight.shadow.camera.bottom = -5.5;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.025;
    }

    const rimLight = new THREE.DirectionalLight(0x88b4e8, 0.92);
    rimLight.position.set(-5.5, 4.4, -4.8);
    scene.add(rimLight);

    const gallerySpotL = new THREE.PointLight(0xffdfb0, 5.2, 12, 1.5);
    gallerySpotL.position.set(-5.4, 4.2, -5.0);
    const gallerySpotR = new THREE.PointLight(0xffdfb0, 5.2, 12, 1.5);
    gallerySpotR.position.set(5.4, 4.2, -5.0);
    const coreAccent = new THREE.PointLight(0xffe9c2, 4.4, 7.5, 1.8);
    coreAccent.position.set(0, 3.3, 0.6);
    scene.add(gallerySpotL, gallerySpotR, coreAccent);

    // Studio RectAreaLight softboxes on real GPUs for elongated brushed-brass highlights
    let areaLights: THREE.RectAreaLight[] = [];
    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const skyArea = new THREE.RectAreaLight(0xfff4df, 2.2, 5.5, 3.2);
      skyArea.position.set(0, 7.6, 0.15);
      skyArea.lookAt(0, 1.5, 0.15);
      scene.add(skyArea);
      areaLights = [skyArea];
    }

    // Build Procedural Textures, Materials, Gallery, Instruments & Ray Renderer
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const textures = createProceduralTextures(maxAniso);
    const mats = createMaterialLibrary(textures, isSoftwareGl);
    const gallery = buildArtDecoGallery(mats, textures);
    const instruments = buildOpticalInstruments(mats);
    const rayRenderer = createRayRenderer();
    const waveStation = buildWaveStation(mats);
    const polStation = buildPolarizationStation(mats);
    const photonicsStation = buildPhotonicsStation(mats);
    const imagingStation = buildImagingStation(mats);

    scene.add(
      gallery.group,
      instruments.group,
      rayRenderer.group,
      waveStation.group,
      polStation.group,
      photonicsStation.group,
      imagingStation.group
    );

    // Selective Restrained Bloom Composer on real GPUs only
    let composer: EffectComposer | null = null;
    if (!isSoftwareGl && !isNarrow) {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(container.clientWidth || 1440, container.clientHeight || 900),
        0.24,
        0.35,
        0.92
      );
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
    }

    // Pre-warm shaders on real GPUs only
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Camera transition target state
    const desiredCamPos = new THREE.Vector3(...initialPreset.position);
    const desiredTarget = new THREE.Vector3(...initialPreset.target);
    let desiredFov = initialPreset.fov;
    let transitioningCam = false;
    let lastCamNonce = useLabStore.getState().cameraRequestNonce;
    let lastDeptNonce = useLabStore.getState().departmentRequestNonce;
    let lastQuality = useLabStore.getState().qualityProfile;

    const cancelCamTransition = () => {
      transitioningCam = false;
    };
    controls.addEventListener('start', cancelCamTransition);

    // Sync scene helper from Zustand store
    const syncSceneFromStore = () => {
      const state = useLabStore.getState();
      const dept = state.department;

      // Apply quality profile dynamically to pixelRatio
      if (state.qualityProfile !== lastQuality) {
        lastQuality = state.qualityProfile;
        if (!isSoftwareGl) {
          const cap = state.qualityProfile === 'high' ? 2 : state.qualityProfile === 'balanced' ? 1.5 : 1;
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cap));
          renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
          if (composer) composer.setSize(container.clientWidth || 1440, container.clientHeight || 900);
        }
      }

      // Toggle department visibility cleanly
      const isGeo = dept === 'geometric';
      instruments.group.visible = isGeo;
      rayRenderer.group.visible = isGeo;
      waveStation.group.visible = dept === 'wave';
      polStation.group.visible = dept === 'polarization';
      photonicsStation.group.visible = dept === 'photonics';
      imagingStation.group.visible = dept === 'imaging';

      if (isGeo) {
        const glass = OPTICAL_GLASS_PRESETS[state.config.glassId];
        mats.prismGlass.ior = glass.A + glass.B / (0.58 * 0.58);
        mats.prismGlass.color.set(glass.tintHex);

        // Update filament brightness & caustic strength dynamically
        mats.filamentGlow.emissiveIntensity = 1.2 + state.config.sourceIntensity * 1.1;
        const isExpBC =
          state.config.mode === 'experiments' && state.config.activeExperiment !== 'A';
        gallery.suspensionRig.visible = !isExpBC;
        gallery.causticMat.uniforms.uIntensity.value =
          isExpBC ? 0.06 : 0.34 * state.config.sourceIntensity;
        gallery.causticMat.uniforms.uPrismAngle.value =
          (state.config.prismYawDeg * Math.PI) / 180;

        const apPassed: [boolean, boolean] = [
          state.simulation.apertures[0]?.passed ?? false,
          state.simulation.apertures[1]?.passed ?? false,
        ];
        instruments.sync(state.config, state.selectedId, state.simulation.screenHits, apPassed);
        rayRenderer.update(state.simulation.segments, state.showRays);
      } else {
        gallery.suspensionRig.visible = false;
        gallery.causticMat.uniforms.uIntensity.value = 0.04;
        if (dept === 'wave') {
          waveStation.sync(state.waveParams, state.waveResult, elapsed);
        } else if (dept === 'polarization') {
          polStation.sync(state.polParams, state.polResult, elapsed);
        } else if (dept === 'photonics') {
          photonicsStation.sync(
            {
              station: state.photonicsStation,
              fiberParams: state.fiberParams,
              fiberResult: state.fiberResult,
              michelsonParams: state.michelsonParams,
              michelsonResult: state.michelsonResult,
              machParams: state.machParams,
              machResult: state.machResult,
              resonatorParams: state.resonatorParams,
              resonatorResult: state.resonatorResult,
            },
            elapsed
          );
        } else if (dept === 'imaging') {
          imagingStation.sync({
            station: state.imagingStation,
            telescopeParams: state.telescopeParams,
            telescopeResult: state.telescopeResult,
            microscopeParams: state.microscopeParams,
            microscopeResult: state.microscopeResult,
            spectrometerSource: state.spectrometerSource,
            spectrometerChannels: state.spectrometerResult.channels,
            spectrometerPeaks: state.spectrometerResult.peaks,
          });
        }
      }

      // Handle department camera transition trigger
      if (state.departmentRequestNonce !== lastDeptNonce) {
        lastDeptNonce = state.departmentRequestNonce;
        const dDef = getDepartment(state.department);
        desiredCamPos.set(...dDef.camera.position);
        desiredTarget.set(...dDef.camera.target);
        desiredFov = dDef.camera.fov;
        if (isSoftwareGl || prefersReducedMotion) {
          camera.position.copy(desiredCamPos);
          controls.target.copy(desiredTarget);
          camera.fov = desiredFov;
          camera.updateProjectionMatrix();
          controls.update();
          transitioningCam = false;
        } else {
          transitioningCam = true;
        }
      } else if (state.cameraRequestNonce !== lastCamNonce) {
        lastCamNonce = state.cameraRequestNonce;
        const p = getCameraPreset(state.activeCamera);
        desiredCamPos.set(...p.position);
        desiredTarget.set(...p.target);
        desiredFov = p.fov;
        if (isSoftwareGl || prefersReducedMotion) {
          camera.position.copy(desiredCamPos);
          controls.target.copy(desiredTarget);
          camera.fov = desiredFov;
          camera.updateProjectionMatrix();
          controls.update();
          transitioningCam = false;
        } else {
          transitioningCam = true;
        }
      }
    };

    const projectLabels = () => {
      const state = useLabStore.getState();
      if (!state.showLabels || state.department !== 'geometric') {
        setLabels((prev) => (prev.length === 0 ? prev : []));
        return;
      }
      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || window.innerHeight;
      const isExpB = state.config.mode === 'experiments' && state.config.activeExperiment === 'B';
      const isExpC = state.config.mode === 'experiments' && state.config.activeExperiment === 'C';

      const targets: { id: OpticalComponentId; pos: THREE.Vector3 }[] = [
        { id: 'source', pos: new THREE.Vector3(state.config.sourcePos.x, 2.38, state.config.sourcePos.z) },
      ];
      if (!isExpB && !isExpC) {
        targets.push(
          { id: 'prism', pos: new THREE.Vector3(state.config.prismPos.x, 2.86, state.config.prismPos.z) },
          { id: 'screenA', pos: new THREE.Vector3(state.config.screenAPos.x, 2.75, state.config.screenAPos.z) }
        );
      }
      if (isExpB || state.config.mode === 'free') {
        targets.push(
          { id: 'lens', pos: new THREE.Vector3(state.config.lensPos.x, 2.52, isExpB ? 0 : state.config.lensPos.z) }
        );
      }
      if (isExpB) {
        targets.push({ id: 'screenB', pos: new THREE.Vector3(state.config.screenBPos.x, 2.68, state.config.screenBPos.z) });
      }
      if (isExpC) {
        targets.push(
          { id: 'mirrorA', pos: new THREE.Vector3(state.config.mirrorAPos.x, 2.48, state.config.mirrorAPos.z) },
          { id: 'mirrorB', pos: new THREE.Vector3(state.config.mirrorBPos.x, 2.48, state.config.mirrorBPos.z) },
          { id: 'screenC', pos: new THREE.Vector3(state.config.screenCPos.x, 2.68, state.config.screenCPos.z) }
        );
      }

      const next: LabelItem[] = targets.map((t) => {
        _projVec.copy(t.pos).project(camera);
        return {
          id: t.id,
          text: INSTRUMENT_LABELS[t.id],
          x: (_projVec.x * 0.5 + 0.5) * width,
          y: (-_projVec.y * 0.5 + 0.5) * height,
          visible: _projVec.z >= -1 && _projVec.z <= 1,
        };
      });
      setLabels(next);
    };

    // Frame scheduler honoring software-WebGL afterDraw pacing and on-demand rendering
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const st = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 6);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 6);
    }

    const renderFrame = (dt: number) => {
      if (transitioningCam) {
        const lambda = 5.5;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredCamPos.x, lambda, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredCamPos.y, lambda, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredCamPos.z, lambda, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, desiredTarget.x, lambda, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, desiredTarget.y, lambda, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, desiredTarget.z, lambda, dt);
        camera.fov = THREE.MathUtils.damp(camera.fov, desiredFov, lambda, dt);
        camera.updateProjectionMatrix();

        if (
          camera.position.distanceTo(desiredCamPos) < 0.015 &&
          controls.target.distanceTo(desiredTarget) < 0.015 &&
          Math.abs(camera.fov - desiredFov) < 0.05
        ) {
          transitioningCam = false;
        }
      }

      controls.update();

      // Subtle atmospheric & live optical department animation
      if (!prefersReducedMotion) {
        elapsed += dt;
        gallery.lightShaftMat.uniforms.uTime.value = elapsed;
        gallery.causticMat.uniforms.uTime.value = elapsed;
        const stNow = useLabStore.getState();
        if (stNow.department === 'wave') {
          waveStation.sync(stNow.waveParams, stNow.waveResult, elapsed);
        } else if (stNow.department === 'polarization') {
          polStation.sync(stNow.polParams, stNow.polResult, elapsed);
        } else if (stNow.department === 'photonics') {
          photonicsStation.sync(
            {
              station: stNow.photonicsStation,
              fiberParams: stNow.fiberParams,
              fiberResult: stNow.fiberResult,
              michelsonParams: stNow.michelsonParams,
              michelsonResult: stNow.michelsonResult,
              machParams: stNow.machParams,
              machResult: stNow.machResult,
              resonatorParams: stNow.resonatorParams,
              resonatorResult: stNow.resonatorResult,
            },
            elapsed
          );
        }
        if (!isSoftwareGl) {
          const posAttr = gallery.dustPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
          const base = gallery.dustBasePositions;
          for (let i = 0; i < posAttr.count; i++) {
            const idx = i * 3;
            posAttr.setXYZ(
              i,
              base[idx] + Math.sin(elapsed * 0.28 + i) * 0.08,
              base[idx + 1] + Math.sin(elapsed * 0.19 + i * 0.7) * 0.06,
              base[idx + 2] + Math.cos(elapsed * 0.24 + i * 1.1) * 0.06
            );
          }
          posAttr.needsUpdate = true;
        }
      }

      if (composer) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
      projectLabels();
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        const now = performance.now();
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;
        renderFrame(dt);
        const done = () => {
          renderBusy = false;
          if (renderDirty || transitioningCam) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    // Real GPUs run smooth ambient loop (dust + caustics + damping); software WebGL renders strictly on demand!
    let loopRunning = !isSoftwareGl && !prefersReducedMotion;
    const gpuLoop = () => {
      if (disposed || !loopRunning) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      renderFrame(dt);
      frameId = requestAnimationFrame(gpuLoop);
    };

    const onControlsChange = () => {
      if (!loopRunning) requestRender();
    };
    controls.addEventListener('change', onControlsChange);

    // Subscribe to Zustand store (synchronous 3D sync, zero React re-render of canvas)
    syncSceneFromStore();
    const unsubStore = useLabStore.subscribe(() => {
      syncSceneFromStore();
      if (!loopRunning) requestRender();
    });

    // Raycast click picking on optical instruments
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const onPointerDown = (ev: PointerEvent) => {
      downX = ev.clientX;
      downY = ev.clientY;
    };
    const onPointerUp = (ev: PointerEvent) => {
      const moved = Math.hypot(ev.clientX - downX, ev.clientY - downY);
      if (moved > 6) return; // Ignore orbit drag
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits =
        useLabStore.getState().department === 'geometric'
          ? raycaster.intersectObjects(instruments.pickables, true)
          : [];
      if (hits.length > 0) {
        const hitId = hits[0].object.userData.instrumentId as OpticalComponentId | undefined;
        if (hitId) {
          useLabStore.getState().setSelectedId(hitId);
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Responsive resize observer
    const onResize = () => {
      if (disposed) return;
      const w = container.clientWidth || window.innerWidth;
      const h = Math.max(1, container.clientHeight || window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (composer) composer.setSize(w, h);
      if (!loopRunning) {
        renderFrame(0.016);
      }
    };
    window.addEventListener('resize', onResize);

    // First draw + ready signal
    renderFrame(0.016);
    useLabStore.getState().setSceneReady(true);

    if (loopRunning) {
      lastTime = performance.now();
      frameId = requestAnimationFrame(gpuLoop);
    }

    return () => {
      disposed = true;
      loopRunning = false;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      unsubStore();
      window.removeEventListener('resize', onResize);
      controls.removeEventListener('start', cancelCamTransition);
      controls.removeEventListener('change', onControlsChange);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      areaLights.forEach((l) => scene.remove(l));
      waveStation.dispose();
      polStation.dispose();
      photonicsStation.dispose();
      imagingStation.dispose();
      rayRenderer.dispose();
      instruments.dispose();
      gallery.dispose();
      mats.dispose();
      textures.dispose();
      envTarget.dispose();
      composer?.dispose();
      renderer.dispose();
    };
  }, [retryKey]);

  if (webglError) {
    return (
      <WebGLFallback
        reason={webglError}
        onRetry={() => {
          setWebglError(null);
          setRetryKey((k) => k + 1);
        }}
      />
    );
  }

  return (
    <div className="fixed inset-0 h-full w-full overflow-hidden">
      <div ref={mountRef} className="h-full w-full" />
      {labels.length > 0 && (
        <div className="pointer-events-none fixed inset-0 z-[5] overflow-hidden">
          {labels
            .filter((l) => l.visible)
            .map((l) => (
              <div
                key={l.id}
                style={{
                  transform: `translate(${l.x}px, ${l.y}px) translate(-50%, -100%)`,
                }}
                className="absolute left-0 top-0 whitespace-nowrap border border-[#d4ad64]/45 bg-[#0a121f]/90 px-2 py-0.5 font-mono text-[11px] tracking-wide text-[#f0e5cc]"
              >
                {l.text}
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
