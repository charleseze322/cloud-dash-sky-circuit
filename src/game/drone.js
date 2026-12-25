import * as THREE from "three";

const LANES = [-3, 0, 3];
const FLOOR_HEIGHT = 1.24;

function standard(color, options = {}) {
  return new THREE.MeshStandardMaterial({ color, metalness: 0.62, roughness: 0.28, ...options });
}

function addMesh(parent, geometry, material, position, rotation = [0, 0, 0], scale = [1, 1, 1]) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.rotation.set(...rotation);
  mesh.scale.set(...scale);
  parent.add(mesh);
  return mesh;
}

function createDroneModel() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const shell = standard(0xf4fdff, { metalness: 0.7, roughness: 0.22 });
  const shadowShell = standard(0x82acc0, { metalness: 0.65, roughness: 0.3 });
  const cyan = new THREE.MeshStandardMaterial({ color: 0x9fffff, emissive: 0x10d8ee, emissiveIntensity: 2.1, metalness: 0.25, roughness: 0.2 });
  const dark = standard(0x193d56, { metalness: 0.78, roughness: 0.3 });

  addMesh(body, new THREE.CapsuleGeometry(0.39, 1.05, 5, 10), shell, [0, 0, 0], [Math.PI / 2, 0, 0]);
  addMesh(body, new THREE.ConeGeometry(0.34, 0.78, 10), shell, [0, 0.015, -0.88], [-Math.PI / 2, 0, 0]);
  addMesh(body, new THREE.BoxGeometry(0.57, 0.12, 0.72), shadowShell, [0, -0.23, 0.28]);
  addMesh(body, new THREE.BoxGeometry(2.5, 0.14, 0.5), shell, [0, -0.015, 0.35], [0, 0, 0.035]);
  addMesh(body, new THREE.BoxGeometry(0.055, 0.035, 0.93), cyan, [0, 0.31, -0.08]);
  addMesh(body, new THREE.BoxGeometry(0.43, 0.055, 0.22), dark, [0, 0.31, 0.45]);

  for (const side of [-1, 1]) {
    addMesh(body, new THREE.BoxGeometry(0.13, 0.25, 0.38), shadowShell, [side * 1.12, 0.06, 0.44], [0, 0, -side * 0.16]);
    addMesh(body, new THREE.CylinderGeometry(0.1, 0.14, 0.2, 8), dark, [side * 1.35, 0.02, 0.3]);

    const rotor = new THREE.Group();
    rotor.position.set(side * 1.35, 0.15, 0.3);
    body.add(rotor);
    const ring = addMesh(rotor, new THREE.TorusGeometry(0.38, 0.055, 8, 20), cyan, [0, 0, 0], [Math.PI / 2, 0, 0]);
    ring.material = cyan;
    addMesh(rotor, new THREE.BoxGeometry(0.62, 0.035, 0.07), shell, [0, 0.07, 0]);
    addMesh(rotor, new THREE.BoxGeometry(0.07, 0.035, 0.62), shell, [0, 0.07, 0]);
    addMesh(body, new THREE.SphereGeometry(0.11, 12, 8), cyan, [side * 1.24, 0.09, -0.68]);
    addMesh(body, new THREE.BoxGeometry(0.48, 0.07, 0.07), cyan, [side * 0.32, 0.08, 0.78]);
  }

  return { root, body };
}

function createInterceptorModel() {
  const body = new THREE.Group();
  const shell = standard(0xf4fdff, { metalness: 0.76, roughness: 0.2 });
  const shadowShell = standard(0x668da5, { metalness: 0.68, roughness: 0.28 });
  const cyan = new THREE.MeshStandardMaterial({ color: 0x9fffff, emissive: 0x10d8ee, emissiveIntensity: 2.4, metalness: 0.25, roughness: 0.18 });
  const dark = standard(0x193d56, { metalness: 0.78, roughness: 0.3 });

  addMesh(body, new THREE.CapsuleGeometry(0.32, 1.08, 5, 10), shell, [0, 0, 0.02], [Math.PI / 2, 0, 0]);
  addMesh(body, new THREE.ConeGeometry(0.29, 0.9, 12), shell, [0, 0.01, -0.99], [-Math.PI / 2, 0, 0]);
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 1.42);
  wingShape.lineTo(2.12, -0.76);
  wingShape.lineTo(1.04, -0.53);
  wingShape.lineTo(0, -0.17);
  wingShape.lineTo(-1.04, -0.53);
  wingShape.lineTo(-2.12, -0.76);
  wingShape.closePath();
  const wings = new THREE.Mesh(new THREE.ShapeGeometry(wingShape), shell);
  wings.rotation.x = -Math.PI / 2;
  wings.position.y = -0.12;
  body.add(wings);
  addMesh(body, new THREE.BoxGeometry(1.5, 0.07, 0.1), shadowShell, [0, -0.075, 0.28]);
  addMesh(body, new THREE.BoxGeometry(0.055, 0.045, 1.12), cyan, [0, 0.285, -0.08]);

  for (const side of [-1, 1]) {
    addMesh(body, new THREE.CylinderGeometry(0.18, 0.22, 0.48, 12), dark, [side * 0.58, 0.02, 0.62], [Math.PI / 2, 0, 0]);
    addMesh(body, new THREE.CylinderGeometry(0.1, 0.16, 0.42, 12), cyan, [side * 0.58, 0.02, 0.99], [Math.PI / 2, 0, 0]);
    addMesh(body, new THREE.BoxGeometry(0.64, 0.06, 0.12), cyan, [side * 1.31, 0.015, 0.12], [0, 0, -side * 0.12]);
  }

  return { root: new THREE.Group(), body };
}

function createCruiserModel() {
  const body = new THREE.Group();
  const shell = standard(0xf4fdff, { metalness: 0.72, roughness: 0.24 });
  const shadowShell = standard(0x82acc0, { metalness: 0.65, roughness: 0.3 });
  const cyan = new THREE.MeshStandardMaterial({ color: 0x9fffff, emissive: 0x10d8ee, emissiveIntensity: 2.25, metalness: 0.25, roughness: 0.18 });
  const dark = standard(0x193d56, { metalness: 0.78, roughness: 0.3 });

  addMesh(body, new THREE.CapsuleGeometry(0.63, 0.82, 6, 12), shell, [0, 0, 0.06], [Math.PI / 2, 0, 0]);
  addMesh(body, new THREE.ConeGeometry(0.5, 0.62, 12), shell, [0, 0.015, -0.74], [-Math.PI / 2, 0, 0]);
  addMesh(body, new THREE.BoxGeometry(0.82, 0.14, 0.72), shadowShell, [0, -0.37, 0.25]);
  addMesh(body, new THREE.BoxGeometry(0.65, 0.07, 0.12), cyan, [0, 0.48, -0.05]);

  for (const side of [-1, 1]) {
    addMesh(body, new THREE.BoxGeometry(0.72, 0.12, 0.32), dark, [side * 0.91, -0.04, 0.32], [0, 0, -side * 0.12]);
    const stabilizer = addMesh(body, new THREE.TorusGeometry(0.48, 0.075, 10, 28), cyan, [side * 1.3, 0.03, 0.32]);
    stabilizer.rotation.z = side * 0.12;
    addMesh(body, new THREE.SphereGeometry(0.13, 12, 8), cyan, [side * 0.95, 0.04, -0.62]);
  }

  return { root: new THREE.Group(), body };
}

const RIDES = {
  "aero-01": { create: createDroneModel, laneResponse: 8.5, bankAngle: 0.09, bankLimit: 0.3, hopGravity: 18, ringPickupRadius: 0, visualRadius: 1.8, hoverAmount: 0.045 },
  "stratos-x": { create: createInterceptorModel, laneResponse: 11.5, bankAngle: 0.12, bankLimit: 0.38, hopGravity: 18, ringPickupRadius: 0, visualRadius: 2.18, hoverAmount: 0.035 },
  "nimbus-9": { create: createCruiserModel, laneResponse: 7.8, bankAngle: 0.075, bankLimit: 0.26, hopGravity: 15.2, ringPickupRadius: 0.35, visualRadius: 1.92, hoverAmount: 0.055 },
};

export function createRidePreviewModel(rideId) {
  return RIDES[rideId]?.create().body ?? null;
}

function disposeObject(root) {
  root.traverse((child) => {
    if (!child.isMesh) return;
    child.geometry.dispose();
    const materials = Array.isArray(child.material) ? child.material : [child.material];
    for (const material of materials) material.dispose();
  });
}

export class Drone {
  constructor(scene) {
    this.laneIndex = 1;
    this.targetX = LANES[this.laneIndex];
    this.hopHeight = 0;
    this.hopVelocity = 0;
    this.rotors = [];
    this.root = new THREE.Group();
    this.root.position.set(this.targetX, FLOOR_HEIGHT, 0);
    this.root.userData.collisionHalfExtents = new THREE.Vector3(0.72, 0.42, 0.78);
    scene.add(this.root);

    const bubbleGeometry = new THREE.SphereGeometry(1.72, 24, 16);
    this.shieldBubble = new THREE.Mesh(
      bubbleGeometry,
      new THREE.MeshBasicMaterial({ color: 0x54dfff, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }),
    );
    this.shieldWire = new THREE.Mesh(
      bubbleGeometry,
      new THREE.MeshBasicMaterial({ color: 0x9ef8ff, transparent: true, opacity: 0.52, wireframe: true, depthWrite: false }),
    );
    this.shieldVisual = new THREE.Group();
    this.shieldVisual.add(this.shieldBubble, this.shieldWire);
    this.shieldVisual.visible = false;
    scene.add(this.shieldVisual);

    this.overdriveVisual = new THREE.Group();
    this.overdriveVisual.add(new THREE.Mesh(
      new THREE.SphereGeometry(1.78, 18, 12),
      new THREE.MeshBasicMaterial({ color: 0xffe7a0, transparent: true, opacity: 0.16, wireframe: true, depthWrite: false }),
    ));
    this.overdriveVisual.add(new THREE.Mesh(
      new THREE.TorusGeometry(1.62, 0.035, 8, 40),
      new THREE.MeshBasicMaterial({ color: 0xfff0b5, transparent: true, opacity: 0.72, depthWrite: false }),
    ));
    this.overdriveVisual.visible = false;
    scene.add(this.overdriveVisual);
    this.selectRide("aero-01");

    this.shatterFlash = new THREE.Mesh(
      new THREE.SphereGeometry(1, 18, 12),
      new THREE.MeshBasicMaterial({ color: 0xb9ffff, transparent: true, opacity: 0, wireframe: true, depthWrite: false }),
    );
    this.shatterFlash.visible = false;
    scene.add(this.shatterFlash);
    this.shatterRemaining = 0;
    this.shieldActive = false;
  }

  selectRide(rideId) {
    const ride = RIDES[rideId];
    if (!ride) return false;
    if (this.rideId === rideId) return true;
    if (this.body) {
      this.root.remove(this.body);
      disposeObject(this.body);
    }
    this.rideId = rideId;
    this.ride = ride;
    const model = ride.create();
    this.body = model.body;
    this.root.add(this.body);
    const visualScale = ride.visualRadius / 1.72;
    this.shieldVisual.scale.setScalar(visualScale);
    this.overdriveVisual.scale.setScalar(visualScale);
    return true;
  }

  changeLane(direction) {
    const nextLane = THREE.MathUtils.clamp(this.laneIndex + Math.sign(direction), 0, LANES.length - 1);
    if (nextLane === this.laneIndex) return false;
    this.laneIndex = nextLane;
    this.targetX = LANES[this.laneIndex];
    return true;
  }

  hop() {
    if (this.hopHeight > 0 || this.hopVelocity > 0) return false;
    this.hopVelocity = 7.6;
    return true;
  }

  reset() {
    this.laneIndex = 1;
    this.targetX = LANES[this.laneIndex];
    this.hopHeight = 0;
    this.hopVelocity = 0;
    this.root.position.set(this.targetX, FLOOR_HEIGHT, 0);
    this.root.rotation.set(0, 0, 0);
    this.body.position.set(0, 0, 0);
    this.body.rotation.set(0, 0, 0);
    this.clearShieldEffects();
    this.setOverdriveActive(false);
  }

  setShieldActive(active) {
    this.shieldActive = active;
    this.shieldVisual.visible = active;
    this.shieldVisual.position.copy(this.root.position);
  }

  setOverdriveActive(active) {
    this.overdriveVisual.visible = active;
    this.overdriveVisual.position.copy(this.root.position);
  }

  shatterShield() {
    this.setShieldActive(false);
    this.shatterRemaining = 0.3;
    this.shatterFlash.visible = true;
    this.shatterFlash.position.copy(this.root.position);
    this.shatterFlash.scale.setScalar(0.55 * this.ride.visualRadius / 1.72);
    this.shatterFlash.material.opacity = 0.9;
  }

  clearShieldEffects() {
    this.shieldActive = false;
    this.shieldVisual.visible = false;
    this.shatterRemaining = 0;
    this.shatterFlash.visible = false;
    this.shatterFlash.material.opacity = 0;
  }

  update(delta, elapsed) {
    const laneOffset = this.targetX - this.root.position.x;
    const easing = 1 - Math.exp(-this.ride.laneResponse * delta);
    this.root.position.x += laneOffset * easing;
    this.root.position.y = FLOOR_HEIGHT + this.hopHeight;
    this.hopHeight += this.hopVelocity * delta;
    this.hopVelocity -= this.ride.hopGravity * delta;
    if (this.hopHeight <= 0) {
      this.hopHeight = 0;
      this.hopVelocity = 0;
    }

    const bank = -Math.sign(laneOffset) * Math.min(Math.abs(laneOffset) * this.ride.bankAngle, this.ride.bankLimit);
    this.root.rotation.z += (bank - this.root.rotation.z) * easing;
    this.root.rotation.y += (Math.sign(laneOffset) * 0.055 - this.root.rotation.y) * easing;
    this.body.position.y = Math.sin(elapsed * 3.8) * this.ride.hoverAmount;
    this.body.rotation.x = Math.sin(elapsed * 1.9) * 0.018;

    this.shieldVisual.position.copy(this.root.position);
    this.shieldVisual.rotation.y = elapsed * 0.18;
    this.shieldBubble.material.opacity = 0.15 + Math.sin(elapsed * 8) * 0.025;
    this.overdriveVisual.position.copy(this.root.position);
    this.overdriveVisual.rotation.y = elapsed * 0.2;
    this.overdriveVisual.children[0].material.opacity = 0.12 + Math.sin(elapsed * 10) * 0.045;
    if (this.shatterRemaining > 0) {
      this.shatterRemaining = Math.max(0, this.shatterRemaining - delta);
      const progress = 1 - this.shatterRemaining / 0.3;
      this.shatterFlash.position.copy(this.root.position);
      this.shatterFlash.scale.setScalar((0.55 + progress * 1.65) * this.ride.visualRadius / 1.72);
      this.shatterFlash.material.opacity = 0.9 * (1 - progress);
      this.shatterFlash.visible = this.shatterRemaining > 0;
    }
  }
}