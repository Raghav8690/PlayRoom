# Environment · The Floating Drawing Room

[Build plan](README.md) · [Character scale](characters.md) · [Physics](physics.md) · [Animation cues](animation.md)

**First view.** Tangerine (P1) and Sky (P2) start on opposite sides of the stitched rug. Their pads are at X = ±1.42 m, Z = 0. A solid circle marks P1 and a dashed ring marks P2. Numbered badges show a circle or triangle so colour is optional. A crowned castle and curved blue slide mark north. A striped carousel and padded steps sit to the left, a gold-rimmed pink ball pit to the right. The rainbow arch marks south. Clouds separate the turquoise foam floor from the perimeter. [See the local arena](drop-test.png).

The indoor soft-play reference sets the material direction. Use glossy vinyl, soft highlights, a matte rug and candy colours against a bright sky. The [procedural playground](../../src/games/roughhouse/playground.ts) groups the skyline and fairground into static meshes. Obstacles are separate so they can fade when they obscure the toy.

## Current local course

The [course layout](../../services/roughhouse/src/course.ts) defines a 24 × 20 m floor and 23 obstacles for both Rapier and Three.js. The pink rails, stepping drums, stairs, slalom posts, beams and ball bed are solid. The pit uses one cylindrical surface. Collect a star on the north drum, west stairs, east drum and south drum. An edge fall clears the four pickups. These stars are specific to the local course and separate from future round scoring.

The [fairground layout](../../services/roughhouse/src/fairground.ts) extends beyond the north edge. Two steps to the right of the slide lead up to the balcony at 1.95 m. The chute returns to the mat and the left stairs lead to the 5.21 m roof. Circular pads lead to the spinning carousel and a balloon platform that rises from 0.55 to 4.35 m with a rider. The rainbow and distant skyline remain scenery.

Two striped balls, two cushions and a plush dinosaur use [room-owned physics](../../services/roughhouse/src/toys.ts). A yellow ring highlights a nearby, unobstructed toy. Hold one at a time, aim by rotating the camera and follow the dotted arc. The arc estimates free flight. Surfaces and other objects can interrupt the throw.

The camera orbits through 360° with a bounded vertical tilt and a 4–11 m zoom range. The camera rises near the boundary to avoid passing through the scenery. Press **L** for mouse look, **L** or **Esc** to release, or drag directly on the mat. Movement follows the camera heading.

## Earlier competitive layout proposal

The diagram and furniture table below are the original small-room proposal. Recheck the larger course, routes and spawn distances with two players before selecting competitive map dimensions.

![Top view of the fourteen by twelve metre arena with spawn pads, rug, prop locations, a sofa, TV cabinet, powers and two approaches](drawing-room.svg)

## Coordinates and kit

Metres, right-handed, +Y up. Floor surface at Y = 0. +X is east, +Z is south on the diagram. The rug centre is the origin. Table coordinates are **(X, Z)** at the centre of each object. Sizes are width × depth. Start with primitive colliders and use bevelled art over them. The dimensions below are proposals for the first small layout.

| Piece | Centre | Footprint | Gameplay use |
| --- | --- | --- | --- |
| Padded floor | (0, 0) | 14 × 12 | Catchable edges at X = ±7, Z = ±6. No hidden perimeter wall. |
| Centre rug | (0, 0) | 6 × 5 | Flat, walkable, visually stitched. Trophy stand at the centre when enabled. |
| Two-player pads | (−4.5, 0), (4.5, 0) | 1.2 diameter each | Face across the centre. Both start 4.5 m from the objective. |
| Sofa | (0, −3.7) | 4.4 × 1.5 | Fixed seat 0.60 m high, arms 0.82 m. A traversable sloped cushion leads toward the rug. |
| Step | (−2.75, −2.9) | 1 × 1 | 0.20 m high. Walk up at low speed. Leave an outside route to the west. |
| TV cabinet | (0, 3.6) | 3.2 × 1 | Fixed, 0.75 m high. Anchor its screen. Keep a clear rear lane. Fade the visual mesh when necessary. |
| Carryable pads | (−2.1, 0), (2.1, 0), (0, 2) | 0.8 diameter each | Cushion, foam ball and dinosaur. Start 09 with the cushion alone. Swap left/right toys between rounds to compare advantage. |
| Ottoman | (−4.55, 2.7) | 1.35 × 1.15 | Pushable and rideable. Flat top at 0.47 m. Keep the exit lane clear. |
| Power pedestal | (4.6, 2.6) | 0.8 diameter | Low, flush pad. Approach from the rug or the east lane. Hide it if powers are off. |

In a three-player small arena, use three equally distant candidate pads at (0, −2.2), (−1.91, 1.1), (1.91, 1.1). Reposition the nearest toys to an outer ring for comparable access. Check support, overhead clearance, spacing and proximity to props for each spawn. Shuffle the pad-to-seat assignment each round. In Trophy, maximise safe distance from the holder on respawn. If all pads are blocked, retry on the next simulation tick.

## Scale up by opening wings

| Ready at countdown | Footprint | Layout | Total dynamic prop budget |
| --- | --- | --- | --- |
| 2–3 | 14 × 12 m | Base arrangement. Preserve a clear line between starting players. | 1 rideable, 3 carryables |
| 4–6 | 20 × 16 m | Add a reading corner, short ladder and cushion bridge. The loop rejoins the rug on the far side of the sofa. | 2 rideables, 6 carryables |
| 7–10 | 28 × 20 m | Add an open shelf deck, slide and broad side deck. Give the upper route two exits. | 3 rideables, 10 carryables |

- Load one tier at a time. Freeze its footprint at countdown. Use raised bolsters only where a connected wing is closed. A marked cloud edge is always a real drop. Late arrivals do not resize the arena. Re-evaluate tiers and client loading readiness between rounds.
- Reserve about 2.2 m of clear width on primary routes for two figures. Keep a bypass around every mechanism. A single-file shortcut may be narrower. Avoid blind corners leading directly off the edge.
- Keep props at comparable running times from starts. In a ten-seat run, aim for a first interaction within five seconds. In the two-seat Trophy test, one friend circles the sofa while the other cuts across the rug or vaults an armrest. The pursuer needs a viable intercept.
- Store tier, floor sections, static shapes, lips, homes, spawn sets, hazard paths and fallback positions together. Give every gameplay object a stable ID. Render meshes and movement previews from the same coordinates the server uses.

## Art and camera

| Surface | Art direction | Information to preserve |
| --- | --- | --- |
| Stable floor | Desaturated blue-purple quilt, broad stitched panels, soft rounded corners | Bright figures and grounded shadows stand out. Seams have no collision ridge. |
| Catchable lip | Cream piping with short repeated grab marks | Highlight the selected segment and show the mitten prompt. Use a broken end cap for an unavailable lip. |
| Accessible climb | Woven rung stripes and a short directional chevron | The visible top matches its support shape. Preview a blocked landing with a cross. |
| Moving hazard | Amber chevrons, moving direction arrows and a warning flag | Telegraph before motion, show the route throughout the pass. |
| Power ball | Floating icon above a dotted ring and a vertical glint | Distinguish the pickup from the throwable foam ball by shape and motion. |
| Sky | Layered clouds below the fall plane, distant balloons, soft horizon | No decorative shape suggests a reachable landing. Keep the player visible until the elimination cue. |

Follow from behind and above. Start 4.8 m back, 3.0 m up, looking at chest height with about 55° vertical field of view. At an edge, raise and widen the framing gradually to include the nearest lip and landing. During a tug frame both endpoints within limits. Never inherit tumble roll. Keep the camera horizontal heading continuous when the character turns or a wall forces the camera closer.

Sweep a small camera sphere from the focus point toward the desired camera. Shorten immediately at obstructions, ease back once clear, and fade furniture locally if the avatar is still hidden. Keep collision and shadows stable. Show an outline for the local body and trophy carrier through cover. On phones pause auto-follow while looking manually. Resume gently after a short idle period. Verify this while the right thumb moves between look and Grab.

## Mechanisms

**Train.** Prototype the painted loop on the wider east approach first. Fit a shorter loop in the small arena only after rechecking spawns and the bypass. Keep a visible button with sight of the crossing. Propose 1.5 s of flashing arrows and a raised signal, one pass at 3 m/s, then an 8 s cooldown. Ignore further presses until reset. The server advances a moving collider along the marked route. Carry riders using surface velocity. Start and finish outside the live crossing. Deactivate and park before the first track section retracts.

**Classic withdrawal.** All tiers use the same timing. At 70 s mark the next outer sections with moving seams and inward arrows. Proposed completed stages at 76, 82 and 88 s reduce each half-extent toward 75%, then 55%, then a central 4.8 × 4.8 m patch. Interpolate each retreat over the last two seconds of its warning. Group fixed furniture with its support so a retreat cannot strand a floating sofa. Disable the grab prompt when a lip disappears. Release attached hands and let unsupported bodies fall. Never spawn a replacement onto a closed section. Preserve the final patch at 90 s. In overtime contract it toward 1.5 × 1.5 m by 105 s. Resolve falls before the final draw check. Trophy retains the full footprint.

**Later arenas.** Cloud Castle uses one compressing central bounce pad with a visible wind-up and a grounded ramp alternative. Art Table uses one pivoting ruler bridge with a marked hinge and landing zones, plus a permanent cardboard route. Show a mechanism demonstration in the lobby preview. Keep colour identities and prop classes consistent across maps.

## Performance and acceptance

Share materials and repeated geometry. Bake ambient shading into static art. Start with simple contact shadows, one main light and pooled puff effects. Cull distant decorations before reducing player readability. Never hide track warnings, pickups or grab marks to improve frame rate.

Pass a walking boundary sweep on all sides, a valid and a blocked pull-up, an occupied return pad, both sofa routes, a train pass with a rider and a shrinking-edge rescue. Check cameras at phone and desktop aspect ratios. Run a crowded tug for frame-time measurements using the [playtest sheet](playtest.md).
