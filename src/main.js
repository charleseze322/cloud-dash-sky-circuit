import { Clock } from "three";
import { createScene } from "./game/scene.js";
import { Sky } from "./game/sky.js";
import { Track } from "./game/track.js";
import { Drone } from "./game/drone.js";
import { Input } from "./game/input.js";
import { Course } from "./game/course.js";
import { AudioFX } from "./game/audio.js";
import { RingParticles } from "./game/ring-particles.js";
import { PowerUps } from "./game/power-ups.js";
import { Zones } from "./game/zones.js";
import { RidePreviews } from "./game/ride-previews.js";
import { fetchTopScores, submitScore } from "./game/leaderboard.js";

const canvas = document.querySelector("#game-canvas");
const distanceValue = document.querySelector("#distance-value");
const scoreValue = document.querySelector("#score-value");
const multiplierValue = document.querySelector("#multiplier-value");
const bestScoreValue = document.querySelector("#best-score-value");
const laneValue = document.querySelector("#lane-value");
const loadingLabel = document.querySelector("#loading-label");
const intro = document.querySelector(".intro");
const startOverlay = document.querySelector("#start-overlay");
const crashOverlay = document.querySelector("#crash-overlay");
const startButton = document.querySelector("#start-button");
const replayButton = document.querySelector("#replay-button");
const changeRideButton = document.querySelector("#change-ride-button");
const hangarButton = document.querySelector("#hangar-button");
const finalScore = document.querySelector("#final-score");
const finalDistance = document.querySelector("#final-distance");
const finalBestScore = document.querySelector("#final-best-score");
const scoreForm = document.querySelector("#score-form");
const playerTag = document.querySelector("#player-tag");
const saveScoreButton = document.querySelector("#save-score-button");
const scoreStatus = document.querySelector("#score-status");
const leaderboardRows = document.querySelector("#leaderboard-rows");
const leaderboardStatus = document.querySelector("#leaderboard-status");
const refreshScoresButton = document.querySelector("#refresh-scores-button");
const zoneValue = document.querySelector("#zone-value");
const zoneNumber = document.querySelector("#zone-number");
const zoneName = document.querySelector("#zone-name");
const zoneAnnouncement = document.querySelector("#zone-announcement");
const { scene, camera, renderer, hemisphereLight, sunLight } = createScene(canvas);
const ridePreviews = new RidePreviews(renderer, canvas);
const sky = new Sky(scene);
const track = new Track(scene);
const drone = new Drone(scene);
const course = new Course(scene);
const audio = new AudioFX();
const ringParticles = new RingParticles(scene);
const powerUps = new PowerUps();
const powerUpStatuses = document.querySelectorAll(".powerup-status");
const RIDE_STORAGE_KEY = "cloud-dash-selected-ride-v1";
const RIDE_IDS = new Set(["aero-01", "stratos-x", "nimbus-9"]);

function loadSelectedRide() {
  try {
    const stored = window.localStorage.getItem(RIDE_STORAGE_KEY);
    return RIDE_IDS.has(stored) ? stored : "aero-01";
  } catch {
    return "aero-01";
  }
}

function saveSelectedRide(rideId) {
  try {
    window.localStorage.setItem(RIDE_STORAGE_KEY, rideId);
  } catch {
    // Storage can be unavailable in private or restricted browsing contexts.
  }
}

drone.selectRide(loadSelectedRide());
for (const button of document.querySelectorAll("[data-ride]")) {
  const selected = button.dataset.ride === drone.rideId;
  button.setAttribute("aria-pressed", String(selected));
  button.addEventListener("click", () => {
    if (state !== "ready" || !drone.selectRide(button.dataset.ride)) return;
    saveSelectedRide(drone.rideId);
    for (const rideButton of document.querySelectorAll("[data-ride]")) {
      rideButton.setAttribute("aria-pressed", String(rideButton === button));
    }
  });
}

const zones = new Zones({
  sky,
  track,
  fog: scene.fog,
  hemisphereLight,
  sunLight,
  onZoneChange: (zone, announce) => {
    zoneNumber.textContent = String(zone.number).padStart(2, "0");
    zoneName.textContent = zone.name;
    zoneValue.setAttribute("aria-label", `Zone ${zone.number}: ${zone.name}`);
    if (!announce) return;
    zoneAnnouncement.textContent = `ZONE ${String(zone.number).padStart(2, "0")} — ${zone.name}`;
    zoneAnnouncement.hidden = false;
    zoneAnnouncement.classList.remove("is-visible");
    void zoneAnnouncement.offsetWidth;
    zoneAnnouncement.classList.add("is-visible");
    window.clearTimeout(zoneAnnouncement.hideTimer);
    zoneAnnouncement.hideTimer = window.setTimeout(() => {
      zoneAnnouncement.classList.remove("is-visible");
      zoneAnnouncement.hidden = true;
    }, 2500);
    audio.playZoneChange(zone.number);
  },
});
const clock = new Clock();
const BASE_FOV = camera.fov;
const HOME_CAMERA_POSITION = camera.position.clone();
const BEST_SCORE_KEY = "cloud-dash-best-score-v1";
let elapsed = 0;
let hudTimer = 0;
let runTime = 0;
let distance = 0;
let score = 0;
let multiplier = 1;
let state = "ready";
let bestScore = loadBestScore();
let freezeRemaining = 0;
let shakeRemaining = 0;
let crashedRun = null;
let leaderboardGeneration = 0;
let leaderboardRequest = 0;
let scoreSaved = false;
let scoreSaving = false;

const BASE_SPEED = 18;
const SPEED_STEP = 2;
const MAX_SPEED = 32;
const MAX_MULTIPLIER = 8;

function loadBestScore() {
  try {
    const stored = Number(window.localStorage.getItem(BEST_SCORE_KEY));
    return Number.isSafeInteger(stored) && stored >= 0 ? stored : 0;
  } catch {
    return 0;
  }
}

const laneNames = ["LEFT LANE", "CENTER LANE", "RIGHT LANE"];
const input = new Input({
  onLaneChange: (direction) => {
    if (state !== "running") return;
    if (!drone.changeLane(direction)) return;
    audio.playWhoosh("lane");
    laneValue.textContent = laneNames[drone.laneIndex];
  },
  onJump: (source) => {
    if (state !== "running") {
      if (source === "space") startRun();
      return;
    }
    if (drone.hop()) audio.playWhoosh("hop");
  },
});

for (const button of document.querySelectorAll("[data-lane]")) {
  button.addEventListener("click", () => input.changeLane(Number(button.dataset.lane)));
}
document.querySelector("[data-jump]").addEventListener("click", () => input.jump());
startButton.addEventListener("click", startRun);
replayButton.addEventListener("click", startRun);
changeRideButton.addEventListener("click", openHangar);
hangarButton.addEventListener("click", openHangar);
crashOverlay.addEventListener("click", (event) => {
  if (event.target.closest(".leaderboard, button, a, input, select, textarea")) return;
  startRun();
});
playerTag.addEventListener("input", () => {
  playerTag.value = playerTag.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 3);
});
refreshScoresButton.addEventListener("click", () => refreshLeaderboard(leaderboardGeneration));
scoreForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (state !== "crashed" || !crashedRun || scoreSaving || scoreSaved || !scoreForm.reportValidity()) return;
  const generation = leaderboardGeneration;
  const run = crashedRun;
  scoreSaving = true;
  saveScoreButton.disabled = true;
  scoreStatus.textContent = "Saving score…";
  try {
    await submitScore({ player_tag: playerTag.value, ...run });
    if (generation !== leaderboardGeneration) return;
    scoreSaved = true;
    scoreStatus.textContent = "Score saved!";
    refreshLeaderboard(generation);
  } catch (error) {
    if (generation !== leaderboardGeneration) return;
    scoreStatus.textContent = error?.message === "Leaderboard not configured"
      ? "Leaderboard not configured. Your best is unchanged."
      : "Could not confirm save. Check connection before retrying; your best is unchanged.";
  } finally {
    if (generation === leaderboardGeneration) {
      scoreSaving = false;
      saveScoreButton.disabled = scoreSaved;
    }
  }
});

async function refreshLeaderboard(generation) {
  const request = ++leaderboardRequest;
  leaderboardStatus.textContent = "Loading leaderboard…";
  try {
    const scores = await fetchTopScores();
    if (generation !== leaderboardGeneration || request !== leaderboardRequest) return;
    leaderboardRows.replaceChildren();
    scores.forEach((entry, index) => {
      const row = document.createElement("tr");
      for (const value of [index + 1, entry.player_tag, entry.ride.toUpperCase(), entry.score, `${entry.distance}m`]) {
        const cell = document.createElement("td");
        cell.textContent = String(value);
        row.appendChild(cell);
      }
      leaderboardRows.appendChild(row);
    });
    leaderboardStatus.textContent = scores.length ? "" : "No scores yet. Be the first!";
  } catch (error) {
    if (generation !== leaderboardGeneration || request !== leaderboardRequest) return;
    leaderboardRows.replaceChildren();
    leaderboardStatus.textContent = error?.message === "Leaderboard not configured"
      ? "Leaderboard not configured. Your local best is still available."
      : "Leaderboard offline or unavailable. Your local best is still available.";
  }
}

function updateHud() {
  distanceValue.textContent = String(Math.floor(distance)).padStart(3, "0");
  scoreValue.textContent = String(Math.floor(score)).padStart(5, "0");
  multiplierValue.textContent = `x${multiplier}`;
  bestScoreValue.textContent = String(bestScore).padStart(5, "0");

  for (const status of powerUpStatuses) {
    const type = status.dataset.powerup;
    const active = powerUps.has(type);
    status.hidden = !active;
    if (!active) continue;

    const progress = powerUps.progress(type);
    const fill = status.querySelector(".powerup-fill");
    const time = status.querySelector(".powerup-time");
    const bar = status.querySelector(".powerup-meter");
    fill.style.transform = `scaleX(${progress})`;
    time.textContent = type === "shield" ? "1 HIT" : `${powerUps.secondsRemaining(type).toFixed(1)}s`;
    bar.setAttribute("aria-valuenow", String(Math.round(progress * 100)));
  }
}

function startRun() {
  if (state === "running") return;
  leaderboardGeneration += 1;
  audio.unlock();
  state = "running";
  runTime = 0;
  distance = 0;
  score = 0;
  multiplier = 1;
  powerUps.reset();
  zones.reset();
  drone.setOverdriveActive(false);
  freezeRemaining = 0;
  shakeRemaining = 0;
  camera.position.copy(HOME_CAMERA_POSITION);
  camera.fov = BASE_FOV;
  camera.updateProjectionMatrix();
  track.reset();
  drone.reset();
  course.reset();
  laneValue.textContent = laneNames[drone.laneIndex];
  intro.classList.add("is-hidden");
  startOverlay.hidden = true;
  crashOverlay.hidden = true;
  hangarButton.hidden = true;
  updateHud();
}

function openHangar() {
  if (state === "running" || state === "crash-freeze") return;
  leaderboardGeneration += 1;
  state = "ready";
  intro.classList.remove("is-hidden");
  startOverlay.hidden = false;
  crashOverlay.hidden = true;
  hangarButton.hidden = false;
}

function crashRun() {
  if (state !== "running") return;
  state = "crash-freeze";
  powerUps.reset();
  drone.clearShieldEffects();
  drone.setOverdriveActive(false);
  freezeRemaining = 0.12;
  shakeRemaining = 0.42;
  audio.playCrash();
  const runScore = Math.floor(score);
  crashedRun = { score: runScore, distance: Math.floor(distance), ride: drone.rideId };
  leaderboardGeneration += 1;
  scoreSaved = false;
  scoreSaving = false;
  saveScoreButton.disabled = false;
  scoreStatus.textContent = "";
  leaderboardRows.replaceChildren();
  leaderboardStatus.textContent = "Loading leaderboard…";
  if (runScore > bestScore) {
    bestScore = runScore;
    try {
      window.localStorage.setItem(BEST_SCORE_KEY, String(bestScore));
    } catch {
      // Storage can be unavailable in private or restricted browsing contexts.
    }
  }
  updateHud();
  finalScore.textContent = String(Math.floor(score)).padStart(5, "0");
  finalDistance.textContent = String(Math.floor(distance)).padStart(3, "0");
  finalBestScore.textContent = String(bestScore).padStart(5, "0");
}

function animate() {
  const delta = Math.min(clock.getDelta(), 0.05);
  elapsed += delta;
  hudTimer += delta;

  if (state !== "crash-freeze") sky.update(delta);
  if (state === "running") {
    runTime += delta;
    powerUps.update(delta);
    drone.setOverdriveActive(powerUps.has("overdrive"));
    const speedLevel = Math.floor(runTime / 10);
    const nextSpeed = Math.min(MAX_SPEED, BASE_SPEED + speedLevel * SPEED_STEP);
    if (nextSpeed > track.speed) audio.playSpeedUp();
    track.speed = nextSpeed;
    const speedRatio = (track.speed - BASE_SPEED) / (MAX_SPEED - BASE_SPEED);
    const powerUpFov = powerUps.has("overdrive") ? 3 : 0;
    camera.fov += (BASE_FOV + speedRatio * 7 + powerUpFov - camera.fov) * (1 - Math.exp(-2.2 * delta));
    camera.updateProjectionMatrix();
    const traveled = track.speed * delta;
    distance += traveled;
    score += traveled * multiplier * (powerUps.has("overdrive") ? 2 : 1);

    track.update(delta);
    drone.update(delta, elapsed);
    course.update(delta, track.speed);
    if (powerUps.has("magnet")) course.attractRings(drone.root, delta);
    scene.updateMatrixWorld(true);
    const collision = course.checkCollisions(drone.root, drone.ride.ringPickupRadius);
    if (collision.powerUps.length > 0) {
      for (const pickup of collision.powerUps) {
        powerUps.activate(pickup.type);
        if (pickup.type === "shield") drone.setShieldActive(true);
      }
      drone.setOverdriveActive(powerUps.has("overdrive"));
      updateHud();
    }
    if (collision.rings > 0) {
      for (const position of collision.ringPositions) {
        ringParticles.burst(position);
        audio.playRing(multiplier);
        score += 100 * multiplier * (powerUps.has("overdrive") ? 2 : 1);
        multiplier = Math.min(MAX_MULTIPLIER, multiplier + 1);
      }
      updateHud();
    }
    if (collision.barriers.length > 0) {
      if (powerUps.has("overdrive")) {
        for (const barrier of collision.barriers) course.consumeBarrier(barrier);
      } else if (powerUps.consumeShield()) {
        course.consumeBarrier(collision.barriers[0]);
        drone.shatterShield();
        if (collision.barriers.length > 1) crashRun();
      } else {
        crashRun();
      }
    }
    if (state === "running") zones.setDistance(distance);
  } else if (state === "ready") {
    drone.update(delta, elapsed);
  } else if (state === "crash-freeze") {
    freezeRemaining -= delta;
    if (freezeRemaining <= 0) {
      state = "crashed";
      crashOverlay.hidden = false;
      hangarButton.hidden = false;
      refreshLeaderboard(leaderboardGeneration);
    }
  }

  zones.update(delta);

  ringParticles.update(state === "crash-freeze" ? 0 : delta);
  if (state === "crashed" && shakeRemaining > 0) {
    shakeRemaining = Math.max(0, shakeRemaining - delta);
    const shake = 0.12 * shakeRemaining / 0.42;
    camera.position.x = HOME_CAMERA_POSITION.x + Math.sin(elapsed * 91) * shake;
    camera.position.y = HOME_CAMERA_POSITION.y + Math.cos(elapsed * 77) * shake * 0.55;
  } else if (state !== "crash-freeze") {
    camera.position.copy(HOME_CAMERA_POSITION);
  }

  if (state === "ready" && !startOverlay.hidden) ridePreviews.render(scene, camera, elapsed);
  else renderer.render(scene, camera);

  if (hudTimer >= 0.15) {
    updateHud();
    hudTimer = 0;
  }
}

renderer.setAnimationLoop(animate);
updateHud();
window.addEventListener("pagehide", () => {
  input.dispose();
  audio.dispose();
  ringParticles.dispose();
  ridePreviews.dispose();
  renderer.dispose();
});

loadingLabel.classList.add("is-hidden");