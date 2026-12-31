/* 마음줄에 걸린 종이. 최근 글 18장을 그림 한 장에 모아 그려서 건다 */
const PAPERS = ['#fff3cf', '#ffd9d2', '#d9ecd0', '#d3e4f5', '#e8dbf4'];
const NOTE_CELL = { w: 400, h: 384, cols: 6, rows: 3 };

const paperCanvas = document.createElement('canvas');
paperCanvas.width = NOTE_CELL.w * NOTE_CELL.cols;
paperCanvas.height = NOTE_CELL.h * NOTE_CELL.rows;
const paperTexture = canvasTexture(paperCanvas);
// 비스듬히 보거나 멀리서 봐도 글씨가 뭉개지지 않게 한다
paperTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
const papers = new T.Group();
papers.position.set(BOARD.x, 0, BOARD.z);
papers.rotation.y = BOARD.ry;
world3d.add(papers);
{
  const material = new T.MeshStandardMaterial({
    map: paperTexture,
    emissiveMap: paperTexture,
    emissive: '#fff',
    emissiveIntensity: 0.34,
    roughness: 0.95,
    alphaTest: 0.5,
    side: T.DoubleSide,
  });
  const wave = i => Math.sin(i * 12.9898) * 43758.5453 - Math.floor(Math.sin(i * 12.9898) * 43758.5453);
  for (let i = 0; i < NOTE_CELL.cols * NOTE_CELL.rows; i++) {
    const col = i % NOTE_CELL.cols;
    const row = Math.floor(i / NOTE_CELL.cols);
    const shape = new T.PlaneGeometry(0.7, 0.672);
    shape.translate(0, -0.336, 0);
    const uv = shape.attributes.uv;
    for (let k = 0; k < 4; k++) uv.setXY(k, (col + uv.getX(k)) / NOTE_CELL.cols, 1 - (row + 1 - uv.getY(k)) / NOTE_CELL.rows);
    const paper = new T.Mesh(shape, material);
    const x = -1.84 + col * 0.736;
    paper.position.set(x, ROPES[row] - 0.07 * (1 - (x / 2.24) ** 2) + 0.03, 0.05);
    paper.rotation.z = (wave(i + 1) - 0.5) * 0.07;
    paper.rotation.x = -0.04;
    paper.castShadow = true;
    paper.visible = false;
    paper.userData.phase = wave(i + 7) * 6;
    papers.add(paper);
  }
  const hit = new T.Mesh(new T.BoxGeometry(5, 3, 0.6), proxy);
  hit.position.set(BOARD.x, 1.5, BOARD.z);
  hit.rotation.y = BOARD.ry;
  hit.updateMatrixWorld();
  hit.userData.k = 'board';
  targets.push(hit);
}

function wrapText(g, text, width, most) {
  const lines = [];
  let line = '';
  for (const letter of text) {
    if (g.measureText(line + letter).width > width && line) {
      const cut = line.lastIndexOf(' ');
      // 되도록 띄어쓴 자리에서 줄을 바꾼다
      if (letter !== ' ' && cut > 2) {
        lines.push(line.slice(0, cut));
        line = line.slice(cut + 1) + letter;
      } else {
        lines.push(line);
        line = letter.trim();
      }
    } else line += letter;
  }
  if (line) lines.push(line);
  if (lines.length > most) {
    lines.length = most;
    lines[most - 1] = lines[most - 1].slice(0, -1) + '…';
  }
  return lines;
}

// notes: [{ body, name, kind, color }] 새 글부터
World.hangNotes = async notes => {
  const shown = notes.slice(0, NOTE_CELL.cols * NOTE_CELL.rows);
  // 손글씨 글꼴이 도착한 뒤에 그려야 획이 제대로 나온다
  await Promise.race([
    document.fonts?.load('60px "Nanum Pen Script"', shown.map(n => n.body).join('') || '가'),
    new Promise(done => setTimeout(done, 2500)),
  ]).catch(() => {});
  const g = paperCanvas.getContext('2d');
  const { w, h, cols } = NOTE_CELL;
  g.clearRect(0, 0, paperCanvas.width, paperCanvas.height);
  papers.children.forEach((paper, i) => {
    const note = shown[i];
    paper.visible = !!note;
    if (!note) return;
    const x = (i % cols) * w;
    const y = Math.floor(i / cols) * h;
    g.fillStyle = PAPERS[note.color] || PAPERS[0];
    g.fillRect(x + 6, y + 10, w - 12, h - 16);
    // 나무 집게
    g.fillStyle = '#a8744a';
    g.fillRect(x + w / 2 - 12, y + 2, 24, 44);
    g.fillStyle = g.strokeStyle = '#21130f';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    // 종이에 들어가는 한 가장 크게 쓴다
    let size = 104,
      lines;
    do {
      size -= 4;
      g.font = `${size}px "Nanum Pen Script", "Gowun Dodum", "Malgun Gothic", sans-serif`;
      lines = wrapText(g, note.body, w - 44, 99);
    } while (size > 34 && (lines.length * size * 1.02 > h - 118 || lines.some(line => g.measureText(line).width > w - 36)));
    g.lineWidth = size / 42;
    lines.forEach((line, n) => {
      const at = y + 188 + (n - (lines.length - 1) / 2) * size * 1.02;
      g.fillText(line, x + w / 2, at);
      g.strokeText(line, x + w / 2, at);
    });
    g.font = '27px "Gowun Dodum", "Malgun Gothic", sans-serif';
    g.fillStyle = '#7a5a48';
    g.fillText(note.name || (note.kind ? '나에게' : '지나가던 숯'), x + w / 2, y + h - 30);
  });
  paperTexture.needsUpdate = true;
};
World.stirPapers = s => {
  for (const paper of papers.children) paper.rotation.x = -0.04 + Math.sin(s * 1.3 + paper.userData.phase) * 0.05;
};
