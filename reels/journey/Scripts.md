# Building PlayRoom from the inside

**14 short engineering stories · English voiceover · Episodes 01–05 rendered · Episodes 06–14 in review**

[Reel 02 scenes](Reel-02-scene.md) · [Technical notes and hook tests](Build-notes.md) · [PlayRoom](https://playroom.gamingworld.workers.dev/)

The [new first episode](01-four-games.mp4) follows a slice of pizza and four votes through PlayRoom. The [original “After exams” introduction](01-after-exams.mp4) is also available. [Episode 02](02-same-code.mp4) picks up with the four friends creating a room.

Keep the anonymous student from India and the same young adult voice. Use relaxed English. Let the presenter point, then move aside for a diagram. Read digits naturally. The text cues are separate from verbatim subtitles. Estimates use 165 words per minute before performance pauses.

- [01 · Who needs a server?](#part-1) · 44.2s
- [02 · One code, two groups](#part-2) · 41.83s
- [03 · Why Cloudflare?](#part-3) · 30s target
- [04 · How typing travels](#part-4) · 36.35s
- [05 · Even the host gets one word](#part-5) · 30.87s
- [06 · Whose clock counts?](#part-6) · 38.2s
- [07 · Refresh without a reset](#part-7) · 36.7s
- [08 · The ghost is a recording](#part-8) · 34.2s
- [09 · The half-second freeze](#part-9) · 34.2s
- [10 · The maths behind a slice](#part-10) · 34.5s
- [11 · Where the aim line lies](#part-11) · 37.1s
- [12 · From a push to a phone](#part-12) · 33.8s
- [13 · The second script](#part-13) · 36.0s
- [14 · Design game five with me](#part-14) · 36.4s

---

<a id="part-1"></a>

## 01 · Who needs a server?

**44.2s final** · Decide where a game runs by asking who has to agree on a move.

[Video](01-four-games.mp4) · [Cover](01-four-games-cover.png) · [Instagram caption](01-four-games-caption.txt) · [English subtitles](01-four-games.srt) · [Editable source](01-four-games-source.zip)

### Voiceover

```text
Do four free games need four backends?
That was my plan for PlayRoom.
A backend is the code that runs on a server.
I'm from India, and I'm learning to build a gaming site.
Free to play. No ads!
That was the easy sentence.
But do I need my server for every move?
When I slice a pizza in Perfect Cut, who needs to agree on the score?
Just my browser.
It can do the maths.
But in Fake Expert, four friends vote.
If each phone counted only its own vote, we could have four different winners.
Very diplomatic.
Useless.
So I send all four votes to one room on Cloudflare.
One vote each?
It's a tie. Everybody votes again.
Four games. Only one needs a shared room.
Now, would a shared leaderboard need four backends?
```

### On-screen text

- **0.0s**  4 games. 4 backends?
- **4.1s**  Backend · Code on a server
- **13.1s**  Every move?
- **15.6s**  Perfect Cut · Who scores it?
- **19.6s**  Browser only · 60% and 40% · 80 points
- **22.1s**  Fake Expert · Four phones
- **24.5s**  What if each phone decides?
- **30.3s**  Scrap that
- **31.3s**  One shared room · Cloudflare
- **35.6s**  It’s a tie · Vote again
- **37.9s**  Where it runs
- **40.5s**  1 leaderboard · How many backends?

**Visual direction.** Open on a pizza splitting into four little phones. Let the vote tallies disagree only in the imagined version. Show the shared outcome, then ask viewers where they would keep a leaderboard.

**Example to show**

```text
Browser checks a slice   /   One room counts votes
```

### Instagram caption

```text
What would you use for a leaderboard shared by 4 friends?

I'm building PlayRoom, a free browser game hub. My first backend decision was figuring out who needs the same answer.

Building PlayRoom 01 / 14 - @playroom.gamingworld
#PlayRoom #BuildInPublic #WebDevelopment
```

[Evidence, trade-offs and hook options](Build-notes.md#evidence-1)

---

<a id="part-2"></a>

## 02 · One code, two groups

**41.83s final** · Follow a local room request to see why creating and joining behave differently.

[Video](02-same-code.mp4) · [Cover](02-same-code-cover.png) · [Instagram caption](02-same-code-caption.txt) · [English subtitles](02-same-code.srt) · [Editable source](02-same-code-source.zip)

### Voiceover

```text
Two groups! Same code. Wrong room?
I forced a duplicate in a local test.
Remember the four friends in Fake Expert?
When they tap Create Room,
PlayRoom sends a request to my game Worker,
a bit of code running on Cloudflare.
It picks six random characters.
Here, Cake Forty-Two.
I use that code to find one Durable Object.
It remembers who's in that room.
I save Blue's seat.
Group two rolls Cake Forty-Two.
Surprise group project?
Nope.
The room says, "Already taken."
So my Worker tries again.
Mugs Thirty-Seven.
And when a friend joins Cake Forty-Two?
Group one!
Create needs a new room. Join finds the old one.
Could an eight-character code repeat too?
```

### On-screen text

- **0.00s**  2 groups. Same code.
- **1.23s**  Wrong room?
- **2.04s**  Local test · Force repeat
- **4.47s**  Fake Expert · Remember these four?
- **8.15s**  POST /api/rooms · Hub Worker · Game Worker
- **12.60s**  6 characters · CAKE42
- **16.09s**  The room code · Durable Object
- **22.46s**  Group 2 · CAKE42 again
- **24.50s**  Group project?
- **27.21s**  Already taken · 409
- **29.07s**  Worker retries · MUGS37
- **32.08s**  Join CAKE42 · Teal joined Blue
- **35.51s**  Create vs Join
- **38.58s**  Can longer codes repeat?

**Visual direction.** Show the real local test. Blue gets the first seat. Orange gets a different code. Teal joins Blue. Leave the successful join visible through the final beat.

**Example to show**

```text
CREATE CAKE42  >  409  >  MUGS37    /    JOIN CAKE42  >  original room
```

### Instagram caption

```text
What would you expect if I used 8 characters instead of 6?

I forced a room code collision in a local PlayRoom test. A Cloudflare Worker tried a second code. Joining the first one still reached the original room.

Building PlayRoom 02 / 14 - @playroom.gamingworld
#PlayRoom #BuildInPublic #BackendDevelopment
```

[Evidence, trade-offs and hook options](Build-notes.md#evidence-2)

---

<a id="part-3"></a>

## 03 · Why Cloudflare?

**30s target** · [Scene plan and voice direction](Reel-03-scene.md) · Awaiting approval

### Voiceover

```text
If I close my laptop… do I kick everyone out?
Imagine hosting PlayRoom on this thing.
Mum says, “Dinner!”
There goes game night.
So I picked Cloudflare. One less server for me to look after.
Remember that duplicate room code?
Watch these two taps.
Open Perfect Cut. Cloudflare sends the game files straight to your browser.
Create a room. My hub Worker calls the Fake Expert Worker.
That’s where my code tries again.
Laptop shut. Friends still playing.
Now, who sent “piza” to all four phones?
```

### On-screen text

- **0s**  Laptop shut. Game over?
- **3s**  If I hosted it here…
- **7s**  Why Cloudflare?
- **10s**  CAKE42 · Taken
- **13s**  Open game → Files → Browser
- **18s**  Create room → Hub Worker → Fake Expert Worker
- **23s**  CAKE42 → MUGS37
- **27s**  piza × 4

**Visual direction.** The same laptop closes twice. First, a hypothetical home server goes offline. At the end, the four friends keep playing. Hold both request paths side by side through the payoff.

### Instagram caption

```text
Could my friends keep playing while I went for dinner? 🍕

I’m learning to build PlayRoom, a free, ad-free game hub. I chose Cloudflare so I could deploy the games and room code without managing a server myself. Hosting still has usage limits.

The line between the two Workers is a service binding. It lets the hub call the game Worker directly.

If you added a leaderboard for friends, which path would you use for a new score?

Building PlayRoom 03 / 14 · @playroom.gamingworld
#PlayRoom #BuildInPublic #CloudflareWorkers
```

[Evidence, trade-offs and hook options](Build-notes.md#evidence-3)

---

<a id="part-4"></a>

## 04 · How typing travels

**36.35s final** · Explain WebSockets and why short edits are grouped before sending.

[Video](04-typing.mp4) · [Cover](04-typing-cover.png) · [Instagram caption](04-typing-caption.txt) · [English subtitles](04-typing.srt) · [Editable source](04-typing-source.zip) · [Scene plan](Reel-04-scene.md)

### Voiceover

```text
How did 4 phones see my mistake?
Say I type "piza" in Fake Expert,
and before I can add the other Z,
all 3 friends have seen it.
Lovely. My spelling has an audience.
My browser opens a WebSocket through that Worker.
Think of an open call. Either side can talk.
One message per letter? Too chatty.
So when I type that first P in PlayRoom,
I start a 320 millisecond timer,
update the draft as I type,
then send the latest version when it rings.
My game room sends that version to all 4 phones.
Fewer messages. Still can't spell.
How soon would you show my mistake?
```

### On-screen text

- **0.0s**  One typo. Four screens.
- **2.5s**  piza
- **12.4s**  WebSocket · two directions
- **20.7s**  First edit starts a timer
- **24.0s**  320 ms · latest draft
- **31.3s**  One update reaches everyone
- **36.7s**  How long would you wait?

**Visual direction.** Animate a single open line between the server and each phone. Type three letters inside one timer window. Show one outgoing draft when the timer ends.

**Example to show**

```text
p  >  pi  >  piz  >  piza   /   send latest at 320 ms
```

### Instagram caption

```text
Tell me if 320 milliseconds would feel slow while typing.

A WebSocket carries live clues in PlayRoom. The browser groups quick edits for 320 milliseconds, so a burst of typing can travel as one draft.

Building PlayRoom 04 / 14 - @playroom.gamingworld
#PlayRoom #BuildInPublic #WebSockets
```

[Evidence, trade-offs and hook options](Build-notes.md#evidence-4)

---

<a id="part-5"></a>

## 05 · Even the host gets one word

**30.87s final** · Build a different response for each player so private fields never travel to the wrong screen.

[Video](05-private-word.mp4) · [Cover](05-private-word-cover.png) · [Instagram caption](05-private-word-caption.txt) · [English subtitles](05-private-word.srt) · [Editable source](05-private-word-source.zip) · [Scene plan](Reel-05-scene.md) · [Build notes](Reel-05-build.md)

### Voiceover

```text
Should the host know all 4 players' secrets?
Last time, everybody saw my terrible spelling.
This time, one word has to stay private.
Say three friends get Library.
The fourth gets Bookshop.
I could send both words to every phone
and blur the one you shouldn't see.
Oops. Who's got both words now? Your browser.
So my server builds a reply for each player.
For this deal, the host gets Library.
Bookshop stays out of that reply.
I built Fake Expert. I still get one word.
Should the host see who voted for whom?
```

### On-screen text

- **0.0s**  One word. Stays private.
- **2.59s**  Spellcheck left the chat
- **5.40s**  Same game. Private clues.
- **11.66s**  The bad idea
- **14.18s**  Blur still sends both
- **18.60s**  One reply per player
- **25.62s**  The host is a player too
- **28.47s**  Your turn

**Visual direction.** Use a fictional deal. Compare two sanitized reply cards, including the host. Show the blurred design as a rejected sketch, never as a real PlayRoom leak.

**Example to show**

```text
Host gets Library   /   Another seat gets Bookshop
```

### Instagram caption

```text
What would you keep private during a vote?

In Fake Expert the server chooses each player's word before sending their view. The host gets the same privacy rules as everyone else.

Building PlayRoom 05 / 14 - @playroom.gamingworld
#PlayRoom #BuildInPublic #GameDev
```

[Evidence, trade-offs and hook options](Build-notes.md#evidence-5)

---

<a id="part-6"></a>

## 06 · Whose clock counts?

**38.2s estimated** · Use a shared deadline and a server alarm to settle timeouts.

### Voiceover

```text
What if your clock is 10 minutes wrong?
Even the host only gets one private word.
But everyone needs the same deadline.
My phone's ten minutes fast. Use that clock,
and my minute's up before I've even typed.
So when a turn begins, the room takes server time,
adds 60 seconds and saves the finish time.
Each phone gets that deadline and the server's time.
It can correct its countdown.
Meanwhile, I set a Cloudflare alarm for the room.
It checks the deadline. Time's up? Next writer.
My phone can be dramatic. The deadline stays put.
Which clock would you trust in an online exam?
```

### On-screen text

- **0.0s**  Four clocks. One turn.
- **8.0s**  Phone clock jumps ahead
- **17.4s**  Deadline = server time + 60s
- **23.6s**  Phones adjust their countdowns
- **25.4s**  Alarm → check the deadline
- **28.7s**  Next writer
- **34.9s**  Which clock counts?

**Visual direction.** Show a hypothetical clock error. Pin the real finish time to the room. Keep the alarm separate from the phone animation and show the deadline check.

**Example to show**

```text
Deadline = server time + 60 seconds
```

### Instagram caption

```text
Tell me whose clock should decide when an online exam ends.

PlayRoom saves a server deadline for each clue. A Durable Object alarm lets the room check the time even when nobody sends a message.

Building PlayRoom 06 / 14 - @playroom.gamingworld
#PlayRoom #BuildInPublic #Cloudflare
```

[Evidence, trade-offs and hook options](Build-notes.md#evidence-6)

---

<a id="part-7"></a>

## 07 · Refresh without a reset

**36.7s estimated** · Separate the room address from the proof that a returning player belongs to a seat.

### Voiceover

```text
Can you lose 100 points by refreshing?
The clock in Fake Expert keeps running.
Now my browser has to prove I'm still me.
Couldn't I just type the same nickname?
There are two Sams in every group project.
Somehow, neither made the slides.
I save a recovery key in this browser,
and Fake Expert stores a fingerprint of that key.
Refresh. The server checks for a match.
Right key? Room hasn't expired?
I can reclaim my seat and score if there's space.
The invite finds the room. The key finds my seat.
Would you want those points on a second phone?
```

### On-screen text

- **0.0s**  Refresh. Score gone?
- **8.4s**  Two people named Sam
- **15.6s**  Browser keeps a private key
- **18.6s**  Room stores its fingerprint
- **21.8s**  Compare on return
- **29.8s**  Room code and recovery key
- **33.5s**  What about another phone?

**Visual direction.** Use only a key icon and an invented 100-point score. Rejoin an unexpired room with an open seat. Never record a real credential or browser storage panel.

**Example to show**

```text
Code finds the room   /   Key identifies the player
```

### Instagram caption

```text
Would you want your 100 points on another phone? Tell me why.

A room code gets you to the right game. PlayRoom uses a separate recovery key to recognize a returning player in the same browser.

Building PlayRoom 07 / 14 - @playroom.gamingworld
#PlayRoom #BuildInPublic #WebDevelopment
```

[Evidence, trade-offs and hook options](Build-notes.md#evidence-7)

---

<a id="part-8"></a>

## 08 · The ghost is a recording

**34.2s estimated** · Turn a sequence of game positions into a replayable opponent.

### Voiceover

```text
My worst turn came back 10 seconds later.
Last time I saved a score.
For Escape Your Past, I needed to save movement.
Who should chase you? A terrifying monster?
No. Someone who knows your every move.
Me. Ten seconds ago.
Every second, the game takes 60 tiny steps.
At each step I save two numbers.
How far across? How far down?
After 600 steps, I replay that path as a ghost.
See that embarrassing little U-turn?
I did that. Now it's part of the level.
What else could you replay after 10 seconds?
```

### On-screen text

- **0.0s**  Who’s driving the ghost?
- **5.1s**  A score becomes a path
- **13.4s**  It’s me.
- **17.8s**  Save x and y
- **22.6s**  600 steps → one loop
- **26.2s**  Same U-turn
- **31.3s**  What else could you replay?

**Visual direction.** Trace a U-turn on the original board. Leave the trail in place, scrub back and replace the old player with a ghost. Mark the first loop only.

**Example to show**

```text
60 steps per second x 10 seconds = 600 steps
```

### Instagram caption

```text
What would you build from ten seconds of movement?

In Escape Your Past the first ghost replays a recorded path. The game stores positions, so it can draw a new character along the same route.

Building PlayRoom 08 / 14 - @playroom.gamingworld
#PlayRoom #BuildInPublic #GameDev
```

[Evidence, trade-offs and hook options](Build-notes.md#evidence-8)

---

<a id="part-9"></a>

## 09 · The half-second freeze

**34.2s estimated** · Separate elapsed wall time from playable time when the browser stalls.

### Voiceover

```text
Can 500 milliseconds cost you a game?
My first ghost replays 60 steps a second.
Then a new board loads and the screen sticks.
Imagine catching up on every missed step.
Half a second. Thirty moves.
Congratulations, you've lost a game you couldn't see.
Here's the change I made in PlayRoom.
If a frame takes over 250 milliseconds,
I only add one game step for that gap.
The ghost loses a bit of time.
In Escape Your Past, you get to react.
An online race? That's trickier.
Should my phone cost everyone else time?
```

### On-screen text

- **0.0s**  Frozen screen. Moving ghost?
- **8.7s**  Catch up everything?
- **11.3s**  500 ms → 30 steps
- **18.6s**  Gap over 250 ms
- **21.1s**  Add one step instead
- **26.9s**  Player can react
- **31.6s**  What about a live race?

**Visual direction.** Use a 500 ms example on two timelines. Credit one step for that gap in the solo game. A race is an open design question, not a PlayRoom feature.

**Example to show**

```text
500 ms gap   /   30 expected steps   /   1 step credited
```

### Instagram caption

```text
Tell me when you'd stop the race clock if 1 phone freezes.

For this solo game, a long frame adds just one simulation step. Shared multiplayer time would need a different decision.

Building PlayRoom 09 / 14 - @playroom.gamingworld
#PlayRoom #BuildInPublic #GameDev
```

[Evidence, trade-offs and hook options](Build-notes.md#evidence-9)

---

<a id="part-10"></a>

## 10 · The maths behind a slice

**34.5s estimated** · Calculate a cut score from the difference between two polygon areas.

### Voiceover

```text
Why does a 60-40 cut score 80?
After fixing time, I had to measure pizza.
In Perfect Cut I made the line thinner.
That helps your aim. The maths stays the same.
I take the corners of a rectangle,
then add the points where your swipe crosses its edges.
Perfect Cut measures the area of both new shapes.
Say you get 60 percent and I get 40.
That's a gap of 20 percentage points.
I subtract that gap from 100.
You get 80. I get the smaller slice. Again.
What would a 55-45 cut score?
```

### On-screen text

- **0.0s**  60 / 40 scores 80?
- **5.5s**  Thin line · same formula
- **14.2s**  Mark the intersections
- **17.8s**  Measure both areas
- **24.4s**  60 − 40 = 20
- **26.9s**  100 − 20 = 80
- **32.4s**  55 / 45 scores what?

**Visual direction.** Use the verified rectangle for the arithmetic. The pizza is a joke about sharing. Put the answer 90 in a creator reply after viewers calculate it.

**Example to show**

```text
100 - |60 - 40| = 80   /   100 - |55 - 45| = 90
```

### Instagram caption

```text
What would you score a 55-45 split?

Perfect Cut measures area on both sides of the line. The score starts at 100 and loses one point per percentage point of difference.

Building PlayRoom 10 / 14 - @playroom.gamingworld
#PlayRoom #BuildInPublic #CreativeCoding
```

[Evidence, trade-offs and hook options](Build-notes.md#evidence-10)

---

<a id="part-11"></a>

## 11 · Where the aim line lies

**37.1s estimated** · Show why a preview and a physics simulation can disagree after a bounce.

### Voiceover

```text
1 bounce. Why did my prediction fail?
In Perfect Cut, that last split scored 90.
Now in One Move, I'm trying to predict the future.
Brave career choice.
I start with the launch angle and speed.
I apply gravity 120 times per simulated second.
At a side wall, I reverse the sideways speed
and keep 86 percent of it for the preview.
But the real ball can spin.
My physics engine, Matter, also accounts for friction.
So after that bounce? The dots are an estimate.
I cut off the preview at wall number 2.
Would you stop at the first bounce instead?
```

### On-screen text

- **0.0s**  The dots made a promise
- **5.5s**  One Move · aim preview
- **13.1s**  Angle + speed + gravity
- **19.3s**  Sideways speed × −0.86
- **22.6s**  Real ball can spin
- **27.6s**  Second leg is an estimate
- **34.2s**  Stop at bounce one?

**Visual direction.** Animate a shot with no obstacles before the bank. Overlay the dotted estimate and the simulated ball. Label 0.86 as a preview constant, never a measured bounce.

**Example to show**

```text
Side wall preview   /   sideways speed x -0.86
```

### Instagram caption

```text
What would you do after one bounce, keep the preview or end it?

One Move uses a quick preview and a separate physics simulation. Spin and friction can change the path after the first wall.

Building PlayRoom 11 / 14 - @playroom.gamingworld
#PlayRoom #BuildInPublic #GamePhysics
```

[Evidence, trade-offs and hook options](Build-notes.md#evidence-11)

---

<a id="part-12"></a>

## 12 · From a push to a phone

**33.8s estimated** · Trace one change through automated checks, a development deployment and release.

### Voiceover

```text
Can 1 failed test stop my release?
Say I change that dotted line in One Move.
One line. Four games. Feeling lucky? I'm not.
When I push to a branch called develop,
GitHub Actions runs my rule tests,
TypeScript checks the code and Vite builds the pages.
Then Playwright opens a browser and tries real interactions.
One failure? Stop.
All green? Wrangler ships the development version.
I can try all 4 games on my phone.
A push to main runs the checks again before release.
What's the first thing you'd test before release?
```

### On-screen text

- **0.0s**  One red test. Now what?
- **8.7s**  develop
- **11.6s**  GitHub Actions → tests
- **13.8s**  TypeScript → Vite
- **17.1s**  Playwright opens the site
- **21.4s**  Wrangler → development
- **27.3s**  main → checks → production

**Visual direction.** Walk a single change through the workflow. Mark Playwright as browser automation. Use a separate phone icon for an optional manual check. Never show account details.

**Example to show**

```text
develop > checks > development   /   main > checks > production
```

### Instagram caption

```text
What would you test before releasing a game update?

PlayRoom uses GitHub Actions for checks and Wrangler for deployment. A push to develop gives me a site to try before the production release.

Building PlayRoom 12 / 14 - @playroom.gamingworld
#PlayRoom #BuildInPublic #GitHubActions
```

[Evidence, trade-offs and hook options](Build-notes.md#evidence-12)

---

<a id="part-13"></a>

## 13 · The second script

**36.0s estimated** · Fix a fragile browser test by selecting the thing the test means to check.

### Voiceover

```text
My test failed. It found 2 scripts.
Remember my browser check before deployment?
I added Cloudflare Web Analytics to PlayRoom.
Escape Your Past still opened.
My test wanted the address of the game's code.
So I'd asked Playwright to find a JavaScript module.
Before the change? One match.
After? Two. The game and the analytics script.
Playwright refused to guess.
I could've said, "Fine. Pick the first one."
Then one change in order breaks it again.
I asked for the module under our assets folder.
One match. All 15 browser tests passed.
Does your test expect only 1 match?
```

### On-screen text

- **0.0s**  One match became two
- **4.7s**  Add Web Analytics
- **12.4s**  Find a module script
- **17.4s**  Game + analytics
- **20.4s**  Playwright wants one
- **27.6s**  Match the /assets/ path
- **30.9s**  15 tests passed

**Visual direction.** Show the selector change in large type. Use a faithful recreation of the local test result. Omit the token, workstation path, tabs and profile.

**Example to show**

```text
script[type="module"][src^="/assets/"]
```

### Instagram caption

```text
Tell me which browser test last broke in your project.

Adding Cloudflare Web Analytics exposed a Playwright selector that was too broad. Selecting our local game bundle fixed the check.

Building PlayRoom 13 / 14 - @playroom.gamingworld
#PlayRoom #BuildInPublic #Playwright
```

[Evidence, trade-offs and hook options](Build-notes.md#evidence-13)

---

<a id="part-14"></a>

## 14 · Design game five with me

**36.4s estimated** · Turn a new idea into a local or multiplayer design by changing one requirement.

### Voiceover

```text
Does game 5 need another Worker?
After all those tests, I'm back in Notes.
Here's a game idea. Draw a monster from memory.
Solo? Your phone can keep every stroke.
I'd add 1 page and a catalogue entry.
Vite would build it alongside the other games.
Now change one rule.
Player 2 draws the other half. Live.
Suddenly both phones need the same drawing.
I'd reuse the WebSocket idea from Fake Expert.
A separate Worker is one option if the rules grow.
I'm open to ideas. Let's work one out together.
Pitch game five in one sentence. Who plays together?
```

### On-screen text

- **0.0s**  Game five. Your decision.
- **5.1s**  Idea · draw a monster
- **8.4s**  Solo → local strokes
- **13.8s**  Add a page + catalogue entry
- **18.2s**  A friend draws live
- **23.3s**  Shared strokes → WebSocket
- **33.1s**  Pitch game five

**Visual direction.** Label both versions as sketches. Reuse the Notes motif. Hand the stylus to the audience. The monster game is a proposal and has no live link.

**Example to show**

```text
Solo sketch > browser   /   live sketch > shared connection
```

### Instagram caption

```text
Pitch game 5 in one sentence and tell me who plays together.

I'm open to unusual game ideas for PlayRoom. A small change from solo to live drawing can change the whole backend design.

Building PlayRoom 14 / 14 - @playroom.gamingworld
#PlayRoom #BuildInPublic #GameDesign
```

[Evidence, trade-offs and hook options](Build-notes.md#evidence-14)
