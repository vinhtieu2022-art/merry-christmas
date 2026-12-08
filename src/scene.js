/* ===== Cảnh: vẽ cây thông, đế, quà, sao, châu... lên 1 canvas độ phân giải thấp =====
   Mỗi "pixel" của canvas này sau đó sẽ được đổi thành 1 ký tự ASCII (xem ascii.js).
   Hệ tọa độ "world": rộng W (= số cột), cao H (= số hàng * 2) để hình tròn vẫn tròn
   vì ký tự cao gấp ~2 lần rộng. */

const ORN_STEP = 0.3;   // giây giữa 2 quả châu liên tiếp

const TIMELINE = {
  snowStart: 0.6,   // tuyết bắt đầu rơi
  treeStart: 2.0,   // cây mọc lên
  treeGrow: 2.4,
  discStart: 2.8,   // đế tròn
  starStart: 4.4,   // ngôi sao
  garlandStart: 5.0,// dây ruy băng quấn
  garlandDur: 2.6,
  giftStart: 5.2,   // hộp quà rơi
  ornStart: 6.8,    // châu bắt đầu bật ra (rải đến ~13s)
  lightsStart: 12.5 // đèn nhấp nháy
};

class Scene {
  constructor(W, H) {
    this.W = W; this.H = H;
    this.cx = W / 2;
    this.baseY = H * 0.86;
    this.TH = H * 0.66;      // chiều cao tán lá
    this.maxW = W * 0.38;    // nửa chiều rộng đáy tán lá
    this.build();
  }

  build() {
    const rnd = mulberry32(2026);
    const pal = ['#e03131', '#f08c00', '#1c7ed6', '#e64980', '#ced4da', '#fab005', '#f03e3e', '#4dabf7'];

    // châu trang trí: xếp thành các hàng đều nhau, hàng trên ít - hàng dưới nhiều
    // màu lặp theo quy luật, hiện lần lượt từ trên xuống dưới, trái -> phải
    this.ornaments = [];
    const rows = [
      { s: .22, n: 2 }, { s: .37, n: 3 }, { s: .52, n: 4 },
      { s: .67, n: 5 }, { s: .81, n: 6 }
    ];
    const seq = ['#e03131', '#fab005', '#1c7ed6', '#e64980', '#ced4da'];
    let idx = 0;
    rows.forEach((row, ri) => {
      for (let k = 0; k < row.n; k++) {
        this.ornaments.push({
          s: row.s,
          fx: ((k + .5) / row.n * 2 - 1) * .8,
          r: 3.1 + row.s * 1.1,
          color: seq[(idx + ri) % seq.length],
          t0: TIMELINE.ornStart + idx * ORN_STEP,
          ph: idx * .7
        });
        idx++;
      }
    });

    // đèn nhỏ nhấp nháy
    this.lights = [];
    for (let i = 0; i < 70; i++) {
      const s = 0.08 + rnd() * 0.9;
      this.lights.push({ s, fx: (rnd() * 2 - 1) * 0.9, ph: rnd() * 6.28, sp: 2 + rnd() * 3 });
    }

    // hộp quà: dx so với tâm, w, h, màu hộp, màu nơ, thời điểm rơi, dy (lệch ra phía trước đế)
    this.gifts = [
      { dx: -38, w: 9, h: 13, c: '#7048e8', r: '#fcc419', t0: 5.2, dy: 1 },
      { dx: 37, w: 11, h: 12, c: '#e8590c', r: '#fcc419', t0: 5.5, dy: 0 },
      { dx: -26, w: 11, h: 10, c: '#2f9e44', r: '#ffd43b', t0: 6.0, dy: 5 },
      { dx: 25, w: 10, h: 10, c: '#1971c2', r: '#ffd43b', t0: 6.4, dy: 5 },
      { dx: -9, w: 8, h: 6, c: '#e03131', r: '#ffe066', t0: 7.0, dy: 9 },
      { dx: 10, w: 8, h: 7, c: '#d6336c', r: '#ffe066', t0: 7.3, dy: 9 }
    ].sort((a, b) => a.dy - b.dy);

    // tuyết
    this.snow = [];
    for (let i = 0; i < 230; i++) {
      this.snow.push({
        x: rnd() * this.W, y0: rnd() * this.H,
        d: .25 + rnd() * .75,           // độ sâu: càng lớn càng gần/nhanh/sáng
        ph: rnd() * 6.28, order: rnd()
      });
    }
  }

  /* ---------- vẽ canvas ---------- */
  draw(ctx, t, S = 1) {
    const { W, H } = this;
    ctx.save();
    ctx.setTransform(S, 0, 0, S * .5, 0, 0);     // world -> buffer (ép trục y xuống 1/2)
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);

    this.drawDisc(ctx, t);
    this.drawTree(ctx, t);
    this.drawGifts(ctx, t);
    this.drawStar(ctx, t);
    ctx.restore();
  }

  drawDisc(ctx, t) {
    const p = easeOutCubic(prog(t, TIMELINE.discStart, 1.4));
    if (p <= 0) return;
    const { cx, baseY, W } = this;
    const rx = W * .43 * p, ry = 9 * p;
    // thành đĩa
    ctx.fillStyle = '#6b7684';
    ctx.beginPath(); ctx.ellipse(cx, baseY + 3.5, rx, ry, 0, 0, 7); ctx.fill();
    // mặt đĩa
    const g = ctx.createLinearGradient(cx - rx, 0, cx + rx, 0);
    g.addColorStop(0, '#9aa7b6'); g.addColorStop(.5, '#e2e8f0'); g.addColorStop(1, '#a7b3c2');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(cx, baseY, rx, ry, 0, 0, 7); ctx.fill();
  }

  drawTree(ctx, t) {
    const gp = prog(t, TIMELINE.treeStart, TIMELINE.treeGrow);
    if (gp <= 0) return;
    const { cx, baseY, TH, maxW } = this;
    const sc = lerp(.12, 1, easeOutCubic(gp));

    ctx.save();
    ctx.translate(cx, baseY - 2);
    ctx.scale(sc, sc);
    ctx.globalAlpha = clamp(gp * 4);

    // thân
    ctx.fillStyle = '#5c3a1e';
    ctx.fillRect(-3, -4, 6, 8);

    // 5 tầng lá, vẽ từ dưới lên
    for (let i = 4; i >= 0; i--) {
      const sTop = i * .14, sBot = .36 + i * .16;
      const yt = -TH + sTop * TH, yb = -TH + sBot * TH;
      const w = maxW * sBot * 1.06;
      const sway = Math.sin(t * 1.2 + i * .9) * .45 * (sBot);

      ctx.save();
      ctx.translate(sway, 0);
      ctx.beginPath();
      ctx.moveTo(0, yt);
      ctx.lineTo(w, yb);
      const k = 4;
      for (let j = 0; j < k; j++) {
        const x1 = w - (j + 1) * 2 * w / k;
        const cxm = w - (j + .5) * 2 * w / k;
        ctx.quadraticCurveTo(cxm, yb + 5, x1, yb);
      }
      ctx.closePath();
      const g = ctx.createLinearGradient(-w, 0, w, 0);
      g.addColorStop(0, '#0f4a1d'); g.addColorStop(.35, '#3fbf5c');
      g.addColorStop(.62, '#2a9444'); g.addColorStop(1, '#0c3716');
      ctx.fillStyle = g; ctx.fill();
      const v = ctx.createLinearGradient(0, yt, 0, yb + 5);
      v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(.75, 'rgba(0,0,0,.05)');
      v.addColorStop(1, 'rgba(0,0,0,.55)');
      ctx.fillStyle = v; ctx.fill();
      ctx.restore();
    }

    this.drawGarland(ctx, t);
    this.drawLights(ctx, t);
    this.drawOrnaments(ctx, t);
    ctx.restore();
  }

  drawGarland(ctx, t) {
    const gp = easeInOut(prog(t, TIMELINE.garlandStart, TIMELINE.garlandDur));
    if (gp <= 0) return;
    const { TH, maxW } = this;
    const N = 260, turns = 5.2, last = Math.floor(N * gp);
    ctx.lineCap = 'round';
    for (let k = 1; k <= last; k++) {
      const s0 = (k - 1) / N, s1 = k / N;
      const pt = s => {
        const sy = .06 + s * .9;
        const a = s * turns * Math.PI * 2;
        return [Math.sin(a) * maxW * sy * .93, -TH + sy * TH + Math.cos(a) * 1.2, Math.cos(a)];
      };
      const [x0, y0] = pt(s0), [x1, y1, front] = pt(s1);
      ctx.strokeStyle = front > 0 ? '#ff3b3b' : 'rgba(120,20,20,.55)';
      ctx.lineWidth = front > 0 ? 1.8 : 1.1;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    }
  }

  drawLights(ctx, t) {
    const p = prog(t, TIMELINE.lightsStart, 1.5);
    if (p <= 0) return;
    const { TH, maxW } = this;
    for (const L of this.lights) {
      const a = (.5 + .5 * Math.sin(t * L.sp + L.ph)) * p;
      if (a < .25) continue;
      const y = -TH + L.s * TH, x = L.fx * maxW * L.s * .95;
      ctx.fillStyle = `rgba(255,236,150,${a})`;
      ctx.fillRect(x - .7, y - .7, 1.4, 1.4);
    }
  }

  drawOrnaments(ctx, t) {
    const { TH, maxW } = this;
    this.ornaments.forEach((o, i) => {
      const p = easeOutElastic(prog(t, o.t0, .9));
      if (p <= 0.001) return;
      const swing = Math.sin(t * 1.8 + o.ph) * .35;
      const x = o.fx * maxW * o.s * .92 + swing;
      const y = -TH + o.s * TH + 1.5 * Math.sin(t * 1.8 + o.ph) * .15;
      const r = o.r * p;
      // nắp vàng
      ctx.fillStyle = '#ffd43b';
      ctx.fillRect(x - .9 * p, y - r - 1.1 * p, 1.8 * p, 1.3 * p);
      // quả cầu
      const g = ctx.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r);
      g.addColorStop(0, '#ffffff'); g.addColorStop(.22, o.color); g.addColorStop(.8, o.color); g.addColorStop(1, shade(o.color, .6));
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    });
  }

  drawGifts(ctx, t) {
    const { cx, baseY } = this;
    for (const g of this.gifts) {
      const p = prog(t, g.t0, 1.1);
      if (p <= 0) continue;
      const drop = (1 - easeOutBounce(p)) * 70;       // rơi từ trên xuống + nảy
      const x = cx + g.dx, y = baseY + g.dy - drop;
      const { w, h } = g;
      ctx.globalAlpha = clamp(p * 5);
      // mặt bên (tối) + mặt trên (sáng) + mặt trước
      ctx.fillStyle = shade(g.c, .55);
      ctx.fillRect(x + w / 2, y - h + 2, 3, h);
      ctx.fillStyle = shade(g.c, 1.35);
      ctx.beginPath();
      ctx.moveTo(x - w / 2, y - h); ctx.lineTo(x - w / 2 + 3, y - h - 3);
      ctx.lineTo(x + w / 2 + 3, y - h - 3); ctx.lineTo(x + w / 2, y - h); ctx.fill();
      ctx.fillStyle = g.c;
      ctx.fillRect(x - w / 2, y - h, w, h);
      // ruy băng chữ thập
      ctx.fillStyle = g.r;
      ctx.fillRect(x - w * .1, y - h, w * .2, h);
      ctx.fillRect(x - w / 2, y - h * .55, w, h * .2);
      // nơ
      ctx.beginPath(); ctx.arc(x - 1.8, y - h - 1.6, 1.8, 0, 7); ctx.arc(x + 1.8, y - h - 1.6, 1.8, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  drawStar(ctx, t) {
    const p = easeOutBack(prog(t, TIMELINE.starStart, .9));
    if (p <= 0) return;
    const { cx, baseY, TH } = this;
    const y = baseY - TH - 2, R = 5.5 * p, r = 2.3 * p;
    const pulse = .7 + .3 * Math.sin(t * 3);
    // quầng sáng
    const glow = ctx.createRadialGradient(cx, y, R * .6, cx, y, R * 1.7);
    glow.addColorStop(0, `rgba(255,214,80,${.16 * pulse})`); glow.addColorStop(1, 'rgba(255,214,80,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(cx, y, R * 1.7, 0, 7); ctx.fill();
    // ngôi sao 5 cánh
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5 + Math.sin(t * .8) * .08;
      const rr = i % 2 ? r : R;
      ctx.lineTo(cx + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
    const g = ctx.createRadialGradient(cx, y, 0, cx, y, R);
    g.addColorStop(0, '#fff3b0'); g.addColorStop(1, '#f59f00');
    ctx.fillStyle = g; ctx.fill();
  }
}

/** nhân sáng/tối một màu hex */
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const c = v => Math.round(clamp(v * k, 0, 255));
  return `rgb(${c(n >> 16 & 255)},${c(n >> 8 & 255)},${c(n & 255)})`;
}
