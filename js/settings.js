/* 대사, 가격, 자리는 여기서 바꿉니다.
   좌표는 미터. x,z = 서 있는 자리 / h = 키 / at = 방문자가 다가가 설 자리 */
const NPC = {
  cat: {
    name: '고양이',
    role: '집배원',
    x: 15.4,
    z: 9.8,
    h: 2.15,
    at: [13.4, 9.9],
    says: [
      '태우기 아까운 글은 저한테 주세요. 내일의 당신에게 배달해 드려요.',
      '급한 우편은 없어요. 천천히 쓰셔도 돼요.',
      '밤에 쓴 편지는 아침에 읽으면 조금 달라 보여요.',
    ],
  },
  owl: { name: '부엉이', role: '서기', x: -13.9, z: -8.2, h: 2, at: [-12.3, -6.6], says: [] },
  moth: {
    name: '나방',
    role: '떠돌이 상인',
    x: 15.2,
    z: -10,
    h: 2.15,
    at: [13.6, -8.5],
    fly: 1,
    says: [
      '불빛 따라 왔다가 가게를 차렸어요. 구경하고 가요.',
      '돈은 안 받아요. 재만 받아요.',
      '오늘 물건들, 전부 불이랑 친한 애들이에요.',
    ],
  },
  turtle: {
    name: '거북이',
    role: '찻집 주인',
    x: -11.6,
    z: 10.6,
    h: 1.95,
    at: [-9.4, 10.4],
    says: [
      '다 태웠으면 여기 앉게. 차는 아직 따뜻하네.',
      '서두를 것 없네. 나는 평생 서둘러 본 적이 없어.',
      '숨부터 고르세. 나머지는 그다음이야.',
    ],
  },
};
const KILN = {
  name: '모닥불',
  role: '무엇이든 태워 주는 불',
  at: [0, -0.9],
  says: ['적고, 넣고, 타는 소리만 들으면 돼요.'],
};
// 글을 적어 걸어 두는 줄. ry는 바라보는 방향
const BOARD = {
  name: '마음줄',
  role: '하고 싶은 말을 걸어 두는 곳',
  x: -3.6,
  z: -14.6,
  ry: 0.33,
  at: [-2.9, -12.5],
  says: ['누군가에게, 또는 나에게 하고 싶은 말을 적어 걸어 두세요.', '여기 걸린 말은 마을에 온 모두가 읽을 수 있어요.'],
};
const ITEMS = [
  { id: 'match', name: '성냥 묶음', cost: 3, text: '불이 더 세게 타올라요. 타닥 소리도 커져요.' },
  { id: 'letters', name: '오래된 편지 묶음', cost: 5, text: '쓸 말이 안 떠오를 때 질문을 한 장씩 뽑아요.' },
  { id: 'incense', name: '향', cost: 6, text: '제단에 향이 피어오르고, 호흡할 때 작은 종이 울려요.' },
  // minutes가 있는 물건은 살 때마다 그 시간(분)만큼만 쓴다
  { id: 'potion', name: '보랏빛 불꽃', cost: 3, minutes: 3, text: '3분 동안 모닥불이 보라색으로 타요. 마을의 모두에게 보여요.' },
  { id: 'stardust', name: '별가루 주머니', cost: 8, text: '종이가 다 타면 별가루가 날리고 별이 셋 떠요.' },
  { id: 'shredder', name: '손돌이 파쇄기', cost: 12, text: '태우는 대신 잘게 갈아 버릴 수 있어요.' },
];
const ASKS = [
  '오늘 삼킨 말이 있다면?',
  '그 사람에게 끝내 못 한 말은?',
  '다시 돌아가면 안 하고 싶은 일은?',
  '요즘 제일 자주 짜증 나는 순간은?',
  '괜찮은 척했던 순간은 언제였나요?',
  '이제 그만 미워하고 싶은 것은?',
];
const MOODS = ['화나는 일', '후회', '짜증', '서운함', '불안'],
  SCARF = ['초록', '빨강', '노랑', '파랑', '분홍'],
  SCOL = ['#6d9a5b', '#d0432f', '#e0a430', '#4c86c0', '#e08aa6'];
const RECENT = 600e3;

const NPC_LIST = Object.entries(NPC).map(([k, n]) => ({
  k,
  x: n.x,
  z: n.z,
  h: n.h,
  fly: n.fly,
  label: n.name + ' ' + n.role,
}));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
/* 마을을 만드는 파일. 앞 파일의 값을 뒤 파일이 쓰므로 순서를 지켜야 한다 */
const WORLD_FILES = [
  '01-setup.js',
  '02-textures.js',
  '03-builder.js',
  '04-sky.js',
  '05-nature.js',
  '06-map.js',
  '07-buildings.js',
  '07b-yard.js',
  '07c-lighting.js',
  '08-npc.js',
  '09-avatar.js',
  '10-effects.js',
  '11-movement.js',
  '12-loop.js',
  '13-fireworks.js',
  '14-board.js',
  '15-weather.js',
  '16-footprints.js',
];

/* 소리. volume은 0(안 들림)~1(가장 크게).
   loop는 이음매 없이 되풀이할 길이(초)다. 다른 파일로 바꿀 때는 loop를 지우면 처음부터 끝까지 되풀이한다 */
const SOUND = {
  fire: { file: 'sound/fire.mp3', volume: 0.425, loop: 70 },
  wind: { file: 'sound/wind.mp3', volume: 0.22, loop: 54 },
  rain: { file: 'sound/rain.mp3', volume: 0.24, loop: 60 },
  music: { file: 'sound/music.mp3', volume: 0.32, loop: 127 },
  fireworks: 0.5,
  steps: 0.58, // 발소리
};

/* 여러 명이 같이 들어오는 서버(Supabase). url과 key를 적으면 켜지고, 비우면 혼자 있는 마을이 된다.
   key에는 공개해도 되는 publishable 키만 넣는다. secret 키는 절대 넣지 않는다 */
const SERVER = {
  url: 'https://iaqodcobehnqzgnjowua.supabase.co',
  key: 'sb_publishable_4LTLsZIMZ5cmOC17KVy-8g_JTw05WKR',
  room: 'village',
};

/* 불꽃놀이. times는 한국 시간이고, 어디서 들어오든 모두 같은 때에 본다.
   cheers는 마지막에 하늘에 뜨는 글귀로, 회차마다 순서대로 하나씩 나온다. 20자 안쪽이 보기 좋다.
   미리 보려면 주소 뒤에 ?show=1 을 붙인다. 나에게만 보인다 */
const FIREWORKS = {
  times: ['12:00', '18:00', '21:00', '24:00'],
  cheers: [
    '당신의 내일을 응원합니다',
    '오늘도 참 잘 버텼어요',
    '당신은 생각보다 강해요',
    '천천히 가도 괜찮아요',
    '당신이 있어서 다행이에요',
    '내일은 조금 더 가벼울 거예요',
    '지금 이대로도 충분해요',
  ],
};

// 별명에 들어가면 '지나가던 숯'으로 바꿔 보여 주는 말. 마음줄에 적는 글은 서버가 따로 걸러 낸다
const BAD_NAME = /[씨씹쓰시][이]?[발팔벌빨]|[ㅅㅆ][ㅂㅃ]|ㅂㅅ|ㅈㄹ|병신|븅신|새끼|지랄|좆|존나|느금마|창녀|섹스|보지|자지|fuck|shit|bitch/i;
