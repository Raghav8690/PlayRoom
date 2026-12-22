# Reel 02 · One code, two groups

**Rendered** · [Watch Reel 02](02-same-code.mp4) · 41.83 seconds · [Voiceover and caption](Scripts.md#part-2) · [Local test](Build-notes.md#evidence-2)

The audience should be able to explain why creating and joining behave differently with the same code. This local demonstration uses fictional identities. Show only the staged seat labels.

## Voice and edit

Keep the student in the mustard hoodie. Open on the duplicate. Tell a classmate what you just tested. Pronounce CAKE42 as “cake forty-two” and MUGS37 as “mugs thirty-seven”. Leave POST and 409 on screen. Never read out punctuation, code or URLs.

Use a warm desk for the people and an ink-blue board for the request. Keep every room and its color in place as the diagram develops. Use a quiet tick for each hop. Drop the music under the duplicate. The visual action should still make sense on mute.

## Voiceover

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

## Shots

| Seconds | Beat | Picture | Performance |
| --- | --- | --- | --- |
| 0.00–2.04 | The duplicate | Two phones land on the desk with CAKE42. | The student looks back and forth. |
| 2.04–4.47 | Local test | The illustrated Force repeat switch shows how the staged collision works. | Stress “forced”. |
| 4.47–8.15 | Callback | The four friends from Fake Expert reappear. A finger taps Create Room. | Let the four faces settle. |
| 8.15–12.60 | Request | Follow POST /api/rooms from the hub to the game Worker through a service binding. | Explain “Worker” in plain English. |
| 12.60–16.09 | Code selection | Six rolling characters settle on CAKE42. | One tick per slot. |
| 16.09–22.46 | One address | A Durable Object remembers the players. Blue takes the first seat. | Pause on the new term. |
| 22.46–24.50 | Repeat | Orange draws CAKE42. The request goes to the same room. | Keep Blue visible. |
| 24.50–27.21 | Group project | A mock assignment sheet appears over the student’s head. | Drop the music. Hold before “Nope.” |
| 27.21–29.07 | Conflict | A 409 goes back to the Worker. Blue keeps the seat. | The student gives a dry look. |
| 29.07–32.08 | Retry | The Worker picks MUGS37 for Orange. | Bring the music back. |
| 32.08–35.51 | Join | Teal joins Blue in CAKE42. Orange stays in MUGS37. | Emphasize “joins”. |
| 35.51–38.58 | Recap | Compare CREATE and JOIN above both rooms. | Let each label land with the voice. |
| 38.58–41.83 | One question | Six slots grow to eight above both rooms. | Hold the question and brand handle. |

## Creator reply

Yes. Eight characters make a repeat less likely, but a random choice can still repeat. In PlayRoom, creation checks whether the room already exists. When four choices in a row were occupied in the local test, the request stopped with a busy response. Joining is different because the same code is supposed to lead you back to the same room.

**Cover copy** · SAME CODE. WRONG ROOM?

**Caption**

```text
What would you expect if I used 8 characters instead of 6?

I forced a room code collision in a local PlayRoom test. A Cloudflare Worker tried a second code. Joining the first one still reached the original room.

Building PlayRoom 02 / 14 - @playroom.gamingworld
#PlayRoom #BuildInPublic #BackendDevelopment
```
