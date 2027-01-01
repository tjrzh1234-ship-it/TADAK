# 감정소각장

마음에 걸린 일을 종이에 적어 모닥불에 태우는, 밤의 한옥 마을입니다.
`index.html`을 열면 바로 실행됩니다. 글꼴만 인터넷에서 불러옵니다.

## 자주 고치는 곳

| 바꾸고 싶은 것 | 파일 |
|---|---|
| NPC 대사, 상점 물건과 가격, 질문 목록 | `js/settings.js` |
| 첫 화면 인사말 | `index.html`의 `hello` |
| 색, 버튼, 대화창 모양 | `css/style.css` |
| 편지, 기록, 태우기 동작 | `js/app.js` |
| 모닥불, 바람, 음악의 크기와 파일 | `js/settings.js` 맨 아래 `SOUND` |
| 발소리, 종소리, 거리에 따른 불소리 | `js/sound.js` |
| 별명에서 거를 말 | `js/settings.js` 맨 아래 `BAD_NAME` |
| 마음줄(글 걸기), 관리자 | `js/app.js`의 `마음줄`, `js/world/14-board.js` |
| 조이스틱, 가로 화면 | `js/touch.js` |
| 접속 서버 주소와 키 | `js/settings.js` 맨 아래 `SERVER` |
| 접속 서버와 주고받는 내용 | `js/room.js` |
| 발자국, 바닥 종류 | `js/world/16-footprints.js` |
| 눈, 비, 흐린 하늘 | `js/world/15-weather.js` |
| 불꽃놀이 시각, 응원 글귀 | `js/settings.js` 맨 아래 `FIREWORKS` |
| 폭죽 모양과 순서 | `js/world/13-fireworks.js` |
| 숯의 동작, 마시멜로 굽기 | `js/world/09-avatar.js` |
| 건물, 등불, 나무 배치 | `js/world/07-buildings.js` |
| NPC 생김새 | `js/world/08-npc.js` |
| 하늘색 | `js/world/04-sky.js` |

`js/world` 파일은 번호 순서대로 불러오며, 앞 파일의 값을 뒤 파일이 씁니다.

## 알아 둘 것

- 마음줄에 건 글만 서버에 남습니다. 욕설, 주소, 전화번호는 서버가 걸러 냅니다.
- 관리자는 주소 뒤에 `?admin`을 붙이고 마음줄 창 맨 아래에서 들어갑니다.
- 카카오톡 등에 뜨는 그림은 `share.jpg`, 문구는 `index.html` 맨 위 `og:`입니다.
- 태운 글은 저장하지 않습니다. 고양이에게 맡긴 편지와 기록은 방문자 브라우저에만 남습니다.
- 여러 명이 만나려면 `SERVER`에 Supabase 주소와 publishable 키를 적습니다. 별명, 위치, 태운 횟수만 오가고 글은 보내지 않습니다.
- 불꽃놀이를 바로 보려면 주소 뒤에 `?show=1`을 붙입니다. 나에게만 보입니다.
- 날씨는 TADAK 서버가 30분마다 서울 예보(MET Norway, CC BY 4.0)를 받아 둔 값입니다. 미리 보려면 주소 뒤에 `?weather=snow`나 `?weather=rain`을 붙입니다.
- 화질은 자동으로 조절됩니다. 고정하려면 주소 뒤에 `?q=0`(낮음)부터 `?q=3`(높음)까지를 붙입니다.

## 사용한 외부 자료

- three.js 0.170 (MIT License): `lib/three-kit.min.js`
- Yeon Sung, Gowun Dodum, Nanum Pen Script (SIL Open Font License): Google Fonts
- 배경음악 `sound/music.mp3`: avelinemusic, Calm Guitar (받은 파일 이름 기준)
- 모닥불 `sound/fire.mp3`, 바람 `sound/wind.mp3`, 비 `sound/rain.mp3`: moodist 프로젝트(github.com/remvze/moodist)에 실린 녹음을 다듬음. 그 프로젝트는 소리의 출처를 Pixabay Content License 또는 CC0로 밝히고 있음
- Supabase realtime-js 2.121 (MIT License): `lib/realtime.min.js`
