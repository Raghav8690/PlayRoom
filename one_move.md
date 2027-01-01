# One Move

Temporary build brief · P2 · One player · [Open the game](/games/one-move/)

## The first shot

One marble hangs above a tower of dominoes. Can one shot send the whole thing tumbling? White dots trace the initial shot. Gold dots estimate the first bank off a side wall or the ceiling. The player can press **Launch** immediately or aim for a different chain reaction.

## How to play

1. Check the hit goal above or beside the board. The face button offers eight expressions. The player marble and every gold star ball have a radius of 16 board units.
2. Drag in any direction and release to launch. A tap fires toward that point. Use the ceiling for a high bank shot. Keyboard players can focus the board, rotate through 360° with ← or →, hold Shift for 10° steps and press Space or Enter. Zero points down, 90° right, 180° up and 270° left.
3. Each star kicks nearby pieces with a small variation in strength and direction. A faded target has already scored. Reach the hit goal in one launch to clear the level.
4. The clock allows nine seconds of simulation. All targets scoring ends the round early. A quiet second can also end it after at least three seconds. A slow finish and a short pause keep the last impacts visible before results appear.
5. **Reset** during a shot and **Retry** afterward keep the aim. Regular attempts draw a fresh star seed. A shared challenge keeps its seed on retries.

## Levels and invitations

- New players start at level 1. Clearing a level unlocks the next one. Tap the level name to see the list, replay unlocked boards or clear a previously skipped one. Reopening the game from the hub resumes at the highest unlocked level.
- On an unfinished level with a successor, **Skip** opens an invitation and tries to copy the game link. The link stays available for manual copying if the browser blocks clipboard access. Sharing through the system share sheet advances on success. Cancelling leaves the choice open. **Share on WhatsApp** opens a prefilled invitation with the game link. Choose a recipient in WhatsApp, then return to the game and tap **Continue**. Opening the link alone leaves the level unchanged.
- **Skip without sharing** always advances without sending a message. The close button leaves the level untouched. Skips and clears are distinct. Level 10 has no further unlock.
- A challenge on a locked board opens the highest available level. Clear or skip the earlier boards to reach the challenge. A challenge URL cannot unlock a board on its own.

## Scoring and challenges

A first hit is worth 10 points. A gold star adds 30. Each hit within 0.8 seconds of the last extends the combo and adds another two points to that hit, up to 20 extra. A domino, a star and another domino in quick succession earn 10 + 42 + 14 = 66 points. A bounce off the same target never scores twice.

The result shows hits, points and longest combo. **Challenge a friend** sends a board and score through the share sheet or copies the link. For example, “One move, 22 hits and 556 points. Can you beat it?” opens `/games/one-move/?v=2&board=1&score=556&seed=0`. Friends choose their own angle. The board goal depends on hits, while beating a friend requires a higher score.

## Boards

The campaign has 30 boards. Levels 11–15 introduce mint bumpers and steel rollers with room to experiment. Levels 16–20 use rollers to carry chains between staggered shelves. Levels 21–25 combine ramps and banks through offset gaps. Levels 26–30 ask for more precise ricochets through dense layouts.

Mint bumpers stay fixed and redirect moving pieces. They do not count toward the hit goal. Steel rollers are the same diameter as the other balls and carry more momentum. Each roller counts once and scores like a regular domino.

| Board | Hits | What to look for |
| --- | ---: | --- |
| First domino | 16 | A long first row and a forgiving starting angle |
| Split decision | 13 | A central ramp between two towers |
| Downhill jam | 13 | A staircase of star balls |
| Pop rocks | 23 | Two stars near the launcher |
| The waterfall | 27 | Gaps through staggered rows |
| Lucky bounce | 22 | A pair of ramps that catch central shots |
| Mind the gap | 32 | Short shelves with several ways down |
| Double trouble | 32 | Two side stacks and a narrow middle |
| The zigzag | 24 | Alternating side ramps |
| Grand finale | 40 | Multiple star clusters and narrow openings |

## Implementation and checks

- The browser loads [the game client](src/games/one-move/index.tsx) from the hub. A fixed board number and version identify the layout. The score is an unverified target. There is no room, account or new Worker.
- [Board layouts](src/games/one-move/boards.ts) feed [the simulation](src/games/one-move/round.ts). Matter runs at 120 fixed steps per second with sleeping bodies and bounded speeds. The board data sets the number and placement of moving targets. Physics may vary across devices.
- The board pauses behind the instructions. Reduced motion removes the particle bursts, trail and slow finish. Sound is optional. Unlocks, face choice, local bests and the mute preference use the `one-move:v1:` storage prefix.
- [Rule tests](tests/unit/one-move.test.mjs) exercise a winning angle on every board, missed goals, score limits, the preview and challenge parsing. [Browser tests](tests/integration/hub.test.mjs) cover guides, touch cancellation, keyboard play, missed goals, sharing, level locks, optional skips and face persistence.
