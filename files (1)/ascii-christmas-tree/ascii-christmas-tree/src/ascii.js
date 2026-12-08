/* ===== Bộ chuyển ảnh -> ký tự ASCII màu ===== */

const RAMP = ' .,:;ilt1fxXO8#@';   // tối -> sáng (mật độ mực tăng dần)

class AsciiRenderer {
  constructor(canvas, cols, rows) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.cols = cols; this.rows = rows;

    // canvas ẩn: cảnh được vẽ ở độ phân giải cols x rows (1 pixel = 1 ký tự)
    this.buf = document.createElement('canvas');
    this.buf.width = cols; this.buf.height = rows;
    this.bctx = this.buf.getContext('2d', { willReadFrequently: true });

    this.resize();
  }

  resize() {
    const dpr = window.devicePixelRatio || 1;
    const w = window.innerWidth, h = window.innerHeight;
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    // ký tự monospace: rộng ≈ 0.6em, mỗi hàng cao 1.2em  => tỉ lệ 1:2
    const fs = Math.min(w / (this.cols * .6), h / (this.rows * 1.2));
    this.fs = fs;
    this.cw = fs * .6; this.ch = fs * 1.2;
    this.ox = (w - this.cw * this.cols) / 2;
    this.oy = (h - this.ch * this.rows) / 2;
    this.dpr = dpr;
  }

  /** vẽ 1 khung hình: scene -> buffer -> ký tự */
  render(scene, t) {
    const { bctx, ctx, cols, rows, cw, ch, fs, ox, oy, dpr } = this;
    scene.draw(bctx, t, cols / scene.W);
    const data = bctx.getImageData(0, 0, cols, rows).data;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.font = `bold ${fs.toFixed(2)}px "Courier New", Consolas, Menlo, monospace`;
    ctx.textBaseline = 'top';

    const tick = Math.floor(t * 7);           // nhiễu nhấp nháy nhẹ theo thời gian
    const last = RAMP.length - 1;

    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = (y * cols + x) * 4;
        const r = data[i], g = data[i + 1], b = data[i + 2];
        const m = Math.max(r, g, b);
        if (m < 14) continue;                 // nền đen -> bỏ qua
        const lum = m / 255;

        // nhiễu tĩnh (tạo vân lá) + nhiễu động (lung linh)
        const n = hash3(x, y) * .65 + hash3(x, y, tick) * .35;
        const idx = clamp(Math.round((lum * 1.15 + .12 + (n - .5) * .38) * last), 1, last);

        // giữ nguyên sắc, tăng độ rực
        const k = (.7 + .6 * lum) * 255 / m;
        ctx.fillStyle = `rgb(${Math.min(255, r * k) | 0},${Math.min(255, g * k) | 0},${Math.min(255, b * k) | 0})`;
        ctx.fillText(RAMP[idx], ox + x * cw, oy + y * ch);
      }
    }

    this.drawSnow(scene, t);
  }

  /** tuyết vẽ trực tiếp bằng ký tự '.', '+', '*' (không qua buffer) */
  drawSnow(scene, t) {
    const { ctx, cols, rows, cw, ch, ox, oy } = this;
    const S = cols / scene.W;
    const sp = prog(t, TIMELINE.snowStart, 4);
    const count = Math.floor(scene.snow.length * easeInQuad(sp));
    if (!count) return;
    for (const f of scene.snow) {
      if (f.order * scene.snow.length > count) continue;
      const fall = (t - TIMELINE.snowStart) * (1.6 + f.d * 4.2) * S;   // hàng/giây
      const y = (f.y0 / 2 * S + fall) % (rows + 2) - 1;
      const x = (f.x * S + Math.sin(t * .9 + f.ph) * 1.6 * S + t * .15 * f.d * S) % cols;
      const cx = Math.floor((x + cols) % cols), cy = Math.floor(y);
      if (cy < 0 || cy >= rows) continue;
      const ch2 = f.d > .78 ? '*' : f.d > .5 ? '+' : '.';
      const a = (.35 + f.d * .65).toFixed(2);
      ctx.fillStyle = `rgba(235,244,255,${a})`;
      ctx.fillText(ch2, ox + cx * cw, oy + cy * ch);
    }
  }
}
