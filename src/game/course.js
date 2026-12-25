import * as THREE from "three";

const LANES = [-3, 0, 3];
const ROW_SPACING = 33;
const INITIAL_ROWS = [-45, -78, -111];
const POWER_UP_TYPES = ["shield", "magnet", "overdrive"];

function makeBarrier(lane, z) {
  const root = new THREE.Group();
  root.position.set(lane, 0, z);

  const barrier = new THREE.Mesh(
    new THREE.BoxGeometry(2.25, 0.9, 1.2),
    new THREE.MeshStandardMaterial({
      color: 0xff805f,
      emissive: 0x8c2915,
      emissiveIntensity: 0.5,
      metalness: 0.28,
      roughness: 0.35,
    }),
  );
  barrier.position.y = 0.46;
  root.add(barrier);

  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(2.28, 0.12, 0.035),
    new THREE.MeshBasicMaterial({ color: 0xfff0cc }),
  );
  stripe.position.set(0, 0.62, 0.62);
  root.add(stripe);
  return root;
}

function makeRing(lane, z) {
  const root = new THREE.Group();
  root.position.set(lane, 1.35, z);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.82, 0.105, 12, 32),
    new THREE.MeshStandardMaterial({
      color: 0xaaffff,
      emissive: 0x00ddeb,
      emissiveIntensity: 2.2,
      metalness: 0.24,
      roughness: 0.2,
    }),
  );
  root.add(ring);

  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 12, 8),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
  );
  root.add(core);
  return root;
}

function makePowerUp(type, lane, z) {
  const root = new THREE.Group();
  root.position.set(lane, 1.45, z);

  if (type === "shield") {
    const material = new THREE.MeshStandardMaterial({
      color: 0x9cffff,
      emissive: 0x00cce8,
      emissiveIntensity: 2.2,
      metalness: 0.28,
      roughness: 0.2,
    });
    root.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.68), material));
  } else if (type === "magnet") {
    const material = new THREE.MeshStandardMaterial({
      color: 0x80eaff,
      emissive: 0x087dff,
      emissiveIntensity: 2.4,
      metalness: 0.3,
      roughness: 0.18,
    });
    const torus = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.14, 12, 32), material);
    root.add(torus);
    root.add(new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })));
  } else {
    const material = new THREE.MeshStandardMaterial({
      color: 0xfff3d0,
      emissive: 0xffc13b,
      emissiveIntensity: 2.1,
      metalness: 0.35,
      roughness: 0.18,
    });
    const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.7), material);
    diamond.scale.set(0.88, 1.25, 0.88);
    root.add(diamond);
  }

  return root;
}

function disposeObject(root) {
  root.traverse((child) => {
    if (!child.isMesh) return;
    child.geometry.dispose();
    const materials = Array.isArray(child.material) ? child.material : [child.material];
    for (const material of materials) material.dispose();
  });
}

function shuffledLanes() {
  const lanes = [...LANES];
  for (let index = lanes.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [lanes[index], lanes[swapIndex]] = [lanes[swapIndex], lanes[index]];
  }
  return lanes;
}

export class Course {
  constructor(scene) {
    this.scene = scene;
    this.items = [];
    this.reset();
  }

  addItem(kind, lane, z, type = null) {
    const root = kind === "barrier" ? makeBarrier(lane, z) : kind === "ring" ? makeRing(lane, z) : makePowerUp(type, lane, z);
    this.scene.add(root);
    this.items.push({ kind, type, root, previousZ: z });
  }

  spawnRow(z) {
    const lanes = shuffledLanes();
    const blockedCount = Math.random() < 0.58 ? 1 : 2;
    const blocked = new Set(lanes.slice(0, blockedCount));
    for (const lane of blocked) this.addItem("barrier", lane, z);

    const openLanes = LANES.filter((lane) => !blocked.has(lane));
    const ringLane = openLanes[Math.floor(Math.random() * openLanes.length)];
    this.addItem("ring", ringLane, z);

    if (Math.random() < 0.2) {
      const otherOpenLanes = openLanes.filter((lane) => lane !== ringLane);
      const pickupLane = otherOpenLanes.length
        ? otherOpenLanes[Math.floor(Math.random() * otherOpenLanes.length)]
        : ringLane;
      const pickupZ = otherOpenLanes.length ? z : z - 6;
      const type = POWER_UP_TYPES[Math.floor(Math.random() * POWER_UP_TYPES.length)];
      this.addItem("powerUp", pickupLane, pickupZ, type);
    }
  }

  reset() {
    this.clear();
    this.distance = 0;
    this.nextSpawnDistance = ROW_SPACING;
    for (const z of INITIAL_ROWS) this.spawnRow(z);
  }

  update(delta, speed) {
    const movement = speed * delta;
    this.distance += movement;

    for (const item of this.items) {
      item.previousZ = item.root.position.z;
      item.root.position.z += movement;
      if (item.kind === "ring") item.root.rotation.z += delta * 1.8;
      if (item.kind === "powerUp") {
        item.root.rotation.y += delta * 0.9;
        item.root.rotation.x += delta * 0.25;
      }
    }

    while (this.distance >= this.nextSpawnDistance) {
      const furthestZ = Math.min(...this.items.map((item) => item.root.position.z));
      this.spawnRow(furthestZ - ROW_SPACING);
      this.nextSpawnDistance += ROW_SPACING;
    }

    for (let index = this.items.length - 1; index >= 0; index -= 1) {
      if (this.items[index].root.position.z <= 24) continue;
      this.removeItem(index);
    }
  }

  checkCollisions(playerRoot, ringPickupRadius = 0) {
    const halfExtents = playerRoot.userData.collisionHalfExtents ?? new THREE.Vector3(0.72, 0.42, 0.78);
    const collisionCenter = playerRoot.position.clone();
    collisionCenter.y -= 0.18;
    const playerBox = new THREE.Box3().setFromCenterAndSize(collisionCenter, halfExtents.clone().multiplyScalar(2));
    const ringPlayerBox = playerBox.clone().expandByScalar(ringPickupRadius);
    const rings = [];
    const powerUps = [];
    const barriers = [];

    for (const item of this.items) {
      const itemBox = new THREE.Box3().setFromObject(item.root);
      const movement = item.root.position.z - item.previousZ;
      itemBox.min.z = Math.min(itemBox.min.z, itemBox.min.z - movement);
      itemBox.max.z = Math.max(itemBox.max.z, itemBox.max.z - movement);
      const targetBox = item.kind === "ring" ? ringPlayerBox : playerBox;
      if (!targetBox.intersectsBox(itemBox)) continue;
      const position = item.root.getWorldPosition(new THREE.Vector3());
      if (item.kind === "barrier") barriers.push(item);
      else if (item.kind === "ring") rings.push({ item, position });
      else powerUps.push({ item, type: item.type, position });
    }

    const ringPositions = [];
    for (const ring of rings) {
      ringPositions.push(ring.position);
      const index = this.items.indexOf(ring.item);
      if (index !== -1) this.removeItem(index);
    }
    for (const powerUp of powerUps) {
      const index = this.items.indexOf(powerUp.item);
      if (index !== -1) this.removeItem(index);
    }
    return { crashed: barriers.length > 0, barriers, rings: rings.length, ringPositions, powerUps };
  }

  attractRings(playerRoot, delta) {
    const easing = 1 - Math.exp(-4.5 * delta);
    for (const item of this.items) {
      if (item.kind !== "ring" || Math.abs(item.root.position.z - playerRoot.position.z) > 30) continue;
      item.root.position.x += (playerRoot.position.x - item.root.position.x) * easing;
      item.root.position.y += (playerRoot.position.y + 0.1 - item.root.position.y) * easing;
    }
  }

  consumeBarrier(item) {
    if (item.kind !== "barrier") return;
    const index = this.items.indexOf(item);
    if (index !== -1) this.removeItem(index);
  }

  removeItem(index) {
    const [item] = this.items.splice(index, 1);
    this.scene.remove(item.root);
    disposeObject(item.root);
  }

  clear() {
    for (let index = this.items.length - 1; index >= 0; index -= 1) this.removeItem(index);
  }
}