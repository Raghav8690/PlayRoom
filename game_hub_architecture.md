# Game hub architecture

**Status** · The Playroom gateway, catalogue and first four games are implemented. The deployment targets below use the Playroom names.

**Decision** · Give players one site and a catalogue. Use one public Cloudflare Worker as the gateway and a dedicated Worker for each game that needs a server. Serve the pages and game assets directly from the hub. Keep a solo game entirely in the browser until it needs shared state or independent hosting.

Playroom has **two Workers and four playable games**. Fake Expert keeps its room Worker. [Escape Your Past](escape_your_past.md), [Perfect Cut](perfect_cut.md) and [One Move](one_move.md) run locally in the browser. All four games can open directly from a shared link.

## What happens when someone chooses a game

```mermaid
flowchart LR
    B[Browser] -->|Pages and files| A[Hub static assets]
    A --> H[Catalogue]
    H -->|Play solo| E[Escape Your Past in the browser]
    H -->|Play solo| C[Perfect Cut in the browser]
    H -->|Play solo| M[One Move in the browser]
    H -->|Play with friends| F[Fake Expert in the browser]
    F -->|Room HTTP and WebSocket upgrade| G[Game hub Worker]
    G -->|FAKE_EXPERT service binding| W[Fake Expert Worker]
    W -->|Room code| R[PrivateRoom Durable Object]
    G -.->|Future game API| N[Another game Worker]
```

1. At `/`, show each playable game's title, one-line hook, player count, control hints and Play link. Put Escape Your Past first and keep Fake Expert easy to find. Hide unreleased games. A catalogue visit should load neither game engine nor room client.
2. **Escape Your Past** opens its own page. The browser reads the challenge seed, records movement, plays ghosts and stores personal bests. A friend can open the same challenge without a room or an account.
3. **Fake Expert** opens its own page. Create, join, resume and socket requests go through the gateway to the existing Worker. That Worker selects the room. The room owns the connection and game state. Opening the menu alone creates no room.
4. **Perfect Cut** reads a daily or shared seed, clips polygons, scores each cut and draws share images in the browser. The catalogue includes its cover art and a short guide.
5. **One Move** loads ten fixed boards and simulates a single marble launch with Matter. The browser stores clears, skips and face preferences. A local invitation screen lets the player share a game link or skip without sharing.
6. **All games** takes the player back to the catalogue. Each game handles leaving an active session, releasing input, animation, audio and sockets. Browser Back, refresh and a pasted link must work without visiting the catalogue first.

### Why this split

Cloudflare [HTTP Service Bindings](https://developers.cloudflare.com/workers/runtime-apis/bindings/service-bindings/http/) let the gateway forward the original request privately within the account. A game backend can ship or roll back independently. The hub never needs to interpret a vote, run a simulation or know a game's storage schema.

Direct [static asset delivery](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) keeps routine page and file requests off the Worker invocation budget. Use the existing Workers Static Assets workflow for the static hosting proposed in the [solo guide](viral_solo_web_games%20%281%29.md). A second Pages project would add an origin and a release step.

The trade-off is that frontend releases share one hub deployment. A gateway error can affect every dynamic game. Keep routing small, test it separately and keep the static catalogue independent of API health. If a game later needs its own frontend release schedule, consider a [separately deployed frontend](https://developers.cloudflare.com/workers/framework-guides/web-apps/microfrontends/) behind its existing path. Confirm asset routing and measure request volume before switching.

## Routing contract

Use separate Vite HTML entries with directory indexes, each with its own title, preview image and client bundle. Use [automatic trailing slashes](https://developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/). Let matched files load first and [run the gateway first](https://developers.cloudflare.com/workers/static-assets/routing/worker-script/) for `/api/*`. Remove the catch-all SPA fallback from the new hub. Unknown paths must stay distinguishable from a successful game load.

| Public request | Owner and behaviour |
| --- | --- |
| `GET /` | Static hub catalogue. A valid legacy `/?room=ABC234` opens the Fake Expert join screen via a client-side location replacement. |
| `GET /games/fake-expert/?room=ABC234` | Static Fake Expert entry. Prefill the code. With no code, use the existing home and recovery flow. |
| `GET /games/escape-your-past/?v=4&seed=12345` | Static solo entry. Parse only this game's challenge parameters. |
| `GET /games/one-move/?v=2&board=1&score=500&seed=0` | Static physics game. The browser checks local unlocks before opening the seeded challenge. |
| `GET /games/perfect-cut/?v=1&mode=five&seed=12345` | Static puzzle entry. The browser selects the shapes and checks the optional target. |
| `POST /api/rooms` | Gateway → `FAKE_EXPERT` → create a room. |
| `POST /api/rooms/:code/join` or `…/resume` | Same binding, original body, cookie and response. |
| `GET /api/rooms/:code/socket?seat=…&audio=1` | Same binding, original upgrade. Return the upstream `101` and socket intact. |
| `/api/games/<slug>/…` | Reserved for future backends. Register each exact prefix, allowed methods and binding in code before use. No Escape Your Past endpoint in v1. |
| Unknown game, file or API | Return `404`. Give players a way back to the catalogue on missing pages. Never serve HTML as an API success. |

The existing [room router](worker/index.ts) checks `Origin` against the request URL. [Seat cookies](worker/room.ts) are scoped to `/api/rooms/<code>/`. Keep the URL, scheme, method, headers, query and body intact. Match `/api/rooms` and its slash-delimited descendants only. Use the binding directly and return its response unchanged.

```ts
if (path === '/api/rooms' || path.startsWith('/api/rooms/')) {
  return await env.FAKE_EXPERT.fetch(request)
}
```

Wrap the dispatch in error handling. A binding failure returns `503` for that API with a retry message. Preserve upstream errors and `Set-Cookie`. Never retry a room creation automatically, redirect an upgrade, cache a room response, or relay individual socket messages through the gateway. Handle platform quota errors in the client too. Use a fixed routing table, never a destination URL or binding name supplied by a player.

## Ownership and isolation

| Component | Responsibility |
| --- | --- |
| Hub | Catalogue metadata, navigation, static delivery, explicit routing and generic failure UI. No game state, central database or room directory. |
| Fake Expert | Retain [the current private-room lifecycle](docs/private-room/README.md), `worker/index.ts`, `worker/room.ts`, `worker/game/`, `worker/content/` and the `ROOMS` binding. Keep one SQLite-backed `PrivateRoom` per code, [hibernating sockets](https://developers.cloudflare.com/durable-objects/best-practices/websockets/), deadlines and cleanup alarms. |
| Solo game | Own its input, rules, seeded randomness, rendering, audio, saves, replay and public share format. Treat scores as local and editable. |
| Future game service | Own its permissions, bindings, storage, migrations and protocol. Add a service for a concrete need such as real-time sessions or verified scores. |

- Only Fake Expert builds the view for each recipient. Host privileges add no visibility. Never expose another player's role, secret topic, private guess or pending ballot before the rules permit it. Keep decks, aliases, credentials and raw room state out of client builds, hub data and logs.
- Keep room recovery in the [existing client](src/room-cache.ts). A stored room must never redirect a catalogue or solo visitor. Namespace solo saves and reset only the selected game's keys. A shared origin lets scripts access the same browser storage. Ship trusted first-party game code only and isolate any future untrusted integration on a separate origin.
- Keep personal data out of links and operational logs. Record route templates, status, latency and binding failures without raw URLs, bodies, cookies or socket payloads. Never send room credentials to a different game service.

## Repository and deployment plan

Use this repository and npm lockfile. Keep the working Fake Expert code in place during the first migration. The following paths are proposed additions.

```text
src/hub/                       catalogue and navigation
src/games/escape-your-past/     isolated solo client
src/games/perfect-cut/         browser puzzle, scoring and share card
src/games/one-move/            launch physics, board layouts and scoring
games/<slug>/index.html        Vite game entry, alongside the root hub entry
worker/hub/index.ts            public gateway
wrangler.hub.jsonc             hub assets and service bindings
tests/unit/                    routing, challenge and game rules
tests/integration/             browser navigation, rooms, cookies and upgrades
tests/load/                    multiplayer capacity scenarios
```

Keep `shared/` for public protocol types. Reuse helpers once two games have a real use for them. Build a small catalogue from checked-in records containing slug, title, hook, player count, input modes, artwork and availability. Validate unique slugs and built entry paths in CI. Keep binding targets out of the public records.

### Environment mapping

| Environment | Public Worker | Its `FAKE_EXPERT` binding targets | Room storage |
| --- | --- | --- | --- |
| Local | Wrangler primary | Local auxiliary Worker | Local emulation |
| Development | `playroom-development` | `fake-expert-development` | Existing development namespace |
| Production | `playroom` | `fake-expert` | Existing production namespace |

Changing the configured Worker name targets a separate deployment. Keep previous URLs available while validating the new [workers.dev addresses](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/). [Declare bindings in each environment](https://developers.cloudflare.com/workers/wrangler/environments/). The routing settings in `wrangler.hub.jsonc` are shown below.

```json
{
  "name": "playroom",
  "main": "worker/hub/index.ts",
  "assets": { "directory": "./dist", "run_worker_first": ["/api/*"] },
  "services": [{ "binding": "FAKE_EXPERT", "service": "fake-expert" }],
  "env": {
    "development": {
      "name": "playroom-development",
      "services": [{ "binding": "FAKE_EXPERT", "service": "fake-expert-development" }]
    }
  }
}
```

Keep the existing [Wrangler configuration](wrangler.jsonc), Worker identities, class name and migration history with Fake Expert. Never copy the room binding onto the hub. Do not create a second room namespace during cutover.

### Migration in small releases

1. **Protect the existing game.** Capture create, join, resume, vote, expiry and invite tests on the current app. Confirm which hostname players use and whether the public route can be reassigned. Keep the current release available throughout validation.
2. **Build the catalogue and entries.** Make `npm run build` emit the hub and game pages under `dist/`. First move the legacy standalone build and the existing Worker's asset directory together to `dist-legacy/` so a release cannot publish the hub over the old home by accident. Audit root-relative images, audio and CSS. Scope game assets and keep the solo engine out of Fake Expert. Update [Copy invite](src/PrivateRoom.tsx) to generate the canonical game path. Accept one six-character room code, uppercase it and drop unrelated parameters on legacy links.
3. **Connect the gateway locally.** Add the hub configuration and run both Workers with [Wrangler's multi-Worker mode](https://developers.cloudflare.com/workers/local-development/multi-workers/). Once those files exist, use `npx wrangler dev --local -c wrangler.hub.jsonc -c wrangler.jsonc`. Keep `make run` and npm scripts documented when changing them.
4. **Stage and verify.** Extend the [current workflow](.github/workflows/ci-cd.yml). Pull requests test and build only. On `develop`, deploy a changed backend before its caller, then test the development hub. Keep the old protocol compatible with open clients. Configure the new Worker names and deployment permissions before enabling the jobs.
5. **Cut over on release.** After development passes, verify Free account headroom, then follow the existing `main` release process. Prefer preserving the public origin. On a new hostname, cookies and local recovery keys stay on the old origin. Keep legacy sessions and invites working there until active rooms drain. Never migrate tokens through URLs. If the old hostname must continue serving invites, retain a narrow compatibility entry and document that public exception.
6. **Restrict and monitor.** Once the legacy address can retire, remove the standalone asset build and direct public routes from the game service. Disable its [workers.dev](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/) and [version URLs](https://developers.cloudflare.com/workers/versions-and-deployments/version-urls/), then verify binding access. Track Worker requests and [Durable Object usage](https://developers.cloudflare.com/durable-objects/platform/pricing/) across the account. Stay on Free and validate capacity before claiming a player limit.

**Rollback** · Keep the previous hub build and gateway version together. Restore them or switch the public route back to the working standalone app. Leave room data intact. Roll back a service only to a version compatible with the stored state and connected clients.

## Verification

**Local feasibility check, 14 December 2026.** A temporary Wrangler 4.128.0 setup used placeholder HTML and a copy of the current room code. Forwarding game files through the binding returned HTTP 500 in that setup. Direct hub assets served both game pages, a challenge URL, an invite URL and a sample script with 200. Unknown routes returned 404. The binding passed create, join and resume, preserved the seat cookie path, rejected a foreign origin with 403 and returned a 101 upgrade followed by a two-player snapshot. This covers routing only. The real frontend migration, hosted environment and load tests remain open.

Before release, run `npm test`, `npm run build` and the following integration checks.

- [ ] Open and refresh all games directly. Test legacy invites, saved seats, two tabs, the Back button, unknown slugs and missing files.
- [ ] Finish a four-player private match through the hub. Check role-specific payloads including the host's, locked votes, disconnect, resume, hibernation, alarms and expiry. Apply the relevant [design acceptance cases](Fake_Expert_Game_Design.md#15-testing-and-acceptance-criteria) to the [current rules](README.md).
- [ ] Simulate a failed game binding. The hub and solo play still work. No request falls through to a different game. Development cannot reach production rooms.
- [ ] Inspect build contents, network requests and logs. A solo retry makes no API call. Check multiplayer latency, errors and storage writes against the [release phase](phases.md#6-verify-capacity-and-release).

## Order of work

Follow the [priority list](viral_solo_web_games%20%281%29.md). Keep Fake Expert available throughout. Build one new game at a time.

| Priority | Games | Decision |
| --- | --- | --- |
| P0 | Escape Your Past | Validate the ghost mechanic, then ship retry and seeded sharing. |
| P1 | Perfect Cut | Playtest the static prototype and compare daily scores on different devices. |
| P2 | One Move | Playtest all 30 boards, touch controls and score challenges. |
| P2 | The Game Is Lying | Next on the shortlist. |
| P3 | Something Has Changed, Escape the Algorithm, One Second, The Floor Is Disappearing | Backlog. Provision no infrastructure yet. |

For the next game, create a temporary `<game_name>.md`, register its page and assets, decide whether it needs a service and add acceptance tests. Every game must include a **How to play** section on its own page. Explain the goal, controls, first move, key rules and how to win or lose. Include a short guide in the catalogue as well. Check that a new player can open the game directly on a phone and find the instructions before starting. Enable the card once its link and guide work. Move durable decisions into maintained documentation and tests before retiring the temporary brief.
