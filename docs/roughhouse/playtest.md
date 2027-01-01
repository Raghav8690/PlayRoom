# Controls, How to play and playtests

[Build plan](README.md) · [Network rules](multiplayer.md) · [Physics](physics.md) · [Camera](environment.md)

## Player-facing copy

Use the guide for the features available in the build. The two-player test introduces movement, jump, shove, falls and rematch first. Add later steps as each feature becomes playable. Keep instructions visible in the lobby and reachable from a direct invite even on a portrait phone. Provide a named **How to play** dialog before Ready and in the local menu. Restore focus on close.

### Hub guide

Invite 2–10 friends to a floating playroom. Move with the stick or WASD. Start by crossing the rug and nudging a friend with Action or F. In Classic, be the last player above the clouds. In Trophy, hold the prize for 20 seconds in total. First to three stars wins. Turn your phone sideways to play.

### How to play

1. **Get together.** Create a room or join with a code. Pick a free colour. Remember your number and symbol. On a phone rotate to landscape, wait for the arena to load and tap Ready. The host starts the countdown.
2. **Make your first move.** At GO move onto the rug. Face a friend and tap Action or F to shove. Keep some floor behind you. There is no health bar.
3. **Grab and release.** Face a highlighted cushion or player. Tap the mitten or E once to hold, again to release. Action throws a toy or lets go of a player with a shove. Hold Brace with your feet down during a tug.
4. **Save yourself.** If the edge lights up while falling, tap the mitten or E to catch it. Tap Jump or Space to pull up while the top is clear. You have two seconds. Drop anything needing both hands first.
5. **Classic.** Stay above the clouds. Fall too far and you spectate. Leave the flashing outer floor before it slides away. Last player standing gets a star. If everyone left falls together, replay the round. A tie after overtime is a draw.
6. **Tug of Trophy.** Pick up the prize at the centre. It uses both hands and slows your run. Drop it with Grab. Your time adds up across pickups. Reach 20 seconds, or lead at the 90-second horn. Tied leaders must hold it for three seconds straight. Fall and return after two seconds.
7. **Power balls.** When enabled, collect one at a time. Sticky Mittens strengthen your grip and add a second to a hang. Bumper Belly gives up to three bouncing hits with recoil. Moon Boots raise your jump and slow your descent. Watch the countdown. Drop the trophy before collecting one.
8. **Finish.** First to three stars wins the match. Rematch keeps your group and resets the stars. Opening the menu does not pause a live round.

## One action set across devices

| Intent | PC default | Landscape phone | Check |
| --- | --- | --- | --- |
| Move / run | WASD, hold Shift to run | Inner / outer left-stick zones | Same top speed and diagonal limit |
| Look | Mouse, or drag if capture unavailable | Drag open right side, gentle auto-follow otherwise | Keep latched grips, movement and horizon stable |
| Grab / release / catch | Tap E | Tap mitten | Context label matches the selected target |
| Jump / pull up | Space | Jump | One action on press, no repeated jump on hold |
| Shove / throw | F | Action | No trophy throw. Disable when unavailable and explain why. |
| Brace | Hold C | Hold contextual Brace | Grounded tug only. Cancel on release, lost support or lost pointer. |
| Local menu | Escape releases capture | Menu button | Neutral input, ongoing room clock |

Allow remapping and mouse sensitivity on PC. Keep a normal pointer for menus. On phones support mirroring, button size and look sensitivity. Use at least 48 CSS px targets as a starting size. Keep actions low right and stick low left. Track pointer IDs independently. Preserve the movement thumb during a look, jump or grab. Clear cancelled transient actions without replay. Test both landscape directions, system insets and changing browser bars.

Put time and objective at top centre, stars and power near the sides. In Classic show survivors. In Trophy show the leader’s bank and the holder’s flag. Show a grip warning beside the relevant hand. Never cover the next ledge or the local body with the joystick. A spectator sees camera-cycle controls, followed player and time remaining. Offer an overhead view and optional rate-limited cosmetic reactions.

## Test A · The first two devices

Use one landscape phone and one PC on separate connections to a private test service. Record both players’ viewpoints with fictional names. First establish a low-latency baseline. Then target **150 ms total round-trip latency**, measuring the actual result. Avoid adding 150 ms in each direction. No public load testing is needed.

For the LAN baseline, use the [LAN launcher instructions](../../services/roughhouse/README.md#lan-playtest) and open the host PC's LAN URL on both devices. Add `?net=1` before creating the room so its invite carries the flag. Open **How to play** to read measured RTT and use **Download playtest log** on each device. Compare the round's `drop`, `tick`, `active`, `result` and `score` in the two exports. Seat and input acknowledgement are specific to each player. For the separate-network run, use an authorized private test endpoint that carries both HTTP and WebSocket traffic. The LAN launcher prepares the client and room path but does not provision the remote host.

| Round | Task | Passing observation |
| --- | --- | --- |
| 1 | Join by invite, confirm colours, Ready and count down. Walk, turn and jump. | No pre-GO movement. Both clients see the same starts and similar jump heights. |
| 2 | Shove near the edge while the defender runs diagonally. | One accepted hit, one visible reaction, same survivor and star. |
| 3 | Arrange a same-step double fall with a controlled fixture. | Draw, no star. No spectator input affects the next round. |
| 4 | Disconnect one client during a fall, reconnect within 15 seconds, then try an expired seat in a separate run. | No duplicate seat, revived eliminated player or free win. |
| 5 | Finish the match and rematch. Switch devices or control roles and repeat one shove. | Same code and identities, reset stars, same reach and cooldown. |

After each fall ask both friends separately **“What caused that fall?”** Record the two answers before showing the event log. In task 12, replay five rounds with two cushions on opposite pads and the same rideable ottoman. Include a ledge save. If answers diverge, inspect recent inputs, grip transitions, camera occlusion and cue timings before expanding the map. Record whether either player requests another round.

### Session record

| Build and ruleset | Device / browser / viewport | Mode / seats | RTT / jitter | Server step p95 | Frame times p50 / p95 | Corrections and cause | A / B explanations | Outcome |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| To fill | — | — | — | — | — | — | — | — |

Automated baseline recorded in phase 08. The room tests use two socket clients with 75 ms added each way for one client. They compare poses and scores through a draw, three wins and a rematch, and check that duplicate jump and strike commands have no effect. A Chromium check used the LAN URL for the invite, movement, shove and log download. Record the physical phone and PC observations in the table before marking Test A complete.

## Release checks

- [ ] Test Android Chrome, iPhone Safari and desktop Chrome or Firefox. Include phone-only, mixed pairs and a ten-player mixed room. Record both modes and every arena tier. Target 30 FPS on a representative mid-range phone and 60 FPS on PC. Measure a crowded tug with all relevant cues enabled.
- [ ] Test repeated names, simultaneous swatch selection, code collision, full room with reservations, invalid invite, late join, host departure, an emptied room and a service restart. Confirm room isolation and visible retry guidance.
- [ ] Rotate during countdown and live play. Open a messaging app, cancel touch, resize, lose focus and restore graphics context. Confirm neutral input, no replayed action, accurate live/spectator/result state and restored camera. A connected menu keeps possession. A real disconnect releases it.
- [ ] With two thumbs, run around the sofa, look, drop the trophy, catch a ledge and pull up. Repeat with remapped keys. Compare reach, power expiry, recovery and scores. Use reduced shake, grayscale and muted audio separately.
- [ ] Test duplicate action IDs, concurrent prop claims, three-person tug, unoccupied fallback pads, train with riders, same-tick last falls, timeout ties, interrupted golden hold and late result packets. Use a simulation fixture for exact tick boundaries.
- [ ] Confirm a unique hub card, headline, page title, description, cover, social image and short instructions in [catalogue](../../src/hub/catalogue.ts). Integrate shared instructions in [search rendering](../../src/hub/search.tsx). Follow the [SEO checklist](../seo.md#add-a-game). Tap How to play in the hub, direct game URL and invite on mobile. Keep the new runtime off the home page.
- [ ] Run the separate room-service tests, `npm test`, `npm run build`, `npm run test:integration` and `npm run seo:check`. Check both `dist/` and `dist-legacy/`. Preserve all four original games, Fake Expert visibility boundaries, unknown API errors and the legacy invite route.
- [ ] Record local room capacity at 2, 6 and 10 seats and increasing concurrent room counts. Check memory after disposal, p95 step headroom under 33.3 ms, patch traffic, mobile thermals and reconnect rates. Verify distinct dev and production endpoints, cost, graceful outage and rollback before release.
