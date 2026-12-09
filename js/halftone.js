/* ===== DOT : 글자·면을 라임색 점(하프톤)으로 그림 ===== */
const body = document.body;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(pointer: fine)').matches;
const MAIN = getComputedStyle(document.documentElement).getPropertyValue('--main').trim() || '#A8D900';
const FONT = '"Inter Tight", "Pretendard Variable", Pretendard, sans-serif';
const HERO = '900 100px "Pretendard Variable", Pretendard, sans-serif'; /* 첫 화면 글자 */
const TIGHT = { YO: 2.6, OJ: 1.4 }; /* 모양 때문에 벌어져 보이는 글자 사이는 점 몇 칸만큼 더 당김 */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = t => 1 - Math.pow(1 - t, 3);

/* ----- 하프톤 한 장 -----
   data-text : 글자를 점으로 / data-field : 점 면(fade·wave)
   data-cols : 가로 점 개수 / data-maxh : 글자 높이 한도(vh) */
class Halftone {
  constructor(el) {
    this.el = el;
    this.mode = el.dataset.text ? 'text' : 'field';
    this.c = document.createElement('canvas');
    el.appendChild(this.c);
    this.ctx = this.c.getContext('2d');
    this.cells = [];
    this.t = reduce ? 1 : 0;
    this.started = reduce;
    this.raf = 0;
    this.px = -1e4; this.py = -1e4; this.f = 0; this.ft = 0; this.time = 0; this.amp = 0; this.rips = [];
    if ((this.mode === 'text' || 'react' in el.dataset) && fine && !reduce) {
      const area = el.closest('.hero') || el;
      area.addEventListener('pointermove', e => {
        const r = this.c.getBoundingClientRect();
        this.px = e.clientX - r.left; this.py = e.clientY - r.top; this.ft = 1; this.loop();
      });
      area.addEventListener('pointerleave', () => { this.ft = 0; this.loop(); });
    }
  }

  wide() { return matchMedia('(min-width: 861px)').matches; }
  /* data-squash : 가로로 넓힌 비율(가로 배율 ÷ 세로 배율)을 고정 → 어떤 화면에서도 같은 모양으로 크기만 바뀜 */
  stretch() { return 'stretch' in this.el.dataset && ('squash' in this.el.dataset || this.wide()); }

  /* data-avoid : 이 글자들의 줄마다 자리를 재서 점이 피해 가게 함 */
  avoid() {
    if (!this.el.dataset.avoid || !this.wide()) return [];
    const o = this.el.getBoundingClientRect(), out = [];
    document.querySelectorAll(this.el.dataset.avoid).forEach(p => {
      const ty = new DOMMatrix(getComputedStyle(p).transform).m42; /* 등장 움직임만큼 빼기 */
      const r = document.createRange();
      r.selectNodeContents(p);
      for (const b of r.getClientRects()) {
        if (!b.width) continue;
        const cut = b.height * .12; /* 글자 위아래 빈 부분 */
        out.push({ l: b.left - o.left, r: b.right - o.left, t: b.top - o.top - ty + cut, b: b.bottom - o.top - ty - cut });
      }
    });
    return out;
  }

  async build() {
    const W = Math.round(this.el.clientWidth);
    if (!W) return;
    const base = (this.wide() && +this.el.dataset.colsWide) || +this.el.dataset.cols || 64;
    const dense = 'dense' in this.el.dataset; /* 작은 글자는 좁은 화면에서도 점 개수 유지 */
    const cols = !dense && W < 700 ? Math.max(18, Math.round(base * .55)) : base;
    const cell = Math.max(dense ? 2.6 : 4, W / cols);
    const o = document.createElement('canvas');
    const ox = o.getContext('2d', { willReadFrequently: true });
    let H, data = null;

    if (this.mode === 'text') {
      const text = this.el.dataset.text;
      const hero = 'stretch' in this.el.dataset;
      const face = hero ? HERO : `900 100px ${FONT}`;
      ox.font = face;
      const m = ox.measureText(text);
      const w100 = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
      const asc = m.actualBoundingBoxAscent, dsc = m.actualBoundingBoxDescent;
      const pad = cell * 1.1;
      let fs = (W - pad * 2) / w100 * 100;
      const maxh = +this.el.dataset.maxh;
      if (maxh) fs = Math.min(fs, innerHeight * maxh / 100 / ((asc + dsc) / 100));
      H = Math.ceil((asc + dsc) * fs / 100 + pad * 2);
      /* data-stretch : 넓은 화면에서는 CSS가 정한 높이에 맞추고, 글자를 가로로 넓혀 폭을 채움 (글자 사이는 점 반 칸 이하, 좌우 끝까지) */
      const stretch = this.stretch();
      const parts = (stretch ? [...text] : [text]).map((ch, i) => { const b = ox.measureText(ch); return { k: stretch ? (TIGHT[ch + text[i + 1]] || 0) * cell : 0, ch, l: b.actualBoundingBoxLeft, r: b.actualBoundingBoxRight }; });
      let sx = fs / 100, sy = fs / 100, gap = 0;
      if (stretch) {
        gap = cell * .35;
        sx = (W - cell * .8 - gap * (parts.length - 1) + parts.reduce((s, p) => s + p.k, 0)) / parts.reduce((s, p) => s + p.l + p.r, 0);
        const squash = +this.el.dataset.squash;
        if (squash) { sy = sx / squash; H = Math.round((asc + dsc) * sy + pad * 2); }
        else { H = Math.round(this.el.clientHeight); sy = (H - pad * 2) / (asc + dsc); }
      }
      o.width = W; o.height = H;
      const g = document.createElement('canvas');
      g.width = W; g.height = H;
      const gx = g.getContext('2d');
      gx.font = face;
      let x = stretch ? cell * .4 : (W - w100 * sx) / 2;
      parts.forEach(p => {
        gx.setTransform(sx, 0, 0, sy, x + p.l * sx, pad + asc * sy);
        gx.fillText(p.ch, 0, 0);
        x += (p.l + p.r) * sx + gap - p.k;
      });
      ox.filter = `blur(${cell * .55}px)`;
      ox.drawImage(g, 0, 0);
      data = ox.getImageData(0, 0, W, H).data;
    } else {
      H = Math.round(this.el.clientHeight);
    }

    const cells = [];
    const boxes = this.avoid();
    const kind = this.el.dataset.field;
    /* 네모난 점 면은 점이 잘리지 않는 줄까지만, 위아래 가운데로 */
    const rows = kind === 'fade' ? Math.floor(H / cell) : Infinity;
    const y0 = kind === 'fade' ? (H - rows * cell) / 2 : 0;
    for (let y = y0 + cell / 2; y < Math.min(H, y0 + rows * cell); y += cell) {
      for (let x = cell / 2; x < W; x += cell) {
        const i = (Math.round(y) * W + Math.round(x)) * 4;
        let v;
        if (this.mode === 'text') v = data[i + 3] / 255;
        else if (kind === 'fade') {
          v = clamp(1.25 - Math.pow(x / W, 1.1) * 1.05 - (y / H) * .35);
        } else v = 0; /* wave : 매 프레임 계산 */
        for (const b of boxes) { /* 글자에 가까울수록 점이 작아지다 사라짐 */
          const far = Math.hypot(Math.max(b.l - x, x - b.r, 0), Math.max(b.t - y, y - b.b, 0));
          v = Math.min(v, clamp((far - cell * .75) / (cell * 1.5)));
        }
        const d = (x / W) * .7;
        cells.push({ x, y, v, d: d + Math.random() * .22 });
      }
    }
    const top = this.el.closest('.hero');
    this.oy = top ? this.el.getBoundingClientRect().top - top.getBoundingClientRect().top : 0;
    this.cells = cells; this.cell = cell; this.W = W; this.H = H;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    this.dpr = dpr;
    this.c.width = Math.round(W * dpr); this.c.height = Math.round(H * dpr);
    if (this.mode === 'text') this.c.style.height = H + 'px';
    this.draw();
  }

  draw() {
    const { ctx, cells, cell, W, H } = this;
    if (!cells.length) return;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = MAIN;
    ctx.beginPath();
    const maxr = cell * .495, R = cell * 6, wave = this.el.dataset.field === 'wave';
    const flow = 'flow' in this.el.dataset && this.amp, oy = this.oy, L = innerWidth / 11; /* 첫 화면 세 장이 한 물결로 이어짐 */
    const rips = this.rips.map(q => ({ x: q.x, y: q.y, r: q.age * 1000, s: 1 - q.age / 1.5 })), B = Math.max(40, cell * 6);
    for (const c of cells) {
      let v = c.v;
      if (wave) {
        const ph = c.x / W * Math.PI * 3 + this.time * .7;
        const top = H * (.45 + Math.sin(ph) * .25);
        v = clamp((c.y - top) / (H * .55) * 1.4);
      }
      if (this.t < 1) v *= ease(clamp((this.t * 1.9 - c.d) / .6));
      if (flow && v > .03) {
        const s = .5 + .5 * Math.sin((c.x + (c.y + oy) * .7) / L - this.time * 1.5);
        v *= 1 - .42 * s * s * flow;
      }
      if (this.f > .002) {
        const dx = c.x - this.px, dy = c.y - this.py, d2 = dx * dx + dy * dy;
        if (d2 < R * R) {
          let k = 1 - Math.sqrt(d2) / R; k *= k * this.f;
          v = Math.max(v * (1 - .7 * k), .34 * k);
        }
      }
      for (const q of rips) {
        const k = (1 - Math.abs(Math.hypot(c.x - q.x, c.y - q.y) - q.r) / B) * q.s;
        if (k > 0) v = Math.max(v * (1 - .8 * k), .42 * k);
      }
      const r = maxr * Math.min(1, v);
      if (r < .45) continue;
      ctx.moveTo(c.x + r, c.y);
      ctx.arc(c.x, c.y, r, 0, 6.2832);
    }
    ctx.fill();
  }

  start() {
    if (this.started) return;
    this.started = true;
    this.t0 = performance.now();
    this.loop();
  }

  loop() {
    if (this.raf) return;
    const step = now => {
      this.raf = 0;
      if (this.started && this.t < 1) this.t = Math.min(1, (now - this.t0) / 1500);
      this.f += (this.ft - this.f) * .14;
      if (this.live) this.time = now / 1000;
      if (this.live && this.t === 1) this.amp = Math.min(1, this.amp + .012);
      this.rips = this.rips.filter(q => (q.age = (now - q.t0) / 1000) < 1.5);
      this.draw();
      if ((this.started && this.t < 1) || Math.abs(this.ft - this.f) > .003 || this.live || this.rips.length) this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }
}

/* ----- 모든 하프톤 준비 : 글꼴이 들어온 뒤 그림 ----- */
const hts = [...document.querySelectorAll('.ht')].map(el => new Halftone(el));
const htOf = new Map(hts.map(h => [h.el, h]));
const fontsReady = Promise.race([
  Promise.all([hts.some(h => 'stretch' in h.el.dataset) && document.fonts.load(HERO, 'YOJGPORTFLI'), document.fonts.load(`900 100px "Inter Tight"`), document.fonts.load(`900 100px "Pretendard Variable"`, hts.map(h => h.el.dataset.text || '').join('')), document.fonts.ready]).catch(() => {}),
  new Promise(r => setTimeout(r, 1500))
]);

fontsReady.then(async () => {
  await Promise.all(hts.map(h => h.build()));
  /* 점 글자 높이가 정해진 뒤, #주소로 들어온 경우 그 섹션에 다시 맞춤 */
  const target = location.hash && document.getElementById(location.hash.slice(1));
  if (target) target.scrollIntoView({ behavior: 'instant' });
  const io = new IntersectionObserver(es => es.forEach(e => {
    const h = htOf.get(e.target);
    if (!h) return;
    if (e.isIntersecting) h.start();
    /* 물결 면은 보일 때만 움직임 */
    if ((h.el.dataset.field === 'wave' || 'flow' in h.el.dataset) && !reduce) {
      h.live = e.isIntersecting;
      if (h.live) h.loop();
    }
  }), { threshold: .2 });
  hts.forEach(h => io.observe(h.el));
  /* 폭이 바뀌면 다시 계산 */
  let lastW = innerWidth, tid;
  addEventListener('resize', () => {
    clearTimeout(tid);
    tid = setTimeout(() => {
      if (innerWidth === lastW && innerHeight) { hts.forEach(h => { if (h.mode !== 'text' || h.stretch()) h.build(); }); return; }
      lastW = innerWidth;
      hts.forEach(h => h.build());
    }, 150);
  });
});

/* ----- 누른 자리에서 점이 동그랗게 퍼짐 (첫 화면은 세 장이 이어져 퍼짐) ----- */
if (!reduce) document.addEventListener('click', e => {
  if (e.target.closest('a, button, input, textarea, label')) return;
  const el = e.target.closest('.ht'), hero = e.target.closest('.hero');
  if (!el && !hero) return;
  hts.forEach(h => {
    if (hero ? !hero.contains(h.el) : h.el !== el) return;
    const r = h.c.getBoundingClientRect();
    h.rips.push({ x: e.clientX - r.left, y: e.clientY - r.top, t0: performance.now(), age: 0 });
    h.loop();
  });
});