import * as THREE from "three";

const BURST_COUNT = 8;
const PARTICLE_COUNT = 24;
const LIFETIME = 0.62;

export class RingParticles {
  constructor(scene) {
    this.scene = scene;
    this.bursts = [];
    this.nextBurst = 0;

    for (let index = 0; index < BURST_COUNT; index += 1) {
      const positions = new Float32Array(PARTICLE_COUNT * 3);
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      const material = new THREE.PointsMaterial({
        color: 0x9fffff,
        size: 0.12,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const points = new THREE.Points(geometry, material);
      points.visible = false;
      scene.add(points);
      this.bursts.push({ points, positions, velocities: new Float32Array(PARTICLE_COUNT * 3), age: LIFETIME });
    }
  }

  burst(position) {
    const burst = this.bursts[this.nextBurst];
    this.nextBurst = (this.nextBurst + 1) % this.bursts.length;
    burst.points.position.copy(position);
    burst.age = 0;
    burst.points.visible = true;
    burst.points.material.opacity = 0.95;

    for (let index = 0; index < PARTICLE_COUNT; index += 1) {
      const offset = index * 3;
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.2 + Math.random() * 2.3;
      burst.positions[offset] = 0;
      burst.positions[offset + 1] = 0;
      burst.positions[offset + 2] = 0;
      burst.velocities[offset] = Math.cos(angle) * speed;
      burst.velocities[offset + 1] = (Math.random() - 0.28) * speed;
      burst.velocities[offset + 2] = Math.sin(angle) * speed;
    }
    burst.points.geometry.attributes.position.needsUpdate = true;
  }

  update(delta) {
    for (const burst of this.bursts) {
      if (!burst.points.visible) continue;
      burst.age += delta;
      if (burst.age >= LIFETIME) {
        burst.points.visible = false;
        continue;
      }

      for (let index = 0; index < PARTICLE_COUNT; index += 1) {
        const offset = index * 3;
        burst.positions[offset] += burst.velocities[offset] * delta;
        burst.positions[offset + 1] += burst.velocities[offset + 1] * delta;
        burst.positions[offset + 2] += burst.velocities[offset + 2] * delta;
        burst.velocities[offset + 1] -= 2.2 * delta;
      }
      burst.points.material.opacity = 0.95 * (1 - burst.age / LIFETIME);
      burst.points.geometry.attributes.position.needsUpdate = true;
    }
  }

  dispose() {
    for (const burst of this.bursts) {
      this.scene.remove(burst.points);
      burst.points.geometry.dispose();
      burst.points.material.dispose();
    }
    this.bursts.length = 0;
  }
}