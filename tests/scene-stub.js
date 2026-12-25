import * as THREE from "three";

export function createScene() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xc5effb, 62, 210);
  const camera = new THREE.PerspectiveCamera(54, 1, 0.1, 420);
  camera.position.set(0, 8.5, 18);
  const hemisphereLight = new THREE.HemisphereLight(0xe4f9ff, 0x6a9cbb, 2.1);
  const sunLight = new THREE.DirectionalLight(0xffffff, 2.5);
  scene.add(hemisphereLight, sunLight);
  const renderer = {
    setAnimationLoop(callback) { window.__testTick = callback; },
    render() {},
    dispose() {},
  };
  return { scene, camera, renderer, hemisphereLight, sunLight };
}