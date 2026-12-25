import * as THREE from "three";

const TRACK_WIDTH = 12;
const SEGMENT_LENGTH = 20;
const SEGMENT_COUNT = 10;

function makeSegment(index) {
  const segment = new THREE.Group();
  segment.position.z = 10 - index * SEGMENT_LENGTH;

  const materials = { deck: [], surface: [], markings: [], glow: [], rails: [], center: [] };
  const deckMaterial = new THREE.MeshStandardMaterial({ color: 0x294e69, roughness: 0.72, metalness: 0.2 });
  materials.deck.push(deckMaterial);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(TRACK_WIDTH, 0.42, SEGMENT_LENGTH), deckMaterial);
  deck.position.y = -0.22;
  deck.receiveShadow = true;
  segment.add(deck);

  const surfaceMaterial = new THREE.MeshStandardMaterial({ color: 0x3c6b83, roughness: 0.56, metalness: 0.24 });
  materials.surface.push(surfaceMaterial);
  const surface = new THREE.Mesh(new THREE.BoxGeometry(TRACK_WIDTH - 0.4, 0.045, SEGMENT_LENGTH - 0.15), surfaceMaterial);
  surface.position.y = 0.012;
  segment.add(surface);

  const markingMaterial = new THREE.MeshBasicMaterial({ color: 0xdffaff });
  const glowMaterial = new THREE.MeshBasicMaterial({ color: 0x43f1fa });
  materials.markings.push(markingMaterial);
  materials.glow.push(glowMaterial);
  for (const x of [-1.5, 1.5]) {
    for (let z = -SEGMENT_LENGTH / 2 + 1; z < SEGMENT_LENGTH / 2; z += 4.2) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.018, 2.1), markingMaterial);
      dash.position.set(x, 0.045, z);
      segment.add(dash);
    }
  }

  for (const x of [-5.55, 5.55]) {
    const railMaterial = new THREE.MeshStandardMaterial({ color: 0xa2eaf2, emissive: 0x37a9c3, emissiveIntensity: 0.45, roughness: 0.32, metalness: 0.25 });
    materials.rails.push(railMaterial);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.45, SEGMENT_LENGTH), railMaterial);
    rail.position.set(x, 0.28, 0);
    segment.add(rail);

    for (let z = -SEGMENT_LENGTH / 2 + 2; z < SEGMENT_LENGTH / 2; z += 5) {
      const light = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.055, 0.55), glowMaterial);
      light.position.set(x, 0.54, z);
      segment.add(light);
    }
  }

  const centerMaterial = new THREE.MeshBasicMaterial({ color: 0x8cc9d7, transparent: true, opacity: 0.3 });
  materials.center.push(centerMaterial);
  const centerPulse = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.012, SEGMENT_LENGTH), centerMaterial);
  centerPulse.position.set(0, 0.04, 0);
  segment.add(centerPulse);
  return { segment, materials };
}

export class Track {
  constructor(scene) {
    this.speed = 18;
    this.segments = [];
    this.paletteMaterials = { deck: [], surface: [], markings: [], glow: [], rails: [], center: [] };
    for (let index = 0; index < SEGMENT_COUNT; index += 1) {
      const { segment, materials } = makeSegment(index);
      scene.add(segment);
      this.segments.push(segment);
      for (const key of Object.keys(this.paletteMaterials)) this.paletteMaterials[key].push(...materials[key]);
    }
  }

  setPalette(palette) {
    for (const material of this.paletteMaterials.deck) material.color.copy(palette.deckColor);
    for (const material of this.paletteMaterials.surface) material.color.copy(palette.surfaceColor);
    for (const material of this.paletteMaterials.markings) material.color.copy(palette.laneColor);
    for (const material of this.paletteMaterials.glow) material.color.copy(palette.glowColor);
    for (const material of this.paletteMaterials.center) material.color.copy(palette.laneColor);
    for (const material of this.paletteMaterials.rails) {
      material.color.copy(palette.railColor);
      material.emissive.copy(palette.railEmissive);
      material.emissiveIntensity = palette.railGlow;
    }
  }

  reset() {
    this.speed = 18;
    this.segments.forEach((segment, index) => {
      segment.position.z = 10 - index * SEGMENT_LENGTH;
    });
  }

  update(delta) {
    for (const segment of this.segments) {
      segment.position.z += this.speed * delta;
      if (segment.position.z > SEGMENT_LENGTH) {
        const furthest = Math.min(...this.segments.map((item) => item.position.z));
        segment.position.z = furthest - SEGMENT_LENGTH;
      }
    }
  }
}