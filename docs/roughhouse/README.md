# Roughhouse · Build plan

**First playable goal** — Two friends, one on a landscape phone and one on a PC, enter a private room. One shoves the other off a floating rug. Both can explain who fell, see the same score and play again without sharing another link.

[Original design](../../playroom-roughhouse-design%20%281%29.md) · [PlayRoom routing](../../game_hub_architecture.md) · [Playtest sheet](playtest.md)

This is the implementation plan. The boxes track working software. The source document remains the full game design. The latest character reference takes precedence over the bear and rabbit concepts in section 3. Use **one round, chunky, faceless figure** in ten distinct colours. All measurements, sample positions, control defaults and tuning values are starting points for playtesting.

| Read when working on | Decisions and handoff |
| --- | --- |
| [Characters](characters.md) · [Lineup](lineup.svg) | Reference silhouette, proportions, seat identities, rig and export checks |
| [Environment](environment.md) · [Floor plan](drawing-room.svg) | Small arena coordinates, routes, larger tiers, camera, hazards and art budget |
| [Physics](physics.md) | Fixed steps, contact rules, ledges, ownership, powers and exact outcomes |
| [Animation](animation.md) | Clip list, poses, transitions, hand attachments, sound and reduced motion |
| [Multiplayer and repositories](multiplayer.md) | PlayRoom boundaries, server choice, protocol, reconnection, hosting and reuse |
| [Controls, How to play and release tests](playtest.md) | First move, accessible help, device checks and the five-round experiment |

## Order of work

Each row is a small, independently demonstrable change. Keep a first pass plain enough to throw away. Work down each section unless the dependency column lets another task start sooner. Run the indicated check before ticking a box. For the first four tasks use a local development entry outside the public catalogue.

### A · Make one shove work across two devices

| Done | ID | Needs | Deliverable | Check |
| --- | --- | --- | --- | --- |
| [x] | 01 | — | [Local arena and room test](../../services/roughhouse/README.md). Isolate the browser and Node processes. Pin compatible packages. Draw a lit floor and step one Rapier body in Node. | A falling capsule settles. A clean install builds both targets. No new engine appears on the hub. |
| [x] | 02 | 01 | Build the small rug and one procedural figure. Place orange and cyan on opposite pads. | Both figures match the reference from the front and can be distinguished from behind at phone scale. |
| [x] | 03 | 01 | Make a private two-seat room with code, invite, ready state and a three-second countdown. Start the server clock. | Two clients join by code or direct link. A forced duplicate code retries. No input moves a body before GO. |
| [x] | 04 | 02, 03 | Send move and look intent. Add follow camera, WASD and a landscape stick. Render the same two bodies from snapshots. | Both clients agree on position after stopping. Moving the camera preserves input direction. |
| [x] | 05 | 04 | Add the shared jump and empty-hand shove. Resolve contacts and falls on the server. | One press gives one impulse. Two last falls on one step draw. A fall releases input. |
| [x] | 06 | 05 | Add Classic results, stars, next round, first to three and same-code rematch. | Repeated result messages never award an extra star. Rematch clears scores and keeps seats. |
| [x] | 07 | 06 | Add neutral input, disconnect release, 15-second reservation, resume and host transfer. | Disconnect during a fall, rejoin once, then expire on a second run. No duplicate player or disconnect-only win. |
| [ ] | 08 | 07 | Test a real phone and PC on different connections. Input acknowledgement, bounded local prediction and remote interpolation are implemented for the playtest. | Run five rounds at about 150 ms RTT. Compare event logs on both screens and complete [test A](playtest.md#test-a--the-first-two-devices). |

**Stop and assess after 08.** If the two friends disagree about the fall, check input delay, camera obstruction and impact cues first. Keep the floor small until the two-device match feels fair.

### B · Give players reasons to grab, rescue and take risks

| Done | ID | Needs | Deliverable | Check |
| --- | --- | --- | --- | --- |
| [ ] | 09 | 08 | Add one cushion, target highlight, latched grab, drop, throw and return pad. | Simultaneous pickup has one owner. A soft tap and a hard throw read differently. |
| [ ] | 10 | 09 | Add ledge catch, hang, clear-space pull-up, release and timeout. | Catch after crossing the edge. Block the landing, clear it, then pull up before expiry. |
| [ ] | 11 | 10 | Add one outgoing player grip, rescue, ground brace, tension break and three-player chains. Use extra simulated seats in the test fixture. | A can save B. C can pull A. A loop and a fourth member are rejected. |
| [ ] | 12 | 11 | Add a rideable ottoman, slip, knockdown, recovery protection and prop reset. | A rider travels with the ottoman and can jump off. A wedged prop returns safely. Repeat the five-round test with two cushions and the ottoman. |

### C · Complete Classic

| Done | ID | Needs | Deliverable | Check |
| --- | --- | --- | --- | --- |
| [ ] | 13 | 12 | Expand to ten distinct seats. Add late join, a spectator camera and roster lock per round. | Ten friends remain identifiable. A reserved seat counts towards capacity. A spectator cannot collide or score. |
| [ ] | 14 | 13 | Open arena wings by tier. Add sofa climb, cabinet, ladder, two routes, ball, dinosaur and larger prop sets. | Check 2, 3, 4, 6, 7 and 10 players. No current round changes footprint when someone joins. |
| [ ] | 15 | 14 | Add seam warnings, staged withdrawal, final footing, overtime and draws. | Test the 70, 90 and 105-second boundaries. The last patch survives the horn. |
| [ ] | 16 | 15 | Add the train button, warning, one pass, cooldown, reset and recorded highlights. | The presser sees the crossing. The bypass works while the train moves. Unclear falls get a neutral caption. |

### D · Add the second objective and optional powers

| Done | ID | Needs | Deliverable | Check |
| --- | --- | --- | --- | --- |
| [ ] | 17 | 16 | Add Trophy pickup, two-hand carry, unique owner, drop, tug and accumulated time. | Two possessions of 12 s and 8 s win. The timer pauses on a drop. The carrier cannot throw the trophy. |
| [ ] | 18 | 17 | Add protected respawn, trophy reset, horn, tied leaders and golden pickup. | Only tied leaders play overtime. A drop resets the continuous hold. No rug withdrawal in Trophy. |
| [ ] | 19 | 18 | Add the no-powers option, pedestal scheduler, contention and Sticky Mittens. | A tie awards once. Active powers cannot stack. A new Trophy carrier keeps an earlier power. |
| [ ] | 20 | 19 | Add Bumper Belly, Moon Boots and visible timers. | Recoil works both ways. Jump height is capped. Expiry, falls and round changes clear effects. |

### E · Polish and ship

| Done | ID | Needs | Deliverable | Check |
| --- | --- | --- | --- | --- |
| [ ] | 21 | 08, then each mechanic | Replace temporary poses with the shared rig. Tune impacts, camera, touch reach, accessibility, volume and performance. | Read every critical action muted. Record crowded frame times and test low quality. |
| [ ] | 22 | 20, 21 | Finish room settings, results, guides and invite recovery. Register the game and its static search page when it is playable. | All hub and direct-entry help paths work on mobile. Opening a guide creates no room. Other games load unchanged. |
| [ ] | 23 | 22 | Validate the separate server deployment, development isolation, cost, rollback and full device matrix. | Complete [release checks](playtest.md#release-checks). Publish only after both services pass. |
| [ ] | 24 | 23 | Optional follow-up. Prototype Cloud Castle and then Art Table independently. Enable rotation after the second playable arena. | Each preview demonstrates one new mechanism. Existing grip, scoring and route tests pass on both. |

### Local prototype

The [local runtime check](multiplayer.md#first-local-check) in 01 now includes a four-star obstacle course, throwable toys, a slide house, a carousel and a balloon. Practice starts with orange P1 and cyan P2 on opposite pads. In Course, two tabs share the selected runner and can rotate their cameras independently. In Spar, each tab controls a separate fighter. A bot fills an empty seat. Players can punch, kick, shove, lift, carry, throw, lower and struggle free. Thrown fighters roll on landing. Private rooms reuse the sparring controls and add an invite, a ready check and a server countdown. They accept one to eight people. A solo player faces a bot. In group matches, eliminated players watch until the last fighter standing earns a star. Private matches display the same fall result to both players, award one star to the survivor and end at three stars. Both players can advance the round or rematch in the same room. These checks use a local server. Private seats are held for 15 seconds after a disconnect, and the host role transfers when the host leaves or the reservation expires. Phase 08 verifies play across devices and adds input acknowledgement and prediction. See the [local setup and controls](../../services/roughhouse/README.md).

![Orange and cyan figures on opposite pads in front of a carousel, crowned slide and ball pit](drop-test.png)

The first playtest can run on local or private test infrastructure. A live release needs a host for continuous simulation. No provider, price or deployment is assumed. Keep permanent accounts, live voice, full replay, clip export and additional cosmetics outside the first release.
