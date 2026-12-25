import * as THREE from "three";
import { createRidePreviewModel } from "./drone.js";

const RIDE_IDS = ["aero-01", "stratos-x", "nimbus-9"];

function disposeObject(root) {
  root.traverse((child) => {
    if (!child.isMesh) return;
    child.geometry.dispose();
    const materials = Array.isArray(child.material) ? child.material : [child.material];
    for (const material of materials) material.dispose();
  });
}

export class RidePreviews {
  constructor(renderer, canvas) {
    this.renderer = renderer;
    this.canvas = canvas;
    this.previews = RIDE_IDS.map((rideId) => {
      const element = document.querySelector(`[data-ride-preview="${rideId}"]`);
      const scene = new THREE.Scene();
      scene.add(new THREE.HemisphereLight(0xe9fbff, 0x547b99, 2.2));
      const keyLight = new THREE.DirectionalLight(0xffffff, 2.6);
      keyLight.position.set(-3, 5, 5);
      scene.add(keyLight);
      const model = createRidePreviewModel(rideId);
      scene.add(model);
      const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 30);
      camera.position.set(0, 1.2, 4.2);
      camera.lookAt(0, 0, 0);
      return { element, scene, camera, model };
    });
  }

  render(scene, camera, elapsed) {
    this.renderer.autoClear = true;
    this.renderer.render(scene, camera);
    const canvasBounds = this.canvas.getBoundingClientRect();
    const canvasWidth = canvasBounds.width;
    const canvasHeight = canvasBounds.height;
    if (canvasWidth <= 0 || canvasHeight <= 0) return;

    this.renderer.autoClear = false;
    this.renderer.setScissorTest(true);
    for (const [index, preview] of this.previews.entries()) {
      const bounds = preview.element.getBoundingClientRect();
      const left = Math.max(bounds.left, canvasBounds.left);
      const top = Math.max(bounds.top, canvasBounds.top);
      const right = Math.min(bounds.right, canvasBounds.right);
      const bottom = Math.min(bounds.bottom, canvasBounds.bottom);
      if (right <= left || bottom <= top) continue;

      const x = left - canvasBounds.left;
      const y = canvasHeight - (bottom - canvasBounds.top);
      const width = right - left;
      const height = bottom - top;
      preview.camera.aspect = width / height;
      preview.camera.updateProjectionMatrix();
      preview.model.rotation.y = elapsed * 0.34 + index * 0.18;
      preview.model.rotation.x = -0.06;
      this.renderer.setViewport(x, y, width, height);
      this.renderer.setScissor(x, y, width, height);
      this.renderer.clearDepth();
      this.renderer.render(preview.scene, preview.camera);
    }
    this.renderer.setScissorTest(false);
    this.renderer.setViewport(0, 0, canvasWidth, canvasHeight);
    this.renderer.autoClear = true;
  }

  dispose() {
    for (const preview of this.previews) disposeObject(preview.model);
  }
}