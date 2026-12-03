import * as THREE from 'three';
import {
  CABINET_MATERIALS,
  COUNTER_MATERIALS,
  HARDWARE_FINISHES,
  CabinetMaterialId,
  CounterMaterialId,
  HardwareFinishId,
} from '../data/catalog';

export interface SceneMaterialBank {
  cabinetFront: THREE.MeshPhysicalMaterial;
  cabinetCarcass: THREE.MeshStandardMaterial;
  countertop: THREE.MeshPhysicalMaterial;
  hardware: THREE.MeshPhysicalMaterial;
  plinth: THREE.MeshStandardMaterial;
  applianceDark: THREE.MeshPhysicalMaterial;
  applianceSteel: THREE.MeshPhysicalMaterial;
  sinkChrome: THREE.MeshPhysicalMaterial;
  glassFront: THREE.MeshPhysicalMaterial;
  ledStrip: THREE.MeshBasicMaterial;
  floor: THREE.MeshStandardMaterial;
  wall: THREE.MeshStandardMaterial;
  backsplash: THREE.MeshPhysicalMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  linenLight: THREE.MeshStandardMaterial;
  linenWarm: THREE.MeshStandardMaterial;
  dispose: () => void;
}

function createWoodGrainTexture(
  baseHex: string,
  grainHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle plank and organic wood pore lines
  ctx.strokeStyle = grainHex;
  for (let i = 0; i < 240; i++) {
    const x = (i / 240) * 512;
    ctx.globalAlpha = 0.08 + (Math.sin(i * 1.7) * 0.5 + 0.5) * 0.16;
    ctx.lineWidth = 1 + (i % 3);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    for (let y = 0; y <= 512; y += 32) {
      const wave = Math.sin(y * 0.018 + i * 0.35) * 7;
      ctx.lineTo(x + wave, y);
    }
    ctx.stroke();
  }

  // Soft cathedral grain ovals
  for (let k = 0; k < 5; k++) {
    const cx = 75 + k * 95;
    const cy = 110 + ((k * 137) % 300);
    for (let r = 1; r <= 5; r++) {
      ctx.globalAlpha = 0.06;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * 6, r * 28, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = maxAnisotropy;
  return texture;
}

function createStoneVeinTexture(
  baseHex: string,
  veinHex: string,
  isGranite: boolean,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  if (isGranite) {
    // Crystalline granite mineral speckles
    for (let i = 0; i < 2600; i++) {
      const x = (i * 73) % 512;
      const y = (i * 139 + Math.floor(i / 7) * 19) % 512;
      const size = (i % 3) + 1;
      ctx.fillStyle = i % 4 === 0 ? '#5c626e' : i % 2 === 0 ? veinHex : '#131518';
      ctx.globalAlpha = 0.25 + (i % 5) * 0.08;
      ctx.fillRect(x, y, size, size);
    }
  } else {
    // Calacatta / Carrara quartz veins
    ctx.strokeStyle = veinHex;
    ctx.lineCap = 'round';
    for (let v = 0; v < 14; v++) {
      let x = (v * 67) % 512;
      let y = 0;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineWidth = v % 3 === 0 ? 2.4 : 1.1;
      ctx.globalAlpha = v % 3 === 0 ? 0.34 : 0.18;
      while (y < 512) {
        y += 24;
        x += Math.sin(y * 0.025 + v * 1.3) * 16 + 6;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 1);
  texture.anisotropy = maxAnisotropy;
  return texture;
}

function createArchitecturalFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Large-format 600x600mm warm Kenyan travertine limestone tile grid
  ctx.fillStyle = '#d6cfc2';
  ctx.fillRect(0, 0, 512, 512);

  const step = 128;
  for (let gx = 0; gx < 512; gx += step) {
    for (let gy = 0; gy < 512; gy += step) {
      const shade = 216 + ((gx + gy) % 3) * 3;
      ctx.fillStyle = `rgb(${shade}, ${shade - 6}, ${shade - 16})`;
      ctx.fillRect(gx + 2, gy + 2, step - 4, step - 4);
    }
  }

  // Fine warm grout lines
  ctx.strokeStyle = '#bfb7a8';
  ctx.lineWidth = 2;
  for (let p = 0; p <= 512; p += step) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(512, p);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3.5, 3.5);
  texture.anisotropy = maxAnisotropy;
  return texture;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 126);
  grad.addColorStop(0, 'rgba(38, 32, 24, 0.34)');
  grad.addColorStop(0.55, 'rgba(38, 32, 24, 0.14)');
  grad.addColorStop(1, 'rgba(38, 32, 24, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createSceneMaterialBank(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean
): SceneMaterialBank {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const texturesToDispose: THREE.Texture[] = [];

  const floorTex = createArchitecturalFloorTexture(maxAniso);
  const shadowTex = createContactShadowTexture();
  texturesToDispose.push(floorTex, shadowTex);

  const cabinetFront = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#F5F6F8'),
    roughness: 0.08,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });

  const cabinetCarcass = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#D5D8DF'),
    roughness: 0.55,
    metalness: 0.05,
  });

  const countertop = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#F2F3F5'),
    roughness: 0.12,
    metalness: 0.02,
    clearcoat: 0.95,
    clearcoatRoughness: 0.08,
  });

  const backsplash = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#F2F3F5'),
    roughness: 0.15,
    metalness: 0.02,
    clearcoat: 0.85,
  });

  const hardware = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#D4A853'),
    metalness: 0.92,
    roughness: 0.22,
    anisotropy: 0.7,
  });

  const plinth = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#23211F'),
    roughness: 0.6,
    metalness: 0.3,
  });

  const applianceDark = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#18191C'),
    roughness: 0.14,
    metalness: 0.35,
    clearcoat: 0.9,
  });

  const applianceSteel = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#B5BAC2'),
    roughness: 0.24,
    metalness: 0.9,
    anisotropy: 0.8,
  });

  const sinkChrome = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#DCE1E8'),
    roughness: 0.14,
    metalness: 0.95,
  });

  const glassFront = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#C8D6E5'),
    roughness: 0.08,
    metalness: 0.05,
    transmission: isSoftwareGl ? 0 : 0.86,
    transparent: true,
    opacity: isSoftwareGl ? 0.35 : 1.0,
    ior: 1.52,
    thickness: 0.4,
    clearcoat: 1.0,
    depthWrite: false,
  });

  const ledStrip = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#FFE4B5'),
  });

  const floor = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.65,
    metalness: 0.04,
  });

  const wall = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#CFC8BC'),
    roughness: 0.88,
    metalness: 0.02,
  });

  const contactShadow = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.55,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const linenLight = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#E5E1DA'),
    roughness: 0.88,
    metalness: 0.0,
  });

  const linenWarm = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#C7B299'),
    roughness: 0.85,
    metalness: 0.0,
  });

  return {
    cabinetFront,
    cabinetCarcass,
    countertop,
    hardware,
    plinth,
    applianceDark,
    applianceSteel,
    sinkChrome,
    glassFront,
    ledStrip,
    floor,
    wall,
    backsplash,
    contactShadow,
    linenLight,
    linenWarm,
    dispose: () => {
      texturesToDispose.forEach((t) => t.dispose());
      cabinetFront.map?.dispose();
      countertop.map?.dispose();
      backsplash.map?.dispose();
      cabinetFront.dispose();
      cabinetCarcass.dispose();
      countertop.dispose();
      hardware.dispose();
      plinth.dispose();
      applianceDark.dispose();
      applianceSteel.dispose();
      sinkChrome.dispose();
      glassFront.dispose();
      ledStrip.dispose();
      floor.dispose();
      wall.dispose();
      backsplash.dispose();
      contactShadow.dispose();
      linenLight.dispose();
      linenWarm.dispose();
    },
  };
}

export function applyMaterialSelections(
  bank: SceneMaterialBank,
  cabinetMatId: CabinetMaterialId,
  counterMatId: CounterMaterialId,
  hardwareId: HardwareFinishId,
  maxAnisotropy: number
): void {
  const cabSpec =
    CABINET_MATERIALS.find((c) => c.id === cabinetMatId) || CABINET_MATERIALS[0];
  const counterSpec =
    COUNTER_MATERIALS.find((c) => c.id === counterMatId) || COUNTER_MATERIALS[0];
  const hardSpec =
    HARDWARE_FINISHES.find((h) => h.id === hardwareId) || HARDWARE_FINISHES[0];

  // Update Cabinet Front & Carcass
  if (bank.cabinetFront.map) {
    bank.cabinetFront.map.dispose();
    bank.cabinetFront.map = null;
  }

  if (cabSpec.finishType === 'Textured Melamine') {
    const woodTex = createWoodGrainTexture(
      cabSpec.swatchHex,
      cabSpec.secondaryHex,
      maxAnisotropy
    );
    bank.cabinetFront.map = woodTex;
    bank.cabinetFront.color.set('#ffffff');
  } else {
    bank.cabinetFront.color.set(cabSpec.swatchHex);
  }

  bank.cabinetFront.roughness = cabSpec.roughness;
  bank.cabinetFront.metalness = cabSpec.metalness;
  bank.cabinetFront.clearcoat = cabSpec.clearcoat;
  bank.cabinetFront.clearcoatRoughness = cabSpec.clearcoatRoughness;
  bank.cabinetFront.needsUpdate = true;

  bank.cabinetCarcass.color.set(cabSpec.secondaryHex);
  bank.cabinetCarcass.roughness = Math.min(0.85, cabSpec.roughness + 0.25);
  bank.cabinetCarcass.needsUpdate = true;

  // Update Countertop & Backsplash
  if (bank.countertop.map) {
    bank.countertop.map.dispose();
    bank.countertop.map = null;
  }
  const stoneTex = createStoneVeinTexture(
    counterSpec.swatchHex,
    counterSpec.veinHex,
    counterSpec.id === 'nairobi-granite',
    maxAnisotropy
  );
  bank.countertop.map = stoneTex;
  bank.countertop.color.set('#ffffff');
  bank.countertop.roughness = counterSpec.roughness;
  bank.countertop.clearcoat = counterSpec.clearcoat;
  bank.countertop.needsUpdate = true;

  bank.backsplash.map = stoneTex;
  bank.backsplash.color.set('#ffffff');
  bank.backsplash.roughness = counterSpec.roughness + 0.05;
  bank.backsplash.clearcoat = counterSpec.clearcoat * 0.85;
  bank.backsplash.needsUpdate = true;

  // Update Hardware
  bank.hardware.color.set(hardSpec.swatchHex);
  bank.hardware.metalness = hardSpec.metalness;
  bank.hardware.roughness = hardSpec.roughness;
  bank.hardware.needsUpdate = true;
}
