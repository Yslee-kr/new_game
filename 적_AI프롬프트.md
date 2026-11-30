# 적 캐릭터 AI 프롬프트 (영웅과 같은 화풍)

영웅 시트의 공통점: 일본 모바일 RPG풍 고해상도 애니 일러스트, 굵지 않은 어두운 외곽선, 셀 셰이딩 + 부분 광택,
어두운 금속 갑옷에 속성색 보석·무늬, 속성 이펙트(불꽃·얼음 결정·잎·번개)가 몸에서 흘러나옴, 흰 배경 단독 전신.

## 1. 공통 스타일 블록 (모든 프롬프트 앞에 붙이기)
```
high-quality Japanese mobile gacha RPG monster illustration, anime cel shading, clean thin dark outline,
ornate dark metal armor plating with glowing {ELEMENT} crystals and engraved patterns, rich detailed rendering,
elemental effects flowing off the body, consistent lighting from upper left, full body, single character,
plain pure white background, no shadow on the ground, no text, no watermark
```

## 2. 시점 규칙 (횡스크롤용)
- **정확한 옆모습(오른쪽→왼쪽 향함)**, 눈 하나만 보이는 완전 측면. 영웅 쪽을 보게 하려면 "facing left".
- 수직 서 있는 자세(발이 같은 높이), 팔다리 겹침 최소, 꼬리·망토는 몸에서 떨어지게.
- 한 장에 한 마리. 크기 구분은 프롬프트가 아니라 게임에서 확대로 처리.

## 3. 일반 몹 (속성별 1종씩 — 정면 시트 → 옆모습 시트 순서)
`{공통 스타일}` 뒤에 아래를 이어 붙임. 높이 대략 영웅 절반(작고 통통한 비율, 2.5등신).
- **화염 — 용암 임프**: `small horned imp made of black volcanic rock armor, molten lava cracks glowing orange, ember tail, tiny flames on shoulders, mischievous grin, ELEMENT=fire`
- **얼음 — 서리 유령 기사**: `floating frost wraith in broken ice armor, hollow glowing blue eyes, tattered icy cloak dissolving into snowflakes, ELEMENT=ice`
- **번개 — 전기 늑대**: `compact armored storm wolf, yellow lightning arcs along spiked metal plates, glowing cyan eyes, crackling mane, ELEMENT=lightning`
- **빛 — 성광 골렘**: `small holy golem of white and gold armor, floating halo fragments, glowing golden core in chest, cracked marble body, ELEMENT=light`
- **어둠 — 그림자 박쥐 악마**: `bat-winged shadow fiend in purple-black armor, violet glowing eyes, wisps of dark mist, torn wings, ELEMENT=dark`
- **물리 — 철갑 오크병**: `stout orc footman in heavy scratched iron armor with a chipped axe, no magic glow, dull steel and leather, ELEMENT=physical`
- **자연 — 덩굴 정령**: `small treant sprite made of twisted vines and leaves, thorn armor plates, glowing green crystal in chest, flower bud on head, ELEMENT=nature`

## 4. 보스 (구역 10·20·…마다. 영웅보다 크게, 더 화려하게)
```
{공통 스타일}, towering {속성} boss monster, 2x larger than a normal enemy, crown or horn ornaments,
extra layered armor and floating crystal shards, menacing glowing eyes, dramatic elemental aura, {속성별 모티프}
```
모티프 예: 화염=불타는 거대 마수 기사 / 얼음=빙룡 / 번개=뇌수 / 빛=타락한 천사 군주 / 어둠=악마 군주 / 물리=거대 철갑 거수 / 자연=고목 거신.
스테이지(속성 순환)마다 보스 1종이면 충분(50스테이지 → 7속성 × 변형 색/장식).

## 5. 파츠 분리용 시트 (영웅과 같은 방식으로 자르기)
```
character sheet of the same monster, parts separated on white background, side view,
head, torso, front arm, back arm, front leg, back leg, tail or cape, weapon, each part drawn fully without overlap,
evenly spaced, same style and lighting
```
- 몸이 단순한 적(슬라임·유령·늑대)은 **통짜 1장 + 아래 모션 시트**만으로 충분.
- 모션 시트(스프라이트 대안): `same monster, 4 frame idle/walk cycle in a row, side view, same size and baseline` .

## 6. 연출용
- 피격: `same monster getting hit, flinching pose, eyes shut, side view`
- 사망: `same monster breaking apart into glowing {속성} fragments, side view`

## 7. 네거티브 프롬프트 (지원하는 툴일 때)
```
3/4 view, front view, back view, multiple characters, cropped, cut off, background scenery, ground, text, logo, watermark,
blurry, low resolution, extra limbs, realistic photo, flat 2D clip-art, chibi big head, cute mascot
```

## 8. 작업 팁
1. 먼저 일반 몹 1종으로 화풍을 맞추고, 마음에 드는 결과를 **참조 이미지(style reference)** 로 넣어 나머지를 뽑으면 통일된다. 영웅 이미지(`시트/hero_*.png`)를 참조로 써도 좋다.
2. 배경은 **흰색 단색**으로 뽑아야 `도구/clean.py`로 배경 제거가 쉽다.
3. 해상도는 긴 변 1024px 이상. 게임에서는 높이 약 100~170px로 쓴다.
4. 파일명 규칙: `시트/mob_fire.png`, `시트/boss_fire.png` → 알려 주면 `game/`에 연결해 준다.
5. 상업 이용·AI 표기 조건은 쓰는 툴 약관 확인.
