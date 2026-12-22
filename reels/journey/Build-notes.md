# Building PlayRoom · Creator notes

[Scripts](Scripts.md) · [Reel 02 scenes](Reel-02-scene.md) · [Existing student model](Character-and-animation.md)

### Voice and editing references

- [Reference 1 · faceless motion tutorial](https://www.instagram.com/reel/DfFV62PSL5v/) runs about 35 seconds. Around 6 seconds the voice switches to clearly separated steps. The presenter stays low in frame, the central graphic does the teaching and a tick marks progress. Keep the conversational English pace. Let the student introduce a request, then make room for it.
- [Reference 2 · system design](https://www.instagram.com/reel/DgRFBIRsiP4/) runs about 160 seconds. Hindi and English narration uses one familiar order to motivate a sequence of technical choices. The warm character scenes give way to diagrams. Around 119–139 seconds it returns to the trade-off. The final seconds ask the audience to choose a tool for another situation. Use one PlayRoom action per episode, with a short decision at the end.
- Keep the original student and voice identity. Borrow pacing and staging. Sound amused by a mistake and matter-of-fact about a fix. Keep the animation references for expression and lighting. Keep labels and evidence in the foreground.
- Frame for 1080 × 1920. Keep essential text between y = 230 and 1440, with the last 230 pixels on the right clear. Omit local paths, usernames, private links, browser storage and Cloudflare account screens.

### How to read the writing checks

[Instagram Agent](https://github.com/Jakeschincariol/instagram-agent-skill) supplied the hook, beat, humanization and caption checks. Each episode has three openings ranked by text heuristics. Scores help choose a short line. They cannot forecast reach. Ties favor the hook that best matches the demo. The word-count clock excludes pauses. Each caption invites a response because the Reel already carries the hook. All 14 passed the caption checks. Some lines read evenly on paper, so vary the pace for setup, mechanism and reaction.

### Technical sources

These examples trace PlayRoom’s [catalogue](../../src/hub/catalogue.ts) and [architecture](../../game_hub_architecture.md). Key tools include [React](https://github.com/facebook/react), [TypeScript](https://github.com/microsoft/TypeScript), [Vite](https://github.com/vitejs/vite), [Phaser](https://github.com/phaserjs/phaser), [Playwright](https://github.com/microsoft/playwright) and [Wrangler in the Workers SDK](https://github.com/cloudflare/workers-sdk). Keep the project's repository owner out of public copy.

Cloudflare [serves matched assets](https://developers.cloudflare.com/workers/static-assets/routing/worker-script/) and supports [direct calls between Workers](https://developers.cloudflare.com/workers/runtime-apis/bindings/service-bindings/). PlayRoom applies Worker-first routing to API paths. [Worker plan limits](https://developers.cloudflare.com/workers/platform/pricing/) still matter. Free and ad-free describes the player experience.


<a id="evidence-1"></a>

## 01 · Who needs a server?

Files still have to reach the browser. Only Fake Expert currently needs a room API. One shared leaderboard could serve four games, while personal bests can stay on a device.

[src/games/perfect-cut/rules.ts](../../src/games/perfect-cut/rules.ts) · [worker/game/private-match.ts](../../worker/game/private-match.ts) · [wrangler.hub.jsonc](../../wrangler.hub.jsonc) · [Asset routing](https://developers.cloudflare.com/workers/static-assets/routing/worker-script/)

| Score | Approach | Spoken opening | First screen |
| ---: | --- | --- | --- |
| 83.2 | The Verbatim Question | Do 4 free games need 4 backends? | Four games. Four backends? |
| 54.2 | Cold Open Demo | Watch me unplug 3 games. | After the files load |
| 45.0 | Permission | You can build a game without renting a server. | Start with a browser |

The [rendered episode](01-four-games.mp4) uses a real Perfect Cut example. A 60/40 split scores 80 because the two shares differ by 20 percentage points. The four fictional seats vote A → B, B → C, C → D and D → A. Each gets one vote, so the room starts a runoff. The four local winners are a hypothetical mistake.

136 spoken words · 19 takes · 44.2s final · 42 subtitle groups · [caption](01-four-games-caption.txt)

<a id="evidence-2"></a>

## 02 · One code, two groups

The same name in one ROOMS namespace produces the same Durable Object ID. Creation saves a lobby and admits its first player. Joining uses that same address. Longer codes make collisions less likely. Keep the check.

**Local experiment.** PlayRoom's hub, Worker and PrivateRoom handlers ran with an in-memory storage adapter and predetermined code choices. This tests application behavior in sequence. It does not measure Cloudflare performance or concurrency. All codes and player labels are fictional.

```text
Local simulation with the PlayRoom handlers and in-memory storage
create CAKE42 200
create CAKE42 409
create MUGS37 200
join CAKE42 200
4 occupied picks in a row -> 503
CAKE42 Blue + Teal
MUGS37 Orange
```

A new room picked CAKE42. A second create rolled CAKE42, got a conflict, retried and saved MUGS37. A join still went to CAKE42. Four consecutive occupied choices end a create request with status 503. With 32 possible characters there are 32⁶ possible six-character codes. Two additional characters multiply that space by 1,024, without guaranteeing uniqueness.

[src/PrivateRoom.tsx](../../src/PrivateRoom.tsx) · [worker/hub/index.ts](../../worker/hub/index.ts) · [worker/index.ts](../../worker/index.ts) · [worker/room.ts](../../worker/room.ts) · [worker/game/private-match.ts](../../worker/game/private-match.ts) · [Named Durable Objects](https://developers.cloudflare.com/durable-objects/api/namespace/)

| Score | Approach | Spoken opening | First screen |
| ---: | --- | --- | --- |
| 62.6 | The Verbatim Question | 2 groups. Same code. Wrong room? | 2 groups. Same code. |
| 50.6 | Cold Open Demo | Watch PlayRoom pick the same code twice. | CAKE42 twice. Now what? |
| 47.0 | The Objection | It's random. How could 2 codes match? | Random can repeat |

[Rendered episode](02-same-code.mp4) · 114 spoken words · 21 takes · 41.83s final · 42 subtitle groups · [caption](02-same-code-caption.txt)

<a id="evidence-3"></a>

## 03 · Why Cloudflare?

One Node server could also serve everything. Matched files in dist stay off the Worker request path. Room requests go through the hub to FAKE_EXPERT. The split adds another binding and deployment to maintain.

[wrangler.hub.jsonc](../../wrangler.hub.jsonc) · [worker/hub/index.ts](../../worker/hub/index.ts) · [wrangler.jsonc](../../wrangler.jsonc) · [game_hub_architecture.md](../../game_hub_architecture.md) · [Service bindings](https://developers.cloudflare.com/workers/runtime-apis/bindings/service-bindings/)

| Score | Approach | Spoken opening | First screen |
| ---: | --- | --- | --- |
| 77.2 | The Verbatim Question | Why Cloudflare for my 4 free games? | Why Cloudflare Workers? |
| 44.0 | Head To Head | Cloudflare or a server for 4 games? | Which handles the room? |
| 43.4 | Permission | A backend per game? Here's my alternative. | Which request needs code? |

106 words · 14 spoken beats · 38.5s estimated · 7 text cues · ready caption

<a id="evidence-4"></a>

## 04 · How typing travels

The timer starts only if none is pending. Later edits replace the draft. Continuous typing can send several batches. The 320 ms window measures batching, not total network latency.

[src/PrivateRoom.tsx](../../src/PrivateRoom.tsx) · [worker/room.ts](../../worker/room.ts) · [WebSockets](https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API)

| Score | Approach | Spoken opening | First screen |
| ---: | --- | --- | --- |
| 77.8 | The Verbatim Question | How did 4 phones see my mistake? | One typo. Four screens. |
| 51.0 | Negative Command | Stop refreshing a live room. | Keep one connection open |
| 50.6 | Cold Open Demo | Watch this typo reach 3 friends. | Did I press send? |

108 words · 15 spoken beats · 39.3s estimated · 7 text cues · ready caption

<a id="evidence-5"></a>

## 05 · Even the host gets one word

During play the server chooses each recipient’s word, role and own vote before sending. The host has ordinary player visibility. Private bids would need a similar design.

[worker/game/private-match.ts](../../worker/game/private-match.ts) · [worker/content/pairs.ts](../../worker/content/pairs.ts) · [worker/room.ts](../../worker/room.ts) · [Durable Objects](https://developers.cloudflare.com/durable-objects/what-are-durable-objects/)

| Score | Approach | Spoken opening | First screen |
| ---: | --- | --- | --- |
| 59.6 | The Verbatim Question | Should the host know all 4 players' secrets? | What did the host receive? |
| 57.2 | Cold Open Demo | Watch 1 room send 4 different replies. | One room. Four views. |
| 39.2 | Negative Command | Blur the other word? Too late. | Blur is just paint |

94 words · 13 spoken beats · 34.2s estimated · 7 text cues · ready caption

<a id="evidence-6"></a>

## 06 · Whose clock counts?

The next alarm is the earliest of a phase deadline, room expiry or a pending seat timeout. On waking, the room checks the actual time. The next-writer example assumes another writer is waiting.

[worker/game/private-match.ts](../../worker/game/private-match.ts) · [worker/room.ts](../../worker/room.ts) · [src/PrivateRoom.tsx](../../src/PrivateRoom.tsx) · [Cloudflare alarms](https://developers.cloudflare.com/durable-objects/api/alarms/)

| Score | Approach | Spoken opening | First screen |
| ---: | --- | --- | --- |
| 77.8 | The Verbatim Question | What if your clock is 10 minutes wrong? | Four clocks. One turn. |
| 51.8 | The Objection | My 60 seconds aren't up yet! | The phone protests |
| 50.6 | Cold Open Demo | Watch me move a clock forward 10 minutes. | One clock jumps |

105 words · 13 spoken beats · 38.2s estimated · 7 text cues · ready caption

<a id="evidence-7"></a>

## 07 · Refresh without a reset

The saved key is checked against a stored hash. Use a key icon only. Recovery requires a valid saved identity, an available seat and an unexpired room. The server’s stored score wins.

[src/PrivateRoom.tsx](../../src/PrivateRoom.tsx) · [worker/room.ts](../../worker/room.ts) · [README.md](../../README.md) · [Workers SDK](https://github.com/cloudflare/workers-sdk)

| Score | Approach | Spoken opening | First screen |
| ---: | --- | --- | --- |
| 81.4 | The Verbatim Question | Can you lose 100 points by refreshing? | Refresh. Score gone? |
| 48.2 | Cold Open Demo | I closed a tab with 100 points. | Can the score come back? |
| 28.2 | Contrarian Flip | Your nickname isn't your ticket back. | Two people named Sam |

101 words · 13 spoken beats · 36.7s estimated · 7 text cues · ready caption

<a id="evidence-8"></a>

## 08 · The ghost is a recording

At 60 simulation steps a second, a 600-step track covers ten seconds. The first ghost runs at normal speed. Later waves can slow down. The track is a series of positions.

[src/games/escape-your-past/tracks.ts](../../src/games/escape-your-past/tracks.ts) · [src/games/escape-your-past/simulation.ts](../../src/games/escape-your-past/simulation.ts) · [src/games/escape-your-past/scene.ts](../../src/games/escape-your-past/scene.ts) · [TypeScript](https://github.com/microsoft/TypeScript)

| Score | Approach | Spoken opening | First screen |
| ---: | --- | --- | --- |
| 77.8 | Cold Open Demo | My worst turn came back 10 seconds later. | Who’s driving the ghost? |
| 48.6 | Permission | You don't need AI for this ghost. | An enemy made of coordinates |
| 45.0 | The Verbatim Question | Why does my ghost repeat my mistakes? | The ghost knows this turn |

94 words · 13 spoken beats · 34.2s estimated · 7 text cues · ready caption

<a id="evidence-9"></a>

## 09 · The half-second freeze

A 500 ms foreground stall adds one normal step to the accumulator. Exactly 250 ms still takes the normal path. The choice protects a solo player. Shared time brings a different fairness question.

[src/games/escape-your-past/scene.ts](../../src/games/escape-your-past/scene.ts) · [tests/integration/hub.test.mjs](../../tests/integration/hub.test.mjs) · [Playwright](https://github.com/microsoft/playwright)

| Score | Approach | Spoken opening | First screen |
| ---: | --- | --- | --- |
| 81.4 | The Verbatim Question | Can 500 milliseconds cost you a game? | Frozen screen. Moving ghost? |
| 81.4 | The Objection | I never pressed pause. Why did it stop? | The next board stalled |
| 50.6 | Cold Open Demo | Watch a ghost steal half a second. | Where did those frames go? |

94 words · 13 spoken beats · 34.2s estimated · 7 text cues · ready caption

<a id="evidence-10"></a>

## 10 · The maths behind a slice

A local call to cut returned 60 percent and a score of 80 for a rectangle sliced at x = 240 out of 400. The function clips each side and compares polygon areas. A 55/45 split scores 90.

[src/games/perfect-cut/rules.ts](../../src/games/perfect-cut/rules.ts) · [src/games/perfect-cut/Board.tsx](../../src/games/perfect-cut/Board.tsx) · [React](https://github.com/facebook/react)

| Score | Approach | Spoken opening | First screen |
| ---: | --- | --- | --- |
| 62.6 | The Verbatim Question | Why does a 60-40 cut score 80? | 60 / 40 scores 80? |
| 54.8 | The Objection | I got 60 percent. Why 80 points? | The smaller slice matters |
| 50.6 | Cold Open Demo | Watch a pizza turn into 80 points. | How would you score this? |

95 words · 12 spoken beats · 34.5s estimated · 7 text cues · ready caption

<a id="evidence-11"></a>

## 11 · Where the aim line lies

One Move uses Phaser’s bundled Matter engine. At a side wall the preview reverses the sideways component. The estimate ends before a second reflection. Spin and friction can affect the real path.

[src/games/one-move/round.ts](../../src/games/one-move/round.ts) · [src/games/one-move/paint.ts](../../src/games/one-move/paint.ts) · [Phaser](https://github.com/phaserjs/phaser)

| Score | Approach | Spoken opening | First screen |
| ---: | --- | --- | --- |
| 80.8 | The Verbatim Question | 1 bounce. Why did my prediction fail? | The dots made a promise |
| 43.4 | The Objection | I aimed perfectly. Blame the wall. | One bounce later |
| 36.6 | Cold Open Demo | Watch this ball disobey my dotted line. | The wall changes everything |

102 words · 13 spoken beats · 37.1s estimated · 7 text cues · ready caption

<a id="evidence-12"></a>

## 12 · From a push to a phone

GitHub Actions checks both builds. After checks pass, a push deploys the game Worker before the hub for that environment. Pull requests run checks without deploying. The story assumes a proposed edit.

[.github/workflows/ci-cd.yml](../../.github/workflows/ci-cd.yml) · [package.json](../../package.json) · [tests/integration/hub.test.mjs](../../tests/integration/hub.test.mjs) · [Vite](https://github.com/vitejs/vite)

| Score | Approach | Spoken opening | First screen |
| ---: | --- | --- | --- |
| 81.4 | The Verbatim Question | Can 1 failed test stop my release? | One red test. Now what? |
| 54.6 | Cold Open Demo | Watch this fix stop before production. | A stop before release |
| 43.4 | The Objection | It works on my laptop. Ship it? | One phone says otherwise |

93 words · 12 spoken beats · 33.8s estimated · 7 text cues · ready caption

<a id="evidence-13"></a>

## 13 · The second script

This happened locally. The analytics check passed. An older test expecting one module found two. Selecting the local bundle fixed it. The next run passed all 15 browser tests.

[tests/integration/hub.test.mjs](../../tests/integration/hub.test.mjs) · [vite.config.ts](../../vite.config.ts) · [Playwright locators](https://playwright.dev/docs/locators#strictness)

| Score | Approach | Spoken opening | First screen |
| ---: | --- | --- | --- |
| 77.8 | The Verbatim Question | My test failed. It found 2 scripts. | One match became two |
| 50.6 | Cold Open Demo | Watch one script turn into 2 matches. | The test found two |
| 39.2 | The Objection | The game works. Why is the test red? | The wrong question |

99 words · 14 spoken beats · 36.0s estimated · 7 text cues · ready caption

<a id="evidence-14"></a>

## 14 · Design game five with me

The monster game is a proposal. A solo game also needs its own code, guide and tests. A live game needs synchronization. A separate Worker is one option. Ask which data must be shared before choosing.

[src/hub/catalogue.ts](../../src/hub/catalogue.ts) · [vite.config.ts](../../vite.config.ts) · [worker/game/live-drawing.ts](../../worker/game/live-drawing.ts) · [game_hub_architecture.md](../../game_hub_architecture.md) · [Service bindings](https://developers.cloudflare.com/workers/runtime-apis/bindings/service-bindings/)

| Score | Approach | Spoken opening | First screen |
| ---: | --- | --- | --- |
| 50.6 | The Verbatim Question | Does game 5 need another Worker? | Game five. Your decision. |
| 39.2 | The Objection | It's just a drawing. Why a server? | Who needs the next stroke? |
| 36.6 | Cold Open Demo | Watch one rule change my backend. | Same drawing. Different system. |

100 words · 13 spoken beats · 36.4s estimated · 7 text cues · ready caption
