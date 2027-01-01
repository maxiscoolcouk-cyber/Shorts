"""Renders one project in pieces on several machines, then joins them.
  cloud.py plan   PROJECT            -> number of pieces, for the workflow
  cloud.py part   PROJECT I N        -> parts/III.mp4 (silent), one process per two CPU cores
  cloud.py stitch PROJECT N          -> out/PROJECT.mp4 with sound, checked
With DRAFT=1 the film is a quick 10 frames a second at a third of the size, for approval.
PROJECT is a folder in projects/ holding episode.js, tl.js, tl.json and mix.flac."""
import base64, functools, http.server, json, os, re, shutil, subprocess, sys, threading, time
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
ENGINE = ROOT / 'engine'
DRAFT = os.environ.get('DRAFT') == '1'
FPS, SECONDS_PER_PART, MAX_PARTS = 10 if DRAFT else 30, 15 if DRAFT else 5, 20 if DRAFT else 64   # 20 machines work at once; small pieces keep heavy scenes inside the time limit

def project(name):
    if not re.fullmatch(r'[a-z0-9][a-z0-9-]*', name): sys.exit(f'bad project name: {name!r}')
    p = ROOT / 'projects' / name
    missing = [f for f in ('episode.js', 'tl.js', 'tl.json', 'mix.flac') if not (p / f).is_file()]
    if missing: sys.exit(f'{p} is missing {missing}')
    return p
def frames(p): return round(json.loads((p / 'tl.json').read_text())['end'] * FPS)
def cuts(a, z, n): return [a + round((z - a) * i / n) for i in range(n + 1)]
def assemble(p):
    b = ROOT / 'build' / p.name
    shutil.rmtree(b, ignore_errors=True); shutil.copytree(ENGINE / 'kit', b); shutil.copytree(p, b, dirs_exist_ok=True)
    (b / 'node_modules').symlink_to(ENGINE / 'node_modules'); return b

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
def draw(name, a, z, out):
    wide = json.loads((ROOT / 'build' / name / 'tl.json').read_text()).get('format') == 'wide'; size = (1920, 1080) if wide else (1080, 1920)
    from playwright.sync_api import sync_playwright
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT / 'build' / name)))
    threading.Thread(target=srv.serve_forever, daemon=True).start(); errors = []
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=shutil.which('google-chrome') or shutil.which('chromium'), args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-background-networking', '--disable-component-update', '--no-first-run'])
        pg = b.new_page(viewport={'width': size[0], 'height': size[1]}); pg.on('pageerror', lambda e: (errors.append(str(e)), print('PAGE ERROR', e, flush=True)))
        pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html{"?low" if DRAFT else ""}'); pg.wait_for_function('window.ready', timeout=180000)
        ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', str(FPS), '-c:v', 'mjpeg', '-i', '-', '-vf', ('scale=iw/3:ih/3,' if DRAFT else '') + 'scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-maxrate', '14M', '-bufsize', '20M', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-r', str(FPS), out], stdin=subprocess.PIPE)
        t0 = time.time()
        for f in range(a, z):
            ff.stdin.write(base64.b64decode(pg.evaluate('t=>shot(t,.92)', f / FPS).split(',')[1]))
            if (f - a) % 60 == 0: print(f'frame {f - a}/{z - a}  {time.time() - t0:.0f}s', flush=True)
        print(f'drew {z - a} frames in {time.time() - t0:.0f}s', flush=True)
        ff.stdin.close(); rc = ff.wait(); b.close()
    if rc or errors: sys.exit(f'frames {a}-{z} failed')

def run(*c): subprocess.run([str(x) for x in c], check=True)
def join(files, out):
    lst = Path(str(out) + '.txt'); lst.write_text(''.join(f"file '{Path(f).resolve()}'\n" for f in files))
    run('ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', out); lst.unlink()
def count(f): return int(subprocess.check_output(['ffprobe', '-v', 'error', '-select_streams', 'v', '-count_packets', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', str(f)], text=True).strip().strip(','))

def part(p, i, n):
    c = cuts(0, frames(p), n); a, z = c[i], c[i + 1]; assemble(p); k = min(max(1, (os.cpu_count() or 2) // 2), z - a); cc = cuts(a, z, k)
    d = ROOT / 'parts'; d.mkdir(exist_ok=True); fs = [d / f'tmp-{i:03d}-{j}.mp4' for j in range(k)]
    ps = [subprocess.Popen([sys.executable, __file__, '_draw', p.name, str(cc[j]), str(cc[j + 1]), str(fs[j])]) for j in range(k)]
    if any([x.wait() for x in ps]): sys.exit('a piece failed')
    join(fs, d / f'{i:03d}.mp4'); [f.unlink() for f in fs]
def stitch(p, n):
    c = cuts(0, frames(p), n); fs = [ROOT / 'parts' / f'{i:03d}.mp4' for i in range(n)]
    for i, f in enumerate(fs):
        if not f.is_file() or count(f) != c[i + 1] - c[i]: sys.exit(f'piece {i} is missing or the wrong length')
    o = ROOT / 'out'; o.mkdir(exist_ok=True); s = o / 'silent.mp4'; join(fs, s); v = o / f'{p.name}.mp4'
    run('ffmpeg', '-y', '-loglevel', 'error', '-i', s, '-i', p / 'mix.flac', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-t', frames(p) / FPS, '-movflags', '+faststart', v); s.unlink()
    if count(v) != frames(p): sys.exit('finished video has the wrong number of frames')
    run('ffmpeg', '-v', 'error', '-xerror', '-i', v, '-f', 'null', '-'); print(v, f'{v.stat().st_size / 1e6:.1f} MB, {frames(p) / FPS:.1f}s')

if __name__ == '__main__':
    m, name, *r = sys.argv[1:]; p = project(name)
    if m == 'plan': n = max(2, min(MAX_PARTS, -(-frames(p) // (FPS * SECONDS_PER_PART)))); print(f'count={n}\nparts={json.dumps(list(range(n)))}')
    elif m == 'part': part(p, int(r[0]), int(r[1]))
    elif m == 'stitch': stitch(p, int(r[0]))
    elif m == '_draw': draw(name, int(r[0]), int(r[1]), r[2])
    else: sys.exit(__doc__)
