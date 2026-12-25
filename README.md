### Run Cloud Dash

Install dependencies with `npm install`, then start the game with `npm run dev`. Open the URL printed by the server.

### Optional Supabase leaderboard

Create a Supabase project and run the following in its SQL editor. This creates a publicly readable leaderboard and allows anonymous inserts only for valid-looking scores:

```sql
create table public.scores (
  id bigint generated always as identity primary key,
  player_tag text not null check (player_tag ~ '^[A-Z0-9]{3}$'),
  score integer not null check (score >= 0),
  distance integer not null check (distance >= 0),
  ride text not null check (ride in ('aero-01', 'stratos-x', 'nimbus-9'))
);
create index scores_score_desc_idx on public.scores (score desc);
alter table public.scores enable row level security;
grant select on public.scores to anon;
grant insert (player_tag, score, distance, ride) on public.scores to anon;
create policy "Public leaderboard" on public.scores for select to anon using (true);
create policy "Public score submissions" on public.scores for insert to anon with check (true);
```

The table must be exposed through Supabase's Data API. Before starting the native server, set the project's public URL and **anon/publishable** key in the server process environment. For example, in PowerShell:

```powershell
$env:VITE_SUPABASE_URL = 'https://YOUR_PROJECT.supabase.co' # Replace with the exact Project URL from Supabase
$env:VITE_SUPABASE_ANON_KEY = 'YOUR_PUBLIC_ANON_KEY'
npm run dev
```

Use the actual Project URL from the Supabase dashboard; the example is only a placeholder. Vite deployments can instead provide the same `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as build-time environment variables. The native server exposes these two public values at `/__cloud-dash/config`. Never use a service-role or secret key in either setting.

Without configuration or a network connection, the game still runs and keeps its best score in `localStorage` when browser storage is available. The leaderboard can be refreshed after connectivity returns. A failed or timed-out submission may have reached the server; retrying could create a duplicate.

Anonymous client-side scores are untrusted: anyone with the public key can submit fabricated scores. Use a trusted server and verification/rate limiting if competitive integrity is required.

### Leaderboard checks

On Windows, run `python tests\run-leaderboard-tests.py` to serve the project locally and execute the mocked leaderboard checks in headless Chrome. Run `python tests\run-leaderboard-tests.py ui` for crash-screen integration checks using a stub renderer. Set `CHROME_PATH` if Chrome is installed elsewhere. Alternatively, open `/tests/leaderboard.html` from the local server.