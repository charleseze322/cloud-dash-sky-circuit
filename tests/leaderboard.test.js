import { fetchTopScores, submitScore } from "../src/game/leaderboard.js";

const results = document.querySelector("#results");
const originalFetch = window.fetch;
const checks = [];

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function check(name, run) {
  try {
    await run();
    checks.push(`PASS ${name}`);
  } catch (error) {
    checks.push(`FAIL ${name}: ${error.message}`);
  }
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });
}

function mockSupabase(handler) {
  window.fetch = async (url, options) => {
    if (url === "/__cloud-dash/config") return jsonResponse({ VITE_SUPABASE_URL: "https://example.supabase.co", VITE_SUPABASE_ANON_KEY: "public-key" });
    return handler(url, options);
  };
}

await check("ordered top five and public headers", async () => {
  mockSupabase((url, options) => {
    const parsed = new URL(url);
    assert(parsed.pathname === "/rest/v1/scores", "wrong endpoint");
    assert(parsed.searchParams.get("order") === "score.desc", "wrong ordering");
    assert(parsed.searchParams.get("limit") === "5", "wrong default limit");
    assert(options.headers.apikey === "public-key" && options.headers.Authorization === "Bearer public-key", "wrong headers");
    return jsonResponse([{ player_tag: "C9X", ride: "aero-01", score: 100, distance: 50 }]);
  });
  const rows = await fetchTopScores();
  assert(rows.length === 1 && rows[0].player_tag === "C9X", "wrong rows");
});

await check("custom limit", async () => {
  mockSupabase((url) => {
    assert(new URL(url).searchParams.get("limit") === "3", "wrong limit");
    return jsonResponse([]);
  });
  await fetchTopScores(3);
});

await check("submission normalizes tag and sends run snapshot", async () => {
  mockSupabase((url, options) => {
    const body = JSON.parse(options.body);
    assert(options.method === "POST", "wrong method");
    assert(body.player_tag === "C9X" && body.score === 123 && body.distance === 45 && body.ride === "nimbus-9", "wrong payload");
    return new Response(null, { status: 201 });
  });
  await submitScore({ player_tag: "c9x", score: 123, distance: 45, ride: "nimbus-9" });
});

await check("invalid submissions and limits are rejected before network", async () => {
  let called = false;
  window.fetch = async () => { called = true; throw new Error("unexpected fetch"); };
  for (const action of [() => fetchTopScores(0), () => submitScore({ player_tag: "A!", score: 1, distance: 2, ride: "aero-01" }), () => submitScore({ player_tag: "ABC", score: -1, distance: 2, ride: "aero-01" })]) {
    let rejected = false;
    try { await action(); } catch { rejected = true; }
    assert(rejected, "invalid input accepted");
  }
  assert(!called, "network called for invalid input");
});

await check("missing configuration and network errors reject safely", async () => {
  window.fetch = async () => jsonResponse({});
  let rejected = false;
  try { await fetchTopScores(); } catch { rejected = true; }
  assert(rejected, "missing configuration accepted");
  mockSupabase(() => { throw new Error("offline"); });
  rejected = false;
  try { await fetchTopScores(); } catch { rejected = true; }
  assert(rejected, "network failure accepted");
});

await check("bad server responses are rejected", async () => {
  mockSupabase(() => jsonResponse({ error: "denied" }, 403));
  let rejected = false;
  try { await fetchTopScores(); } catch { rejected = true; }
  assert(rejected, "HTTP error accepted");
  mockSupabase(() => jsonResponse([{ player_tag: "ABC", ride: "aero-01", score: "bad", distance: 1 }]));
  rejected = false;
  try { await fetchTopScores(); } catch { rejected = true; }
  assert(rejected, "malformed rows accepted");
});

await check("stalled requests are aborted", async () => {
  const originalSetTimeout = window.setTimeout;
  window.setTimeout = (callback, delay, ...args) => originalSetTimeout(callback, delay === 5000 ? 0 : delay, ...args);
  try {
    mockSupabase((url, options) => new Promise((resolve, reject) => {
      options.signal.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
    }));
    let rejected = false;
    try { await fetchTopScores(); } catch { rejected = true; }
    assert(rejected, "stalled request was not aborted");
  } finally {
    window.setTimeout = originalSetTimeout;
  }
});

window.fetch = originalFetch;
results.textContent = checks.join("\n");
document.title = checks.some((check) => check.startsWith("FAIL")) ? "FAIL" : "PASS";