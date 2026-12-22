# Physics and round rules

[Build plan](README.md) · [Arena](environment.md) · [Multiplayer](multiplayer.md) · [Animation](animation.md)

**Test for success.** When Orange shoves Sky, both screens show the same contact, the same chance to catch the lip and the same final outcome. Comedy should come from momentum and player choices. Keep inputs predictable. Never randomise hit strength or add a health bar.

## Simulation contract

One server-owned Rapier 3D world per active room. Metres, kilograms and seconds. Step at **30 Hz** initially. Use integer ticks and exclusive end deadlines. Round time starts at GO. Render independently. The display may smooth a correction but cannot decide whether a hand connected or a player fell.

### Proposed setup for the first test

| Parameter | Start | Why and how to tune |
| --- | --- | --- |
| Body | Dynamic upright capsule, radius 0.27 m, cylindrical half-height 0.43 m, total mass 32 kg | Total height = 2 × (0.43 + 0.27) = 1.40 m. Lock body roll and pitch. Control facing with yaw. A tumble is visual plus a server recovery state. |
| Ground | Ray or short downward shape cast, surface normal within 45° of up | Reject side walls and the underside of platforms. Track moving support ID and point velocity. |
| Move | Walk 2.6 m/s, run 4.8 m/s, ground acceleration 19 m/s², air control 25% | Normalise diagonals. Accelerate relative to the support. Limit voluntary acceleration during impacts so movement does not erase a shove. |
| Jump | Gravity −18 m/s², initial vertical velocity 6.1 m/s | Ideal apex about 1.03 m above launch. Measure actual clearance with the fixed step. One jump per grounded transition. |
| Targeting | 1.1 m forward reach from chest to nearest visible surface, 55° half-angle | Use shape distance and a clear path. Stable target IDs break exact aiming ties. Ledge eligibility uses the hand test below. |
| Shove | Initial velocity change about 3.2 m/s on an unprepared, stationary equal-mass opponent, 21-tick cooldown | A test impulse near 102 N·s before stance adjustments. Apply once. Tune distance to leave recovery room near the rug centre. |
| Fall plane | Y = −3.0 m on the small map | Test the body centre, including while hanging or on a cart. Set it below all reachable lips for each arena. |

These numbers are for tuning. Use one data table per ruleset and record its version in results. Changes apply next round. Do not give phone and PC different values.

### One tick, in order

1. Apply departures, disconnects, neutral inputs, eligibility changes and expiry. Read at most one copy of each action ID for this round. Advance the world while there are fewer than two connected participants only as specified in [room lifecycle](multiplayer.md#room-lifecycle).
2. Sample targets against the same starting state. Process voluntary releases before new claims. Reserve a legal hand or item once. Decide simultaneous shoves from the same eligibility snapshot so seat iteration order cannot cancel a valid counter-shove.
3. Update active machinery and floor support, move controllers, solve grip forces and apply capped impulses. Step Rapier once at 1/30 s. Record contacts and actual relative speeds. Consume collision events once per contact onset.
4. Resolve breaks, forced drops and all crossings of the fall plane as a batch. Clear possessions, incoming and outgoing links and active powers on fall. Restore only at validated clear pads.
5. Process eligible pickup overlaps. Count a possession tick for a connected player who held the trophy through the whole step. A pickup at the end of this tick starts credit next tick. A drop, knockout that forces release, fall or disconnect earns no tick for that step.
6. Check mode win condition before timeouts on the same step. Commit at most one result per round. Emit events with round ID, tick and sequence. Send patches on the configured network cadence.

With no room quorum, suspend round timers, star awards, golden hold and scoring. Keep disconnection clocks, gravity, fall detection and cleanup on the simulation clock. A player eliminated on a reserved body reconnects to their actual state.

## Hands and contact

**Aim.** Prioritise a valid lip while descending, then compare forward alignment, distance and stable ID. Show one highlighted target. Reject any path through a solid wall. Latch the accepted target until release, break or invalidation. A repeated packet cannot toggle the grip again.

| Action | Legal state | Resolution |
| --- | --- | --- |
| Grab/drop | Free hand, or an existing outgoing hold | Latch the highlighted grip or release the existing one. A held prop has one owner. Start small toys with one hand. The trophy consumes both. |
| Shove/throw | Free hands, a held toy or an outgoing player grip | Empty hands shove. A toy launches at the capped forward speed plus inherited motion. A player grip releases with a shove. Trophy carriers only drop. |
| Brace | Grounded and in a tug | Increase traction while the control is held. End immediately on release, loss of support or loss of the tug. |
| Catch/pull up | Descending near an active lip, free hand, then a valid landing | Use a 0.40 m test from the virtual reaching hand to the lip. Latch for 60 ticks. Jump requests a swept, clear capsule landing on the top. A blocked top keeps the hang timer running. |
| Climb | Marked climb surface and free grip | Use the same checked start, supported path and clear destination as pull-up. Cancel when the support disappears. |

Use one player-to-player outgoing link per player and at most three players per connected component. Track incoming and outgoing links separately. A may grip B while B grips C. Reject C → A, reciprocal links and connections that merge into four participants. An incoming grab does not consume the victim’s mittens. Limit incoming connections with distinct attachment points. Recheck the graph after simultaneous claims.

Use a damped spring at the two hand/body anchors. Project relative separating velocity onto the link. Start with a slack length, then compute tension as `max(0, stiffness × excess length + damping × separating speed)`. Apply equal and opposite forces with a cap. Evaluate overload on the uncapped tension. Begin testing with a 0.15 m slack allowance, 650 N/m stiffness, 65 N·s/m damping, a 390 N break threshold and six consecutive overloaded ticks. Show strain before break. A chain can swing. Never teleport the lighter body to the other hand. Test for jitter at the actual step rate.

**Rescue.** When A grips hanging B, pull B toward A while B still has a valid lip. If B releases the lip, the player link may remain. Remove a dangling chain only as links break or a body falls. A disconnected player immediately releases all attached grips, including any grip another player has on them.

### Prop test table

| Class | Prototype | Expected response |
| --- | --- | --- |
| Carryable | 1 kg cushion, 1.5 kg foam ball, 2 kg plush dinosaur | Cushion slides with low rebound. Ball rebounds. Dinosaur rotates. Start throw at 6 m/s relative to the carrier and clamp release speed. Sweep the release path. |
| Rideable | 22 kg ottoman, later cart and roller | Use a low centre of mass and apply pushes at contact points. An off-centre push turns it. A rider affects acceleration and inherits platform motion exactly once when jumping. |
| Anchored | Sofa, step, ladder, cabinet with TV | Fixed support and explicit climb points. No pickup or lifting. Bind a retracting support to its own moving section. |
| Mechanical | Train, bridge or spring pad | Server-defined path, warning, active and reset states. A button cannot re-trigger an active mechanism. |
| Decorative | Clouds, balloons, filling and distant toys | No collision, ray selection, ownership or state patches. |

Compute the normal closing speed at contact using both bodies’ point velocities. Compare the resulting normal impulse per unit player mass against tuned stumble and knockdown thresholds. Grounded brace increases resistance. Clamp extreme gameplay effects by prop class. Do not apply the solver impulse a second time. Use continuous collision detection selectively for fast throws or machinery if tunnelling appears.

A hard tumble lasts 18 ticks. Start with 9 further ticks of recovery protection against repeat tumbles. During protection a hit still moves the player. Carryables that fall wait 90 ticks, then return without velocity to an unoccupied home or fallback pad. Reset fallen rideables and those wedged **outside** playable space after a proposed 3 s without useful movement. Signal the return before enabling contact. A parked ottoman on the rug stays put.

## Round decisions

| Event | Server rule |
| --- | --- |
| Classic | Start empty-handed. One remaining survivor gets a star. If the last survivors fall on one step, draw and replay with scores intact. Ledge hangs, tumbles and riding a prop count as alive until the fall plane. |
| Classic clock | Warn at tick 2,100. Follow the [withdrawal schedule](environment.md#mechanisms). At 2,700 ticks with multiple survivors enter up to 450 more ticks. At 3,150 draw if still tied. |
| Trophy | Centre spawn at GO. Hold for 600 cumulative ticks this round. Retain each player’s bank across drops and falls. Carrier runs at 85% speed, can jump and must drop before catching a lip. Show timer leader and current holder separately. |
| Trophy contest | A tug or hard tumble can free the trophy. Leave it loose for a proposed 6 ticks before another pickup. Never transfer it directly on a hit. Reset a fallen trophy to its stand after 60 ticks. |
| Trophy respawn | After 60 ticks choose a clear pad away from the holder. Protect against hostile actions for 30 ticks or until an offensive action, whichever comes first. Protection never prevents a fall. |
| Trophy horn | Keep floor open. At 2,700 ticks the unique leader wins. For a top tie reset the trophy to centre and admit only tied leaders. Others spectate. First continuous 90-tick hold wins. A drop resets that hold. After 450 extra ticks draw. |
| Match | Commit one star at most per round. About 150 ticks of results. First to three wins the match. Rematch resets stars and round-specific state. |

### Powers

Spawn at tick 300 on a marked pedestal with two approaches. Allow one live ball in 2–6 seats and up to two in 7–10. Replace a collected ball after 300 ticks if its slot and pad are free. No new spawns in overtime. Keep a lobby switch for no powers. Start effects at 450 ticks, with 600 available for testing. End on expiry, fall or round end.

For conflicting pickups filter eligible overlaps, use nearest distance and then a rotating priority for exact ties. Advance the priority after a tie. Reuse this contest rule for loose trophy claims. One player cannot stack effects. The trophy holder cannot take a power. A previous power continues after trophy pickup.

| Power | Starting effect | Visual counterplay |
| --- | --- | --- |
| Sticky Mittens | Try 1.3× break threshold, +30 ticks to ledge hang. Remove only remaining bonus on expiry. | Hand outline and strain bars. Pull toward unstable footing. |
| Bumper Belly | Three qualifying body contacts at most. Start with 15 ticks between triggers. Apply capped recoil to both players. | Spring icon and charge pips. Brace or sidestep. |
| Moon Boots | Start with 7.2 m/s launch, reduced descent gravity and a 1.55 m cap on powered jump rise relative to launch. | Crescent and landing cue. Occupy the destination. |

## Tests before tuning

Run fixed input sequences at 30 and 60 render FPS against the same server tick schedule. Compare outcomes, owner transitions and event IDs. Record positions within tolerances. Include cooldown ticks 20/21, hang ticks 59/60, occupied landings, break on the sixth overload, simultaneous last falls, two claimants at equal distance, a 360 + 240 tick Trophy win, a golden drop after 89 ticks and a winner on the horn. For every event record cause or explicitly unknown. Use a neutral result caption if a collision chain has multiple plausible causes.
