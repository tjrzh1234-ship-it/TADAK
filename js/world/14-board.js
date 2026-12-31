/* 마음줄에 걸린 종이. 최근 글 24장을 그림 한 장에 모아 그려서 건다 */
const PAPERS = ['#fff3cf', '#ffd9d2', '#d9ecd0', '#d3e4f5', '#e8dbf4'];
const NOTE_CELL = { w: 232, h: 288, cols: 8, rows: 3 };

const paperCanvas = document.createElement('canvas');
paperCanvas.width = NOTE_CELL.w * NOTE_CELL.cols;
paperCanvas.height = NOTE_CELL.h * NOTE_CELL.rows;
const paperTexture = canvasTexture(paperCanvas);
const papers = new T.Group();
papers.position.set(BOARD.x, 0, BOARD.z);
papers.rotation.y = BOARD.ry;
world3d.add(papers);
{
  const material = new T.MeshStandardMaterial({
    map: paperTexture,
    emissiveMap: paperTexture,
    emissive: '#fff',
    emissiveIntensity: 0.2,
    roughness: 0.95,
    alphaTest: 0.5,
    side: T.DoubleSide,
  });
  const wave = i => Math.sin(i * 12.9898) * 43758.5453 - Math.floor(Math.sin(i * 12.9898) * 43758.5453);
  for (let i = 0; i < NOTE_CELL.cols * NOTE_CELL.rows; i++) {
    const col = i % NOTE_CELL.cols;
    const row = Math.floor(i / NOTE_CELL.cols);
    const shape = new T.PlaneGeometry(0.5, 0.62);
    shape.translate(0, -0.31, 0);
    const uv = shape.attributes.uv;
    for (let k = 0; k < 4; k++) uv.setXY(k, (col + uv.getX(k)) / NOTE_CELL.cols, 1 - (row + 1 - uv.getY(k)) / NOTE_CELL.rows);
    const paper = new T.Mesh(shape, material);
    const x = -1.93 + col * 0.551;
    paper.position.set(x, ROPES[row] - 0.07 * (1 - (x / 2.24) ** 2) + 0.03, 0.05);
    paper.rotation.z = (wave(i + 1) - 0.5) * 0.12;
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
World.hangNotes = notes => {
  const g = paperCanvas.getContext('2d');
  g.clearRect(0, 0, paperCanvas.width, paperCanvas.height);
  papers.children.forEach((paper, i) => {
    const note = notes[i];
    paper.visible = !!note;
    if (!note) return;
    const x = (i % NOTE_CELL.cols) * NOTE_CELL.w;
    const y = Math.floor(i / NOTE_CELL.cols) * NOTE_CELL.h;
    g.fillStyle = PAPERS[note.color] || PAPERS[0];
    g.fillRect(x + 6, y + 8, NOTE_CELL.w - 12, NOTE_CELL.h - 12);
    // 나무 집게
    g.fillStyle = '#a8744a';
    g.fillRect(x + NOTE_CELL.w / 2 - 9, y + 2, 18, 34);
    g.fillStyle = g.strokeStyle = '#2b1b16';
    g.lineWidth = 0.9;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const size = note.body.length > 44 ? 23 : note.body.length > 20 ? 28 : 34;
    g.font = `${size}px "Nanum Pen Script", "Gowun Dodum", "Malgun Gothic", sans-serif`;
    const lines = wrapText(g, note.body, NOTE_CELL.w - 40, Math.floor(196 / (size * 1.12)));
    lines.forEach((line, n) => {
      const at = y + 140 + (n - (lines.length - 1) / 2) * size * 1.12;
      g.fillText(line, x + NOTE_CELL.w / 2, at);
      g.strokeText(line, x + NOTE_CELL.w / 2, at);
    });
    g.font = '19px "Gowun Dodum", "Malgun Gothic", sans-serif';
    g.fillStyle = '#8a6a55';
    g.fillText(note.name || (note.kind ? '나에게' : '지나가던 숯'), x + NOTE_CELL.w / 2, y + NOTE_CELL.h - 28);
  });
  paperTexture.needsUpdate = true;
};
World.stirPapers = s => {
  for (const paper of papers.children) paper.rotation.x = -0.04 + Math.sin(s * 1.3 + paper.userData.phase) * 0.05;
};
