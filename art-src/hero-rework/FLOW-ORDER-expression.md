# 🙂 Flow 도구 「모두의 던전 용사 표정」 주문서 · 교과서 대화 초상 14종 (2026-12-17)

> 출처 = 아티팩트 「용사 표정 Flow 프롬프트표」(교과서 방 결정본). 프롬프트 글은 그대로 두고 **뽑는 방법만** 거절 · 한도에 덜 걸리게 바꿨다.
> 도구 빌더에 아래 「주문」 전체를 붙여 넣는다. 「모두의 던전 용사」(동작 10장 판) 도구와는 **따로** 새 도구로 만든다.
> 지난 표정 13칸 세트(face 4×4)는 폐기. 이 도구가 대신한다.
> 📜 2026-12-18 선생님: ① 무기 안 나오게 ② 그림체 기준 = 서기 칸 도트 ✗ → 게임 상반신 몽타주(hero-portraits-v2)
> 무기 · 손에 드는 물건은 외모에서 뺌 · 몸에 붙은 것(모자 · 고글 · 헤드폰)과 떠 있는 동료(아기 용 · 정령 · 드론 · 수정 · 별)는 남김

---

## 주문

### 0. 이 도구가 하는 일
「모두의 던전」 용사 한 명의 **대화 초상(가슴 위) 표정 14장**을 한 장씩 차례로 뽑는다.
0번 = 그 용사다운 기본 표정 · 1~12번 = 공통 감정 · 13번 = 필살기 눈빛(가로 띠).
교과서 개념 설명 장면에서 대사 옆에 쓴다.

### 1. 고르기 (화면 맨 위)
1. **용사** — 아래 「5. 용사 표」의 33명 중 하나 (번호 · 이름 표시, 16번은 없음)
2. **판** — `A 몽타주 도트`(기본 · 게임 상반신 그림체) / `B 초세밀 일러스트`(📜 2026-12-18 선생님: 픽셀 없는 고급 RPG 캐릭터 시트 수준 · 게임 이름은 프롬프트에 안 넣음)
3. **첨부**
   - 참조 1 = 그 용사의 **게임 상반신 몽타주** 한 장 (`hero-NN-이름-상반신.png` · 1024 × 1024 · 게임 hero-portraits-v2에서 잘라냄). 서기 칸 도트 · 다른 그림은 넣지 않는다.
  - 몽타주에는 무기가 보이지만 프롬프트가 「무기 없음」을 정하므로 그대로 쓴다.
   - 참조 2 = 「0번 고르기」에서 고른 0번 그림 (1~13번을 뽑을 때만 자동으로 붙음)
   - 참조 3 = **게임 눈빛 컷** `hero-NN-이름-눈빛.png` (1024 × 512 · 게임 hero-faces-v3에서 잘라냄) · **13번만** 붙음
     - 00 ~ 23만 있음. 24 ~ 33은 원본 눈빛 그림이 배경 지울 때 망가져서(흰 구멍) 빼 둠 → 참조 3 없이 참조 1 · 2만으로 뽑음

### 2. 버튼 3개
#### 「▶ 5명 시안」 (맨 처음 한 번만)
- 00 로안 · 19 한수 · 20 미지 · 17 공식 · 07 올드윈 × A · B = **0번 10장**을 한 장씩 차례로.
- 선생님이 A / B 중 하나를 고르면 그 판을 기본값으로 저장한다.

#### 「▶ 0번 후보」 (용사마다 먼저)
- 0번 ⭐ 기본값을 **한 장씩 차례로 2장** (설정에서 4장까지). 한 요청에 여러 장 묶어 보내지 않는다.
- 썸네일을 눌러 한 장을 고르면 「참조 2」로 고정 → 「▶ 1~13번」 버튼이 켜진다.

#### 「▶ 1~13번 차례로」
- 1 → 12 → 13 순서로 **한 장씩**. 13번만 가로 16:9 · 나머지는 정사각 1:1.
- 항목마다 체크칸 (기본 = 모두 켬 · 이미 뽑은 것은 끔).

### 3. 한도 · 거절 안 당하게 (모든 버튼 공통)
1. 앞 장이 다 그려지고 저장까지 끝난 뒤 다음 장을 요청 · 동시에 2장 이상 보내지 않음
2. 장과 장 사이 1초 쉼 · 용사 한 명 끝나면 1초 쉼 (한도에 자주 걸리면 선생님이 늘림)
3. 「사용량 한도」 · 「잠시 후 다시」 · 「요청이 너무 많음」 안내가 뜨면 **그 자리에서 자동 멈춤** → 「NN 이름 · n번 표정에서 멈춤」 표시 · 스스로 다시 누르지 않음 → 한도가 풀린 뒤 「▶ 이어서」로 그 장부터
4. 「정책상 만들 수 없음」 같은 **거절**이 뜨면 한 번만 다시 보내되, 프롬프트 끝의 판 문장(1-A / 1-B 문장)을 빼고 보냄 → 또 거절이면 ⚠ 표시하고 다음 장으로
5. 실패(빈 그림 · 다른 인물 · 얼굴이 잘림 · 글자 들어감 · 배경이 단색이 아님)는 ⚠만 표시하고 다음 장으로 · 끝나면 「⚠ 다시 뽑기」로 그 장만
6. 「■ 멈춤」 = 지금 장까지만 끝내고 멈춤 · 「▶ 이어서」 = 멈춘 곳부터
7. 진행 표시 「5 / 14 · 골똘 그리는 중」 + 끝난 장 썸네일

### 3-1. 📜 실제 속도 기록 (2026-12-18 · 선생님 · Nano Banana · 새 계정)
- 한 장씩 차례 · 장 사이 1초 쉼 · **3장 정도 연속**으로 뽑아도 한도에 안 걸리고 계속 뽑힘 (00 로안 · 01 누아 · 07 올드윈 작업 중)
- 이 속도를 기본으로 유지 · 동시 요청(여러 장 한꺼번에)은 여전히 금지
- 한도에 걸리기 시작하면 이 줄에 날짜 · 몇 장째였는지 덧붙임
- ⛔ 2026-12-19 Sat 22:32 KST 한도 도달 — 10 셰라까지 끝낸 뒤 (12-19 하루 동안 01 ~ 10 약 9명 × 14장 + 다시 뽑기 ≈ 140장 안팎) · 다음 = 11 리라부터

### 3-2. 📜 속도 조절 (2026-12-20 선생님: 한도 도달 뒤 · 표정 한 개씩)
- 기본 = **「▶ 다음 표정 1장」** 버튼: 누를 때마다 체크된 표정 중 아직 안 뽑은 맨 앞 1장만 뽑고 멈춤 (자동으로 이어 가지 않음)
- 「▶ 0번 후보」 = 1장 (마음에 안 들 때만 한 번 더)
- 「▶ 1~13번 차례로」(자동 연속)는 「느린 자동」으로 바꿈: 장 사이 1초 쉼 · 용사 한 명 끝나도 1초 · **한 번에 1장씩만 요청** (📜 2026-12-20 선생님 확정) · 한도 안내가 뜨면 즉시 멈춤
- 「⚠ 다시 뽑기」 = 같은 표정은 하루 2번까지
- 진행 표시에 「오늘 뽑은 장 수」 (자정에 0) · 120장이 넘으면 노란 경고 (어제 약 140 ~ 170장에서 한도)

### 3-3. 📜 한 장 시간 줄이기 (2026-12-25 선생님: 한 장이 너무 오래 걸림 · 모든 장) — 이 칸이 위 규칙보다 우선
1. 한 장 = 이미지 모델 호출 **딱 1번**. 프롬프트를 AI로 다듬기 · 번역 · 요약하는 단계 없음 (5번 틀을 코드로 글자만 끼움)
2. 뽑은 뒤 AI로 그림을 검사하지 않음. 3번의 5) 「다른 인물 · 얼굴 잘림 · 글자 · 배경」 판정은 선생님이 눈으로 함. ⚠ 자동 표시는 그림이 아예 안 왔을 때만
3. 모델 = 지금 쓰는 나노 바나나 그대로 (Pro로 바꾸지 않음) · 해상도 = 1K · 2K/4K와 업스케일 끔 · 한 요청 1장
4. 첨부는 처음 한 번만 읽어 두고 다시 씀. 참조 1 · 2는 보내기 전에 768 × 768로 줄인 복사본 사용 (원본 파일은 그대로) · 점선판은 긴 변 768
5. 저절로 다시 시도하지 않음. 거절 때 1번 재시도만 남김 · 한도 안내면 바로 멈춤
6. 저장은 그 장 PNG 1개만 · zip은 「묶어 받기」를 누를 때만 · 썸네일은 256px
7. 장마다 `준비 n초 · 그리기 n초 · 저장 n초`를 화면에 표시
8. 그대로 = 한 번에 1장 · 장 사이 1초 · 프롬프트 글 · 참조 순서 · 저장 이름

### 4. 저장 이름 (교과서 빌드가 이 이름으로 찾음)
- `hero-<번호 2자리>-<이름>-<판>-<표정 번호 2자리>-<표정>.png`
  - 예: `hero-00-로안-A-03-놀람.png` · `hero-19-한수-B-13-필살기눈빛.png`
- 0번 후보는 `hero-00-로안-A-00-기본값-후보1.png` … · 고른 장만 `hero-00-로안-A-00-기본값.png`로 한 벌 더
- 같은 이름이 있으면 끝에 `_v2`, `_v3` …
- 용사 한 명이 끝나면 14장을 `<번호>_<이름>_표정_<판>.zip`으로 묶음

### 5. 프롬프트 조립 (글자 그대로 · { }만 바꿈)

**[참조 문장 REF]**
- A: `Use the attached pixel-art bust portrait as the style and character reference: keep exactly the same art style, pixel density, outline, shading, palette and face design. If the text description and the attached portrait differ in hair, face, age or proportions, always follow the attached portrait.`
- B: `Use the attached pixel-art portrait only as a design reference for the hair, eye color, costume colors and details; completely redraw it as a high-end painted illustration with no pixels at all.`
- 참조 2(0번 그림)가 붙은 1~13번은 REF 뒤에 한 문장 더: `Also keep the same face, hairstyle and art style as the second attached portrait.`

**[판 문장 STY]**
- A: `Detailed high-resolution pixel art in the same style as the reference bust portrait, clean dark outline, soft pixel shading, large expressive eyes, same proportions as the reference.`
- B: `Ultra-detailed premium fantasy RPG character art, official character sheet quality, delicate thin warm-brown line art, soft painterly watercolor-like rendering with rich gradients and subtle texture, intricately detailed costume with fine embroidery, metal engravings, cloth folds and gem highlights, finely rendered hair strands, luminous expressive eyes with layered iris detail, elegant semi-realistic anime proportions, soft natural light, high resolution, smooth edges, absolutely no pixel art.`

**[구도 FRAME — 0~12번 공통]**
`Bust portrait, head and shoulders (chest up), three-quarter view facing slightly to the right, centered, the head filling the upper two thirds, identical framing and size in every image. No weapons and no held items: no sword, staff, spear, bow and arrows, shield or tool in the hands; hands empty or out of frame. Flat plain light lavender-gray background (#ECE8F4), soft even front lighting. Square 1:1. No text, no letters, no speech bubble, no border, no extra characters.`

**[0~12번 틀]**
`{REF} Character: {외모}. Expression: {표정 말}.{덧말} {FRAME} {STY}`
- 0번의 {표정 말} = 용사 표의 「기본값」 · 1~12번 = 아래 표정 표

**[13번 틀 — 필살기 눈빛 · 16:9]**
`{REF} Character: {외모}. No weapons in view. Extreme close-up special-move cut: a wide horizontal crop across only the eyes and eyebrows, {눈} with an intense piercing glare, sharp catchlight reflections in the pupils, dramatic side rim light of {빛}, the rest of the face falling into deep shadow, dark background. {13 판 문장} Wide 16:9. No text, no letters, no border.`
- {눈} = `{눈 색} eyes` (18 녹스만 `the glowing red eye slits of the closed black helmet visor`)
- 참조 3(눈빛 컷)이 있으면 {REF} 뒤에 한 문장 더: `Match the crop, eye angle, glare and art style of the third attached eye close-up image.`
- 16:9로 뽑고 게임 눈빛 컷과 같은 2:1로 가운데를 잘라 씀 (Flow에 2:1이 없을 때)
- {13 판 문장} A: `Detailed high-resolution pixel art in the same style as the reference eye close-up, crisp dark outline, sharp pixel highlights in the eyes.` · B: `Ultra-detailed painted illustration, layered glowing irises, individual eyelashes, fine skin and hair rendering, cinematic lighting, absolutely no pixel art.`

**[13번 확정 — 📜 2026-12-19 선생님: 참조 3 = 점선판]**
- 참조 3 = 공용 `13-구도예시안-로안판-점선.png` (33명 모두 같은 그림 · 용사 바꿔도 고정)
- 첨부 순서 = ① 참조 2 (고른 0번 표정 · 정본) ② 점선판 · 참조 1은 안 붙임
- 프롬프트:
`Image 1 is the character master: copy the face, eyes, glasses, hair, accessories, clothing and every color exactly from image 1, in the same pixel-art style as image 1. Image 2 is only a dotted outline guide: use it only for the framing, camera distance, head angle and eye position. Do not draw any dots, dotted lines or outlines from image 2, and do not copy its bald head shape. Draw a brand-new extreme close-up special-move cut of the character from image 1: a wide horizontal crop across the eyes and eyebrows, eyes narrowed into an intense piercing glare, irises glowing with {빛}, sharp catchlights, dramatic side rim light, dark background. No weapons in view. No text, no letters, no border. Wide 16:9.`

**[13번 구도 예시안 만들기 — Nano Banana 한 번만]** (손으로 그린 회색 예시안 `13-구도예시안.png`은 ✖ 폐기)
- 첨부 = 로안 13번 결과 `hero-00-로안-A-13-필살기눈빛_v2.png` 한 장
- 프롬프트:
`Redraw the attached image as the plainest possible neutral layout guide. Keep exactly the same framing, crop, camera distance, head angle, and the position and size of the eyes and eyebrows. Turn the character into a generic, featureless mannequin: no hair color or hair detail (only a simple smooth dark-gray hair mass), no accessories, no armor details, no costume, no glow, no sparkles, no rim light, no special effects. Use only flat neutral grays on a plain dark-gray background, soft simple shading, simple plain almond eyes with gray irises and a calm neutral expression. Keep the same clean pixel-art look. No text, no letters, no border. Wide 16:9, same size as the attached image.`
- 2단계 (📜 선생님: 머리카락도 날리고 대머리 · 눈빛만): 1단계 회색 결과를 첨부하고
`Edit the attached gray image. Remove all hair completely: make the head totally bald and smooth, with a plain simple skull outline. Keep exactly the same framing, crop, head angle, ear position, and the exact position, size and shape of the eyes and eyebrows. Keep the eyes and eyebrows as the only detailed features. Keep the flat neutral grays, plain dark-gray background and the same clean pixel-art look. No hair, no accessories, no clothing details, no effects. No text, no letters, no border. Wide 16:9, same size as the attached image.`
- 결과를 `13-구도예시안-로안판.png`로 저장 → 공용 참조 3

**[13번 최종 방식 — 📜 2026-12-18 선생님: 참조 3(용사별 눈빛 컷)이 너무 세서 소품 · 색이 계속 틀어짐]**
- 용사별 눈빛 컷은 쓰지 않음 → **공용 구도 예시안 한 장** `13-구도예시안-로안판.png` (Nano Banana로 로안 13번을 밋밋하게 만든 것)
- 첨부 순서 = ① 참조 2 (고른 0번 표정 · 정본) ② 구도 예시안
- 프롬프트:
`Image 1 is the character master: copy the face, eyes, glasses, hair, accessories, clothing and every color exactly from image 1, in the same pixel-art style as image 1. Image 2 is only a gray placeholder layout sketch: use it only for the framing, camera distance, head angle and eye position. Do not copy anything else from image 2: not its gray colors, flat shapes, hair shape or style. Draw a brand-new extreme close-up special-move cut of the character from image 1: a wide horizontal crop across the eyes and eyebrows, eyes narrowed into an intense piercing glare, irises glowing with {빛}, sharp catchlights, dramatic side rim light, dark background. No weapons in view. No text, no letters, no border. Wide 16:9.`

**[13번 기준 바꿈 — ⏸ 보류 · 📜 2026-12-18 선생님: 지금 방식 유지 · 소품 · 색 조금 달라도 게임적 허용 · 아래는 도구가 망가지지 않을 때만 쓸 예비안]**
- 구도 · 눈빛 = 참조 3(게임 눈빛 컷) · 얼굴 · 소품 · 옷 색 = 참조 2(고른 0번 표정 그림)가 정본. 둘이 다르면 **참조 2를 따름**
- 첨부 순서 = ① 참조 2 (먼저) ② 참조 3
- 13번 프롬프트:
`Image 1 is the character master: copy the face, glasses, hair, accessories, clothing and every color exactly from image 1. Image 2 is only a layout and mood guide: use its crop, camera angle, head position and fierce glare, but do NOT copy any details or colors from image 2. Wherever image 1 and image 2 differ (glasses frame shape or color, hair style, costume color, accessories), always follow image 1. Draw an extreme close-up special-move cut with the same pixel-art style as image 1, eyes narrowed into an intense piercing glare, irises glowing with {빛}, sharp catchlights, dramatic side rim light, dark background. No weapons in view. No text, no letters, no border. Wide 16:9.`

**[표정 표 1~12]**
| 번호 | 표정 | 표정 말 |
|---|---|---|
| 01 | 차분 | a calm neutral expression, relaxed face, mouth closed, attentive eyes |
| 02 | 활짝웃음 | a big bright happy smile, eyes curved shut with joy |
| 03 | 놀람 | surprised, eyes wide open, eyebrows raised high, small open mouth |
| 04 | 갸웃 | curious and puzzled, head tilted, one eyebrow raised, small question in the eyes |
| 05 | 골똘 | deep in thought, hand on chin, eyes looking up and to the side |
| 06 | 깨달음 | sudden realization, eyes wide and sparkling, mouth open in an excited 'aha' |
| 07 | 당황 | flustered and awkward, nervous smile, big sweat drop on the temple |
| 08 | 시무룩 | dejected and gloomy, downcast eyes, drooping eyebrows, small frown |
| 09 | 의기양양 | smug and proud, chin up, eyes half closed, confident grin |
| 10 | 질색 | deadpan unimpressed, flat half-lidded eyes, straight flat mouth |
| 11 | 결의 | determined and serious, burning focused eyes, furrowed brows, jaw set |
| 12 | 붉힘 | embarrassed and shy, pink blushing cheeks, eyes looking away, small bashful smile |
| 13 | 필살기눈빛 | (13번 틀) |

### 6. 용사 표 (33명)
덧말이 있는 용사: 03 시엔 · 18 녹스 (아래 「덧말」 칸). 나머지는 빈칸.

| 번호 | 이름 | 기본값 (0번 표정 말) | 외모 | 눈 색 | 빛 (13번) |
|---|---|---|---|---|---|
| 00 | 로안 | a steady, quiet half-smile, calm earnest eyes looking straight ahead, humble and unshakable | spiky messy brown hair, blue eyes, blue tunic with gold trim, silver shoulder pauldron, red cape | blue | cold white steel gleam |
| 01 | 누아 | a confident grin with a hint of nervousness, one eye slightly squinting, a tiny sweat bead | long violet hair, purple eyes, big purple witch hat with a gold star and gold band, purple robe with a gold bow | purple | violet arcane glow |
| 02 | 리아넬 | bright curious eyes gazing far into the distance, lips slightly parted in wonder | messy orange-brown hair, pointed elf ears, teal-green eyes, green hooded cloak, green tunic with brown belt | teal-green | green wind streaks |
| 03 | 시엔 | mischievous eyes smiling above the face mask, one finger raised to the mask in a shush gesture | dark purple-black hair in a high ponytail with a red hair tie, red eyes, red scarf mask covering nose and mouth, dark red ninja outfit | red | crimson shadow glint |
| 04 | 루멘 | a gentle warm smile, soft kind eyes, head slightly tilted as if offering a helping hand | long lavender hair in a loose braid, teal eyes, white hood with a gold cross, mint-green ribbons, white and mint-green priest robe with a gold cross | teal | warm golden holy light |
| 05 | 하스타 | a protective confident look with a slight smirk, steady eyes, as if saying stay behind me | dark blue hair in a high ponytail with a big yellow ribbon bow, blue eyes, blue coat with gold buttons, white shoulder guards | blue | sharp blue spear-tip flash |
| 06 | 보르간 | a hearty booming laugh, eyes crinkled shut, big beard bristling | short stout adult dwarf, bright orange hair, huge braided orange beard, bushy brows, blue eyes, bronze-gold plate armor | blue | orange forge embers |
| 07 | 올드윈 | a knowing faint smile, eyes gently narrowed behind round glasses, serene and a little mysterious | elderly sage, wild pale pink-white hair, white beard and mustache, round glasses, cream and gold layered robes | brown | pale gold starlight |
| 08 | 발도르 | a steady reliable look, chin slightly raised, calm brave eyes, ready to take the first hit | spiky dark indigo hair, blue eyes, white and blue paladin armor with gold trim, yellow scarf | blue | radiant gold shield light |
| 09 | 바루 | an energetic toothy grin, cheerful and a little hungry | spiky brown hair, brown eyes, red headband with long trailing tails, white martial-arts gi with red trim, red wrist wraps | brown | red fighting aura |
| 10 | 셰라 | a lively open-mouthed smile, one eye winking, swaying to a rhythm | long red hair with a big yellow flower, red eyes, gold earrings, orange and red dancer dress | red | orange-gold fan sparks |
| 11 | 리라 | an amused delighted smile, eyes sparkling with interest, like watching a great show to sing about later | brown hair, brown eyes, wide green hat with a white feather and gold buckle, green cape | brown | yellow sound-wave sparks |
| 12 | 파셀 | an excited grin, eyes shining with enthusiasm, a small smudge of soot on one cheek | messy orange hair, amber eyes, brass goggles pushed up on the forehead, orange-brown coat | amber | green-orange alchemical flare |
| 13 | 바르코 | a cocky toothy grin, one eyebrow raised, chin up with swagger | black hair, dark eyes, big red pirate tricorn hat with gold trim and a white plume, red coat with gold buttons, red sash | dark brown | sea-blue wave glint |
| 14 | 글라세 | a composed cool expression, eyes half closed, quietly counting to three to stay calm | long icy pale-blue hair, blue eyes, white fluffy hat with a snowflake emblem and a pom-pom, white and blue robe | icy blue | frosty cyan glow |
| 15 | 타미 | warm wide-eyed fondness and a soft smile, like spotting a cute creature | brown hair, green eyes, brown wide-brim hat with a leaf and a feather, green scarf, beige tunic | green | soft blue-green beast-bond glow |
| 17 | 공식 | a calm patient teacher's smile, gentle encouraging eyes | young male teacher, tousled wavy dark purple hair with side-swept bangs and lavender highlights, dark blue eyes, navy suit jacket with gold trim, white shirt, golden yellow tie | dark blue | chalk-white glowing equations |
| 18 | 녹스 | a silent stoic presence, helmet visor eye slits glowing softly red, head slightly lowered | full black spiked plate armor and closed helmet, face never visible, glowing red eye slits, tattered red cape | red glowing slits | deep crimson visor glare ⚑ |
| 19 | 한수 | a thoughtful serious face, pushing up glasses with one finger, slight frown of focus | Korean high-school boy, messy dark purple-black hair, pencil tucked behind the ear, rectangular glasses, blue eyes, navy school blazer, white shirt, blue tie | blue | cyan grid lines locking onto a weak point |
| 20 | 미지 | a calm gentle smile, patient encouraging eyes behind glasses | Korean high-school girl, long dark purple hair in a high ponytail with a gold hair band, round glasses, violet eyes, navy school blazer with a ribbon, pleated skirt | violet | violet line-by-line glowing proof |
| 21 | 볼트 | a curious eager look, mouth slightly open, eyes fixed on something to take apart | spiky orange hair, blue eyes, big goggles on the head, orange overalls over a beige shirt, backpack with a mechanical arm | blue | orange welding sparks |
| 22 | 핑 | a sly little smirk, half-lidded clever eyes glancing sideways | dark hair under a dark gray hood, green eyes, lime-green headphones, dark hoodie | green | lime-green code reflections |
| 23 | 이그니 | a warm resolute smile, eyes glancing toward the baby dragon on the shoulder | blonde hair, blue eyes, red and gold dragon-horned helmet, red-gold armor with a heart emblem, red cape, small red baby dragon perched on the shoulder | blue | dragon-fire red-orange |
| 24 | 케라운 | a relaxed confident half-smile, one eyebrow up, unbothered | spiky lavender hair, blue eyes, purple and gold armor, purple cape | blue | violet lightning |
| 25 | 칼시 | a bright cheerful bossy smile, like a class captain taking roll call | silver-white hair, purple eyes, big purple hood with a skull emblem, purple robe | purple | pale green ghost-fire |
| 26 | 아르발 | quiet focused calm, steady narrowed eyes, slow breath | brown hair, brown eyes, brown wide-brim hat with a white feather and gold buckle, green cloak | brown | green aiming reticle glint |
| 27 | 아바쿠 | a meticulous careful look, slight squint, lips pressed together, double-checking | brown hair in a top bun with a teal ribbon, blue eyes, teal and cream robe | blue | golden abacus-bead light |
| 28 | 콤파 | a bright confident smile, sparkling eyes reflecting floating crystals | spiky golden-blonde hair, blue eyes, white and blue robe with gold trim, floating blue geometric crystals (triangle, cube, octahedron) | blue | blue geometric light lines |
| 29 | 마진 | a sly merchant grin, one eye winking, already calculating | brown hair, teal eyes, green cap with a gold coin and a white wing, green cloak, brown vest, coin pouch on the belt | teal | gold coin glint |
| 30 | 호버 | eager excited eyes looking up at the drones, small open smile | brown hair, blue eyes, white pilot helmet with orange goggles and headphones, blue jacket, small white quadcopter drones hovering nearby | blue | blue HUD target lines |
| 31 | 에이라 | a bright open delighted smile, wide sparkling eyes, amazed at everything up close | long blonde braided hair, blue eyes, silver winged helmet with a blue gem, white and gold armor, white feathered wings | blue | white-gold sky light |
| 32 | 칸델 | a slightly pouty annoyed face, cheek puffed, side-glance at the little spirits | long red-brown hair with a white flower and leaves, green eyes, orange and yellow outfit, tiny fire spirit and water spirit floating above | green | fire and water spirit glow |
| 33 | 폴라 | a calm unbothered smile, eyes glancing up at the stars, ready to read again | long silver-white hair, violet eyes, navy witch hat with a gold crescent moon and stars, navy robe with gold stars, floating gold sparkle stars | violet | golden starlight |

**덧말** (표정 말 바로 뒤에 붙임)
- 03 시엔: ` The red scarf mask covers the mouth, so show the emotion mainly with the eyes and eyebrows.`
- 18 녹스: ` The face is never visible behind the closed helmet: show the emotion only through the shape and brightness of the glowing visor eye slits, the head angle, and small comic symbols (sweat drop, question mark, steam puff).`

**용사별 주의 (도구 화면에 메모로만 표시 · 프롬프트에는 안 넣음)**
- 00 로안: 머리색 갈색이 정본(금발은 각성판)
- 03 시엔: 웃음(02) · 붉힘(12)은 복면 살짝 내린 그림도 허용
- 06 보르간 · 17 공식 · 18 녹스: 어른 → 12 붉힘은 「칭찬받아 쑥스러움」으로만
- 07 올드윈: 미래의 공식(비밀) — 공식과 눈매를 은근히 닮게, 정체 드러나는 연출 금지
- 17 공식: 📜 2026-12-24 외모 글을 몽타주에 맞춤(보라 웨이브 머리) · 빨간 깃펜은 몽타주에 없고 허공에 떠서 뺌(교과서 방 정본이라 필요하면 되살림) · 컴퍼스는 무기라 뺌
- 19 한수 · 20 미지: 13번 눈동자 속에 겨눔 표시

### 7. 순서
✅ 2026-12-18 선생님 결정: **A 몽타주 도트로 33명 진행** (로안 A · B 비교 뒤). B 판은 쓰지 않음.
뽑은 뒤 `python3 -I tools/hero-rework/expr_crop.py <zip 푼 폴더> --out <폴더>` 로 오른쪽 아래 AI 표식(✦)이 빠지게 자름 (1:1 → 820 · 13번 → 1180 × 590).

📜 2026-12-18 선생님 결정: 「▶ 5명 시안」은 쓰지 않음 → **로안 한 명으로 A · B 14장씩 비교**한 뒤 판을 정한다.
1. 00 로안 · 참조 1 = `hero-00-로안-상반신.png`
2. 판 A → 「▶ 0번 후보」 → 한 장 고름 → 「▶ 1~13번 차례로」 (A 14장)
3. 판 B → 같은 순서 (B 14장) · 참조 2는 B에서 고른 0번으로 바뀜
4. A · B 28장 비교 → 판 결정
5. 정한 판으로 다음 용사 (01 → 33 번호 차례 · 16 없음)

---

## 바꾼 점 (프롬프트표 → 도구)

| 항목 | 프롬프트표 | 이 도구 |
|---|---|---|
| 요청 방식 | 「14개 모두 복사」로 한꺼번에 | 한 장씩 · 앞 장 저장 뒤 다음 장 · 1초 쉼 |
| 0번 후보 | 4장쯤 | 기본 2장 (설정 4장) · 한 장씩 |
| 한도 안내 | 없음 | 자동 멈춤 → 「▶ 이어서」 |
| 거절 | 없음 | 판 문장 빼고 1번만 재시도 → ⚠ 넘김 |
| 참조 2 | 손으로 다시 올림 | 고른 0번이 자동으로 붙음 + 「같은 얼굴 유지」 한 문장 |
| 18 녹스 13번 빛 | blood-red visor glare | deep crimson visor glare ⚑ (거절 낱말 「blood」 뺌 · 색은 같음) |
| 프롬프트 본문 | — | 그대로 (교과서 방 결정 존중) |
