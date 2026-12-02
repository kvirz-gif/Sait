from PIL import Image, ImageDraw, ImageFont, ImageFilter
import math, os, random
W,H=1080,1920
FPS=30
DUR=15
ROOT=os.path.dirname(os.path.abspath(__file__))
OUT=os.path.join(ROOT,'freeplay-radar-promo.mp4')
frames=os.path.join(ROOT,'frames')
os.makedirs(frames,exist_ok=True)
font_b='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
font_r='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
for p in ['/usr/share/fonts/truetype/inter/InterDisplay-Bold.otf','/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf']:
    if os.path.exists(p): font_b=p; break
for p in ['/usr/share/fonts/truetype/inter/InterDisplay-Regular.otf','/usr/share/fonts/opentype/inter/InterDisplay-Regular.otf']:
    if os.path.exists(p): font_r=p; break
import numpy as np
yg=np.linspace(0,1,H)[:,None,None]
base_arr=np.zeros((H,W,3),dtype=np.uint8)
base_arr[:,:,0]=np.broadcast_to(9+8*yg[:,:,0],(H,W)).astype('uint8')
base_arr[:,:,1]=np.broadcast_to(11+4*yg[:,:,0],(H,W)).astype('uint8')
base_arr[:,:,2]=np.broadcast_to(31+24*yg[:,:,0],(H,W)).astype('uint8')
BASE=Image.fromarray(base_arr,'RGB')
random.seed(8)
stars=[(random.randrange(W),random.randrange(H),random.randrange(1,4),random.random()*math.tau) for _ in range(90)]
def font(size,bold=True): return ImageFont.truetype(font_b if bold else font_r,size)
def center(draw,y,text,f,fill,sw=0,sc=(0,0,0)):
    box=draw.textbbox((0,0),text,font=f,stroke_width=sw)
    x=(W-(box[2]-box[0]))//2
    draw.text((x,y),text,font=f,fill=fill,stroke_width=sw,stroke_fill=sc)
def rounded(draw,box,radius,fill,outline=None,width=1):
    draw.rounded_rectangle(box,radius=radius,fill=fill,outline=outline,width=width)
def draw_frame(t):
    im=BASE.copy()
    glow=Image.new('RGBA',(W,H),(0,0,0,0)); gd=ImageDraw.Draw(glow)
    for i,(cx,cy,col) in enumerate([(110,250,(0,210,255)),(440,580,(160,70,255)),(270,900,(0,255,170))]):
        r=190+int(25*math.sin(t*1.3+i))
        gd.ellipse((cx-r,cy-r,cx+r,cy+r),fill=(*col,26))
    glow=glow.filter(ImageFilter.GaussianBlur(80)); im=Image.alpha_composite(im.convert('RGBA'),glow)
    d=ImageDraw.Draw(im)
    for x,y,r,ph in stars:
        yy=(y+t*30*(1+r/3))%H
        a=int(100+100*(.5+.5*math.sin(t*2+ph)))
        d.ellipse((x,yy,x+r,yy+r),fill=(160,210,255,a))
    rounded(d,(120,48,420,100),22,(22,32,65,230),(64,95,160,255),2)
    center(d,59,'ИГРОВОЙ КАТАЛОГ',font(17),(165,210,255,255))
    if t<3.5:
        center(d,210,'НАДОЕЛО ИСКАТЬ',font(34),(255,255,255,255))
        center(d,270,'ИНТЕРЕСНЫЕ ИГРЫ?',font(35),(255,220,90,255))
        cx,cy=270,450; rr=90+int(6*math.sin(t*5))
        d.ellipse((cx-rr,cy-rr,cx+rr,cy+rr),outline=(70,220,255,255),width=16)
        d.line((cx+65,cy+65,cx+160,cy+160),fill=(70,220,255,255),width=24)
        center(d,720,'Есть решение!',font(48),(255,255,255,255))
    elif t<7.0:
        center(d,190,'ЗНАКОМЬСЯ С',font(36),(220,230,255,255))
        center(d,245,'FREEPLAY',font(76),(75,225,255,255),2,(10,40,90,255))
        center(d,320,'RADAR',font(88),(255,255,255,255),2,(30,60,130,255))
        for k in range(4):
            r=65+k*36+int(6*math.sin(t*4+k))
            d.ellipse((270-r,550-r,270+r,550+r),outline=(60,200,255,110-k*20),width=4)
        ang=t*2.7; ex=270+120*math.cos(ang); ey=550+120*math.sin(ang)
        d.line((270,550,ex,ey),fill=(100,255,210,255),width=8)
        d.ellipse((258,538,282,562),fill=(255,255,255,255))
    elif t<11.8:
        center(d,175,'ИГРАЙ ВО ЧТО ХОЧЕШЬ',font(28),(255,255,255,255))
        items=[('FREE','БЕСПЛАТНЫЕ ИГРЫ',(50,220,170)),('DEMO','ДЕМО-ВЕРСИИ',(80,170,255)),('CO-OP','КООПЕРАТИВ',(190,115,255))]
        for i,(tag,label,col) in enumerate(items):
            yy=290+i*145; xoff=int(18*math.sin(t*3+i))
            rounded(d,(45+xoff,yy,495+xoff,yy+110),28,(25,36,72,235),(*col,255),4)
            rounded(d,(65+xoff,yy+22,185+xoff,yy+88),18,(*col,255))
            bb=d.textbbox((0,0),tag,font=font(20))
            d.text((125+xoff-(bb[2]-bb[0])//2,yy+52),tag,font=font(20),fill=(8,15,35,255))
            d.text((205+xoff,yy+39),label,font=font(21),fill=(255,255,255,255))
        center(d,780,'Всё собрано в одном месте',font(22),(175,205,255,255))
    else:
        center(d,210,'КАТАЛОГ',font(38),(180,210,255,255))
        center(d,265,'ПОСТОЯННО',font(56),(255,255,255,255))
        center(d,325,'ПОПОЛНЯЕТСЯ!',font(54),(90,255,190,255))
        pulse=1+0.025*math.sin(t*7)
        bw=int(400*pulse); bh=int(105*pulse); x=(W-bw)//2; y=520
        rounded(d,(x,y,x+bw,y+bh),35,(0,190,150,255),(150,255,220,255),4)
        center(d,y+17,'ЗАХОДИ НА',font(25),(5,30,35,255))
        center(d,y+55,'FREEPLAY RADAR',font(25),(5,30,35,255))
        center(d,700,'Ссылка в комментариях',font(30),(255,255,255,255))
        center(d,820,'ИГРАЙ. ИЩИ. ОТКРЫВАЙ.',font(23),(130,180,220,255))
    d.rounded_rectangle((50,910,490,916),radius=4,fill=(45,65,105,255))
    d.rounded_rectangle((50,910,50+int(440*t/DUR),916),radius=4,fill=(70,230,210,255))
    return im.convert('RGB')
for i in range(FPS*DUR):
    draw_frame(i/FPS).save(f'{frames}/{i:04d}.jpg',quality=92)

# Russian narration, generated locally with eSpeak NG
import subprocess, wave
voice_text = (
    "Надоело искать интересные игры? Есть решение! "
    "Заходи на Freeplay Radar. Здесь тебя ждут бесплатные игры, "
    "демоверсии и кооператив. Каталог постоянно пополняется, "
    "так что каждый день можно найти что-то новое. "
    "Переходи на Freeplay Radar! Ссылка в комментариях."
)
voice_wav=os.path.join(ROOT,'voice.wav')
subprocess.run(['espeak-ng','-v','ru','-s','148','-p','42','-a','165','-w',voice_wav,voice_text],check=True)

# Original, quiet electronic background bed (soft pads + gentle pulse)
sr=44100
n=sr*DUR
audio=np.zeros(n,dtype=np.float32)
chords=[(196.00,246.94,293.66),(174.61,220.00,261.63),(146.83,185.00,220.00),(164.81,207.65,246.94)]
for ci,start in enumerate(range(0,DUR,4)):
    end=min(DUR,start+4)
    a=int(start*sr); b=int(end*sr)
    tt=np.arange(b-a,dtype=np.float32)/sr
    env=np.minimum(1,tt*1.8)*np.minimum(1,(end-start-tt)*1.5)
    for fi,freq in enumerate(chords[ci%len(chords)]):
        audio[a:b] += (0.020/3)*np.sin(2*np.pi*freq*tt + fi*.3)*env
# quiet, rounded rhythmic pulse
tt=np.arange(n,dtype=np.float32)/sr
pulse=(np.maximum(0,np.sin(2*np.pi*1.8*tt))**8)*0.012
audio += pulse*np.sin(2*np.pi*98*tt)
audio=np.clip(audio,-0.12,0.12)
music_wav=os.path.join(ROOT,'music.wav')
stereo=np.column_stack([audio,audio])
with wave.open(music_wav,'wb') as wf:
    wf.setnchannels(2); wf.setsampwidth(2); wf.setframerate(sr)
    wf.writeframes((stereo*32767).astype('<i2').tobytes())

# Keep narration clear over the quiet music; fade music in/out and finish cleanly
cmd=[
 'ffmpeg','-y','-loglevel','error',
 '-framerate',str(FPS),'-i',f'{frames}/%04d.jpg',
 '-i',voice_wav,'-i',music_wav,
 '-filter_complex',
 '[1:a]adelay=350|350,volume=1.0,afade=t=out:st=13:d=1.5[voice];'
 '[2:a]volume=0.28,afade=t=in:st=0:d=1.5,afade=t=out:st=13.5:d=1.5[music];'
 '[voice][music]amix=inputs=2:duration=longest:dropout_transition=1[a]',
 '-map','0:v','-map','[a]','-t',str(DUR),
 '-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p',
 '-r',str(FPS),'-c:a','aac','-b:a','160k','-movflags','+faststart',OUT
]
subprocess.run(cmd,check=True)
print(OUT,os.path.getsize(OUT))
