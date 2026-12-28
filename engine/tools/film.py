# stills:  python3 film.py stills 0 3.2 11.3        -> st_00.00.jpg ...
# preview: python3 film.py preview 0 32 0.25 pv.jpg -> contact sheet drawn at low resolution
# render:  python3 film.py render out.mp4           -> silent 1080x1920 video, one process per CPU core
# finish:  python3 film.py finish out.mp4 mix_n.wav "Name.mp4"
import base64,http.server,threading,sys,json,subprocess,os,time,shutil,socket
WIDE=json.load(open('tl.json')).get('format')=='wide'; TH=(384,216) if WIDE else (216,384); COLS=5 if WIDE else 9
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
def page(p,q=''):
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),Q); threading.Thread(target=srv.serve_forever,daemon=True).start(); exe=shutil.which('google-chrome') or shutil.which('chromium')
    b=p.chromium.launch(executable_path=exe,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-background-networking','--disable-component-update','--no-first-run'])
    pg=b.new_page(viewport={'width':1920,'height':1080} if WIDE else {'width':1080,'height':1920}); pg.on('console',lambda m:print('LOG',m.text[:400]) if m.type=='error' and '404' not in m.text else None); pg.on('pageerror',lambda e:print('PAGE ERROR',e)); pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html{q}'); pg.wait_for_function('window.ready',timeout=90000); return b,pg
def jpg(pg,t,q=.92): return base64.b64decode(pg.evaluate('([t,q])=>shot(t,q)',[t,q]).split(',')[1])
def part(a,z,out):
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b,pg=page(p); tmp=out.replace('.mp4','.part.mp4'); ff=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-c:v','libx264','-preset','medium','-crf','17','-pix_fmt','yuv420p','-vf','scale=out_color_matrix=bt709:out_range=tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-r','30',tmp],stdin=subprocess.PIPE); t0=time.time()
        for f in range(a,z):
            ff.stdin.write(jpg(pg,f/30))
            if (f-a)%60==0: print(f'{f-a}/{z-a}',round(time.time()-t0),'s',flush=True)
        ff.stdin.close(); rc=ff.wait(); b.close()
    if rc==0: os.replace(tmp,out)
if __name__=='__main__':
    m=sys.argv[1]
    if m=='part': part(int(sys.argv[2]),int(sys.argv[3]),sys.argv[4])
    elif m=='render':
        end=json.load(open('tl.json'))['end']; n=round(end*30); c=os.cpu_count() or 2; os.makedirs('seg',exist_ok=True); cut=[round(n*i/c) for i in range(c+1)]; ps=[subprocess.Popen([sys.executable,'film.py','part',str(cut[i]),str(cut[i+1]),f'seg/{i:02d}.mp4']) for i in range(c)]; assert all(x.wait()==0 for x in ps),'a part failed'
        open('seg/list.txt','w').write(''.join(f"file '{i:02d}.mp4'\n" for i in range(c))); subprocess.run(['ffmpeg','-y','-loglevel','error','-f','concat','-safe','0','-i','seg/list.txt','-c','copy',sys.argv[2]],check=True); print('done',sys.argv[2])
    elif m=='finish':
        v,a,o=sys.argv[2:5]; X=['-c:v','libx264','-preset','medium','-b:v','9M','-maxrate','14M','-bufsize','20M','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709']
        subprocess.run(['ffmpeg','-y','-loglevel','error','-i',v,*X,'-pass','1','-an','-f','null','/dev/null'],check=True); subprocess.run(['ffmpeg','-y','-loglevel','error','-i',v,'-i',a,'-map','0:v','-map','1:a',*X,'-pass','2','-c:a','aac','-b:a','256k','-shortest','-movflags','+faststart',o],check=True); print('done',o)
    else:
        from playwright.sync_api import sync_playwright
        with sync_playwright() as p:
            if m=='stills':
                b,pg=page(p)
                for x in sys.argv[2:]: open(f'st_{float(x):05.2f}.jpg','wb').write(jpg(pg,float(x)))
            else:
                import cv2,numpy as np
                a,z,st=map(float,sys.argv[2:5]); b,pg=page(p,'?low'); ims=[]; t=a
                while t<z:
                    im=cv2.resize(cv2.imdecode(np.frombuffer(jpg(pg,t,.8),np.uint8),1),TH,interpolation=cv2.INTER_AREA); cv2.putText(im,f'{t:.2f}',(4,14),0,.45,(0,255,255),1); ims.append(im); t+=st
                n=COLS; ims+=[np.zeros_like(ims[0])]*((-len(ims))%n); cv2.imwrite(sys.argv[5],np.vstack([np.hstack(ims[i:i+n]) for i in range(0,len(ims),n)]))
            b.close()
