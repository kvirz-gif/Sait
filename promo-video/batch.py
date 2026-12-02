from PIL import Image, ImageDraw, ImageFont, ImageFilter
import os, math, subprocess, wave, numpy as np, json, urllib.request, urllib.error

ROOT=os.path.dirname(os.path.abspath(__file__))
OUT=os.path.join(ROOT,"output")
os.makedirs(OUT,exist_ok=True)
W,H,FPS,DUR=540,960,30,24
FONT="/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
REG="/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
FB=ImageFont.truetype(FONT,34); FM=ImageFont.truetype(FONT,25); FS=ImageFont.truetype(REG,18)
VIDEOS=[
("01","Не знаешь, во что поиграть?","На Freeplay Radar легко найти игру под настроение. Открывай каталог, выбирай интересный проект и начинай играть. Бесплатные игры и демоверсии собраны в одном месте. Заходи на Freeplay Radar! Ссылка на сайт — в описании под этим видео!",["НЕ ЗНАЕШЬ, ВО ЧТО","ПОИГРАТЬ?","НАЙДИ СВОЮ СЛЕДУЮЩУЮ ИГРУ"]),
("02","Бесплатно — не значит скучно","Хочешь классную игру и не хочешь тратить деньги? Загляни в раздел бесплатных игр на Freeplay Radar. Там можно найти проекты разных жанров и открыть для себя что-то новое. Заходи на Freeplay Radar! Ссылка на сайт — в описании под этим видео!",["БЕСПЛАТНО —","НЕ ЗНАЧИТ СКУЧНО","ОТКРЫВАЙ НОВЫЕ ИГРЫ"]),
("03","Что выбрать на вечер?","Не трать весь вечер на поиски. Открой Freeplay Radar, посмотри подборку игр и выбери то, что подходит именно сегодня. Хочешь приключения, экшен или что-то спокойное? Начни поиск здесь. Заходи на Freeplay Radar! Ссылка на сайт — в описании под этим видео!",["ПЛАН НА ВЕЧЕР?","ВЫБЕРИ ИГРУ","И НАЧИНАЙ ИГРАТЬ"]),
("04","Играй вместе с друзьями","Играть одному интересно, но вместе с друзьями бывает ещё веселее. Ищи кооперативные игры, собирай команду и отправляйтесь навстречу приключениям. Найти идеи поможет Freeplay Radar. Ссылка на сайт — в описании под этим видео!",["СОБИРАЙ ДРУЗЕЙ","ИГРАЙТЕ ВМЕСТЕ","КООПЕРАТИВ ЖДЁТ"]),
("05","Открой что-то новое","Кажется, ты уже видел все игры? Возможно, просто ещё не нашёл нужную. Загляни в каталог Freeplay Radar и открой для себя новые проекты, демоверсии и бесплатные игры. Ссылка на сайт — в описании под этим видео!",["ПОРА ОТКРЫТЬ","ЧТО-ТО НОВОЕ","ТВОЯ СЛЕДУЮЩАЯ ИГРА"]),
("06","Бесплатно — не значит скучно","Не проходи мимо бесплатных игр. Среди них можно найти настоящие открытия: необычные механики, яркие миры и захватывающие приключения. Ищи их на Freeplay Radar. Ссылка на сайт — в описании под этим видео!",["ИЩИ СКРЫТЫЕ","ИГРОВЫЕ ЖЕМЧУЖИНЫ","БЕСПЛАТНО И ИНТЕРЕСНО"]),
("07","Что выбрать на вечер?","Сегодня хочется чего-то нового? Выбери настроение, найди подходящий жанр и присмотрись к играм в каталоге. Freeplay Radar поможет начать поиск быстрее. Ссылка на сайт — в описании под этим видео!",["ТВОЙ ВЕЧЕР","ТВОИ ПРАВИЛА","ВЫБИРАЙ ИГРУ"]),
("08","Отправь другу","У каждого есть друг, который постоянно спрашивает: во что поиграть? Отправь ему Freeplay Radar. Здесь можно искать бесплатные игры, демоверсии и кооперативные приключения. Ссылка на сайт — в описании под этим видео!",["ЕСТЬ ДРУГ-ГЕЙМЕР?","ОТПРАВЬ ЕМУ","FREEPLAY RADAR"]),
("09","Не пропускай демоверсии","Не уверен, понравится ли игра? Попробуй демоверсию перед покупкой. Это отличный способ познакомиться с проектом и понять, стоит ли продолжать. Ищи интересные демоверсии на Freeplay Radar. Ссылка на сайт — в описании под этим видео!",["СНАЧАЛА","ПОПРОБУЙ ДЕМО","А ПОТОМ РЕШАЙ"])
]
SOURCE_VIDEO=os.path.join(ROOT,"freeplay-radar-promo.mp4")
REFERENCE_AUDIO=os.path.join(ROOT,"reference_voice.mp3")

def extract_reference_voice():
    if not os.path.isfile(SOURCE_VIDEO):
        raise RuntimeError("Не найден исходный ролик с твоей озвучкой: promo-video/freeplay-radar-promo.mp4")
    cmd=["ffmpeg","-y","-i",SOURCE_VIDEO,"-vn","-ac","2","-ar","44100","-b:a","192k",REFERENCE_AUDIO]
    result=subprocess.run(cmd,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)
    if result.returncode or not os.path.isfile(REFERENCE_AUDIO) or os.path.getsize(REFERENCE_AUDIO)==0:
        raise RuntimeError("Не удалось извлечь озвучку из старого ролика: "+result.stdout[-1500:])
    print("Используется оригинальная озвучка из promo-video/freeplay-radar-promo.mp4",flush=True)

PALETTES=[((7,12,34),(0,210,220)),((18,8,38),(255,185,70)),((8,22,35),(80,230,180)),((20,8,34),(185,115,255)),((8,17,40),(80,165,255)),((24,9,32),(255,105,155)),((7,20,38),(80,230,205)),((18,10,38),(255,190,80)),((8,18,35),(120,170,255))]
def ease(x): return x*x*(3-2*x)
def render(item,idx):
    num,title,voice,lines=item
    bg,accent=PALETTES[idx]
    audio=REFERENCE_AUDIO
    cmd=["ffmpeg","-y","-loglevel","error","-f","rawvideo","-pix_fmt","rgb24","-s",f"{W}x{H}","-r",str(FPS),"-i","-","-stream_loop","-1","-i",audio,
         "-f","lavfi","-i",f"sine=frequency={165+idx*17}:sample_rate=44100:duration={DUR}",
         "-filter_complex", "[2:a]volume=0.025,lowpass=f=500,afade=t=out:st=22:d=2[m];[1:a]adelay=250|250,volume=1.15,afade=t=out:st=21:d=2[v];[v][m]amix=inputs=2:duration=longest[a]",
         "-map","0:v","-map","[a]","-t",str(DUR),"-vf","scale=1080:1920:flags=lanczos,format=yuv420p",
         "-c:v","libx264","-preset","veryfast","-crf","19","-r","30","-c:a","aac","-b:a","160k","-movflags","+faststart",os.path.join(OUT,f"Freeplay_Radar_{num}.mp4")]
    proc=subprocess.Popen(cmd,stdin=subprocess.PIPE)
    for frame in range(FPS*DUR):
        t=frame/FPS
        im=Image.new("RGB",(W,H),bg)
        # Soft, moving ambient light
        glow=Image.new("RGBA",(W,H),(0,0,0,0)); gd=ImageDraw.Draw(glow)
        x=int(270+115*math.sin(t*.55+idx)); y=int(350+90*math.cos(t*.42+idx))
        gd.ellipse((x-180,y-180,x+180,y+180),fill=(*accent,45))
        glow=glow.filter(ImageFilter.GaussianBlur(65)); im=Image.alpha_composite(im.convert("RGBA"),glow)
        d=ImageDraw.Draw(im)
        # floating stars and orbital rings
        for k in range(24):
            sx=(k*83+int(t*(12+k%4)*3))%W; sy=(k*137)%H
            d.ellipse((sx,sy,sx+2,sy+2),fill=(*accent,150))
        cx,cy=270,330
        for k in range(3):
            rr=90+k*43+int(5*math.sin(t*1.2+k))
            d.ellipse((cx-rr,cy-rr,cx+rr,cy+rr),outline=(*accent,75),width=2)
        d.ellipse((cx-18,cy-18,cx+18,cy+18),fill=(*accent,255))
        # headline comes in with smooth easing
        phase=(t%8)/8
        shift=int(35*(1-ease(min(1,phase*4))))
        headline=lines[min(2,int(t/8))]
        box=d.textbbox((0,0),headline,font=FB)
        d.text(((W-(box[2]-box[0]))/2,535+shift),headline,font=FB,fill="white",stroke_width=1,stroke_fill=(*accent,170))
        # animated cards
        for k in range(3):
            yy=655+k*67
            offset=int(8*math.sin(t*1.4+k))
            d.rounded_rectangle((65+offset,yy,475+offset,yy+48),radius=16,fill=(25,36,65,230),outline=(*accent,180),width=2)
            d.ellipse((82+offset,yy+14,102+offset,yy+34),fill=(*accent,255))
            label=["FREEPLAY","DISCOVER","PLAY NOW"][k]
            d.text((120+offset,yy+12),label,font=FS,fill="white")
        # branding and CTA
        d.rounded_rectangle((100,55,440,105),radius=22,fill=(20,30,58,255),outline=(*accent,200),width=2)
        brand="FREEPLAY RADAR"; bb=d.textbbox((0,0),brand,font=FM)
        d.text(((W-(bb[2]-bb[0]))/2,65),brand,font=FM,fill="white")
        if t>16:
            alpha=int(255*ease(min(1,(t-16)/2)))
            d.rounded_rectangle((70,865,470,925),radius=22,fill=(*accent,alpha))
            cta="ССЫЛКА В ОПИСАНИИ!"
            bb=d.textbbox((0,0),cta,font=FM)
            d.text(((W-(bb[2]-bb[0]))/2,882),cta,font=FM,fill=(8,15,32,255))
        # progress line
        d.rounded_rectangle((40,940,500,946),radius=3,fill=(65,75,105,255))
        d.rounded_rectangle((40,940,40+int(460*(frame+1)/(FPS*DUR)),946),radius=3,fill=(*accent,255))
        proc.stdin.write(im.convert("RGB").tobytes())
    proc.stdin.close()
    code=proc.wait()
    if code: raise RuntimeError(f"ffmpeg failed for video {num}: {code}")
    print("CREATED",os.path.join(OUT,f"Freeplay_Radar_{num}.mp4"),flush=True)
api_key, voice_id = get_elevenlabs_voice_id()
for i,item in enumerate(VIDEOS):
    render(item,i,api_key,voice_id)
