# Character specification · One shape, ten players

[Build plan](README.md) · [Animation](animation.md) · [Collision rules](physics.md) · [Original reference at full size](character-reference.png)

![Two faceless figures with round heads, chunky limbs and mitten hands, orange on the left and cyan on the right](character-reference.png)

## The silhouette

Keep the proportions of the supplied orange and cyan figures. The character should look like a stick person inflated into a soft toy. One continuous body colour, a round head, a very short neck, sloping shoulders, drooping paddle-shaped arms and rounded, slightly separated legs. Let a player recognise a friend by colour, movement and posture. Keep the face blank. Express alarm with a raised shoulder, a head tilt and an open stance.

The earlier bear and rabbit variants are retired for this design. Keep animal ears, tails, hair, fingers, facial features, clothes, accessories and stitched patches out of the default model. Use a small light streak and subtle soft edge shading. The outline belongs to the figure. The floating number, symbol and ground ring belong to the interface.

## Shape guide

Use a standing height **H = 1.40 m** as the first scale test. The reference is frontal. Depth and rear view are proposed. The neutral pose has both soles on the floor and arms sloping slightly forward. These dimensions guide the mesh. Only the capsule in [physics](physics.md) participates in body collisions.

| Part | Relative measurement | At 1.40 m | Direction for modelling |
| --- | --- | --- | --- |
| Head | 0.32 H diameter | 0.45 m | Near-sphere, soft join at the neck. Put its centre at 0.84 H. |
| Neck | 0.15 H width | 0.21 m | Expose about 0.04 H below the head, blend into shoulders. |
| Torso | 0.27 H wide, 0.23 H deep | 0.38 × 0.32 m | Soft belly. Blend the shoulders into a rounded pelvis. |
| Arm span at rest | 0.68 H from tip to tip | 0.95 m | Hang arms out and down. End each mitten around 0.33 H above the floor. |
| Mitten | 0.13 H thick | 0.18 m | Rounded paddle, no fingers or visible wrist break. Leave a wedge of sky between arm and waist. |
| Legs | 0.30 H long, 0.125 H thick each | 0.42 × 0.175 m | Rounded soles, small arch below the pelvis, about 0.055 H of light between the ankles. |
| Stance | 0.18 H between foot centres | 0.25 m | Neutral knees soft, feet slightly apart. Keep both heels readable from behind. |

**Front.** Match the large circular head and taper into the neck. **Side.** Use a slightly forward belly, forward arm swing and short toes to show movement direction. **Back.** Keep the uninterrupted colour and neck transition. A small ground arrow indicates facing during targeting. Never rely on a nose or eyes to communicate aim.

## Seat identities

![Proposed lineup of ten matching figures, each with a different colour, number and overhead symbol](lineup.svg)

The first two swatches come from the flat interiors of the supplied reference. The remaining eight are proposals for the quilt, clouds and phone displays. Verify their contrast in actual lighting. Shape and number stay visible in grayscale.

| Seat | Colour | Base sRGB | Badge | Ring pattern |
| --- | --- | --- | --- | --- |
| 01 | Tangerine | `#FF9A1F` | Circle | Solid |
| 02 | Sky | `#4FD8FF` | Triangle | Long dashes |
| 03 | Cherry | `#FF5066` | Square | Double gaps |
| 04 | Lime | `#B9E849` | Diamond | Dots |
| 05 | Violet | `#A18BFF` | Star | Wide bands |
| 06 | Sun | `#FFDC45` | Plus | Solid |
| 07 | Mint | `#27D6A0` | Pentagon | Long dashes |
| 08 | Bubblegum | `#FF85CF` | Crescent | Double gaps |
| 09 | Cobalt | `#587EFF` | Heart | Dots |
| 10 | Vanilla | `#FFF2D4` | Bolt | Wide bands |

1. Allocate one unused colour to each occupied seat on the server. In the lobby show only available swatches plus the current selection. Keep seat number, symbol and ring pattern stable when a colour changes. The table is the default allocation.
2. Resolve simultaneous choices atomically. The first accepted choice wins. The other player keeps their previous colour and sees the refreshed choices. Duplicate names never determine ownership.
3. Lock colours for the round. Reserve them through disconnect grace, elimination, spectating and rematch. Free a colour only when the seat is actually released. A late join gets a free identity and starts next round.
4. Use a dark badge with a light, high-contrast symbol and readable number. Make the local ring thicker and add an inward pointer when occluded. Offset overlapping labels before hiding names. Keep the local marker, trophy flag, grip warning and power countdown distinct.
5. Show power and status effects outside the base tint. Never recolour every carrier gold or every stunned player red. Limit the hit flash to the edge and show a brief directional cue.

## Asset contract

- Prototype with a smooth head, rounded torso and tapered limbs. For production, create one skinned mesh with one shared rig and one tintable material. Blend joints so there are no hard capsule seams. Aim for a soft satin finish, a warm key and a cooler rim. Use a single contour on each visible edge. Keep the highlight restrained on the face.
- Export `character.glb` in metres, upright +Y, local forward +Z, origin at the midpoint between soles. Use an identity root transform. Put the gameplay centre 0.70 m above that origin. Neutral pose and rest pose should have the same sole height.
- Use this rig hierarchy. `Root → Pelvis → Spine → Chest → Neck → Head`. Under Chest place mirrored `UpperArm → Forearm → Mitten → Grip` chains. Under Pelvis place `Thigh → Shin → Foot` chains. Suffix paired nodes `_L` and `_R`. Grip nodes are visual attachment points. Server hand anchors use the fixed body dimensions.
- Start around 4,000–6,000 triangles for one close figure. Test a lower-detail mesh around 2,000 triangles at distance. Reuse geometry, clip data and textures. Use per-seat tint and separate pose state. Test ten visible characters before commissioning more detail.
- First art handoff includes the model, idle and run, one grabbing pose, palette, front/side/back views and a ten-seat screenshot from the gameplay camera. Keep Blender source outside browser assets.

## Acceptance

- Compare the orange and cyan pair against the reference at equal height. At a 48-pixel character height, the head, gap under each arm and separation of the legs remain visible.
- View ten players from the phone camera with names off, then in grayscale. Identify a requested seat by number and shape alone. Check bright clouds and the darkest rug seam.
- Change one tint. Nine other figures keep theirs. Resume a reserved seat without changing colour. Two players requesting the same swatch never receive duplicates.
- Compare identical inputs for all ten identities. Reach, jump apex, speed, mass, grip break, cooldown, recovery and fall tick match. Check that the rendered mitten touches a held object on both sides.
