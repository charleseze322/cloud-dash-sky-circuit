const results = document.querySelector("#results");
const frame = document.querySelector("#game");
const checks = [];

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
  checks.push("PASS game initialized");
  win.Math.random = () => 0;
  let time = 0;
  Object.defineProperty(win.performance, "now", { value: () => { time += 60; return time; } });
  let submitted;
  win.fetch = async (url, options) => {
    if (url === "/__cloud-dash/config") return Response.json({ VITE_SUPABASE_URL: "https://example.supabase.co", VITE_SUPABASE_ANON_KEY: "public-key" });
    if (options.method === "POST") {
      submitted = JSON.parse(options.body);
      return new Response(null, { status: 201 });
    }
    return Response.json([{ player_tag: "C9X", ride: "aero-01", score: 123, distance: 45 }]);
  };
  doc.querySelector("#start-button").click();
  const overlay = doc.querySelector("#crash-overlay");
  for (let frameNumber = 0; frameNumber < 200 && overlay.hidden; frameNumber += 1) win.__testTick();
  await waitFor(() => !overlay.hidden, "flight did not crash");
  await waitFor(() => doc.querySelector("#leaderboard-rows tr"), "leaderboard did not load");
  doc.querySelector("#leaderboard-title").click();
  assert(!overlay.hidden, "leaderboard click triggered replay");
  assert(doc.querySelector("#leaderboard-rows").textContent.includes("C9X"), "leaderboard row missing");
  checks.push("PASS crash leaderboard and protected clicks");
  const tag = doc.querySelector("#player-tag");
  tag.value = "c9x";
  tag.dispatchEvent(new win.Event("input", { bubbles: true }));
  assert(tag.value === "C9X", "tag did not uppercase");
  doc.querySelector("#score-form").requestSubmit();
  await waitFor(() => doc.querySelector("#score-status").textContent === "Score saved!", "score was not saved");
  assert(submitted.player_tag === "C9X" && submitted.ride === "aero-01" && submitted.score >= 0, "wrong submission");
  assert(doc.querySelector("#save-score-button").disabled, "duplicate submission allowed");
  checks.push("PASS score submission and duplicate prevention");
  doc.querySelector("#replay-button").click();
  assert(overlay.hidden, "replay did not start");
  checks.push("PASS replay");

  win.fetch = async (url) => {
    if (url === "/__cloud-dash/config") return Response.json({ VITE_SUPABASE_URL: "https://example.supabase.co", VITE_SUPABASE_ANON_KEY: "public-key" });
    throw new Error("offline");
  };
  for (let frameNumber = 0; frameNumber < 200 && overlay.hidden; frameNumber += 1) win.__testTick();
  await waitFor(() => doc.querySelector("#leaderboard-status").textContent.includes("offline"), "offline state missing");
  assert(Number(win.localStorage.getItem("cloud-dash-best-score-v1")) >= submitted.score, "local best lost offline");
  checks.push("PASS offline fallback and local best");

  let resolveSave;
  win.fetch = async (url, options) => {
    if (url === "/__cloud-dash/config") return Response.json({ VITE_SUPABASE_URL: "https://example.supabase.co", VITE_SUPABASE_ANON_KEY: "public-key" });
    if (options.method === "POST") return new Promise((resolve) => { resolveSave = resolve; });
    return Response.json([]);
  };
  doc.querySelector("#score-form").requestSubmit();
  await waitFor(() => typeof resolveSave === "function", "pending save not started");
  doc.querySelector("#replay-button").click();
  for (let frameNumber = 0; frameNumber < 200 && overlay.hidden; frameNumber += 1) win.__testTick();
  assert(!overlay.hidden, "next run did not crash");
  resolveSave(new Response(null, { status: 201 }));
  await new Promise((resolve) => setTimeout(resolve, 100));
  assert(doc.querySelector("#score-status").textContent === "" && !doc.querySelector("#save-score-button").disabled, "old save changed new run");
  checks.push("PASS stale save ignored after replay");
  document.title = "PASS";
} catch (error) {
  checks.push(`FAIL ${error.message}`);
  document.title = "FAIL";
}
results.textContent = checks.join("\n");