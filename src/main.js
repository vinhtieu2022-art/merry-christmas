/* ===== Vòng lặp chính ===== */
(function () {
  // Số ô ký tự: càng lớn -> ký tự càng nhỏ, hình càng nét (giữ tỉ lệ 7:4)
  // 112x64 = to | 168x96 = vừa | 196x112 = nhỏ (mặc định) | 252x144 = rất nhỏ (nặng máy hơn)
  const COLS = 196, ROWS = 112;
  const canvas = document.getElementById('screen');
  const hint = document.getElementById('hint');

  const scene = new Scene(112, 128);   // không gian thiết kế cố định, tự scale theo COLS
  const view = new AsciiRenderer(canvas, COLS, ROWS);

  // ?t=12 -> bắt đầu ở giây thứ 12 (tiện để xem lại từng đoạn)
  const params = new URLSearchParams(location.search);
  let offset = parseFloat(params.get('t')) || 0;
  let startedAt = performance.now();
  let paused = false, pausedT = 0;

  const now = () => paused ? pausedT : offset + (performance.now() - startedAt) / 1000;

  let lastDraw = 0;
  function frame(ts) {
    requestAnimationFrame(frame);
    if (ts - lastDraw < 32) return;          // ~30fps cho nhẹ máy khi có nhiều ký tự
    lastDraw = ts;
    const t = now();
    view.render(scene, t);
    hint.classList.toggle('show', t > 14);
  }

  function restart() { offset = 0; startedAt = performance.now(); paused = false; }
  function togglePause() {
    if (paused) { offset = pausedT; startedAt = performance.now(); paused = false; }
    else { pausedT = now(); paused = true; }
  }

  window.addEventListener('resize', () => view.resize());
  window.addEventListener('click', restart);
  window.addEventListener('keydown', e => {
    if (e.key === 'r' || e.key === 'R') restart();
    if (e.code === 'Space') { e.preventDefault(); togglePause(); }
  });

  requestAnimationFrame(frame);
})();
