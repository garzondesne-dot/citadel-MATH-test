from PIL import Image, ImageDraw, ImageFont
P='/tmp/claude-0/s/715679674707/scratchpad/roan/page/art/'
FONT='/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc'
fnt=lambda s: ImageFont.truetype(FONT,s)
def face(no,i,size):
    s=Image.open(f'{P}{no}_face_v1-faces.png').convert('RGBA'); c=s.crop((i*256,0,i*256+256,256)).crop((28,6,228,206))
    return c.resize((size,size),Image.NEAREST)
SH={'01':'hero-witch','05':'hero-lancer','10':'hero-dancer','02':'hero-elf'}
def stand(no): return Image.open(f'{P}base/{SH[no]}-idle8-v7.webp').convert('RGBA').crop((0,0,256,144))
def bubble(img,cx,bottom,fc,R=44):
    d=ImageDraw.Draw(img); top=bottom-2*R-12; ink=(40,30,50,255)
    d.polygon([(cx-11,bottom-17),(cx+11,bottom-17),(cx,bottom+1)],fill=ink)
    d.ellipse([cx-R-3,top-3,cx+R+3,top+2*R+3],fill=ink); d.ellipse([cx-R,top,cx+R,top+2*R],fill=(255,255,255,255))
    d.polygon([(cx-8,bottom-19),(cx+8,bottom-19),(cx,bottom-3)],fill=(255,255,255,255))
    m=Image.new('L',fc.size,0); ImageDraw.Draw(m).ellipse([3,3,fc.size[0]-3,fc.size[1]-3],fill=255)
    img.paste(fc,(cx-fc.size[0]//2,top+R-fc.size[1]//2),Image.composite(fc,Image.new('RGBA',fc.size,(0,0,0,0)),m))
W,H=1200,820; img=Image.new('RGBA',(W,H),(28,24,38,255)); d=ImageDraw.Draw(img)
G=(233,185,73); S=(165,159,184)
d.text((24,14),'A. 머리 위 감정 말풍선 · 학급 TV · 캠프 (추천)',font=fnt(28),fill=G)
d.rectangle([24,370,W-24,376],fill=(60,52,80))
for k,(no,fi,lab) in enumerate((('01',1,'기쁨'),('05',3,'놀람'),('10',10,'감동'),('02',9,'결의'))):
    sp=stand(no).resize((512,288),Image.NEAREST); x=60+k*280; img.alpha_composite(sp,(x-128,100))
    bubble(img,x+134,160,face(no,fi,80)); d.text((x+110,380),lab,font=fnt(20),fill=S)
d.text((24,412),'· 게임 실제 크기의 2배로 그림 · 2초쯤 떴다가 사라짐',font=fnt(18),fill=S)
d.text((24,452),'B. 대화 · 안내 창 얼굴',font=fnt(28),fill=G)
d.rounded_rectangle([24,496,W-24,612],18,fill=(242,236,223),outline=(80,60,40),width=3)
img.alpha_composite(face('01',3,100),(40,504)); d.text((160,518),'누아',font=fnt(24),fill=(120,70,160)); d.text((160,556),'우와! 이번 보스, 벌써 체력이 반이나 깎였어!',font=fnt(24),fill=(40,30,50))
d.text((24,636),'C. 내 폰 전투 · 체력에 따라 얼굴이 바뀜 (내 화면에만)',font=fnt(28),fill=G)
for k,(fi,lab,pct) in enumerate(((0,'평온',1.0),(9,'결의',0.6),(11,'지침',0.3),(8,'겁먹음',0.1))):
    x=40+k*290; img.alpha_composite(face('05',fi,96),(x,680)); d.rectangle([x+106,712,x+266,732],fill=(50,40,60))
    d.rectangle([x+106,712,x+106+int(160*pct),732],fill=(92,201,138) if pct>0.5 else G if pct>0.2 else (255,107,107)); d.text((x+106,742),f'HP {int(pct*100)}% · {lab}',font=fnt(18),fill=(200,195,215))
img.convert('RGB').save('/home/user/citadel-math-test/art-src/hero-rework/portraits/emote-mock.png')
