import * as THREE from "three";

const cloudMaterial = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  roughness: 1,
  transparent: true,
  opacity: 0.72,
  depthWrite: false,
});
const cloudGeometry = new THREE.SphereGeometry(1, 12, 9);
const skyUniforms = {
  horizonColor: { value: new THREE.Color(0xd1f2fa) },
  zenithColor: { value: new THREE.Color(0x33a6eb) },
  sunColor: { value: new THREE.Color(0xfff9df) },
};

function makeCloud(x, y, z, scale) {
  const cloud = new THREE.Group();
  cloud.position.set(x, y, z);
  const puffs = [
    [-1.25, 0, 0, 1.2], [-0.45, 0.32, 0, 1.48],
    [0.55, 0.22, 0.08, 1.35], [1.32, -0.05, 0, 1.05],
  ];
  for (const [px, py, pz, size] of puffs) {
    const puff = new THREE.Mesh(cloudGeometry, cloudMaterial);
    puff.position.set(px * scale, py * scale, pz * scale);
    puff.scale.set(size * scale, size * 0.5 * scale, size * 0.72 * scale);
    cloud.add(puff);
  }
  return cloud;
}

export class Sky {
  constructor(scene) {
    this.clouds = [];
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(390, 32, 20),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: skyUniforms,
        vertexShader: `
          varying vec3 vDirection;
          void main() {
            vec4 worldPosition = modelMatrix * vec4(position, 1.0);
            vDirection = normalize(worldPosition.xyz - cameraPosition);
            gl_Position = projectionMatrix * viewMatrix * worldPosition;
          }
        `,
        fragmentShader: `
          uniform vec3 horizonColor;
          uniform vec3 zenithColor;
          uniform vec3 sunColor;
          varying vec3 vDirection;
          void main() {
            float height = normalize(vDirection).y;
            float gradient = smoothstep(-0.18, 0.82, height);
            vec3 sky = mix(horizonColor, zenithColor, gradient);
            vec3 sunDirection = normalize(vec3(-0.42, 0.53, -0.72));
            float glow = pow(max(dot(normalize(vDirection), sunDirection), 0.0), 18.0);
            sky = mix(sky, sunColor, glow * 0.72);
            gl_FragColor = vec4(sky, 1.0);
          }
        `,
      }),
    );
    scene.add(dome);
    this.uniforms = skyUniforms;
    this.cloudMaterial = cloudMaterial;
    this.driftSpeed = 2.1;

    const cloudPositions = [
      [-31, 25, -28, 4.1], [29, 21, -48, 3.3], [37, 30, -104, 4.8],
      [-42, 29, -126, 3.7], [5, 27, -168, 4.4], [-9, 20, -73, 2.8],
    ];
    for (const [x, y, z, scale] of cloudPositions) {
      const cloud = makeCloud(x, y, z, scale);
      scene.add(cloud);
      this.clouds.push(cloud);
    }
  }

  setPalette(palette) {
    this.uniforms.horizonColor.value.copy(palette.skyHorizon);
    this.uniforms.zenithColor.value.copy(palette.skyZenith);
    this.uniforms.sunColor.value.copy(palette.sunColor);
    this.cloudMaterial.color.copy(palette.cloudColor);
    this.cloudMaterial.opacity = palette.cloudOpacity;
  }

  update(delta) {
    for (const cloud of this.clouds) {
      cloud.position.z += delta * this.driftSpeed;
      if (cloud.position.z > 42) cloud.position.z -= 220;
    }
  }
}