import * as THREE from "three";

const TRANSITION_DURATION = 2;
const COLOR_KEYS = [
  "skyHorizon", "skyZenith", "sunColor", "cloudColor", "fogColor",
  "hemiSky", "hemiGround", "sunLight", "deckColor", "surfaceColor",
  "laneColor", "railColor", "railEmissive", "glowColor",
];

const ZONES = [
  {
    number: 1,
    name: "CLOUD DECK",
    distance: 0,
    palette: {
      skyHorizon: 0xd1f2fa, skyZenith: 0x33a6eb, sunColor: 0xfff9df,
      cloudColor: 0xffffff, cloudOpacity: 0.72, cloudSpeed: 2.1,
      fogColor: 0xc5effb, fogNear: 62, fogFar: 210,
      hemiSky: 0xe4f9ff, hemiGround: 0x6a9cbb, hemiIntensity: 2.1,
      sunLight: 0xffffff, sunIntensity: 2.5,
      deckColor: 0x294e69, surfaceColor: 0x3c6b83, laneColor: 0xdffaff,
      railColor: 0xa2eaf2, railEmissive: 0x37a9c3, railGlow: 0.45, glowColor: 0x43f1fa,
    },
  },
  {
    number: 2,
    name: "GOLDEN STRATOS",
    distance: 500,
    palette: {
      skyHorizon: 0xffb579, skyZenith: 0x586eae, sunColor: 0xffe6bd,
      cloudColor: 0xffeadb, cloudOpacity: 0.76, cloudSpeed: 2.5,
      fogColor: 0xf0b79e, fogNear: 58, fogFar: 200,
      hemiSky: 0xffd5bd, hemiGround: 0x735b7b, hemiIntensity: 1.75,
      sunLight: 0xffd4ae, sunIntensity: 2.1,
      deckColor: 0x384d70, surfaceColor: 0x566d8b, laneColor: 0xfff0ce,
      railColor: 0xffe2ad, railEmissive: 0xffa64c, railGlow: 0.72, glowColor: 0xffd77b,
    },
  },
  {
    number: 3,
    name: "NEON STRATOSPHERE",
    distance: 1000,
    palette: {
      skyHorizon: 0x283d83, skyZenith: 0x101735, sunColor: 0x879eff,
      cloudColor: 0x97baff, cloudOpacity: 0.44, cloudSpeed: 3.1,
      fogColor: 0x172450, fogNear: 46, fogFar: 175,
      hemiSky: 0x667fe0, hemiGround: 0x172348, hemiIntensity: 1.2,
      sunLight: 0x9caeff, sunIntensity: 1.35,
      deckColor: 0x101d46, surfaceColor: 0x172a5b, laneColor: 0x8ffaff,
      railColor: 0x59dfff, railEmissive: 0x087dff, railGlow: 1.65, glowColor: 0x1cecff,
    },
  },
  {
    number: 4,
    name: "SOLAR APEX",
    distance: 1500,
    palette: {
      skyHorizon: 0xeb58b7, skyZenith: 0x151d59, sunColor: 0xffa8e1,
      cloudColor: 0xffb8e9, cloudOpacity: 0.56, cloudSpeed: 5.2,
      fogColor: 0x402b78, fogNear: 42, fogFar: 168,
      hemiSky: 0xe28adb, hemiGround: 0x211c57, hemiIntensity: 1.45,
      sunLight: 0xffa8df, sunIntensity: 1.6,
      deckColor: 0x211844, surfaceColor: 0x34245f, laneColor: 0xffb8f5,
      railColor: 0xff81df, railEmissive: 0xc725ff, railGlow: 2.1, glowColor: 0xff54d9,
    },
  },
].map((zone) => ({ ...zone, palette: makePalette(zone.palette) }));

function makePalette(values) {
  const palette = { ...values };
  for (const key of COLOR_KEYS) palette[key] = new THREE.Color(values[key]);
  return palette;
}

function clonePalette(palette) {
  const clone = { ...palette };
  for (const key of COLOR_KEYS) clone[key] = palette[key].clone();
  return clone;
}

export class Zones {
  constructor({ sky, track, fog, hemisphereLight, sunLight, onZoneChange }) {
    this.sky = sky;
    this.track = track;
    this.fog = fog;
    this.hemisphereLight = hemisphereLight;
    this.sunLight = sunLight;
    this.onZoneChange = onZoneChange;
    this.zoneIndex = 0;
    this.current = clonePalette(ZONES[0].palette);
    this.start = clonePalette(this.current);
    this.target = clonePalette(this.current);
    this.elapsed = TRANSITION_DURATION;
    this.applyPalette();
    this.onZoneChange?.(this.zone, false);
  }

  get zone() {
    return ZONES[this.zoneIndex];
  }

  setDistance(distance) {
    let nextIndex = 0;
    for (let index = 1; index < ZONES.length; index += 1) {
      if (distance >= ZONES[index].distance) nextIndex = index;
    }
    if (nextIndex !== this.zoneIndex) this.transitionTo(nextIndex, true);
  }

  transitionTo(index, announce, force = false) {
    if (!force && index === this.zoneIndex) return;
    this.zoneIndex = index;
    this.start = clonePalette(this.current);
    this.target = clonePalette(ZONES[index].palette);
    this.elapsed = 0;
    this.onZoneChange?.(this.zone, announce);
  }

  reset() {
    this.transitionTo(0, false, true);
  }

  update(delta) {
    if (this.elapsed >= TRANSITION_DURATION) return;
    this.elapsed = Math.min(TRANSITION_DURATION, this.elapsed + delta);
    const progress = this.elapsed / TRANSITION_DURATION;
    const eased = progress * progress * (3 - 2 * progress);
    for (const key of COLOR_KEYS) this.current[key].copy(this.start[key]).lerp(this.target[key], eased);
    for (const key of Object.keys(this.current)) {
      if (COLOR_KEYS.includes(key)) continue;
      this.current[key] = THREE.MathUtils.lerp(this.start[key], this.target[key], eased);
    }
    this.applyPalette();
  }

  applyPalette() {
    const palette = this.current;
    this.sky.setPalette(palette);
    this.sky.driftSpeed = palette.cloudSpeed;
    this.track.setPalette(palette);
    this.fog.color.copy(palette.fogColor);
    this.fog.near = palette.fogNear;
    this.fog.far = palette.fogFar;
    this.hemisphereLight.color.copy(palette.hemiSky);
    this.hemisphereLight.groundColor.copy(palette.hemiGround);
    this.hemisphereLight.intensity = palette.hemiIntensity;
    this.sunLight.color.copy(palette.sunLight);
    this.sunLight.intensity = palette.sunIntensity;
  }
}