from collections import deque
from concurrent.futures import ProcessPoolExecutor
import mmap
import multiprocessing as mp
import shutil
from pathlib import Path
import subprocess
from time import monotonic

import anim
an=anim
anim=vars(an)
fps=anim['FPS']
framesize=anim['W']*anim['H']*4
lanes=7
pixels=mmap.mmap(-1,lanes*framesize)
def render_one(frame):
    shot=an.render(frame/fps)
    offset=(frame%lanes)*framesize
    pixels[offset:offset+framesize]=shot.get_data()
    return offset

if __name__=='__main__':
    ffmpeg=shutil.which('ffmpeg')
    if not ffmpeg:
        import imageio_ffmpeg
        ffmpeg=imageio_ffmpeg.get_ffmpeg_exe()
    movie_name='05-private-word'
    Path('delivery').mkdir(exist_ok=True)
    count=round(fps*an.duration)
    filename=Path("delivery") / (movie_name+'.mp4')
    scratch=Path('encoded.mp4')
    start=monotonic()
    an.render(0,anim['W'],True).write_to_png('delivery/05-private-word-cover.png')
    an.img('playroom-logo.webp')
    with ProcessPoolExecutor(max_workers=3,mp_context=mp.get_context('fork')) as workers:
        queue=deque(workers.submit(render_one,frame) for frame in range(lanes))
        cmd=[ffmpeg,'-y','-hide_banner','-nostdin','-loglevel','error',
             '-f','rawvideo','-pix_fmt','bgr0','-s',f'{anim["W"]}x{anim["H"]}','-r',str(fps),
             '-i','pipe:0','-i','audio.wav','-map','0:v:0','-map','1:a:0',
             '-filter_threads','2','-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int,format=yuv420p',
             '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',
             '-c:v','libx264','-profile:v','high','-preset','veryfast','-crf','17',
             '-maxrate','16M','-bufsize','32M','-g','120','-threads','3',
             '-af','volume=-1.6dB','-c:a','aac','-b:a','192k','-ar','48000',
             '-movflags','+faststart','-metadata','title=PlayRoom | 05 - One word stays private | @playroom.gamingworld',str(scratch)]
        with subprocess.Popen(cmd,stdin=subprocess.PIPE) as encoder:
            for ix in range(count):
                offset=queue.popleft().result()
                encoder.stdin.write(memoryview(pixels)[offset:offset+framesize])
                if ix+lanes<count:queue.append(workers.submit(render_one,ix+lanes))
                if ix%90==0:print(ix,count,round(monotonic()-start,2),flush=True)
            encoder.stdin.close()
            assert encoder.wait()==0
    scratch.replace(filename)
    print(filename,count,round(monotonic()-start,2),flush=True)
