# Building PlayRoom 03 · Laptop shut, game over?

A student imagines hosting PlayRoom on a laptop, then follows a game-file request and a room request through Cloudflare. Reel 3 runs for 30.9 seconds and uses the same fictional student and Kokoro voice blend as Reel 2.

## Rebuild the video offline with the installed tools

Use Linux with Cairo, Fontconfig, FFmpeg with libx264 and AAC on PATH, and Python 3.11 or newer. Install the following Python packages if needed. Run all commands from the extracted directory.

~~~sh
python3 -m venv .venv
.venv/bin/python -m pip install numpy pillow pycairo
.venv/bin/python sound.py
.venv/bin/python render.py
~~~

The master used NumPy 2.5.5, Pillow 12.1.1 and pycairo 1.27.0. The renderer uses three worker processes and seven shared image buffers. The output in delivery/ includes the MP4, cover and English SRT. The MP4 already shows the subtitles. The optional SRT is for transcription or reference. The suggested social caption is in the same folder.

To preview an individual shot or redraw the cast sheet after running sound.py, use the following commands.

~~~sh
.venv/bin/python -c "import anim; anim.render(20.9).write_to_png('score.png')"
.venv/bin/python cast.py
~~~

## What to edit

- dialogue.py holds the spoken sentence, display text with | between subtitle groups, speech speed, pause and final rate for each of 21 takes. The take numbers start at 00.
- sound.py creates times.json, the SRT and the stereo audio mix. If you change the words, check the word timing exceptions, the sound effect cues and the music break before rendering again.
- anim.py draws the student, sets, game props and diagrams. The render function selects the scene from the performance clock. The current layout is 540 × 960 design units with a two-times master scale.
- render.py draws 2,510 frames, creates the separate cover and combines 60 fps video with a 48 kHz stereo AAC mix.
- Student.png and cast.py preserve the original character design. Retain the one teal earbud, mustard hoodie, controller patch and curl. The student is a fictional young adult. India is the only biographical detail. Use only fictional votes and public brand details.

## Voice continuity

The generated WAV files and phoneme times in takes/ are sufficient to rebuild this episode. The ONNX model and voice bank are local-only files excluded from Git. The speaker uses the original synthetic Kokoro ONNX blend of 47% hm_omega, 36% am_puck and 17% bm_fable. This edit uses en-us phonemization for the English technical terms. Use the takes in order for this episode. The pronunciation override in voice.py makes “duplicate” sound like the noun in take 01. Each code is one caption word with two spoken parts.

Optional new lines require a separate local Kokoro model, voices.bin, espeak-ng, kokoro-onnx==0.6.1 and onnx. The weights are excluded. Use a working copy, move aside the matching take pair and update dialogue.py. Run voice.py, which skips existing WAVs and creates timed.onnx for duration data. Check sound.py and anim.py for affected timing before rebuilding.


## Cut list

| Start | Shot | Teaching point |
| --- | --- | --- |
| 00s | Laptop close | The student jokes about losing a hosted game when dinner is called. |
| 07s | Cloudflare | Managed hosting avoids looking after a personal server. |
| 11s | Duplicate room code | Recall the collision from Reel 2. |
| 15s | Two request paths | Static game files reach the browser. Room creation goes from hub Worker to Fake Expert Worker. |
| 25s | Friends continue | Close the laptop while the game keeps running. |
| 28s | “piza” | End with a callback to the next episode about shared messages. |

## Evidence and continuity

The room-code retry is shown using the staged evidence documented for Reel 2. The infrastructure diagram follows the repository’s hub Worker and Fake Expert Worker service binding. This reel uses fictional friend windows and no account screens.

Short creator reply for comments

Yes, a longer code can still repeat. More possible codes make a match less likely. PlayRoom checks whether the room exists before creating it. Joining uses the room that already owns the code.

The PlayRoom artwork is supplied for this production. See the bundled OFL notices for both fonts.
