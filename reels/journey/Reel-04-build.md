# Building PlayRoom 04 · How typing travels

Reel 4 explains the 320 millisecond draft grouping in Fake Expert: the browser shows edits locally at once, starts one timer on the first keystroke, and sends only the latest draft over the WebSocket when it rings. The room then forwards that version to every phone. Reel 4 runs for 36.35 seconds at 60 fps, 1080 × 1920.

Two requested changes from Reel 03:

- **Character.** The presenter is now a stick man with cool spiky hair (teal streak), a fancy hoodie (hood lining, zipper teeth, lagging drawstrings, controller patch, kangaroo pocket, ribbed hem), sleeved stick arms and sneakers. The phone friends share the stick style with different hair. Hair, drawstrings and the earbud cord use lagged follow-through; blinking, pupil saccades and phoneme mouth shapes keep the acting smooth.
- **Voice.** A young college man's Kokoro blend replaces the Reel 01–03 blend: 40% `am_liam`, 35% `am_michael`, 25% `hm_psi` (all male). `sound.py` uses a gentler presence/soft-ceiling treatment instead of the earlier tanh squash, and the music bed ducks out under the dry punchline.

## Rebuild the video offline with the installed tools

Use Linux with Cairo, Fontconfig, FFmpeg with libx264 and AAC on PATH (or the `imageio-ffmpeg` pip package, which `render.py` falls back to), espeak-ng for phonemization, and Python 3.11 or newer. Run all commands from the extracted directory.

~~~sh
python3 -m venv .venv
.venv/bin/python -m pip install numpy pillow pycairo onnxruntime onnx kokoro-onnx imageio-ffmpeg
.venv/bin/python voice.py
.venv/bin/python sound.py
.venv/bin/python render.py
~~~

The master used NumPy 2.5.5, Pillow 12.1.1 and pycairo 1.27.0. The renderer uses three worker processes and seven shared image buffers. The output in delivery/ includes the MP4, cover and English SRT. The MP4 already shows the subtitles. The optional SRT is for transcription or reference. The suggested social caption is in the same folder.

To preview an individual shot after running sound.py, use:

~~~sh
.venv/bin/python -c "import anim; anim.render(22.5).write_to_png('timer.png')"
~~~

## What to edit

- dialogue.py holds the spoken sentence, display text with | between subtitle groups, speech speed, pause and final rate for each of 15 takes. The take numbers start at 00.
- sound.py creates times.json, the SRT and the stereo audio mix. It merges/splits a few phoneme words so the displayed tokens stay “WebSocket”, “320” and “PlayRoom” (espeak reads those as more than one word). If you change the words, check those corrections, the sound effect cues and the music duck before rendering again.
- anim.py draws the stick presenter, the phone friends, the keyboard, the timer ring/timeline, the WebSocket chain and the question card. The render function selects the scene from the performance clock. The layout is 540 × 960 design units with a two-times master scale.
- render.py draws 2,181 frames, creates the separate cover and combines 60 fps video with a 48 kHz stereo AAC mix.
- voice.py runs the ONNX session directly (with the extra Clip duration output in timed.onnx) because kokoro-onnx 0.4.x dropped the `_infer` phoneme-timing API that Reel 03 used. It is compatible with that API change.

## Voice continuity

The generated WAV files and phoneme times in takes/ are sufficient to rebuild this episode. The ONNX model and voice bank are local-only files excluded from Git and from the source zip. Use the takes in order for this episode. Per-take speeds carry the comedy: hurried typing takes, a slower “320 millisecond timer”, and a deadpan punchline.

Optional new lines require a separate local Kokoro model, voices.bin, espeak-ng, kokoro-onnx and onnxruntime. The weights are excluded. Use a working copy, move aside the matching take pair and update dialogue.py. Run voice.py, which skips existing WAVs. Check sound.py and anim.py for affected timing before rebuilding.

## Cut list

| Start | Shot | Teaching point |
| --- | --- | --- |
| 00s | One typo, four screens | The mistake already reached everyone. |
| 02s | Typing “piza” | Letters appear locally first; the Z is still missing. |
| 06s | Friends have seen it | The draft is being shared live, before the word is finished. |
| 11s | An open call | A WebSocket through the game-room Worker carries messages both ways. |
| 17s | Too chatty | One message per letter is rejected. |
| 19s | 320 ms timer | The first keystroke starts the timer; v1–v4 stay local until it rings. |
| 26s | When it rings | Only the latest draft is sent, as one envelope. |
| 28s | One update, everyone | The room forwards that version to all four phones. |
| 31s | Still can't spell | Fewer messages, same spelling — the punchline. |
| 34s | Your call | Ask viewers how soon they would show a mistake. |

## Evidence and continuity

The timer behaviour follows `edit()` in [src/PrivateRoom.tsx](../../src/PrivateRoom.tsx): the local clue updates immediately, a 320 ms timeout starts only if none is pending, and the timeout sends the latest `draft.current` over the WebSocket. The 320 ms window measures batching, not total network latency; continuous typing can send several batches. “piza”, the friends and the phone screens are fictional staging. No account screens, credentials or browser storage are shown.

Short creator reply for comments

320 ms is the wait before the browser sends, not the total network time. The first keystroke starts the timer and only the latest draft is sent when it ends, so continuous typing can still produce several batches.

The PlayRoom artwork is supplied for this production. See the bundled OFL notices for both fonts.
