import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {
  CabinetMaterialId,
  CameraPresetId,
  CounterMaterialId,
  HardwareFinishId,
  LayoutId,
} from '../data/catalog';
import {
  SceneMaterialBank,
  applyMaterialSelections,
  createSceneMaterialBank,
} from '../three/materials';
import { BuiltLayoutScene, buildArchitecturalScene } from '../three/sceneBuilder';

export interface Viewport3DProps {
  layoutId: LayoutId;
  wallLengthMeters: number;
  cabinetMaterialId: CabinetMaterialId;
  counterMaterialId: CounterMaterialId;
  hardwareFinishId: HardwareFinishId;
  doorsOpen: boolean;
  cameraPreset: CameraPresetId;
  onRegisterCapture?: (captureFn: () => string) => void;
}

// Pre-allocated math helpers at module scope (zero GC in render loop)
const _targetCamPos = new THREE.Vector3(3.6, 2.55, 4.4);
const _targetLookAt = new THREE.Vector3(0, 1.0, 0.15);

function getCameraPresetVectors(
  preset: CameraPresetId,
  wallLengthMeters: number,
  layoutId: LayoutId
): { pos: [number, number, number]; target: [number, number, number] } {
  const distScale = Math.max(0.88, wallLengthMeters / 3.8);
  if (preset === 'detail') {
    return {
      pos: [1.35, 1.48, 2.25],
      target: [0.1, 1.02, -0.35],
    };
  }
  if (preset === 'plan') {
    return {
      pos: [0.0, 5.4 * distScale, 1.45],
      target: [0, 0.7, 0.15],
    };
  }
  // 'overview'
  if (layoutId === 'wardrobe') {
    return {
      pos: [2.85 * distScale, 2.15, 3.85 * distScale],
      target: [0, 1.15, 0.05],
    };
  }
  return {
    pos: [3.25 * distScale, 2.35, 4.15 * distScale],
    target: [0, 0.95, 0.15],
  };
}

export const Viewport3D: React.FC<Viewport3DProps> = ({
  layoutId,
  wallLengthMeters,
  cabinetMaterialId,
  counterMaterialId,
  hardwareFinishId,
  doorsOpen,
  cameraPreset,
  onRegisterCapture,
}) => {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);

  const requestRenderRef = useRef<(() => void) | null>(null);
  const materialBankRef = useRef<SceneMaterialBank | null>(null);
  const builtSceneRef = useRef<BuiltLayoutScene | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);

  // Mutable animation target refs
  const activeCamTransitionRef = useRef<boolean>(false);
  const targetOpenFactorRef = useRef<number>(0);
  const currentOpenFactorRef = useRef<number>(0);

  // Initialize WebGLRenderer & Scene once
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xe6e0d6);
    scene.fog = new THREE.FogExp2(0xe6e0d6, 0.045);
    sceneRef.current = scene;

    // Studio RoomEnvironment reflection map on every device
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 60);
    camera.position.set(3.4, 2.35, 4.2);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.autoRotate = false;
    controls.minDistance = 1.6;
    controls.maxDistance = 10.5;
    controls.maxPolarAngle = Math.PI / 2 - 0.03;
    controls.target.set(0, 0.95, 0.15);
    controls.update();
    controlsRef.current = controls;

    // 3-Point Warm/Cool Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xdbe6ff, 0x2b241d, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff3e0, 2.1);
    keyLight.position.set(3.8, 5.2, 4.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 16;
    const d = 4.2;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xc7dcff, 0.75);
    fillLight.position.set(-4.2, 3.0, 2.6);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xffe0b2, 0.65);
    rimLight.position.set(0.5, 4.0, -3.5);
    scene.add(rimLight);

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softbox = new THREE.RectAreaLight(0xffffff, 2.2, 3.2, 1.2);
      softbox.position.set(0, 3.3, 1.8);
      softbox.lookAt(0, 0.9, -0.4);
      scene.add(softbox);
    }

    // Create Material Bank
    const matBank = createSceneMaterialBank(renderer, isSoftwareGl);
    materialBankRef.current = matBank;

    // Coalesced On-Demand Render Loop with Software WebGL Fence Pacing
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function requestRender() {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        renderDirty = false;
        const dt = Math.min(0.1, Math.max(0.008, (now - lastTime) / 1000));
        lastTime = now;

        let needsAnotherFrame = false;

        // 1. Smoothly damp camera preset transitions
        if (activeCamTransitionRef.current) {
          const alpha = 1 - Math.exp(-8.5 * dt);
          camera.position.lerp(_targetCamPos, alpha);
          controls.target.lerp(_targetLookAt, alpha);

          if (
            camera.position.distanceToSquared(_targetCamPos) < 0.0006 &&
            controls.target.distanceToSquared(_targetLookAt) < 0.0006
          ) {
            camera.position.copy(_targetCamPos);
            controls.target.copy(_targetLookAt);
            activeCamTransitionRef.current = false;
          } else {
            needsAnotherFrame = true;
          }
        }

        // 2. Smoothly damp open/close doors and drawers
        const targetOpen = targetOpenFactorRef.current;
        const currOpen = currentOpenFactorRef.current;
        if (Math.abs(targetOpen - currOpen) > 0.002) {
          const nextOpen = THREE.MathUtils.damp(currOpen, targetOpen, 9, dt);
          currentOpenFactorRef.current = nextOpen;

          const activeScene = builtSceneRef.current;
          if (activeScene) {
            activeScene.articulatedParts.forEach((part) => {
              if (part.type === 'drawer') {
                part.object.position.z = part.baseValue + part.openDelta * nextOpen;
              } else {
                part.object.rotation.y = part.baseValue + part.openDelta * nextOpen;
              }
            });
          }
          needsAnotherFrame = true;
        }

        const controlsChanged = controls.update();
        if (controls.enableDamping && controlsChanged) {
          // OrbitControls damping
        }

        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || needsAnotherFrame) {
            requestRender();
          }
        };

        if (isSoftwareGl) {
          afterDraw(done);
        } else {
          done();
        }
      });
    }

    requestRenderRef.current = requestRender;

    // Cancel scripted camera transition when user grabs OrbitControls
    const onControlStart = () => {
      activeCamTransitionRef.current = false;
    };
    const onControlChange = () => {
      requestRender();
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('change', onControlChange);

    // WebGL Context Loss Recovery
    const onContextLost = (e: Event) => {
      e.preventDefault();
    };
    const onContextRestored = () => {
      requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // ResizeObserver for instant responsive canvas adaptation
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);
    window.addEventListener('resize', handleResize);

    // Register synchronous snapshot export callback
    if (onRegisterCapture) {
      onRegisterCapture(() => {
        renderer.render(scene, camera);
        return renderer.domElement.toDataURL('image/png');
      });
    }

    // Initial compile warmup on hardware GPUs
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    requestRender();

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('change', onControlChange);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      if (builtSceneRef.current) {
        builtSceneRef.current.disposeGeometries();
      }
      matBank.dispose();
      envTexture.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Rebuild modular geometry when layoutId or wallLengthMeters changes
  useEffect(() => {
    const scene = sceneRef.current;
    const matBank = materialBankRef.current;
    if (!scene || !matBank) return;

    if (builtSceneRef.current) {
      scene.remove(builtSceneRef.current.root);
      builtSceneRef.current.disposeGeometries();
    }

    const built = buildArchitecturalScene(layoutId, wallLengthMeters, matBank);
    // Preserve current open doors state across rebuilds
    const openVal = currentOpenFactorRef.current;
    if (openVal > 0.001) {
      built.articulatedParts.forEach((part) => {
        if (part.type === 'drawer') {
          part.object.position.z = part.baseValue + part.openDelta * openVal;
        } else {
          part.object.rotation.y = part.baseValue + part.openDelta * openVal;
        }
      });
    }

    scene.add(built.root);
    builtSceneRef.current = built;

    requestRenderRef.current?.();
  }, [layoutId, wallLengthMeters]);

  // Apply Kenyan material & hardware finishes in real time
  useEffect(() => {
    const matBank = materialBankRef.current;
    const renderer = rendererRef.current;
    if (!matBank || !renderer) return;

    applyMaterialSelections(
      matBank,
      cabinetMaterialId,
      counterMaterialId,
      hardwareFinishId,
      renderer.capabilities.getMaxAnisotropy()
    );
    requestRenderRef.current?.();
  }, [cabinetMaterialId, counterMaterialId, hardwareFinishId]);

  // Trigger smooth door/drawer open animation
  useEffect(() => {
    targetOpenFactorRef.current = doorsOpen ? 1 : 0;
    requestRenderRef.current?.();
  }, [doorsOpen]);

  // Trigger smooth camera preset transition when preset or layout changes
  useEffect(() => {
    const { pos, target } = getCameraPresetVectors(
      cameraPreset,
      wallLengthMeters,
      layoutId
    );
    _targetCamPos.set(pos[0], pos[1], pos[2]);
    _targetLookAt.set(target[0], target[1], target[2]);
    activeCamTransitionRef.current = true;
    requestRenderRef.current?.();
  }, [cameraPreset, layoutId]);

  return (
    <div
      ref={canvasMountRef}
      className="w-full h-full relative select-none overflow-hidden bg-[#e6e0d6]"
      aria-label="Interactive 3D Kitchen and Wardrobe Scene"
    />
  );
};
