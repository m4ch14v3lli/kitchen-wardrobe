import * as THREE from 'three';
import { LayoutId } from '../data/catalog';
import { SceneMaterialBank } from './materials';

export interface ArticulatedPart {
  object: THREE.Object3D;
  type: 'door-left' | 'door-right' | 'drawer';
  baseValue: number;
  openDelta: number;
}

export interface BuiltLayoutScene {
  root: THREE.Group;
  articulatedParts: ArticulatedPart[];
  disposeGeometries: () => void;
}

function enableShadows(obj: THREE.Object3D, cast = true, receive = true) {
  obj.castShadow = cast;
  obj.receiveShadow = receive;
}

export function buildArchitecturalScene(
  layoutId: LayoutId,
  wallLengthMeters: number,
  mats: SceneMaterialBank
): BuiltLayoutScene {
  const root = new THREE.Group();
  const articulatedParts: ArticulatedPart[] = [];
  const geometries: THREE.BufferGeometry[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };

  // Shared micro geometries
  const handleBarGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.014, 0.022));
  const handleVertGeo = trackGeo(new THREE.BoxGeometry(0.014, 0.18, 0.022));
  const burnerGeo = trackGeo(new THREE.CylinderGeometry(0.075, 0.075, 0.006, 20));

  // Helper: Create a 600mm modular base cabinet (standard door or 3-drawer stack)
  function createBaseModule(
    width: number,
    isDrawerStack: boolean,
    hasSink: boolean,
    hasHob: boolean
  ): THREE.Group {
    const unit = new THREE.Group();
    const depth = 0.58;
    const plinthH = 0.1;
    const bodyH = 0.76;

    // 1. Recessed Plinth
    const plinth = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(width, plinthH, depth - 0.06)),
      mats.plinth
    );
    plinth.position.set(0, plinthH / 2, -0.02);
    enableShadows(plinth);
    unit.add(plinth);

    // 2. Main Carcass Box
    const carcass = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(width - 0.004, bodyH, depth)),
      mats.cabinetCarcass
    );
    carcass.position.set(0, plinthH + bodyH / 2, 0);
    enableShadows(carcass);
    unit.add(carcass);

    // 3. Front Doors or Drawers
    const frontZ = depth / 2 + 0.011;
    if (isDrawerStack) {
      const drawerHeights = [0.28, 0.28, 0.18];
      let currentY = plinthH + 0.005;
      drawerHeights.forEach((dH, idx) => {
        const drawerGroup = new THREE.Group();
        drawerGroup.position.set(0, currentY + dH / 2, frontZ);

        const face = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(width - 0.008, dH - 0.006, 0.02)),
          mats.cabinetFront
        );
        enableShadows(face);
        drawerGroup.add(face);

        const handle = new THREE.Mesh(handleBarGeo, mats.hardware);
        handle.position.set(0, dH * 0.25, 0.018);
        enableShadows(handle);
        drawerGroup.add(handle);

        unit.add(drawerGroup);
        if (idx >= 1) {
          articulatedParts.push({
            object: drawerGroup,
            type: 'drawer',
            baseValue: frontZ,
            openDelta: 0.22 + idx * 0.04,
          });
        }
        currentY += dH;
      });
    } else {
      // Hinge pivot at left edge of door
      const pivot = new THREE.Group();
      const doorW = width - 0.008;
      const doorH = bodyH - 0.008;
      pivot.position.set(-doorW / 2, plinthH + bodyH / 2, frontZ);

      const doorMesh = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(doorW, doorH, 0.02)),
        mats.cabinetFront
      );
      doorMesh.position.set(doorW / 2, 0, 0);
      enableShadows(doorMesh);
      pivot.add(doorMesh);

      const handle = new THREE.Mesh(handleBarGeo, mats.hardware);
      handle.position.set(doorW * 0.5, doorH * 0.38, 0.018);
      enableShadows(handle);
      pivot.add(handle);

      unit.add(pivot);
      articulatedParts.push({
        object: pivot,
        type: 'door-left',
        baseValue: 0,
        openDelta: -0.68,
      });
    }

    // 4. Optional Sink & Gooseneck Faucet
    if (hasSink) {
      const sinkY = plinthH + bodyH + 0.042;
      const rim = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.5, 0.008, 0.42)),
        mats.sinkChrome
      );
      rim.position.set(0, sinkY, 0.02);
      unit.add(rim);

      const basin = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.45, 0.006, 0.37)),
        mats.applianceDark
      );
      basin.position.set(0, sinkY + 0.002, 0.02);
      unit.add(basin);

      // Faucet stem & spout
      const stem = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.012, 0.015, 0.22, 14)),
        mats.sinkChrome
      );
      stem.position.set(0, sinkY + 0.11, -0.15);
      enableShadows(stem);
      unit.add(stem);

      const spout = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.016, 0.016, 0.15)),
        mats.sinkChrome
      );
      spout.position.set(0, sinkY + 0.21, -0.08);
      enableShadows(spout);
      unit.add(spout);
    }

    // 5. Optional 4-Zone Induction Cooktop
    if (hasHob) {
      const hobY = plinthH + bodyH + 0.043;
      const glassPlate = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.54, 0.008, 0.48)),
        mats.applianceDark
      );
      glassPlate.position.set(0, hobY, 0.02);
      enableShadows(glassPlate);
      unit.add(glassPlate);

      const offsets = [
        [-0.14, -0.11],
        [0.14, -0.11],
        [-0.14, 0.11],
        [0.14, 0.11],
      ];
      offsets.forEach(([ox, oz]) => {
        const ring = new THREE.Mesh(burnerGeo, mats.applianceSteel);
        ring.position.set(ox, hobY + 0.003, 0.02 + oz);
        unit.add(ring);
      });
    }

    return unit;
  }

  // Helper: Create Overhead Wall Cabinet (600mm wide, 750mm tall, 350mm deep)
  function createWallCabinet(width: number, isExtractorBay: boolean): THREE.Group {
    const unit = new THREE.Group();
    const depth = 0.35;
    const height = 0.76;
    const mountY = 1.48;

    if (isExtractorBay) {
      // Stainless Steel Range Hood
      const hoodCanopy = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(width - 0.02, 0.07, 0.46)),
        mats.applianceSteel
      );
      hoodCanopy.position.set(0, mountY + 0.08, 0.04);
      enableShadows(hoodCanopy);
      unit.add(hoodCanopy);

      const chimney = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.26, 0.68, 0.24)),
        mats.applianceSteel
      );
      chimney.position.set(0, mountY + 0.45, -0.04);
      enableShadows(chimney);
      unit.add(chimney);
      return unit;
    }

    const carcass = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(width - 0.004, height, depth)),
      mats.cabinetCarcass
    );
    carcass.position.set(0, mountY + height / 2, 0);
    enableShadows(carcass);
    unit.add(carcass);

    // Door with hinge pivot
    const doorW = width - 0.008;
    const doorH = height - 0.008;
    const frontZ = depth / 2 + 0.011;
    const pivot = new THREE.Group();
    pivot.position.set(-doorW / 2, mountY + height / 2, frontZ);

    const door = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(doorW, doorH, 0.02)),
      mats.cabinetFront
    );
    door.position.set(doorW / 2, 0, 0);
    enableShadows(door);
    pivot.add(door);

    const handle = new THREE.Mesh(handleVertGeo, mats.hardware);
    handle.position.set(doorW - 0.045, -doorH * 0.32, 0.018);
    pivot.add(handle);

    unit.add(pivot);
    articulatedParts.push({
      object: pivot,
      type: 'door-left',
      baseValue: 0,
      openDelta: -0.55,
    });

    // Under-cabinet warm LED strip
    const led = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(width - 0.04, 0.008, 0.02)),
      mats.ledStrip
    );
    led.position.set(0, mountY - 0.003, 0.08);
    unit.add(led);

    return unit;
  }

  // Helper: Tall Appliance / Pantry Tower (600mm wide, 2240mm tall, 600mm deep)
  function createTallTower(width: number, withBuiltInOven: boolean): THREE.Group {
    const unit = new THREE.Group();
    const depth = 0.6;
    const plinthH = 0.1;
    const bodyH = 2.14;

    const plinth = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(width, plinthH, depth - 0.06)),
      mats.plinth
    );
    plinth.position.set(0, plinthH / 2, -0.02);
    unit.add(plinth);

    const carcass = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(width - 0.004, bodyH, depth)),
      mats.cabinetCarcass
    );
    carcass.position.set(0, plinthH + bodyH / 2, 0);
    enableShadows(carcass);
    unit.add(carcass);

    const frontZ = depth / 2 + 0.011;
    if (withBuiltInOven) {
      // Bottom door
      const botDoor = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(width - 0.008, 0.68, 0.02)),
        mats.cabinetFront
      );
      botDoor.position.set(0, plinthH + 0.34, frontZ);
      enableShadows(botDoor);
      unit.add(botDoor);

      // Built-in Oven + Microwave glass unit
      const ovenFace = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(width - 0.016, 0.82, 0.024)),
        mats.applianceDark
      );
      ovenFace.position.set(0, plinthH + 1.1, frontZ);
      enableShadows(ovenFace);
      unit.add(ovenFace);

      const ovenTrim = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(width - 0.06, 0.02, 0.032)),
        mats.applianceSteel
      );
      ovenTrim.position.set(0, plinthH + 1.24, frontZ + 0.01);
      unit.add(ovenTrim);

      // Top cupboard door
      const topDoor = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(width - 0.008, 0.6, 0.02)),
        mats.cabinetFront
      );
      topDoor.position.set(0, plinthH + 1.83, frontZ);
      enableShadows(topDoor);
      unit.add(topDoor);
    } else {
      // Full-height pantry / integrated fridge door
      const fullDoor = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(width - 0.008, bodyH - 0.01, 0.02)),
        mats.cabinetFront
      );
      fullDoor.position.set(0, plinthH + bodyH / 2, frontZ);
      enableShadows(fullDoor);
      unit.add(fullDoor);

      const handle = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.014, 0.42, 0.025)),
        mats.hardware
      );
      handle.position.set(width * 0.38, plinthH + 1.1, frontZ + 0.02);
      unit.add(handle);
    }

    return unit;
  }

  // Floor & Architectural Backdrop Walls
  const floorW = Math.max(5.4, wallLengthMeters + 2.0);
  const floorD = 4.6;

  const floorMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(floorW, floorD)),
    mats.floor
  );
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.set(0, 0, 0.4);
  floorMesh.receiveShadow = true;
  root.add(floorMesh);

  // Soft radial contact shadow plane slightly offset at y = 0.003
  const shadowPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(floorW * 0.92, floorD * 0.88)),
    mats.contactShadow
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.set(0, 0.003, 0.35);
  root.add(shadowPlane);

  // Back architectural wall
  const wallH = 2.65;
  const backWallZ = -1.1;
  const backWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(floorW, wallH, 0.08)),
    mats.wall
  );
  backWall.position.set(0, wallH / 2, backWallZ - 0.04);
  backWall.receiveShadow = true;
  root.add(backWall);

  // Determine number of 600mm modular bays from wallLengthMeters (2.0m to 6.0m)
  const moduleWidth = 0.6;
  const numBays = Math.max(3, Math.round(wallLengthMeters / moduleWidth));
  const totalMainWidth = numBays * moduleWidth;
  const startX = -totalMainWidth / 2 + moduleWidth / 2;
  const mainRunZ = backWallZ + 0.3;

  if (layoutId === 'wardrobe') {
    // WALK-IN WARDROBE SCENE
    for (let i = 0; i < numBays; i++) {
      const bayX = startX + i * moduleWidth;
      const bayGroup = new THREE.Group();
      bayGroup.position.set(bayX, 0, mainRunZ);

      const depth = 0.58;
      const height = 2.36;
      const plinthH = 0.08;

      // Plinth
      const plinth = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(moduleWidth, plinthH, depth - 0.04)),
        mats.plinth
      );
      plinth.position.set(0, plinthH / 2, -0.01);
      bayGroup.add(plinth);

      // Left/Right side panels & top/bottom shelves (open or glass-door wardrobe carcass)
      const sidePanelGeo = trackGeo(new THREE.BoxGeometry(0.022, height, depth));
      const leftPanel = new THREE.Mesh(sidePanelGeo, mats.cabinetCarcass);
      leftPanel.position.set(-moduleWidth / 2 + 0.011, plinthH + height / 2, 0);
      enableShadows(leftPanel);
      bayGroup.add(leftPanel);

      const rightPanel = new THREE.Mesh(sidePanelGeo, mats.cabinetCarcass);
      rightPanel.position.set(moduleWidth / 2 - 0.011, plinthH + height / 2, 0);
      enableShadows(rightPanel);
      bayGroup.add(rightPanel);

      const backPanel = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(moduleWidth - 0.02, height, 0.018)),
        mats.cabinetFront
      );
      backPanel.position.set(0, plinthH + height / 2, -depth / 2 + 0.01);
      enableShadows(backPanel);
      bayGroup.add(backPanel);

      // Top & middle shelves
      [0.01, 0.72, 1.88, height - 0.01].forEach((sY) => {
        const shelf = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(moduleWidth - 0.03, 0.022, depth - 0.02)),
          mats.cabinetCarcass
        );
        shelf.position.set(0, plinthH + sY, 0);
        enableShadows(shelf);
        bayGroup.add(shelf);
      });

      // Vertical LED strip inside wardrobe bay
      const vLed = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.008, height - 0.1, 0.012)),
        mats.ledStrip
      );
      vLed.position.set(-moduleWidth / 2 + 0.028, plinthH + height / 2, depth / 2 - 0.06);
      bayGroup.add(vLed);

      if (i % 2 === 0) {
        // Hanging rail + garment silhouettes + bottom shoe shelf
        const rail = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.01, 0.01, moduleWidth - 0.05, 12)),
          mats.hardware
        );
        rail.rotation.z = Math.PI / 2;
        rail.position.set(0, plinthH + 1.76, 0);
        bayGroup.add(rail);

        // Hanging jackets/shirts
        for (let g = -1; g <= 1; g++) {
          const garment = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.09, 0.74, 0.38)),
            g === 0 ? mats.linenWarm : mats.linenLight
          );
          garment.position.set(g * 0.14, plinthH + 1.32, 0);
          enableShadows(garment);
          bayGroup.add(garment);
        }

        // Bottom drawer chest inside bay
        for (let d = 0; d < 2; d++) {
          const drw = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(moduleWidth - 0.05, 0.26, depth - 0.04)),
            mats.cabinetFront
          );
          drw.position.set(0, plinthH + 0.18 + d * 0.28, 0.01);
          enableShadows(drw);
          bayGroup.add(drw);

          const hnd = new THREE.Mesh(handleBarGeo, mats.hardware);
          hnd.position.set(0, plinthH + 0.22 + d * 0.28, depth / 2 + 0.01);
          bayGroup.add(hnd);
        }

        // Tinted Glass Showcase Door with pivot
        const doorW = moduleWidth - 0.012;
        const doorH = height - 0.02;
        const pivot = new THREE.Group();
        pivot.position.set(-doorW / 2, plinthH + height / 2, depth / 2 + 0.012);

        const glassDoor = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(doorW, doorH, 0.014)),
          mats.glassFront
        );
        glassDoor.position.set(doorW / 2, 0, 0);
        glassDoor.renderOrder = 10;
        pivot.add(glassDoor);

        const tallHandle = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.014, 0.55, 0.022)),
          mats.hardware
        );
        tallHandle.position.set(doorW - 0.04, 0, 0.016);
        pivot.add(tallHandle);

        bayGroup.add(pivot);
        articulatedParts.push({
          object: pivot,
          type: 'door-left',
          baseValue: 0,
          openDelta: -0.62,
        });
      } else {
        // Shelving & folded linen stacks + solid door option on alternate bays
        [1.04, 1.36, 1.62].forEach((sY, idx) => {
          const shelf = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(moduleWidth - 0.04, 0.02, depth - 0.03)),
            mats.cabinetCarcass
          );
          shelf.position.set(0, plinthH + sY, 0);
          bayGroup.add(shelf);

          const linen = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.32, 0.12, 0.34)),
            idx % 2 === 0 ? mats.linenLight : mats.linenWarm
          );
          linen.position.set(0, plinthH + sY + 0.07, 0);
          enableShadows(linen);
          bayGroup.add(linen);
        });

        // Bottom solid door
        const botDoor = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(moduleWidth - 0.01, 0.7, 0.02)),
          mats.cabinetFront
        );
        botDoor.position.set(0, plinthH + 0.36, depth / 2 + 0.01);
        enableShadows(botDoor);
        bayGroup.add(botDoor);
      }

      root.add(bayGroup);
    }

    // Center Wardrobe Accessories & Jewelry Vanity Island
    if (wallLengthMeters >= 2.8) {
      const islandW = Math.min(2.0, totalMainWidth * 0.52);
      const islandD = 0.72;
      const islandH = 0.84;
      const islandZ = mainRunZ + 1.45;

      const islandGroup = new THREE.Group();
      islandGroup.position.set(0, 0, islandZ);

      const islandBody = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(islandW, islandH - 0.04, islandD)),
        mats.cabinetFront
      );
      islandBody.position.set(0, (islandH - 0.04) / 2, 0);
      enableShadows(islandBody);
      islandGroup.add(islandBody);

      const islandStoneTop = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(islandW + 0.04, 0.04, islandD + 0.04)),
        mats.countertop
      );
      islandStoneTop.position.set(0, islandH - 0.02, 0);
      enableShadows(islandStoneTop);
      islandGroup.add(islandStoneTop);

      root.add(islandGroup);
    }
  } else {
    // KITCHEN SCENES (L-Shape, U-Shape, Island)
    const hobIndex = Math.max(1, Math.floor(numBays * 0.45));
    const sinkIndex =
      layoutId === 'l-shape' || layoutId === 'u-shape'
        ? -1
        : Math.min(numBays - 2, hobIndex + 1);

    // 1. Main Back Wall Cabinetry Run
    let counterStartIdx = 0;
    let counterEndIdx = numBays - 1;

    for (let i = 0; i < numBays; i++) {
      const x = startX + i * moduleWidth;
      const isLeftTower = i === 0;
      const isRightTower = layoutId === 'island' && i === numBays - 1 && numBays >= 5;

      if (isLeftTower || isRightTower) {
        if (isLeftTower) counterStartIdx = 1;
        if (isRightTower) counterEndIdx = numBays - 2;
        const tower = createTallTower(moduleWidth, isLeftTower);
        tower.position.set(x, 0, mainRunZ);
        root.add(tower);
      } else {
        const isHob = i === hobIndex;
        const isSink = i === sinkIndex;
        const isDrawers = isHob || i % 2 === 1;

        const baseMod = createBaseModule(moduleWidth, isDrawers, isSink, isHob);
        baseMod.position.set(x, 0, mainRunZ);
        root.add(baseMod);

        const wallMod = createWallCabinet(moduleWidth, isHob);
        wallMod.position.set(x, 0, mainRunZ - 0.11);
        root.add(wallMod);
      }
    }

    // Continuous Quartz Countertop & Backsplash across Main Run base cabinets
    const mainWorktopBays = Math.max(1, counterEndIdx - counterStartIdx + 1);
    const mainWorktopW = mainWorktopBays * moduleWidth;
    const mainWorktopCenterX =
      startX + ((counterStartIdx + counterEndIdx) / 2) * moduleWidth;

    const mainCounter = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(mainWorktopW + 0.01, 0.04, 0.63)),
      mats.countertop
    );
    mainCounter.position.set(mainWorktopCenterX, 0.88, mainRunZ + 0.015);
    enableShadows(mainCounter);
    root.add(mainCounter);

    const mainBacksplash = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(mainWorktopW, 0.58, 0.018)),
      mats.backsplash
    );
    mainBacksplash.position.set(mainWorktopCenterX, 1.18, backWallZ + 0.012);
    mainBacksplash.receiveShadow = true;
    root.add(mainBacksplash);

    // 2. Right Wing Return for L-Shape & U-Shape
    if (layoutId === 'l-shape' || layoutId === 'u-shape') {
      const returnBays = 3;
      const rightWingX = startX + (numBays - 1) * moduleWidth;

      // Side architectural wall for right return
      const rightWall = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.08, wallH, 2.5)),
        mats.wall
      );
      rightWall.position.set(rightWingX + 0.34, wallH / 2, mainRunZ + 0.9);
      rightWall.receiveShadow = true;
      root.add(rightWall);

      for (let r = 1; r <= returnBays; r++) {
        const rz = mainRunZ + r * moduleWidth;
        const hasSinkHere = r === 2;
        const rMod = createBaseModule(moduleWidth, r === 3, hasSinkHere, false);
        rMod.rotation.y = -Math.PI / 2;
        rMod.position.set(rightWingX, 0, rz);
        root.add(rMod);
      }

      const rightCounterLen = returnBays * moduleWidth;
      const rightCounter = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.63, 0.04, rightCounterLen + 0.02)),
        mats.countertop
      );
      rightCounter.position.set(
        rightWingX - 0.015,
        0.88,
        mainRunZ + rightCounterLen / 2 + 0.3
      );
      enableShadows(rightCounter);
      root.add(rightCounter);
    }

    // 3. Left Wing Return for U-Shape
    if (layoutId === 'u-shape') {
      const leftReturnBays = 3;
      const leftWingX = startX;

      for (let l = 1; l <= leftReturnBays; l++) {
        const lz = mainRunZ + l * moduleWidth;
        const lMod = createBaseModule(moduleWidth, l === 2, false, false);
        lMod.rotation.y = Math.PI / 2;
        lMod.position.set(leftWingX, 0, lz);
        root.add(lMod);
      }

      const leftCounterLen = leftReturnBays * moduleWidth;
      const leftCounter = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.65, 0.04, leftCounterLen + 0.02)),
        mats.countertop
      );
      leftCounter.position.set(
        leftWingX + 0.015,
        0.88,
        mainRunZ + leftCounterLen / 2 + 0.3
      );
      enableShadows(leftCounter);
      root.add(leftCounter);
    }

    // 4. Center Waterfall Island + Bar Seating for Island Kitchen
    if (layoutId === 'island') {
      const islandBays = Math.max(2, Math.min(4, numBays - 1));
      const islandW = islandBays * moduleWidth;
      const islandZ = mainRunZ + 1.48;
      const islandStartX = -islandW / 2 + moduleWidth / 2;

      for (let k = 0; k < islandBays; k++) {
        const ix = islandStartX + k * moduleWidth;
        const isIslandSink = k === 1;
        const iMod = createBaseModule(moduleWidth, !isIslandSink, isIslandSink, false);
        iMod.rotation.y = Math.PI;
        iMod.position.set(ix, 0, islandZ);
        root.add(iMod);
      }

      // Overhanging Island Stone Slab + Left/Right Waterfall Stone End Panels
      const islandDepth = 0.88;
      const islandTop = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(islandW + 0.08, 0.04, islandDepth)),
        mats.countertop
      );
      islandTop.position.set(0, 0.88, islandZ + 0.1);
      enableShadows(islandTop);
      root.add(islandTop);

      const waterfallGeo = trackGeo(new THREE.BoxGeometry(0.04, 0.9, islandDepth));
      const leftWaterfall = new THREE.Mesh(waterfallGeo, mats.countertop);
      leftWaterfall.position.set(-islandW / 2 - 0.02, 0.45, islandZ + 0.1);
      enableShadows(leftWaterfall);
      root.add(leftWaterfall);

      const rightWaterfall = new THREE.Mesh(waterfallGeo, mats.countertop);
      rightWaterfall.position.set(islandW / 2 + 0.02, 0.45, islandZ + 0.1);
      enableShadows(rightWaterfall);
      root.add(rightWaterfall);

      // Architectural Minimalist Bar Stools on front of Island
      const stoolCount = Math.min(3, islandBays);
      const stoolSeatGeo = trackGeo(new THREE.CylinderGeometry(0.17, 0.16, 0.04, 20));
      const stoolLegGeo = trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.62, 12));
      const stoolBaseGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.015, 20));

      for (let s = 0; s < stoolCount; s++) {
        const sx =
          stoolCount === 1
            ? 0
            : -((stoolCount - 1) * 0.65) / 2 + s * 0.65;
        const stoolGroup = new THREE.Group();
        stoolGroup.position.set(sx, 0, islandZ + 0.56);

        const base = new THREE.Mesh(stoolBaseGeo, mats.hardware);
        base.position.y = 0.008;
        stoolGroup.add(base);

        const post = new THREE.Mesh(stoolLegGeo, mats.hardware);
        post.position.y = 0.31;
        enableShadows(post);
        stoolGroup.add(post);

        const seat = new THREE.Mesh(stoolSeatGeo, mats.cabinetFront);
        seat.position.y = 0.63;
        enableShadows(seat);
        stoolGroup.add(seat);

        root.add(stoolGroup);
      }
    }
  }

  return {
    root,
    articulatedParts,
    disposeGeometries: () => {
      geometries.forEach((g) => g.dispose());
    },
  };
}
