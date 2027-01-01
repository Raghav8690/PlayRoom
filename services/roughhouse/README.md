# Roughhouse local arena

[Build plan](../../docs/roughhouse/README.md) · [Arena preview](../../docs/roughhouse/drop-test.png) · [Physics](../../docs/roughhouse/physics.md)

Collect four stars in one run across the 24 × 20 m obstacle course, play with five throwable toys or jump onto the fairground rides. Practice starts with orange P1. The swap button restarts the course as cyan P2 or switches back to orange. The other figure holds its pad and blocks runners and throws. Course tabs share the selected character with independent cameras. **Spar** gives each tab a separate fighter and fills an empty seat with a bot. **Private room** opens a lobby for one to eight players.

## Try it

Run these commands from the PlayRoom root with Node 22.13 or newer. Each package has its own lockfile. Skip the two installation commands if both installs are current.

```sh
npm ci
npm ci --prefix services/roughhouse
npm run roughhouse
```

Open [the local arena](http://127.0.0.1:5190/) in a WebGL 2 browser. Use this exact origin. The launcher binds Vite to loopback port 5190 and the separate room process to loopback port 2567. Neither service requires a Cloudflare account.

### Private room playtest

1. Choose **Private room → Create room**. Invite up to seven friends using the link or room code. For a local playtest, open the link in additional tabs.
2. Choose **Ready** in each tab. If you ready up alone, a bot fills the opponent seat. When everyone is ready, the server starts a three-second countdown. Players can select **Unready** to cancel the countdown. The room closes to new arrivals once the match starts.
3. Knock other fighters off the arena. Eliminated players can watch the rest of the round. The last fighter standing earns a star. If the last fighters fall on the same simulation step, the round is a draw.
4. Everyone can choose **Next round** on the result screen. The first fighter to three stars wins. Everyone can choose **Rematch** to clear the score and reuse the room and seats.
5. If your connection drops, the same tab can recover your seat for 15 seconds. Your fighter releases any grips and toys and can still fall while you reconnect. The server holds the round clock and star awards while too few players are connected.
6. **Leave room** frees your seat and returns you to the course. When a seat expires or a player leaves, the match continues if enough players remain. Otherwise the room returns to the lobby with the same invite. If the host leaves, the longest tenured connected player becomes host. The host can choose **Return to lobby** on the result screen.

These invites use the local arena address. Use tabs on the same machine for this phase. Hosted cross-device play is a later milestone.

### LAN playtest

Run `npm run roughhouse -- --host <your-PC-LAN-IPv4>` on a trusted network. Open the printed address with `?net=1` on the host PC, create a private room, and open its invite on a phone connected to the same network. The launcher serves the browser and proxies the room socket through port 5190. The room process stays on loopback. Use drag to look if pointer lock is unavailable.

The network view inside **How to play** displays round-trip time and exports a playtest log. Compare the end-of-round records from both devices using [Test A](../../docs/roughhouse/playtest.md#test-a--the-first-two-devices).

### Course and sparring controls

1. Press **L** to lock the pointer. Move the mouse freely to look around and scroll to zoom. Press **L** again or **Esc** to release. Dragging works on touch and when pointer lock is unavailable.
2. Move with **WASD**, the arrows or the thumbstick. Jump with **Space** or **Jump**. Start by clearing the pink hurdle and hopping onto the northern drum.
3. Get the other stars on the stairs, beyond the ball pit and under the rainbow. A fall resets the course. Press **R** or **Drop again** to start over.
4. Stand near the yellow ring and press **E**, left-click, or tap **Pick up**. Aim the dotted arc with the camera. Press **F**, right-click, or tap **Throw**. Press **E** again or tap **Set down** for a gentle release. Move away from walls if a release is blocked. Balls bounce, cushions slide and the dinosaur tumbles. Objects lost over the edge return after three seconds when their home is clear.
5. At the north edge, jump up the two steps to the right of the slide. Walk onto the blue chute to slide down or use the floating staircase on the left to reach the roof. Cross the circular pads farther west to board the striped carousel and balloon. The balloon rises when you land on the pink platform. Jump towards the mat to get off.
6. In Course, open a second tab to check shared movement. The desktop counter should read **2/2**. The latest active input steers the character. Both views show the drop number and centre height under **How to play**.
7. Select **Spar** to reset into a practice fight. Approach within about one metre. Press **Q** to push or **E** or left-click to lift a grounded rival or grab a nearby toy. Run with the stick or movement keys. After the lift, F or right-click throws forward and E lowers. Running adds distance. A running push is stronger. A shove takes 0.7 seconds to recharge. Press **Shift** or tap the blue button to alternate **Punch** and **Kick**. A punch connects after four ticks and recovers sooner. A kick connects after six ticks and knocks the opponent farther. Strike range is checked at contact. A thrown player rolls on landing and recovers after 16 ticks.
8. The first 1.5 seconds of a lift are secure. After that, reverse the stick or movement keys quickly, repeatedly jump or push back. Emptying the grip meter staggers the carrier. A carrier who jumps also loses the grip. A fall resets both fighters. No score is kept. **Course** returns both tabs to shared star practice.
9. Close the tabs and stop the launcher with **Ctrl+C**. Restart after editing server code.

## Checks

Stop the local launcher before the browser test or compiled preview. Both use the same ports.

| Command from the root | What it checks |
| --- | --- |
| `npm --prefix services/roughhouse test` | Check the four-star route, toy pickup, throw and return, castle and ride access, collisions, input expiry, falls, shoves, lift escapes, independent seats, bot handoff, room timing, origin checks, resets, skipped samples, reconnection and cleanup. |
| `npm run roughhouse:test` | Run the service tests and the two-view browser test, including keyboard and touch throws, pointer lock, dragging, touch help, jumping, rotation, shared resets and reload. Set `CHROMIUM_PATH` to a compatible browser if Playwright cannot find Chromium or Brave. |
| `npm run roughhouse:build` | Type-check the server and client and build the isolated Vite entry in `dev/roughhouse/dist/`. |
| `node scripts/roughhouse.mjs --preview` | Serve the compiled local client and start the built server. Run the build command first. |
| `npm test`, `npm run build`, `npm run test:integration` | Check the existing hub and standalone game separately. These commands require only the root install. |

## Runtime choices

The browser uses Three.js 0.187.0 and `@colyseus/sdk` 0.18.10. The Node process uses `@colyseus/core` 0.18.30, `@colyseus/ws-transport` 0.18.5 and `@dimforge/rapier3d-compat` 0.21.0. The regular Rapier package failed to resolve directly in the tested Node module loader. The compatible distribution loads its bundled WASM before the service listens. Physics stays on the server.

Each room steps at 30 Hz and broadcasts a complete [sample](../../shared/roughhouse/drop.d.ts) every other tick. Clients interpolate samples locally. A missing sample corrects on the next update. The server ignores attempts to restart a fall in progress. The room reserves a disconnected seat for up to 15 seconds and frees its Rapier world on disposal.

## Original drop test measurements before adding obstacles

A single run under Node 22.24.0 used two SDK clients on loopback, one capsule and five resets. The numbers describe this small test only.

| Measurement | Observation |
| --- | --- |
| Fresh process to listening, including imports and physics initialisation | 367 ms |
| Clock and landing | 246 ticks in 8.2 s with two clients. Capsule centre at tick 90 measured 0.70000005 m. |
| Room callback, including sample creation and broadcast when due | Median 0.225 ms, 95th percentile 0.442 ms. Excludes network delivery and browser rendering. |
| Resident memory | 106 MiB at listen, 324 MiB for the combined test process including both SDK clients after 8.2 s. Measure the server separately before estimating hosting costs. |
| Compiled browser load | About 311 KiB of transferred resources including JS, CSS, fonts and SVG, excluding HTML and WebSocket traffic. The local JS chunk is roughly 916 kB minified and 256 kB gzipped. |
| Isolation | The public build still emits the four existing game pages. No Roughhouse entry, Three.js renderer or room SDK was found in the hub or legacy output. |

The browser check uses software WebGL and simulated phone sizes. Measure a physical phone and a remote connection in task 08. Profile the large local JS chunk before adding a public game page.
