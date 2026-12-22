# Playroom: Roughhouse
## Game design document · First playable ruleset

A cross-play 3D browser party game for landscape phones and keyboard-and-mouse PCs, with private rooms for 2–10 friends. Players wrestle on an oversized playroom floating above the clouds. A cushion can spoil a jump, a wheeled ottoman can carry its rider over the edge, and the hand that saves a dangling friend can become the first link in a tug-of-war.

**Design priorities.** Players should recognize who caused a fall, have time to react to most threats, and get back into play quickly. The comedy comes from friends making choices and props behaving consistently. Use soft impacts, stuffing puffs, wobbles, and exaggerated poses. A fall ends in clouds.

**Decision status.** Private rooms, free-for-all play, the sky playground, physical props, temporary powers, and last-player-standing are core requirements. The working title, controls, measurements, timers, tie rules, and trophy scoring below are proposed defaults. They are starting points for testing. The full chapter of rules describes the intended release; the final section defines the smaller prototype.

## 1. From invitation to rematch

1. A host creates a private room, chooses a display name and character appearance, and shares a room code or invite link. Six easy-to-read characters are sufficient as a proposed code format. The server allocates a unique active code.
2. Players see the roster, connection status, selected mode, and arena preview. Names can repeat; the game assigns each seat a distinct color, symbol, and player number. The host chooses Classic or Trophy and either a fixed arena or rotation through available arenas.
3. Players can open an invite and join the lobby in portrait. On phones, show a rotate-to-play prompt and enable Ready in landscape once the arena loads. On PC, enable Ready when the arena loads. The host starts with 2–10 ready players. Lock the roster and arena tier at countdown. Cancel if fewer than two remain ready; late arrivals spectate. Everyone sees the selected mode, one sentence explaining the win condition, and a three-second countdown. Inputs activate together at GO.
4. A round produces a winner or a draw. The results screen shows the winner, stars, and a short event worth remembering, such as “Mira caught Dev at the edge.” Use recorded game events for these captions.
5. First to three round wins takes the match. Between rounds, allow about five seconds for results. A rematch preserves the roster and room code, resets stars, and lets the host change settings. Return everyone to the lobby if fewer than two players can continue.

| Room event | Rule |
|---|---|
| Room full | Keep the cap at ten occupied player seats, including seats reserved for reconnection. Show a clear room-full message. |
| Join during a round | A new arrival with an available seat spectates until the next round, then starts with zero stars. Freeze arena size for the current round. |
| Brief disconnection | Reserve the seat for 15 seconds. Leave the body in play with neutral input, release grips and possessions immediately, stop trophy accrual, and keep gravity and the fall boundary active. Reconnecting restores the current state, including elimination. |
| Player leaves or grace expires | Release possessions. In Classic, eliminate the departed player. In Trophy, drop the trophy. If fewer than two connected participants remain, pause advancement while a reserved participant can return. After grace expires, return to the lobby without awarding a disconnect-only win. |
| Host leaves | Transfer lobby controls to the longest-connected remaining participant. The match server continues to decide physics and outcomes. |
| Room empties | Release the room after the reconnect window. Match stars live for that room session. |

## 2. Match rules

### Classic · Last plush standing

Everyone starts empty-handed on stable ground, spaced around the active arena, facing a recognizable landmark. Place the nearest loose props at comparable distances. A push, grab, throw, or collision can make a player stumble. Elimination happens when the center of their body crosses the fall plane below the lowest reachable ledge. Crossing the platform edge still leaves a chance to catch it.

A player who falls releases all grips and spectates. Spectators can cycle cameras between survivors and see the arena from above. They have no physical interactions. One surviving player wins a star. Resolve all falls from the same simulation step together. If the last survivors cross the plane in that step, announce a draw and replay the round with scores intact.

Target a 90-second round. At 70 seconds, light the rug seams progressively and mark the outer sections that will retract. Over the last 20 seconds these sections withdraw in stages. Keep the final central patch playable at the horn. If multiple players survive, run up to 15 seconds of overtime with the central patch shrinking towards one final footing. A remaining tie is a draw. Knockdown, hanging from a ledge, or standing on a moving prop all count as being alive above the fall plane.

### Tug of Trophy · Hold it for 20 seconds

A large plush trophy appears on the center rug at GO. The first player to accumulate **20 seconds of possession during this round** wins a star. Possession time pauses when the trophy is dropped and resumes on pickup. It accumulates separately for each player. Display the leader’s time and the current holder’s flag to everyone.

- Holding the trophy occupies both mittens and reduces running speed by an initial 15%. The carrier can run, jump, and release it. Catching a ledge requires dropping it first.
- Challengers can pull the carrier or tug the trophy. A successful break leaves it briefly loose in the world. The server resolves the next legal pickup once. A shove can force a drop when it causes a knockdown.
- Players respawn two seconds after a fall at a clear spawn away from the carrier. Give them one second of protection that ends on an offensive action. A fallen trophy returns to its marked stand after two seconds.
- At 90 seconds, the highest accumulated possession time wins. An exact tie for first triggers a golden pickup: return the trophy to center and let the first tied leader to hold it continuously for three seconds win. Other players spectate during this tiebreak. A further 15-second timeout produces a draw.
- Keep the Trophy arena open for the full round. Announce the timer in writing and show the carrier through furniture. In a two-player test, the pursuer should always have a shortcut to intercept a player circling the sofa.

## 3. Characters and readability

Use original plush figures with a large head, compact torso, stubby feet, and two oversized mitten hands. The visual references suggest clear silhouettes, bright color, rounded playground architecture, padded floors, and big objects. Carry those qualities into original character shapes and level layouts.

All characters share reach, mass, speed, collider, jump height, grip strength, and recovery timing. Cosmetics change appearance only. Begin with a round-eared bear plush and a rabbit plush with floppy ears. Add a stitched star patch, striped scarf, or contrasting belly panel as identifiers. Clip accessories close to the body, and keep every cosmetic outside gameplay collision. Ten players can reuse the same character design with distinct patterns and overhead symbols.

| Visible detail | What the player learns |
|---|---|
| Filled mitten, stretched wrist seam | Which hand holds a player, ledge, or prop and when the grip is close to breaking. |
| Feet apart, knees bent | Bracing is active. A lifted foot or leaning torso signals poor balance. |
| Short tumble, then hands on floor | Knockdown is ending. The character is about to regain control. |
| Patterned ring and player symbol overhead | Identity in a crowd. Use a thicker outline for the local player and a directional marker when occluded. |
| Power icon with shrinking ring | Which power is active and how much time remains. Trophy possession has its own flag. |

Animate idle, walk, run, jump, fall, land, push, grab, carry, throw, brace, tug, climb, ledge hang, pull-up, stumble, recover, and celebrate. Reuse a skeleton across characters. Start with a single upright physics body, mitten attachment points, and animated limbs. Secondary wobble on ears, seams, and bellies is visual. The simulation owns body position and accepted grips.

## 4. Controls and interaction rules

Use a raised, third-person follow camera. Keep the local player and the nearest hazard visible. Allow camera rotation while moving. Fade or cut away furniture that blocks the local player, and pull the camera forward when a wall blocks its view. In tight spaces, maintain the same movement direction relative to the visible camera.

**Landscape phone.** Design for two thumbs. The left thumb controls movement. The right thumb taps actions or swipes open space to look. Auto-follow gently frames the direction of travel, pauses during manual look, and keeps the horizon level during tumbles. A latched grip leaves the right thumb free to rotate the camera, brace, or jump. Offer mirrored controls, adjustable button size and sensitivity.

**PC.** Provide remappable keys and mouse sensitivity. Mouse-look can capture the pointer on player interaction; Escape releases it and opens the local menu. Offer drag-to-look when capture is unavailable. Menus and room-code entry use an ordinary pointer. Both input layouts issue identical gameplay actions with the same reach, targeting cone, cooldowns, and movement limits.

| Action | PC default | Landscape phone default | Shared result |
|---|---|---|---|
| Walk / run | WASD / Shift | Inner / outer left-stick zone | Camera-relative movement up to the same maximum speed. |
| Look | Mouse | Auto-follow or drag open right-side space | Camera movement leaves the active grip intact. |
| Grab / drop | Tap E | Tap mitten button | Take the highlighted prop or grip a player. Tap again to release. Trophy carry stays latched for its entire possession. |
| Jump / pull up | Space | Tap Jump | Jump on the ground. While hanging, pull up if the landing is clear. |
| Catch ledge | Tap E within reach | Tap mitten within reach | Highlight the reachable lip and latch on a valid tap. A two-handed carrier must drop their item first. |
| Shove / throw | F | Tap Action | Shove empty-handed, throw a held toy, or release one's own outgoing player grip with a shove. A trophy can only be dropped. |
| Brace | Hold C | Hold contextual Brace | Available on both devices while grounded in a tug. Release or become airborne to end it. |

**Target selection.** Highlight a reachable target aligned with the player's facing. Use distance to break ties and prioritize reachable ledges while falling. Lock the target after a successful grab until release or break. Preserve left-stick input while any right-side action is pressed. On touch cancellation clear transient inputs. On loss of focus clear movement and held buttons so returning to the game cannot replay a shove.

**Contested interactions.** A carryable item has one owner. Players can contest it through a tug attachment. A free mitten can hold another player already in a chain. Begin with a maximum chain of three players and one active player-to-player grip initiated per player. Reject any grip that closes a loop. Show visible arm strain, then release the overloaded grip if tension stays above its limit. A swinging body can still move a heavier chain through momentum.

## 5. Physics that players can learn

Use simplified colliders and clearly different interaction classes. Assign an object's class deliberately. A lightweight-looking prop should behave consistently in every arena.

| Prop class | Examples | Rules |
|---|---|---|
| Carryable | Cushion, foam ball, plush dinosaur | One player can pick it up and throw it. The ball bounces, the cushion slides and absorbs impact, and the dinosaur tumbles. A stronger hit can cause a stumble. |
| Pushable / rideable | Wheeled ottoman, toy cart, large foam roller | Can be pushed or climbed onto. Players can steer by pushing different sides. Riders and surface friction affect acceleration. |
| Anchored | Sofa, TV cabinet, bookshelf, mounted ladder | Supports climbing, cover, and route choices. Players cannot lift or push these objects. Anchor the TV to its cabinet. |
| Mechanical | Floor button, train, retractable bridge | Has a fixed operating rule, readable warning, and reset state. The server controls effects that move players or props. |
| Decorative | Backdrop balloons, distant blocks, most ball-pit balls | Visual motion only. Keep decorative pieces away from the shape and highlight language of interactable toys. |

**Impact model.** Use mass, relative speed at contact, direction, surface friction, and player stance to determine response. Tune caps per prop. A slow cushion should tap a stationary player; a fast cart can move several players. A player prepared on firm ground resists more than an airborne player. There is no health bar. Loss of footing, position, or possession is the consequence.

**Recovery rules.** Begin with a 0.7-second push cooldown, a 0.6-second hard tumble, and a short recovery window during which another hit can move the player but cannot restart the tumble. Begin ledge hangs with a two-second grip window. Clear ledges allow a pull-up; an occupied landing leaves the player hanging until they release, find room, or lose grip. Carryables that fall return to an unoccupied home pad after three seconds. Reset pushables that fall or remain wedged outside the playable area. Return props with zero velocity and a visible arrival cue.

## 6. Arena construction

Every arena floats over a cloud layer with a clearly visible drop. Use soft silhouettes, bright materials, and distinct color accents for ledges, climbable surfaces, machinery, and power pickups. Separate the playable floor from the decorative sky with strong value contrast. Keep sightlines clear enough to spot an approaching friend. Short cover, alternate routes, and moving props give players reasons to leave hiding spots.

### Launch arena · The Floating Drawing Room

Build three connected areas from the same kit. The center is a broad quilt rug. Place a sofa along one side with a jumpable armrest and a slide down its cushions. Across the rug, place a stable TV cabinet with space to hide behind it. Run the toy train along a clearly painted loop crossing one approach to the center. Place the activation button where the player pressing it can see the crossing. Leave a safe route around the track. A moving signal and visible track marks announce the train before it starts. Let the train complete one pass and cool down before the next activation.

| Room size | Playable footprint, proposed | Open routes and prop budget |
|---|---|---|
| 2–3 | About 14 × 12 m | Central rug, sofa, low step, cloud edge. One ottoman and three carryables. Opponents visible at spawn. |
| 4–6 | About 20 × 16 m | Add reading corner, short ladder, and cushion bridge forming a loop. Two pushables and six carryables total. |
| 7–10 | About 28 × 20 m | Open shelf platform, slide, broad side deck, and a second route to center. Three pushables and ten carryables total. |

Treat measurements as greybox starting points. Test whether a running player can find action within roughly five seconds in a full room. Allow two players abreast on trunk routes. Keep at least two approaches to a carrier on major loops. Mark closed wings with raised padded barriers before the round. Keep openings fixed until the next round. Place spawns on clear ground away from rails, active mechanisms, and immediate fall hazards.

### Later arenas

| Arena | Layout and defining interaction | Why it changes play |
|---|---|---|
| Cloud Castle Soft Play | Inflatable turrets around a central bouncy pad. Side ramps reach a low bridge, and a slide returns players to center. The pad visibly compresses before launching anyone standing on it. | Players read the landing and move a foam roller under a friend. Ramps provide a grounded route. |
| Art Table in the Sky | An oversized craft table with broad cardboard ramps, pushable pencil rollers, and a pivoting ruler bridge. Mark the bridge hinge and both landing zones. | Players shift the bridge to open a shortcut or interrupt a pursuer. Keep a second permanent route between platforms. |

Introduce one signature mechanism per new level. Teach it with a visible demonstration during the preview. All levels retain the same rules for weight, grabbing, falls, and victory.

## 7. Power balls

Spawn the first power ball ten seconds after GO on a marked pedestal with at least two approaches. Award it on touch to a player without an active power. Use a 15-second default duration and keep 20 seconds available for playtesting. Show shape, icon, text, and countdown. Begin with one live ball in small rooms and up to two in 7–10 player rooms. Spawn a replacement ten seconds after collection if the round is still open. Disable new spawns during overtime.

| Ball | Power | Counterplay |
|---|---|---|
| Sticky Mittens · hand icon | Raise the grip-break threshold and add one second to a ledge hang. | Pull the gripper towards unstable ground or let go during a tug. The grip still releases under sustained excess strain. |
| Bumper Belly · spring icon | Up to three qualifying body bumps push both players apart during the effect. Give each trigger a brief cooldown. | Step aside near the edge or brace. The collector takes recoil too. |
| Moon Boots · crescent icon | Higher jump and slower descent within a capped jump height. | Predict the landing, occupy the destination, or move a prop underneath. |

Power timers run on the server. Effects expire on fall or round end. Same-step pickup contention uses server-validated overlap and nearest distance, with a rotating priority for exact ties. In Trophy mode, the carrier cannot collect a ball while carrying the trophy. A power collected earlier keeps its remaining time. Keep a no-powers option for initial physics tests and friend-group preference.

## 8. Interface, feedback, and social play

- **Lobby.** Show the invite code, copy-link action, seats filled, mode, win condition, host controls, and each player's appearance.
- **In play.** Show time, alive count or trophy leaderboard, personal stars, power timer, and context-sensitive action labels. A ledge warning should still be visible with ten characters nearby.
- **Feedback.** Give cushions a soft puff, carts a rolling sound, and a strained grip visible stitching lines. Every important sound has a visual cue. Allow separate effects and music volume, reduced camera shake, and adjustable touch-control size.
- **Spectating.** Show who is being followed, cycle controls, and time until the round ends. A simple applause or gasp emote can appear at the screen edge with a cooldown. Keep spectator effects cosmetic.
- **Results.** Name the winner, show score changes, and display one trustworthy highlight. Attribute a fall to a recent clear interaction when the event log supports it. Use a neutral “fell into the clouds” message when causality is ambiguous. Save full video replay and clip export for later.

### Screen layout and interruptions

On phones, keep the stick low left and Jump, Grab, and Action low right. Keep the timer and objective high in the middle. Put context actions within thumb reach without covering the local character or ledge. Respect both landscape orientations, cutouts, system gesture areas, and browser toolbar resizing. Start with 48 CSS-pixel touch targets and check spacing on a small screen. On PC, show compact key hints. Preserve comparable gameplay framing on wide displays and anchor essential indicators inside the visible viewport.

If a phone rotates to portrait mid-round, show the rotate prompt and send neutral input. Opening the local menu or rotating the phone leaves the shared round running. A connected player's existing possession still follows game rules. A detected disconnect immediately releases it. When landscape resumes, request the current room state and restore the correct live, spectator, or results view. If a backgrounded tab lost its socket, use its room-scoped reconnect credential during the grace window. On graphics-context restoration, rebuild the view from the latest server snapshot.

## 9. Web implementation

Use TypeScript and Vite for the build, Three.js for rendering, Rapier 3D for authoritative physics, and Colyseus on Node.js for private rooms and state synchronization. Blender exports GLB art. Optimize web copies of models and textures and keep shared materials across arenas.

One active match has one authoritative room simulation. Clients send movement and action intentions. The server validates range, grip availability, item ownership, and round phase. It decides eliminations, timers, pickups, and winners. Send snapshots of players, moving gameplay props, and active effects. Interpolate remote motion on clients. Predict responsive local movement and reconcile with server results. Apply round outcomes once even if packets or UI events arrive twice.

Begin testing at a fixed 30 physics steps per second and 15–20 state updates per second. Tune against measured latency, room CPU load, mobile frame rate, and visible corrections during tugs. Animate scenery and loose cosmetic details locally. Use simpler collision geometry than the art. Load the chosen arena and shared character pack first.

Cloudflare Workers Static Assets can host the client. Run the Node.js room server on infrastructure supporting long-lived WebSocket connections and continuous match simulation. Budget that host separately. Room state and scores can stay in memory. Store preferences locally. Reconnection can restore a seat while the room process lives; a server restart ends an in-memory match. The lobby should explain an interrupted session and offer a new room.

## 10. Production order and acceptance

| Build | Deliverable | What to verify |
|---|---|---|
| First multiplayer test | One landscape phone and one PC on separate connections; room code, movement, shove, fall, reconnect, rematch | Compare both screens at a proposed 150 ms simulated RTT. Both players identify the same fall and winner. Then add cushion ownership, ledge rescue, and the moving ottoman one at a time. |
| Classic alpha | 2–10 seats, arena wings, carry/throw, climbing, recovery, spectator view, overtime, reconnect | Ten players fit. Two can find each other quickly. Reconnecting during a fall never duplicates a player or awards an extra star. |
| Trophy and powers | Possession timer, contested grabs, trophy reset, three powers, effect HUD | A two-player chase has an intercept route. Concurrent pickups have one winner. Trophy time pauses on drop. Every effect ends correctly on fall. |
| Content and polish | Train, animated plush cast, sound, accessibility controls, two additional arena designs as capacity permits | Test simultaneous joystick and grab on a phone, one crowded chain at an edge, and a train crossing with several riders. Read every critical cue with sound muted. |

**First playtest question.** Give two friends five rounds with the same three props. After a fall, ask each separately what caused it. If their explanations agree and they immediately want a rematch, the physics and presentation are doing their job. If they disagree, review input delay, ownership changes, camera occlusion, and impact feedback before expanding the maps.

### Cross-platform release checks

- Play Classic and Trophy on Android Chrome, iPhone Safari, and desktop Chrome or Firefox. Test a phone-only pair, a mixed pair, and a ten-player mixed room. Record device, browser, viewport, and network conditions.
- On a small landscape phone, carry the trophy, circle the sofa, rotate the camera, drop the trophy, catch the edge, and pull up using two thumbs. On PC, repeat with remapped keys. Compare reach, jump height, and possession outcomes.
- Test both landscape orientations, portrait rotation during countdown and live play, opening a messaging app, reconnect before and after grace expiry, and resizing a PC window. Verify that no input sticks and no player or star is duplicated.
- Proposed rendering targets are 30 FPS on a representative mid-range phone and 60 FPS on the target PC in a full arena. Record frame times during crowded tugs. Lower render resolution, shadows, or decorative density before changing physics. Keep gameplay hazards visible at every quality level.

