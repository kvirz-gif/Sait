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
def elevenlabs_request(url, api_key, payload=None):
    data = json.dumps(payload).encode("utf-8") if payload is not None else None
    req = urllib.request.Request(url, data=data, headers={
        "xi-api-key": api_key,
        "Content-Type": "application/json",
        "Accept": "application/json" if payload is None else "audio/mpeg"
    }, method="POST" if payload is not None else "GET")
    try:
        with urllib.request.urlopen(req, timeout=90) as response:
            return response.read()
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", "replace")[:1000]
        raise RuntimeError(f"ElevenLabs API error {exc.code}: {detail}") from exc

def get_elevenlabs_voice_id():
    api_key = os.environ.get("ELEVENLABS_API_KEY")
    if not api_key:
        raise RuntimeError("Missing ELEVENLABS_API_KEY GitHub Actions secret")
    wanted = os.environ.get("ELEVENLABS_VOICE_NAME", "Nikolay").strip().casefold()
    raw = elevenlabs_request("https://api.elevenlabs.io/v1/voices", api_key)
    voices = json.loads(raw.decode("utf-8")).get("voices", [])
    matches = [v for v in voices if wanted in v.get("name", "").casefold()]
    if not matches:
        names = ", ".join(v.get("name", "") for v in voices[:30])
        raise RuntimeError(f"Voice '{wanted}' not found in this ElevenLabs account. Available voices: {names}")
    chosen = matches[0]
    print(f"Using ElevenLabs voice: {chosen.get('name')} ({chosen.get('voice_id')})", flush=True)
    return api_key, chosen["voice_id"]

PALETTES=[((7,12,34),(0,210,220)),((18,8,38),(255,185,70)),((8,22,35),(80,230,180)),((20,8,34),(185,115,255)),((8,17,40),(80,165,255)),((24,9,32),(255,105,155)),((7,20,38),(80,230,205)),((18,10,38),(255,190,80)),((8,18,35),(120,170,255))]
def ease(x): return x*x*(3-2*x)
def render(item,idx,api_key,voice_id):
    num,title,voice,lines=item
    bg,accent=PALETTES[idx]
    audio=os.path.join(ROOT,f"voice_{num}.mp3")
    audio_bytes=elevenlabs_request(
        f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}?output_format=mp3_44100_128",
        api_key,
        {"text": voice, "model_id": "eleven_multilingual_v2", "voice_settings": {
            "stability": 0.5, "similarity_boost": 0.75, "style": 0.15, "use_speaker_boost": True
        }}
    )
    with open(audio,"wb") as audio_file:
        audio_file.write(audio_bytes)
    cmd=["ffmpeg","-y","-loglevel","error","-f","rawvideo","-pix_fmt","rgb24","-s",f"{W}x{H}","-r",str(FPS),"-i","-","-i",audio,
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
