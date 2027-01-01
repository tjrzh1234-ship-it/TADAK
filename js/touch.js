/* 휴대폰과 태블릿 조작. 왼쪽 조이스틱과 가로 화면 */
const createStick = (element, onStart) => {
  const knob = element.firstElementChild;
  const stick = { x: 0, y: 0, power: 0 };
  let finger = null;
  const follow = e => {
    const box = element.getBoundingClientRect();
    const reach = box.width * 0.36;
    let x = e.clientX - box.left - box.width / 2;
    let y = e.clientY - box.top - box.height / 2;
    const far = Math.hypot(x, y);
    if (far > reach) {
      x *= reach / far;
      y *= reach / far;
    }
    knob.style.transform = `translate(${x}px, ${y}px)`;
    const power = Math.min(1, far / reach);
    // 엄지를 올려만 둔 정도로는 움직이지 않는다
    stick.power = power < 0.16 ? 0 : power;
    stick.x = stick.power ? x / reach : 0;
    stick.y = stick.power ? y / reach : 0;
    element.classList.toggle('run', stick.power > 0.9);
  };
  const release = e => {
    if (e && e.pointerId !== finger) return;
    finger = null;
    stick.x = stick.y = stick.power = 0;
    knob.style.transform = '';
    element.classList.remove('held', 'run');
  };
  element.addEventListener('pointerdown', e => {
    if (finger !== null) return;
    e.preventDefault();
    finger = e.pointerId;
    try {
      element.setPointerCapture(finger);
    } catch {}
    element.classList.add('held');
    onStart();
    follow(e);
  });
  element.addEventListener('pointermove', e => e.pointerId === finger && follow(e));
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) element.addEventListener(type, release);
  element.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('blur', () => release());
  stick.release = release;
  return stick;
};

/* 가로 화면. 안드로이드는 전체 화면으로 바꾼 뒤 눕힐 수 있다.
   아이폰은 사이트가 화면을 눕히지 못하게 되어 있어서, 직접 돌려 달라고 알려 준다 */
const wideScreen = {
  get on() {
    return !!document.fullscreenElement;
  },
  async open() {
    const page = document.documentElement;
    if (!page.requestFullscreen || !screen.orientation?.lock) return false;
    try {
      await page.requestFullscreen({ navigationUI: 'hide' });
      await screen.orientation.lock('landscape');
      return true;
    } catch {
      if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
      return false;
    }
  },
  async close() {
    screen.orientation?.unlock?.();
    if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
  },
};
