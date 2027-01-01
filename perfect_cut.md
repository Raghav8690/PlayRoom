# Perfect Cut

**P1 · Temporary game brief** · [Original concept](viral_solo_web_games%20%281%29.md#5-perfect-cut) · [Playroom architecture](game_hub_architecture.md)

> One straight swipe. Can you make two equal halves?

## First move and scoring

The board is live on entry. Start in the empty margin, drag across the entire shape and release on the far side. The two endpoint markers define a straight cut even if the swipe curves. Dragging previews the line without revealing the answer. A missed, tangent, cancelled or incomplete swipe costs nothing. A valid cut locks the result until the next action.

All fragments on a given side count together. For example, a horizontal cut through the arms of a U can make two small red pieces and one larger blue piece. Add the red pieces before comparing the sides. The two masks move apart on release. The badges use the same two colors as the pieces.

The score is twice the smaller area percentage. A 40/60 split earns 80 points. A 49.99/50.01 split earns 99.98 points. Keep full precision when adding cuts and show scores to two decimals. The independently rounded cut scores can differ slightly from the displayed total.

## Two ways to play

- **Daily five** draws five different silhouettes from the 30-shape pool, each with a seeded rotation. The date in UTC as `YYYYMMDD` selects the set when the page opens. Each shape gets one valid cut. Aim for 500 points. Restarting clears the entire attempt and keeps the set. There is no timer or attempt limit.
- **Practice** cycles through upright shapes with the arrow buttons. Retry the same shape immediately or move to the next one. A single attempt is worth up to 100 points.
- **Shared challenges** open the sender's mode and seed. A score above the displayed target wins. A tie draws. Only the local player's completed cuts can set personal records.

## What makes it fun to share

A crooked slice of pizza can look perfectly balanced. A cut through the middle of a crescent can miss most of its area. The reveal should make the player want to try a slightly different angle and show a friend how close they came.

After one practice cut or five challenge cuts, offer the native share sheet, a copyable challenge URL and a downloadable 1080 × 1350 PNG. The image shows the actual final cut, its percentages, the overall score, the seed and game address. The link carries the target without the gesture coordinates. Scores are informal and unverified.

Example challenge · `/games/perfect-cut/?v=2&mode=five&seed=12345&score=426.75`. Version 2 uses the expanded 50-shape set. Version 1 links still use the original 30 shapes. The mode can also be `practice`. Seeds are unsigned 32-bit integers. Ignore invalid targets. Keep the shape order, geometry, generator and score rules stable within version 1.

## Controls and accessibility

Use touch, mouse or stylus. With keyboard focus on the board, left and right rotate the line, up and down move it, Shift allows finer control, Enter or Space submits and Escape cancels. Resizing, switching tabs and losing focus cancel unfinished strokes. All play is untimed, so players can stop between actions. Provide visible instructions, a mute control and a reduced-motion reveal. Store best cut, best five and sound preference under `perfect-cut:v1:`. Reset records only after confirmation.

## Build and validation

Vite publishes a standalone page at `/games/perfect-cut/` through the hub's static assets. No extra Worker, room API, login or game engine is required. The TypeScript modules live in [src/games/perfect-cut](src/games/perfect-cut/).

- In a 400 × 400 logical board, clip each polygon against the two half-planes. Compute each side with the signed shoelace sum. Connecting edges along the cut cancel out for separated fragments. Render with two clipped board masks to keep gaps empty.
- [Unit tests](tests/unit/perfect-cut.test.mjs) cover symmetry, direction, concavity, invalid gestures, shape validity, link validation and repeatability.
- [Browser tests](tests/integration/hub.test.mjs) cover direct play, help, input cancellation, retries, a full five, offline scoring, local records and sharing. Run `npm test`, `npm run build` and `npm run test:integration`.
- Before release, play on real touchscreens and compare a shared set between devices. Check that a new player can draw a valid cut and explain the two colors. Observe whether a close result leads to a retry or a challenge.

Defer streaks, accounts, public leaderboards and extra shape packs until the prototype has player feedback.
