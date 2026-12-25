const REQUEST_TIMEOUT = 5000;

async function request(url, options = {}, readJson = false) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    if (!response.ok) throw new Error("Leaderboard request failed");
    return readJson ? await response.json() : response;
  } finally {
    clearTimeout(timeout);
  }
}

async function getConfig() {
  const env = import.meta.env || {};
  let url = env.VITE_SUPABASE_URL;
  let key = env.VITE_SUPABASE_ANON_KEY;
  if (!url && !key) {
    try {
      const config = await request("/__cloud-dash/config", { cache: "no-store" }, true);
      url = config.VITE_SUPABASE_URL;
      key = config.VITE_SUPABASE_ANON_KEY;
    } catch {
      // The public configuration endpoint is only available on the native dev server.
    }
  }
  if (typeof url !== "string" || typeof key !== "string" || !url.trim() || !key.trim()) {
    throw new Error("Leaderboard not configured");
  }
  const base = new URL(url.trim());
  if (base.protocol !== "https:" && base.protocol !== "http:") throw new Error("Invalid leaderboard URL");
  return { base: base.href.replace(/\/$/, ""), key: key.trim() };
}

async function scoresRequest(query, options = {}, readJson = false) {
  const { base, key } = await getConfig();
  return request(`${base}/rest/v1/scores${query}`, {
    ...options,
    headers: { apikey: key, Authorization: `Bearer ${key}`, ...options.headers },
  }, readJson);
}

export async function fetchTopScores(limit = 5) {
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) throw new Error("Invalid leaderboard limit");
  const query = new URLSearchParams({ select: "player_tag,score,distance,ride", order: "score.desc", limit: String(limit) });
  const rows = await scoresRequest(`?${query}`, {}, true);
  if (!Array.isArray(rows) || rows.some((row) => !row || typeof row.player_tag !== "string" || typeof row.ride !== "string" || !Number.isSafeInteger(row.score) || row.score < 0 || !Number.isSafeInteger(row.distance) || row.distance < 0)) {
    throw new Error("Invalid leaderboard response");
  }
  return rows;
}

export async function submitScore({ player_tag, score, distance, ride }) {
  const tag = typeof player_tag === "string" ? player_tag.toUpperCase() : "";
  if (!/^[A-Z0-9]{3}$/.test(tag) || !Number.isSafeInteger(score) || score < 0 || !Number.isSafeInteger(distance) || distance < 0 || !["aero-01", "stratos-x", "nimbus-9"].includes(ride)) {
    throw new Error("Invalid score");
  }
  await scoresRequest("", {
    method: "POST",
    headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify({ player_tag: tag, score, distance, ride }),
  });
}