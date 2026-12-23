/**
 * Mesin gerak panggung: menata ruangan ke ukuran layar, menerbangkan kartu,
 * dan menganimasikan kartu yang dipilih ke depan pengguna.
 * Sengaja di luar React supaya gerakan per frame tidak memicu render ulang.
 */
import type { Motion } from "./taro";

interface Flyer { el: HTMLElement; angle: number; hold: number; hover: boolean; phase: number; lane: number; x: number; y: number; rot: number; scale: number }
interface Particle { x: number; y: number; kind: number; size: number; life: number; max: number; vx: number; vy: number }
interface Spin { anim: Animation; el: HTMLElement; angle: (ms: number) => number }
interface Spot { x: number; y: number; w: number; h: number }

const TAU = Math.PI * 2;
const CENTER_X = 1425;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const rand = Math.random;
const byId = (id: string) => document.getElementById(id) as HTMLElement;

export class Stage {
  private flyers: Flyer[];
  private layers: HTMLElement[];
  private ctx: CanvasRenderingContext2D;
  private canvas: HTMLCanvasElement;
  private sprites: HTMLCanvasElement[];
  private dust = Array.from({ length: 64 }, () => ({ x: rand(), y: rand(), s: 3 + rand() * 8, a: rand() * 6, k: rand() < 0.62 ? 0 : 1 }));
  private particles: Particle[] = [];
  private s = 1; private x = 0; private y = 0; private w = 0; private h = 0;
  private phone = false;
  private mx = 0; private my = 0; private tx = 0; private ty = 0;
  private clock = 0; private speed = 1; private last = 0; private raf = 0;
  /** Elemen yang sedang meninggalkan jejak kilau. */
  private trail: HTMLElement | null = null;
  private reading = false;
  private spins = new Set<Spin>();
  private spread = 0; private open = false; private picking = false;
  /** Barisan kartu di HP: posisi gesernya (px layar), kecepatannya, dan jari yang sedang menahannya. */
  private row = { at: 0, v: 0, y: 0, h: 0, pitch: 0 };
  private drag: { id: number; x: number; from: number; moved: boolean } | null = null;
  private panel: HTMLElement | null = null;
  private watch: ResizeObserver;
  private stop = new AbortController();
  private motion = matchMedia("(prefers-reduced-motion: reduce)");

  constructor(private root: HTMLElement) {
    const cards = [...root.querySelectorAll<HTMLElement>(".fc")];
    this.flyers = cards.map((el, i) => ({ el, angle: (i / cards.length) * TAU, hold: 0, hover: false, phase: rand() * 6, lane: i % 2 ? 1 : 0.8, x: 0, y: 0, rot: 0, scale: 1 }));
    this.layers = [...root.querySelectorAll<HTMLElement>("[data-p]")];
    this.canvas = byId("dust") as HTMLCanvasElement;
    this.ctx = this.canvas.getContext("2d")!;
    this.sprites = ["255,214,120", "186,160,255", "120,255,190", "255,250,225"].map(makeSprite);
    this.watch = new ResizeObserver(() => this.fit());
    const signal = this.stop.signal;
    for (const f of this.flyers) {
      f.el.addEventListener("pointerenter", () => (f.hover = true), { signal });
      f.el.addEventListener("pointerleave", () => (f.hover = false), { signal });
      f.el.addEventListener("focus", () => {
        f.hover = f.el.matches(":focus-visible");
        if (f.hover && this.phone) { this.row.at = -this.flyers.indexOf(f) * this.row.pitch; this.place(0, 0); }
      }, { signal });
      f.el.addEventListener("blur", () => (f.hover = false), { signal });
    }
    addEventListener("resize", () => this.fit(), { signal });
    this.swipe(signal);
    addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      this.tx = e.clientX / innerWidth - 0.5;
      this.ty = e.clientY / innerHeight - 0.5;
    }, { signal });
    document.fonts?.ready.then(() => !signal.aborted && this.fit());
    this.fit();
    this.place(0, 0);
    this.raf = requestAnimationFrame(this.tick);
  }

  destroy() { this.stop.abort(); this.watch.disconnect(); cancelAnimationFrame(this.raf); }

  get still() { return this.motion.matches; }

  /** Panel bawah menentukan berapa ruang yang tersisa untuk Taro. */
  setPanel(el: HTMLElement | null) {
    this.watch.disconnect();
    this.panel = el;
    if (el) this.watch.observe(el);
    this.fit();
  }

  setReading(on: boolean) { this.reading = on; }

  /** Kartu terbang menyebar dari tengah saat permainan dibuka, dan berkumpul lagi saat ditutup. */
  setSpread(open: boolean, picking: boolean) {
    this.open = open;
    this.picking = picking;
    if (this.still) { this.spread = this.spreadTo; this.place(0, 0); }
  }

  /** Di HP kartunya hanya muncul saat dibutuhkan, karena letaknya di atas meja, di depan Taro. */
  private get spreadTo() { return (this.phone ? this.picking : this.open) ? 1 : 0; }

  /** Barisan kartu di HP bisa digeser dengan jari. Geseran tidak dihitung sebagai memilih kartu. */
  private swipe(signal: AbortSignal) {
    const layer = byId("fly");
    layer.addEventListener("pointerdown", (e) => {
      if (this.phone) this.drag = { id: e.pointerId, x: e.clientX, from: this.row.at, moved: false };
    }, { signal });
    addEventListener("pointermove", (e) => {
      const d = this.drag;
      if (!d || e.pointerId !== d.id) return;
      const dx = e.clientX - d.x;
      if (!d.moved && Math.abs(dx) < 9) return;
      d.moved = true;
      const next = d.from + dx;
      this.row.v = Math.max(-420, Math.min(420, this.row.v * 0.6 + (next - this.row.at) * 24));
      this.row.at = next;
      if (this.still) this.place(0, 0);
    }, { signal });
    let slid = false;
    const drop = (e: PointerEvent) => {
      if (e.pointerId !== this.drag?.id) return;
      slid = this.drag.moved;
      this.drag = null;
      setTimeout(() => (slid = false), 60);
    };
    addEventListener("pointerup", drop, { signal });
    addEventListener("pointercancel", drop, { signal });
    layer.addEventListener("click", (e) => { if (slid) { e.stopPropagation(); e.preventDefault(); } }, { signal, capture: true });
  }

  fit() {
    const W = (this.w = innerWidth), H = (this.h = innerHeight);
    const phone = (this.phone = W <= 860);
    const ph = (this.panel?.offsetHeight ?? 170) + 22;
    const s = (this.s = phone ? Math.max((H - ph - 46) / 960, W / 880) : Math.max(W / 2128, H / 1130, (H - ph - 10) / 960));
    this.x = W / 2 - CENTER_X * s;
    // Di layar pendek wajah Taro didahulukan, mejanya boleh tertutup panel.
    this.y = phone ? Math.min(0, Math.max(H - ph - 1106 * s, Math.min(60 - 330 * s, H - ph - 800 * s))) : Math.max(-120 * s, H - 1232 * s);
    if (phone) {
      // Sisakan jalur untuk barisan kartu di antara dagu Taro dan panel.
      const row = this.row, cardH = (row.h = Math.min(132, Math.max(98, H * 0.15)));
      if (this.picking) this.y = Math.min(this.y, H - ph - 14 - cardH - 764 * s);
      row.y = Math.min(H - ph - 4 - cardH / 2, Math.max(this.y + 770 * s + cardH / 2, this.y + 955 * s));
      row.pitch = Math.max((cardH * 200) / 324 + 16, (W + cardH * 1.4) / this.flyers.length);
    }
    byId("stage").style.transform = `translate(${this.x}px,${this.y}px) scale(${s})`;
    this.root.style.setProperty("--say-x", `${this.x + 1640 * s}px`);
    this.root.style.setProperty("--say-y", `${this.y + 390 * s}px`);
    const flip = byId("flip");
    // Di desktop kartu mengecil kalau panelnya tinggi, supaya tidak menutupi jawaban di panel.
    flip.style.width = "";
    const room = H - ph - 72;
    if (!phone && flip.offsetHeight > room) flip.style.width = `${(room * 200) / 324}px`;
    const top = phone ? H - ph - 36 : Math.max(76, (H - ph + 6 - flip.offsetHeight) / 2 + 34);
    flip.style.top = `${top}px`;
    const r = Math.min(devicePixelRatio || 1, 1.5);
    if (this.canvas.width !== Math.round(W * r) || this.canvas.height !== Math.round(H * r)) {
      this.canvas.width = Math.round(W * r);
      this.canvas.height = Math.round(H * r);
    }
    this.ctx.setTransform(r, 0, 0, r, 0, 0);
  }

  private place(dt: number, t: number) {
    this.clock += dt * 0.17 * this.speed;
    this.spread += (this.spreadTo - this.spread) * Math.min(1, dt * 4);
    const n = this.flyers.length, { phone, spread } = this;
    const layer = byId("fly");
    layer.style.opacity = String(clamp((spread - 0.06) * 3));
    layer.style.visibility = spread < 0.06 ? "hidden" : "";
    if (phone) return this.walk(dt, t);
    this.flyers.forEach((c, i) => {
      const goal = this.clock + (i / n) * TAU;
      c.hold += ((c.hover ? 1 : 0) - c.hold) * Math.min(1, dt * 9);
      c.angle += Math.min(Math.max(goal - c.angle, 0) * 2.2, 0.5) * dt * (1 - c.hold);
      const rx = Math.min(800, this.w / 2 / this.s - 110) * (0.86 + 0.14 * c.lane) * spread;
      const ry = 270 * c.lane * spread, z = Math.sin(c.angle), free = 1 - c.hold;
      c.x = CENTER_X + Math.cos(c.angle) * rx;
      c.y = 450 + z * ry + Math.sin(t / 900 + c.phase) * 20 * free;
      c.scale = (0.86 + 0.2 * z) * (1 + 0.22 * c.hold) * (0.3 + 0.7 * spread);
      c.rot = (Math.sin(t / 1500 + c.phase) * 16 + Math.cos(c.angle) * 8) * free;
      c.el.style.transform = `translate(${c.x}px,${c.y}px) perspective(800px) rotate(${c.rot}deg) rotateY(${Math.sin(t / 1150 + c.phase * 2) * 48 * free}deg) rotateX(${Math.cos(t / 1400 + c.phase) * 20 * free}deg) scale(${c.scale})`;
      c.el.style.zIndex = c.hold > 0.3 ? "99" : String(Math.round(50 + z * 40));
    });
  }

  /** Di HP kartunya berbaris dan berjalan mendatar di atas meja, berhenti selama ada yang ditekan. */
  private walk(dt: number, t: number) {
    const { row, spread, s, flyers } = this, long = row.pitch * flyers.length;
    if (!this.drag) {
      row.v += ((flyers.some((c) => c.hover) ? 0 : -26) - row.v) * Math.min(1, dt * 5);
      row.at += row.v * dt;
    } else if (!this.drag.moved) row.v = 0;
    flyers.forEach((c, i) => {
      c.hold += ((c.hover ? 1 : 0) - c.hold) * Math.min(1, dt * 9);
      const off = ((((row.at + i * row.pitch + long / 2) % long) + long) % long) - long / 2;
      c.x = (this.w / 2 + off - this.x) / s;
      c.y = (row.y + (1 - spread) * 40 + Math.sin(t / 700 + c.phase) * 3 * (1 - c.hold) - this.y) / s;
      c.scale = (row.h / c.el.offsetHeight / s) * (1 + 0.08 * c.hold);
      c.rot = Math.sin(t / 1100 + c.phase) * 2.5 * (1 - c.hold);
      c.el.style.transform = `translate(${c.x}px,${c.y}px) rotate(${c.rot}deg) scale(${c.scale})`;
      c.el.style.zIndex = c.hold > 0.3 ? "2" : "1";
    });
  }

  /** Kartu yang paling dekat ke pengguna dan belum diambil. */
  nearest(used: readonly number[]): number {
    let best = -1, top = -9;
    this.flyers.forEach((c, i) => {
      const v = (this.phone ? -Math.abs(c.x - CENTER_X) * this.s / 200 : c.scale) + rand() * 0.12;
      if (!used.includes(i) && v > top) { top = v; best = i; }
    });
    return best;
  }

  private spot(): Spot {
    const e = byId("flip");
    return { x: e.offsetLeft + e.offsetWidth / 2, y: e.offsetTop + e.offsetHeight / 2, w: e.offsetWidth, h: e.offsetHeight };
  }

  /** Posisi layar sebuah kartu terbang; dicatat sebelum panel berganti. */
  where(i: number) {
    const c = this.flyers[i];
    c.hover = false;
    return { x: this.x + c.x * this.s, y: this.y + c.y * this.s, w: c.el.offsetWidth * c.scale * this.s, rot: c.rot };
  }

  /**
   * Putaran kartu dihitung sendiri: hanya satu sisi yang terlihat pada satu waktu, dan setelah
   * selesai kartunya kembali jadi gambar datar biasa. Dulu kedua sisi ditumpuk dalam ruang 3D dengan
   * backface-visibility, dan browser kadang tidak menggambar sisi depannya.
   */
  private turn(s: Spin) {
    const deg = s.angle(Number(s.anim.currentTime ?? 0));
    s.el.style.transform = `perspective(1300px) rotateY(${deg}deg)`;
    s.el.classList.toggle("turned", Math.cos((deg * Math.PI) / 180) < 0);
  }

  private startSpin(anim: Animation, el: HTMLElement, angle: Spin["angle"]) {
    for (const old of this.spins) if (old.el === el) this.spins.delete(old);
    const spin = { anim, el, angle };
    this.spins.add(spin);
    this.turn(spin);
    return () => {
      if (!this.spins.delete(spin)) return;
      el.style.transform = "";
      el.classList.remove("turned");
    };
  }

  /** Selesai saat animasinya selesai, atau paling lambat sesaat setelah durasinya. */
  private async settle(anim: Animation, ms: number) {
    await Promise.race([anim.finished.catch(() => {}), new Promise((r) => setTimeout(r, ms + 500))]);
  }

  async fly(from: ReturnType<Stage["where"]>) {
    if (this.still) return;
    const f = this.spot(), { w: W, h: H } = this;
    const m = Math.min((0.64 * H) / f.h, (0.74 * W) / f.w);
    const cx = W / 2 - f.x, cy = H * 0.46 - f.y, ax = from.x - f.x, ay = from.y - f.y, s0 = from.w / f.w;
    this.trail = byId("flip");
    const a = byId("flip").animate([
      { transform: `translate(${ax}px,${ay}px) rotate(${from.rot}deg) scale(${s0})`, easing: "cubic-bezier(.4,0,.7,.6)" },
      { transform: `translate(${ax * 0.55 + cx * 0.45}px,${Math.min(ay, cy) - H * 0.07}px) rotate(${ax > cx ? -12 : 12}deg) scale(${(s0 + m) * 0.42})`, offset: 0.2, easing: "cubic-bezier(.2,.5,.3,1)" },
      { transform: `translate(${cx}px,${cy}px) scale(${m * 1.07})`, offset: 0.44, easing: "ease-in-out" },
      { transform: `translate(${cx}px,${cy}px) scale(${m})`, offset: 0.54 },
      { transform: `translate(${cx}px,${cy}px) scale(${m})`, offset: 0.78, easing: "cubic-bezier(.5,0,.2,1)" },
      { transform: "none" },
    ], 2700);
    // Satu setengah putaran: berangkat dari punggung kartu, mendarat di sisi depan.
    const stop = this.startSpin(a, byId("flip-in"), (ms) => -540 * (1 - clamp(ms / 1240)) ** 2.4);
    await this.settle(a, 2700);
    a.cancel();
    this.trail = null;
    stop();
  }

  /** Kartu kembali melayang (index) atau pindah ke tempatnya di panel (elemen). */
  async leave(target: number | HTMLElement) {
    if (this.still) return;
    const f = this.spot(), back = typeof target === "number";
    let to: { x: number; y: number; w: number; rot: number };
    if (typeof target === "number") to = this.where(target);
    else {
      const r = target.getBoundingClientRect();
      to = { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, rot: 0 };
    }
    const o: KeyframeAnimationOptions = { duration: 700, easing: "cubic-bezier(.5,0,.3,1)", fill: "forwards" };
    const a = byId("flip").animate([{ transform: "none" }, { transform: `translate(${to.x - f.x}px,${to.y - f.y}px) rotate(${to.rot}deg) scale(${to.w / f.w})` }], o);
    const stop = back ? this.startSpin(a, byId("flip-in"), (ms) => 180 * clamp(ms / 560)) : null;
    await this.settle(a, 700);
    return () => { a.cancel(); stop?.(); };
  }

  /** Layar pembuka: Taro keluar, layar putih mengecil jadi kartu, berputar, lalu melesat ke atas. */
  async closeOpening() {
    if (this.still) return;
    const { w: W, h: H } = this, curtain = byId("curtain"), title = byId("title"), card = byId("curtain-card");
    await new Promise((r) => setTimeout(r, 520));
    const c = card.getBoundingClientRect(), t = title.getBoundingClientRect();
    const o: KeyframeAnimationOptions = { duration: 850, easing: "cubic-bezier(.65,0,.2,1)", fill: "forwards" };
    const shrink = curtain.animate([
      { clipPath: "inset(0px 0px 0px 0px round 0px)" },
      { clipPath: `inset(${c.top}px ${W - c.right}px ${H - c.bottom}px ${c.left}px round 18px)` },
    ], o);
    title.animate([{ transform: "none" }, { transform: `translate(${W / 2 - t.left - t.width / 2}px,${H / 2 - t.top - t.height / 2}px) scale(${(c.width * 0.8) / t.width})` }], o);
    card.animate([{ opacity: 0 }, { opacity: 0, offset: 0.93 }, { opacity: 1 }], { duration: 850, fill: "forwards" });
    await this.settle(shrink, 850);
    curtain.style.visibility = title.style.visibility = "hidden";
    this.trail = card;
    const up = card.animate([
      { transform: "none", easing: "ease-in-out" },
      { transform: "scale(1.1)", offset: 0.42, easing: "ease-in-out" },
      { transform: "translateY(22px) scale(1.04)", offset: 0.62, easing: "cubic-bezier(.6,0,.9,.6)" },
      { transform: `translateY(${-(H + c.height) / 2 - 60}px) rotate(9deg)` },
    ], { duration: 1450, fill: "forwards" });
    this.startSpin(up, card.querySelector<HTMLElement>(".flipper")!, (ms) => 540 * (1 - (1 - clamp(ms / 950)) ** 2.2));
    await this.settle(up, 1450);
    this.trail = null;
  }

  /** Gerakan badan Taro saat disentuh, ditambah kilau di titik sentuhnya. */
  react(motion: Motion, x: number, y: number) {
    if (this.still) return;
    const moves: Record<Motion, [Keyframe[], number]> = {
      jolt: [[{ translate: "0 0", scale: "1 1" }, { translate: "0 0", scale: "1.04 .94", offset: 0.15 }, { translate: "0 -38px", scale: ".97 1.05", offset: 0.42 }, { translate: "0 0", scale: "1.03 .96", offset: 0.75 }, { translate: "0 0", scale: "1 1" }], 560],
      shake: [[0, -13, 12, -10, 8, -4, 0].map((v) => ({ translate: `${v}px 0` })), 480],
      squish: [[{ scale: "1 1" }, { scale: "1.06 .87", offset: 0.3 }, { scale: ".97 1.05", offset: 0.65 }, { scale: "1 1" }], 560],
      wiggle: [[0, -3.5, 3.5, -3, 3, -1.5, 0].map((v) => ({ rotate: `${v}deg` })), 780],
      tilt: [[{ rotate: "0deg" }, { rotate: `${x > innerWidth / 2 ? -4.5 : 4.5}deg`, offset: 0.25 }, { rotate: `${x > innerWidth / 2 ? -4.5 : 4.5}deg`, offset: 0.7 }, { rotate: "0deg" }], 950],
      purr: [Array.from({ length: 17 }, (_, i) => ({ translate: `${i === 16 ? 0 : i % 2 ? 3 : -3}px 0` })), 800],
    };
    const [frames, duration] = moves[motion];
    const peek = document.querySelector<HTMLElement>(".peek .layers");
    for (const el of peek ? [peek] : [byId("taro"), byId("arms")]) el.animate(frames, { duration, easing: "ease-out" });
    for (let i = 0; i < 16; i++) {
      const k = rand() * TAU, v = 40 + rand() * 130;
      this.emit(x, y, rand() < 0.6 ? 0 : 3, 6 + rand() * 13, 0.7, Math.cos(k) * v, Math.sin(k) * v);
    }
  }

  /** Kartu menu dibagikan dari tengah: berangkat tertutup, mendarat terbuka. */
  async dealMenu(cards: HTMLElement[]) {
    if (this.still) return;
    await Promise.all(cards.map(async (el, i) => {
      const r = el.getBoundingClientRect(), delay = i * 90, ms = 850;
      const dx = this.w / 2 - r.left - r.width / 2, dy = this.h * 0.46 - r.top - r.height / 2;
      const a = el.animate([
        { transform: `translate(${dx}px,${dy}px) rotate(${dx > 0 ? 40 : -40}deg) scale(.35)`, opacity: 0 },
        { opacity: 1, offset: 0.25 },
        { transform: "none", opacity: 1 },
      ], { duration: ms, delay, easing: "cubic-bezier(.2,.75,.25,1)", fill: "backwards" });
      const stop = this.startSpin(a, el.querySelector<HTMLElement>(".flipper")!, (t) => -180 * (1 - clamp((t - delay) / 620)) ** 1.6);
      await this.settle(a, ms + delay);
      stop();
    }));
  }

  /** Kartu menu yang dipilih maju ke tengah, berputar, lalu pecah menjadi kartu-kartu terbang. */
  async choose(el: HTMLElement) {
    if (this.still) return;
    const r = el.getBoundingClientRect(), { w: W, h: H } = this;
    const dx = W / 2 - r.left - r.width / 2, dy = H * 0.45 - r.top - r.height / 2, m = Math.min((0.5 * H) / r.height, (0.6 * W) / r.width);
    const a = el.animate([
      { transform: "none", rotate: "none", easing: "cubic-bezier(.3,0,.2,1)" },
      { transform: `translate(${dx}px,${dy}px) scale(${m})`, rotate: "0deg", opacity: 1, offset: 0.5 },
      { transform: `translate(${dx}px,${dy}px) scale(${m})`, rotate: "0deg", opacity: 1, offset: 0.7, easing: "cubic-bezier(.5,0,.9,.5)" },
      { transform: `translate(${dx}px,${dy}px) scale(${m * 0.25})`, rotate: "0deg", opacity: 0 },
    ], { duration: 1050, fill: "forwards" });
    this.startSpin(a, el.querySelector<HTMLElement>(".flipper")!, (t) => 360 * clamp(t / 560) ** 0.8);
    await this.settle(a, 1050);
    for (let i = 0; i < 46; i++) {
      const k = rand() * TAU, v = 60 + rand() * 260;
      this.emit(W / 2, H * 0.45, rand() < 0.7 ? 0 : 3, 8 + rand() * 18, 0.9, Math.cos(k) * v, Math.sin(k) * v);
    }
  }

  private emit(x: number, y: number, kind: number, size: number, life: number, vx: number, vy: number) {
    if (this.particles.length < 260) this.particles.push({ x, y, kind, size, life, max: life, vx, vy });
  }

  private tick = (t: number) => {
    this.raf = requestAnimationFrame(this.tick);
    const dt = Math.min(50, t - this.last) / 1000;
    this.last = t;
    if (this.still) return;
    const { ctx: g, s, x: X, y: Y, w: W, h: H } = this;
    this.speed += ((this.reading ? 0.3 : 1) - this.speed) * 0.05;
    this.mx += ((this.reading ? (this.phone ? 0 : -0.42) : this.tx) - this.mx) * 0.06;
    this.my += ((this.reading ? 0.05 : this.ty) - this.my) * 0.06;
    for (const l of this.layers) l.style.transform = `translate(${-this.mx * 24 * Number(l.dataset.p)}px,${-this.my * 8 * Number(l.dataset.p)}px)`;
    byId("head").style.transform = `rotate(${this.mx * 7 - 3}deg) translate(${this.mx * 16}px,${this.my * 9}px)`;
    this.place(dt, t);
    for (const s of this.spins) this.turn(s);

    if (this.spread > 0.5) for (const q of this.flyers)
      if (rand() < dt * 3.2 && !q.el.classList.contains("used"))
        this.emit(X + (q.x + (rand() - 0.5) * 100) * s, Y + (q.y + (rand() - 0.3) * 170) * s, rand() < 0.75 ? 0 : 1, (5 + rand() * 9) * Math.max(s * 1.4, 0.6), 1.3, (rand() - 0.5) * 14, 10 + rand() * 18);
    if (rand() < dt * 7) this.emit(X + (905 + rand() * 140) * s, Y + 775 * s, 2, (20 + rand() * 34) * s, 2, (rand() - 0.5) * 10, -24 * s - rand() * 24);
    if (rand() < dt * 5) this.emit(X + (1390 + rand() * 70) * s, Y + 850 * s, 1, (30 + rand() * 40) * s, 1.9, (rand() - 0.5) * 12, -20 - rand() * 16);
    if (this.trail) {
      const b = this.trail.getBoundingClientRect();
      for (let i = 0; i < 3; i++) this.emit(b.left + rand() * b.width, b.top + rand() * b.height, rand() < 0.7 ? 0 : 3, 8 + rand() * 20, 0.9, (rand() - 0.5) * 160, (rand() - 0.4) * 130);
    }

    g.clearRect(0, 0, W, H);
    for (const d of this.dust) {
      d.y -= dt * 0.011;
      d.x += Math.sin(t / 1700 + d.a) * dt * 0.006;
      if (d.y < 0) d.y = 1;
      g.globalAlpha = 0.12 + 0.55 * Math.abs(Math.sin(t / 1100 + d.a));
      g.drawImage(this.sprites[d.k], d.x * W - d.s, d.y * H - d.s, d.s * 2, d.s * 2);
    }
    this.particles = this.particles.filter((q) => (q.life -= dt) > 0);
    for (const q of this.particles) {
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      const u = q.life / q.max, smoke = q.kind === 1 || q.kind === 2;
      g.globalAlpha = Math.min(1, u * 1.6) * (smoke ? 0.5 : 0.95);
      const r = q.size * (q.kind === 2 ? 1.4 - u * 0.6 : 0.4 + u * 0.6);
      g.drawImage(this.sprites[q.kind], q.x - r, q.y - r, r * 2, r * 2);
    }
  };
}

function makeSprite(rgb: string, i: number) {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const x = c.getContext("2d")!, q = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  q.addColorStop(0, `rgba(${rgb},1)`);
  q.addColorStop(0.22, `rgba(${rgb},.55)`);
  q.addColorStop(1, `rgba(${rgb},0)`);
  x.fillStyle = q;
  x.fillRect(0, 0, 64, 64);
  if (i === 0 || i === 3) {
    x.fillStyle = "#fffbe6";
    x.beginPath();
    for (let k = 0; k < 8; k++) {
      const r = k % 2 ? 4 : 27, a = (k * Math.PI) / 4;
      x.lineTo(32 + r * Math.sin(a), 32 - r * Math.cos(a));
    }
    x.fill();
  }
  return c;
}
