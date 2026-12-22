# Animation · Acting without faces

[Build plan](README.md) · [Rig and colours](characters.md) · [Game rules](physics.md)

A friend should be able to tell **who pushed, who slipped and who tried to help** with sound muted. Express emotion through timing, the head, a bend at the hips and the space between arms and torso. Keep the round heads blank and the body colour steady.

## Motion ownership

- **Server** owns body transform, support velocity, grips, contact time, impact strength, locomotion restrictions, elimination and recovery. Send tick-stamped action events. Grip state identifies the hand, target and local contact point.
- **Client** moves a visual root to the rendered body centre minus 0.70 m. Play clips in place. The root never drags the collider. Compute stride from relative travel on the support so standing on a moving ottoman does not trigger running.
- **Pose layers** start with legs and torso, then apply a carry or grip mask, then solve hand and foot placement, then add a small head or belly wobble. Keep the foot on the moving support until toe-off. Resolve a held mitten against the target’s interpolated anchor at the same render time.
- **Priority** runs from eliminated or respawning, through hard tumble and recovery, hang or climb, airborne movement, ground locomotion, then idle. Override only the necessary joints for a shove or carry. Break a grip visually when the server clears it. Clear previous masks on respawn or round reset.
- **Prediction** can lean the body, open a hand or compress the knees immediately. Only an accepted event can land a hit, fill a mitten, move a victim, trigger a power or start a celebration. Rejection eases back to the current pose. Never delay gameplay waiting for an animation.

## Clip and pose list

Proposed art timings at 30 simulation ticks per second. Author curves in seconds and sample at the device frame rate. A tick controls the game event. A longer cosmetic settle may overlap the next action.

| Clip or layer | Timing | Key poses and exit |
| --- | --- | --- |
| `idle` | 2.4 s loop | Small breathing arc. Shift weight, let one arm settle late. Offset cycles by seat so a crowd feels alive. |
| `walk` / `run` | 0.70 / 0.46 s per full stride | Alternate heel, passing foot, contact. Swing free arms opposite the legs. Blend toward a forward lean as speed rises. Match distance travelled. |
| `jump` | 0.24 s takeoff | Fast knee squash into an upward stretch. Lift feet on the launch tick. Raise both free hands near the apex. |
| `fall` / `land` | Loop / 0.22 s | Spread arms and kick once, then settle to a readable silhouette. On supported contact compress, rebound and regain stance. |
| `push` | 0.36 s | Draw one shoulder back, extend a mitten on the accepted impact and stagger one step through. Respect the 0.7 s gameplay cooldown separately. |
| `grab` / `drop` | 0.16 / 0.13 s | Reach toward the highlighted point. Close and fill only the latched mitten. On release leave the hand behind the departing prop briefly. |
| `carry` / `throw` | Loop / 0.40 s | Keep the toy clear of the head. Cock the shoulder, release at the authoritative launch point and let the empty arm overshoot. Trophy uses two hands and a shorter stride. |
| `brace` / `tug` | Held / tension-driven | Plant feet wide, bend knees, sit hips back. Draw shoulders toward the pull. Show rising tension on the loaded arm. A break makes both ends recoil. |
| `climb` | One cycle per rung | Alternate the two contact points. Match progress to the accepted climb path. Stop if blocked. |
| `hang` / `pull_up` | Hold / about 0.48 s | Lock the reaching mitten at the lip, let the feet bicycle and show time remaining. For a clear landing bring chest over, plant a knee, then stand. A blocked request stays in hang. |
| `stumble` | 0.28 s | Windmill one arm and take a wide recovery step. Retain directional motion. |
| `tumble` / `recover` | 0.6 s hard tumble, then 0.3 s protected recovery | Lead with the hit shoulder. Roll the visual torso once, plant palms, tuck legs, rise. Permit control exactly when the server does. |
| `cloud_exit` / `respawn` | 0.42 / 0.30 s | After the fall plane, show a small cloud puff at the exit point. On return show a footprint and fading protection outline. |
| `celebrate` / `draw` | 1.4 / 0.9 s | One joyful hop and two arms up for the winner. On simultaneous last falls, two identical puffs and a shared shrug on the result card. |

### Hand placement and stretch

Start with a two-bone solve from shoulder to mitten. Bias the elbow outward so the arm remains visible from behind. Blend the reach in over about 80 ms. If an anchor lies outside visual reach, turn the shoulder, lean the chest and allow at most 8% cosmetic arm stretch. Draw a short tension line across any remaining gap. Never lengthen the server reach. When two hands hold the trophy, drive both hands from the same object pose. When riding, sample the support under each foot.

Use volume-preserving squash for a soft silhouette. As a starting point compress Y visually to 0.92 on landing and widen X and Z by about 1.04. Keep the soles planted. Relax within 0.18 s. Keep the rigid physics capsule unchanged. Disable secondary wobble when reduced motion is selected.

## Event timing examples

**Shove near the edge.** On the local press, tilt a shoulder. On the server hit tick, line up the extended mitten, a small directional puff and the victim’s recoil. Face the victim’s chest away from the impact. By 0.15 s show either a stabilising step or a tumble. If the lip comes into reach, replace incidental effects with a grab prompt. A player is alive until the fall event.

**Rescue chain.** The hanging player reaches up. The helper plants their feet and pulls. A third player adds weight. Fill each connected mitten, show which wrist is under strain and pulse the most loaded link first. Release only the broken link. Use the remaining anchors to reconstruct the new pose without a full scene reset.

**Trophy fight.** Place the trophy between both mittens and keep the flag above the player. On a forced drop remove the flag and pause the timer on the same state change. Show the loose trophy on its own path. Start a new holder’s flag only after an accepted pickup.

## World feedback

| Event | Motion and muted visual cue | Sound |
| --- | --- | --- |
| Cushion, ball, dinosaur | Filling puff, squash and rebound, or one end-over-end roll respectively | Soft poof, rubber pop, cloth thump |
| Ottoman | Wheels turn with travel. Tilt the rider slightly into the turn. | Roll rising with surface speed |
| Grip strain | Short seam-like bars between wrist and contact. Increase bar count as tension rises. | Tightening squeak, soft release snap |
| Train and seams | Signal arm, moving arrows and advance warning. Draw a clear new lip as the floor retracts. | Bell before crossing, low zip during withdrawal |
| Sticky, Bumper, Moon | Hand, spring with three pips or crescent icon plus shrinking time ring | Distinct short pickup notes |
| Trophy or prop return | Show destination outline before the server enables contact. | Soft landing chime |

## Delivery and tests

Start with procedural poses on the prototype body. Move to the shared [GLB rig](characters.md#asset-contract) after the two-device test. Keep clip names stable in the asset manifest. Use in-place skeletal clips, shared clip data, a separate mixer per figure and pooled effects. Dispose mixers, listeners, buffers and audio when leaving.

On a late snapshot, seek to current pose time. On resume or context restoration reconstruct loops and attachments from state. Never replay an old shove, puff or winner sting. Deduplicate short effects by round and event ID. Keep the horizon level, cap shake and offer zero shake. Keep music and effects separately adjustable.

Record a moving platform ride, a three-player rescue, a blocked pull-up, a trophy drop and a ten-player pile-up. Review at 30 and 60 FPS with sound muted. Confirm no skating on a stationary support, detached hands, flickering badges, stretched head, camera roll or delay between an accepted impact and the visible reaction.
