import * as THREE from "three";

export function createScene(canvas) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xc5effb, 62, 210);

  const camera = new THREE.PerspectiveCamera(54, window.innerWidth / window.innerHeight, 0.1, 420);
  camera.position.set(0, 8.5, 18);
  camera.lookAt(0, 1.4, -18);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const hemisphereLight = new THREE.HemisphereLight(0xe4f9ff, 0x6a9cbb, 2.1);
  scene.add(hemisphereLight);
  const sunLight = new THREE.DirectionalLight(0xffffff, 2.5);
  sunLight.position.set(-24, 38, 18);
  scene.add(sunLight);

  const resize = () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
  };
  window.addEventListener("resize", resize);

  return { scene, camera, renderer, hemisphereLight, sunLight };
}