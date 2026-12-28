# Building PlayRoom 05 · Even the host gets one word

Reel 05 explains recipient-specific private word delivery in Fake Expert. It follows Reel 04's spelling gag and uses the same animated student presenter and Kokoro voice blend. The finished Reel is 30.87 seconds, 2160 × 3840 (4K vertical) at 60 fps.

## Output

- MP4 includes English subtitles and original light marimba / UI sound mix.
- Separate SRT is included for accessibility and upload workflows.
- The cover and Instagram caption are included alongside the video.

## Rebuild

Run from this folder on Linux with Python 3.11+, Cairo, Fontconfig, FFmpeg/libx264, `numpy`, `pillow`, `kokoro-onnx`, `onnxruntime`, and `imageio-ffmpeg`:

~~~sh
python3 -m venv .venv
.venv/bin/python -m pip install numpy pillow pycairo imageio-ffmpeg
.venv/bin/python sound.py
.venv/bin/python render.py
~~~

For new lines, install onnx, onnxruntime and kokoro-onnx, move the affected take pairs aside and run voice.py before sound.py. The editable source archive includes the source, font files and generated voice takes. It excludes Kokoro model weights; `voice.py` expects local `model.onnx` and `voices.bin` files. These large files are excluded from the archive and repository.

## Creative and technical notes

- `dialogue.py` contains the 13 spoken lines, subtitle text, speed and pauses.
- `voice.py` uses the Reel 04 blend: 40% `am_liam`, 35% `am_michael`, 25% `hm_psi`.
- `sound.py` builds the per-word subtitle timing and original music / UI sound mix.
- `anim.py` draws separate player cards, a rejected blur design, per-player replies and the host's own card, with a slow camera drift/push, layered glow and subtle background motion.
- `render.py` combines the animation, narration, subtitles and sound into the vertical MP4.

The blurred both-words payload is labelled as a rejected fictional design, not a real leak. All names, seats and word assignments shown are staged examples.
