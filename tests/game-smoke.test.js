const results = document.querySelector("#results");
const frame = document.querySelector("#game");
const checks = [];
const frameErrors = [];

frame.contentWindow.addEventListener("error", (event) => frameErrors.push(event.message));
frame.contentWindow.addEventListener("unhandledrejection", (event) => frameErrors.push(String(event.reason)));

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function waitFor(predicate, message) {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    if (predicate()) return;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(message);
}

try {
  await waitFor(() => frame.contentDocument?.querySelector("#loading-label")?.classList.contains("is-hidden"), "game did not initialize");
  const win = frame.contentWindow;
  const doc = frame.contentDocument;
  assert(doc.querySelector("#loading-label").classList.contains("is-hidden"), "game did not initialize");
  assert(!doc.querySelector("#score-form, #player-tag"), "online score submission form remains");
  checks.push("PASS game initialized without online score submission");

  win.Math.random = () => 0;
  let time = 0;
  Object.defineProperty(win.performance, "now", { value: () => { time += 60; return time; } });
  const overlay = doc.querySelector("#crash-overlay");
  doc.querySelector("#start-button").click();
  for (let frameNumber = 0; frameNumber < 200 && overlay.hidden; frameNumber += 1) win.__testTick();
  await waitFor(() => !overlay.hidden, "flight did not crash");

  const best = Number(win.localStorage.getItem("cloud-dash-best-score-v1"));
  const displayedBest = Number(doc.querySelector("#best-score-value").textContent);
  const finalBest = Number(doc.querySelector("#final-best-score").textContent);
  const runScore = Number(doc.querySelector("#final-score").textContent);
  assert(Number.isSafeInteger(best) && best >= runScore, "best score was not saved locally");
  assert(displayedBest === best && finalBest === best, "best-score HUD and crash summary disagree");
  checks.push("PASS crash saves and displays local best score");

  doc.querySelector("#replay-button").click();
  assert(overlay.hidden, "replay did not start");
  assert(Number(doc.querySelector("#best-score-value").textContent) === best, "replay lost the local best score");
  checks.push("PASS replay retains local best score");

  frame.contentWindow.location.reload();
  await waitFor(() => frame.contentDocument?.querySelector("#loading-label")?.classList.contains("is-hidden"), "game did not reload");
  assert(Number(frame.contentDocument.querySelector("#best-score-value").textContent) === best, "local best did not persist across reload");
  checks.push("PASS local best persists across reload");
  document.title = "PASS";
} catch (error) {
  checks.push(`FAIL ${error.message}: ${frameErrors.join("; ") || frame.contentDocument?.body.textContent.trim()}`);
  document.title = "FAIL";
}

results.textContent = checks.join("\n");