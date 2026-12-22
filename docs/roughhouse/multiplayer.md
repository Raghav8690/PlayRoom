# Roughhouse · Multiplayer and repository choices

[Build plan](README.md) · [Physics contract](physics.md) · [Test sheet](playtest.md)

## Hosting decision

Keep the PlayRoom hub and the game page on Cloudflare. Run the proposed Colyseus and Rapier simulation in **one separate Node process** for the first test. One room owns one physics world and one match clock. A continuous 30 Hz brawl has a different workload from Fake Expert’s turn deadlines. The design calls for Node in section 9. This is a deliberate exception to the Worker-per-backend default in the [hub plan](../../game_hub_architecture.md).

| Traffic | Proposed owner | Boundary |
| --- | --- | --- |
| `/games/roughhouse/` and `/games/roughhouse/?room=CAKE42` | Existing static asset pipeline | Serve the shell, instructions, room entry and lazy 3D runtime. Open an invite in preview. Wait for Join. |
| Private create, join and resume | Roughhouse Node service over HTTPS | Use a fixed environment-specific service origin, its private matchmaker and seat reservations. Only advertise the short code to friends. |
| Continuous input and room state | Direct Colyseus WebSocket over WSS to the same service | Keep the hub out of simulation traffic. Use the SDK’s connection path for the pinned version. |
| `/api/rooms`, its descendants and `/?room=…` | Existing Fake Expert flow | Keep the binding, route, legacy redirect, credentials and Durable Objects unchanged. |

**Why the explicit game URL matters.** [Hub startup](../../src/hub/index.tsx) already treats a six-character invitation at the site root as Fake Expert. Both games may legitimately have CAKE42. A Roughhouse link must include its own path. Never include a name, session token or seat secret in a share link. Use only the clean game path in canonical metadata and the sitemap.

The direct origin is the simplest test option. Allow only the expected game origins in the room service and check upgrade origins as well as HTTP requests. Configure a distinct dev service and restrict production to its own host. Never accept a server address from an invitation. Do not forward Fake Expert cookies. If a same-origin gateway is needed later, introduce a reviewed, exact `/api/games/roughhouse/` route with an explicit upstream, upgrade tests and separate development configuration. The existing service binding targets Fake Expert.

## Repositories to use

| Component | Choice and upstream | Reuse | Check in 01 |
| --- | --- | --- | --- |
| Rendering | [Three.js](https://github.com/mrdoob/three.js) · MIT | Perspective camera, shared materials and [GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html) for the eventual rig. Start with primitives. | Build a small scene through Vite. Mount and dispose it twice without duplicate canvases or listeners. |
| Physics | [Rapier](https://github.com/dimforge/rapier) · Apache-2.0 | Use the [JavaScript 3D bindings](https://rapier.rs/docs/user_guides/javascript/getting_started_js/) in the server. Start with `@dimforge/rapier3d`. Load WASM before accepting players. | Test the locked package with the actual Node module loader. If WASM loading fails, evaluate the compatible distribution behind the same adapter. |
| Room authority | [Colyseus](https://github.com/colyseus/colyseus) · MIT | TypeScript server and `@colyseus/sdk` client. Use [room lifecycle and fixed steps](https://docs.colyseus.io/room), [state patches](https://docs.colyseus.io/state) and [reconnection](https://docs.colyseus.io/room/reconnection). | Verify matched server/SDK versions, two clients, a forced drop and one resumed seat. |
| Learning reference | [Colyseus examples](https://github.com/colyseus/colyseus-examples) · MIT | Study small join, leave and message handlers. Compare the example version with the chosen SDK. | Keep PlayRoom’s Vite, React, test and deployment setup. No second starter application. |

The [former Rapier JS repository](https://github.com/dimforge/rapier.js) is archived and points to the main project. Use the maintained repository for issues. Confirm the exact package licences and keep their notices with the release. Blender is an offline modelling tool. Export GLB when the procedural silhouette and movement pass. No third-party cast, arena or complete game is needed.

## First local check

Completed in 01. See the [local setup and measured results](../../services/roughhouse/README.md). The server uses the compatible Rapier distribution for Node's module loader.

1. Give `services/roughhouse/` its own Node package, TypeScript config, start command and tests. Record pinned versions, Node runtime and WASM loader in the lockfile and service notes. Keep server dependencies outside the existing React build.
2. Serve a temporary Vite development harness with a local-only entry. Put reusable browser code under `src/games/roughhouse/`. Load Three.js and the SDK only after entering this game. Keep the scene renderer independent of the lobby UI.
3. Step a dynamic upright capsule over a static box in Node. Record vertical position after 90 ticks. Feed a client a few snapshots and draw the settled capsule. Simulate a missed patch and ensure the next state converges.
4. In a disposable room, connect two test clients, confirm the same tick progression and resume one session. This is a transport check. Implement the invite flow in 03.
5. Measure cold start, initial client transfer, room step p50/p95, process memory and shutdown cleanup. Keep the original four pages free of the new runtime. Test building the service independently because the [root tsconfig](../../tsconfig.json) only includes `src` and `worker/hub`.

### Proposed code boundaries

| Location | Owns |
| --- | --- |
| `games/roughhouse/index.html` | Public HTML shell at registration time. Follow the existing Vite placeholders. |
| `src/games/roughhouse/` | Lobby, instructions, results, touch layout, camera, renderer, input history, audio and connection adapter |
| `shared/roughhouse/` | Public TypeScript message and state types only. No seat credentials, world implementation or server code. |
| `services/roughhouse/` | Code directory, room state, map data, physics adapter, rules, input checks, event log and tests |
| `tests/unit/`, `tests/integration/`, `tests/load/` | Public contract and hub checks, room lifecycle and multi-client scenarios respectively |

Generate the client’s public collision preview from the approved arena definition at build time. Keep one version identifier across art, collision data and protocol. Reject an incompatible client before Ready with a refresh prompt. Maintain TypeScript and React for UI. Keep per-frame transforms out of React state.

## Room lifecycle

`lobby → countdown → playing → overtime if needed → round result → countdown or match result → rematch lobby`

| Transition | Server action | Failure check |
| --- | --- | --- |
| Create | Reserve a random six-character code atomically in the Roughhouse directory, create a private room, commit mapping, admit the host. | If occupied, retry a bounded number of times. Remove failed reservations. Never silently join another group. |
| Join | Normalise one code, resolve its existing room and authorise a seat. Names may repeat. Assign a stable ID, number, symbol and unused colour. | Unknown code shows expired or invalid. Count connected and reserved seats, including late spectators, towards ten. |
| Ready | Accept only once the appropriate arena has loaded and the phone is landscape. Recheck tier and readiness following roster/settings changes. | Portrait can invite and read help. An unloaded client cannot start. |
| Start | Host starts 2–10 ready players. Freeze roster, arena tier, mode and rules. Start a shared 90-tick countdown. | Below two ready players, return to the lobby. Later arrivals spectate until next round and enter with zero stars. |
| Play | Server accepts intentions only from live participants. Resolve all game rules from [physics](physics.md). | A local menu, pointer loss or portrait rotation sends neutral intent. The round clock and valid possession continue. |
| Disconnect | Immediately release grips and held items, stop trophy accrual and neutralise movement. Keep the physical body vulnerable. Reserve seat, appearance and score for 450 ticks. | A suspended seat never gains time, protection or a second body. A voluntary leave releases the seat immediately. |
| Resume | Validate the room-specific reconnect credential once. Replace the previous input stream. Send a fresh state, last accepted sequence and current camera target. | After expiry allow only an ordinary new join if space remains. Death during grace restores spectator state in Classic. |
| Too few connected | Freeze scoring and round advancement below two connected participants while a reserved player could return. Continue gravity, falls and reconnect deadlines. | When grace expires, return to the lobby if still short. Never award a star solely for disconnection. |
| Departure | Resolve the departing body and possessions. Transfer host controls to the longest-connected remaining eligible participant. | Host controls never confer simulation rights. Dispose the world, timers and code after the last reservation expires. |
| Results | Commit one result per round ID. Keep the result visible for about five seconds. First to three stars wins. Rematch resets stars and preserves code and roster. | Repeated messages cannot award twice. Fewer than two eligible players return to the lobby. |

**Proposed edge decisions.** Require every participating seat to be ready. A player who loses readiness during countdown becomes a spectator if two ready participants remain. Recompute the next tier before the next countdown. In Trophy a disconnected, fallen player waits to respawn until they reconnect. Protect their remaining seat time but never restore a lost possession. Exercise these cases in integration tests before making them permanent rules.

## Messages and clocks

| Direction | Minimum information |
| --- | --- |
| Client → room | Ready, host settings, start or rematch. Gameplay input carries round ID, rising sequence, movement axes, view yaw, run/brace flags and uniquely identified grab, action or jump presses. A target is a hint. |
| Room → clients | Room and round IDs, phase, tick, deadline, tier, score, visible roster and connection flags. Authoritative positions, velocities, facing, contact state, hand links, prop owners, hazards, effects and Trophy ticks. |
| Room → one client | Own seat ID, last processed input sequence, corrective state and any private admission or recovery response. |
| Event → clients | Stable round/event ID, tick, actor, target, cause and relevant object. Deliver one-shot cues separately when successive changes could vanish between patches. |

- Use a single fixed simulation clock at 30 Hz. Begin with 15 state patches per second, one every two ticks. Compare 20 only after measurement. Do not run two independent physics loops.
- Validate phase, membership, finite bounded axes and press sequences. Drop stale or duplicate inputs. Neutralise missing movement after a short tested deadline. Store only the newest axes and a bounded queue of discrete presses. Reject client-provided positions, winners, cooldowns and possession totals.
- Start with two patches of interpolation for other bodies. Predict just the local walk and jump. On acknowledgement, replay unprocessed input against the newest state. Smooth small visual corrections. Snap on fall, teleport, grip change or respawn. Keep grabs, tugs, pickups and scores server-confirmed.
- Keep reconnect material scoped to the game, room and tab. Clear it on exit/expiry. Do not put it in public state, logs, URLs, analytics or the shared hub. Validate duplicate reconnect attempts. Record anonymised event IDs and timing for playtests.
- A process restart ends in-memory matches. Explain the interruption and offer a new room. Do not claim recovery across restarts. Before adding more instances, design shared code allocation and routing to the owning process.

## Deployment gate

Use one local process first. For remote testing, select a host supporting long-running Node, WebSockets, TLS and sustained CPU use. Measure actual idle and active cost, connection limits, egress and distance to both players. The existing Cloudflare workflow does not provision this service. Choose and document hosting separately before publishing. Keep staging rooms isolated. Roll back by hiding new game discovery and restoring the previous compatible client/service pair. Never interrupt Fake Expert to recover Roughhouse.
