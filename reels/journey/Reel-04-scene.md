# Reel 04 · How typing travels

**Rendered** · [Watch Reel 04](04-typing.mp4) · 36.35 seconds · [Voiceover and caption](Scripts.md#part-4) · [Previous episode](03-laptop.mp4)

The audience should be able to explain why a typo reaches everyone at once, and why PlayRoom waits 320 milliseconds before sending the latest draft. The misspelling “piza”, the three friends and the game room are fictional staging of the real draft behaviour in [PrivateRoom.tsx](../../src/PrivateRoom.tsx).

## Voice and edit

Reel 04 changes the presenter as requested: a stick man with cool spiky hair (one teal streak), a fancy hoodie (teal-lined hood, zipper with teeth, swinging drawstrings, chest controller patch, star embroidery, kangaroo pocket, ribbed hem), sleeved stick arms and sneakers. The four friends on their phones use the same stick style with different hair.

The voice is a new young college man's Kokoro blend — 40% `am_liam`, 35% `am_michael`, 25% `hm_psi`, all male — instead of the Reel 01–03 blend. Delivery is rushed while typing, slowed for “320 millisecond”, and deadpan for “Still can't spell.” Lip movement follows the phoneme timings. Music ducks out completely under the punchline.

## Shots

| Seconds | Beat | Picture | Performance |
| --- | --- | --- | --- |
| 0.00–2.15 | One typo, four screens | “piza” pops onto four phones one after another; a “Z?” badge bounces by the last phone. | Panic: sweat drop, raised brows, pointing at the phones. |
| 2.15–6.18 | I type “piza” | Big Fake Expert phone: the clue is typed letter by letter with the matching keyboard key lit. The Z key pulses, missed. | Hurried typing clicks. |
| 6.18–8.05 | They've seen it | The three friends' phones fill with “piza” in turn, each with a check badge. A “no Z yet” sticker sits under the keyboard. | Deadpan beat before the joke. |
| 8.05–10.64 | An audience | “AN AUDIENCE!” stamp over the phone. | Smug grin, one eyebrow up. |
| 10.64–16.60 | An open call | Phone — WebSocket — game-room Worker — three friends' phones. Dots travel both ways on every link; call waves alternate ends. | “Either side can talk” stamp lands with the line. |
| 16.60–18.92 | Too chatty | Four shaking envelopes labelled P, I, Z and A are crossed out one by one. | “TOO CHATTY” stamp; music drops. |
| 18.92–25.76 | The 320 ms timer | Draft card (“only on my phone”, lock icon): p, pi, piz, piza appear as v1–v4 chips while the ring counts 0→320 ms and the timeline dot moves. Nothing is sent yet. | Foot tap; bell waits at the top of the ring. |
| 25.76–28.25 | When it rings | The bell shakes and one envelope carries “piza, latest” to the game room. v1–v3 stay crossed out behind v4. | Bell chime, one swish. |
| 28.25–31.38 | One update, everyone | The room fans the latest draft out to all four phones; each pops with a check badge in turn. | Four ascending pops. |
| 31.38–33.87 | Still can't spell | Big phone with the underlined “piza”, crossed-out letter envelopes floating away. | Dry shrug to camera; no music. |
| 33.87–36.35 | Your call | Question card with three choices: 0 ms instantly, 320 ms grouped, wait for the Z. Handle below. | Pointing at the card; hold the question. |

**Cover copy** · ONE TYPO. FOUR SCREENS.

**Caption**

```text
Tell me if 320 milliseconds would feel slow while typing.

A WebSocket carries live clues in PlayRoom. The browser groups quick edits for 320 milliseconds, so a burst of typing can travel as one draft.

Building PlayRoom 04 / 14 - @playroom.gamingworld
#PlayRoom #BuildInPublic #WebSockets
```

**Creator reply**

320 ms is the wait before the browser sends, not the total network time. The first keystroke starts the timer and only the latest draft is sent when it ends, so continuous typing can still produce several batches.
