// Touch, keyboard and mouse in one place. The left part of the screen is a floating joystick,
// the rest turns the camera; on-screen buttons and keys raise actions.
export const KEYS = {
  KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  ShiftLeft: 'sprint', ShiftRight: 'sprint', Space: 'jump', KeyE: 'act', KeyF: 'act', Enter: 'act', KeyQ: 'attack', KeyR: 'aim',
  KeyH: 'horse', KeyM: 'map', Escape: 'menu', KeyC: 'dodge', KeyV: 'view', KeyJ: 'journal'
};

export class Input {
  constructor(canvas, ui) {
    this.canvas = canvas;
    this.move = { x: 0, y: 0 };
    this.look = { x: 0, y: 0 };
    this.zoom = 1;
    this.held = new Set();
    this.pressed = new Set();
    this.keys = new Set();
    this.stick = null; this.cams = new Map(); this.pinch = null;
    this.lastTouch = 0; this.lastLook = 0;
    this.enabled = true;
    this.ui = ui;
    this.bind();
  }
  bind() {
    const c = this.canvas;
    c.addEventListener('pointerdown', e => this.down(e));
    addEventListener('pointermove', e => this.moveP(e), { passive: true });
    addEventListener('pointerup', e => this.up(e));
    addEventListener('pointercancel', e => this.up(e));
    c.addEventListener('contextmenu', e => e.preventDefault());
    c.addEventListener('wheel', e => { e.preventDefault(); this.zoom *= Math.exp(e.deltaY * 0.0012); }, { passive: false });
    addEventListener('keydown', e => {
      if (e.target.closest?.('input,textarea')) return;
      const a = KEYS[e.code]; if (!a) return;
      if (!this.keys.has(e.code)) this.pressed.add(a);
      this.keys.add(e.code); this.held.add(a);
      if (a !== 'menu') e.preventDefault();
    });
    addEventListener('keyup', e => { const a = KEYS[e.code]; this.keys.delete(e.code); if (a && ![...this.keys].some(k => KEYS[k] === a)) this.held.delete(a); });
    addEventListener('blur', () => { this.keys.clear(); this.held.clear(); this.stick = null; this.cams.clear(); });
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === c; });
    addEventListener('mousemove', e => { if (this.locked) { this.look.x += e.movementX; this.look.y += e.movementY; this.lastLook = performance.now(); } });
  }
  // On-screen buttons call these.
  press(a) { this.pressed.add(a); this.held.add(a); }
  release(a) { this.held.delete(a); }
  down(e) {
    if (!this.enabled) return;
    const touch = e.pointerType !== 'mouse';
    if (touch) this.lastTouch = performance.now();
    if (this.locked && e.pointerType === 'mouse') { this.press(e.button === 2 ? 'aim' : 'attack'); this.mouseBtn = e.button; return; }
    this.canvas.setPointerCapture?.(e.pointerId);
    if (touch && !this.stick && e.clientX < innerWidth * 0.46 && e.clientY > innerHeight * 0.3) {
      this.stick = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY };
      this.ui?.stick(true, e.clientX, e.clientY, 0, 0);
      return;
    }
    this.cams.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), mouse: !touch, button: e.button });
    if (this.cams.size === 2) { const [a, b] = [...this.cams.values()]; this.pinch = Math.hypot(a.x - b.x, a.y - b.y); }
  }
  moveP(e) {
    if (this.stick && e.pointerId === this.stick.id) {
      const R = 52, dx = e.clientX - this.stick.ox, dy = e.clientY - this.stick.oy, d = Math.hypot(dx, dy);
      // The base follows the thumb if it drifts too far.
      if (d > R * 1.6) { this.stick.ox += dx / d * (d - R * 1.6); this.stick.oy += dy / d * (d - R * 1.6); }
      this.stick.x = e.clientX; this.stick.y = e.clientY;
      const kx = (e.clientX - this.stick.ox) / R, ky = (e.clientY - this.stick.oy) / R, m = Math.min(1, Math.hypot(kx, ky));
      const n = Math.hypot(kx, ky) || 1;
      this.stickVec = { x: kx / n * m, y: -ky / n * m };
      this.ui?.stick(true, this.stick.ox, this.stick.oy, kx / n * Math.min(1, n) * R, ky / n * Math.min(1, n) * R);
      return;
    }
    const p = this.cams.get(e.pointerId);
    if (!p) return;
    if (this.cams.size === 2 && this.pinch) {
      p.x = e.clientX; p.y = e.clientY;
      const [a, b] = [...this.cams.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d > 0) this.zoom *= this.pinch / d;
      this.pinch = d; return;
    }
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (p.mouse && p.button !== 0 && p.button !== 2) return;
    this.look.x += dx; this.look.y += dy; this.lastLook = performance.now();
  }
  up(e) {
    if (this.locked && e.pointerType === 'mouse') { this.release(this.mouseBtn === 2 ? 'aim' : 'attack'); return; }
    if (this.stick && e.pointerId === this.stick.id) { this.stick = null; this.stickVec = null; this.ui?.stick(false); return; }
    const p = this.cams.get(e.pointerId);
    if (p) {
      // A short tap on the scene.
      if (performance.now() - p.t < 260 && Math.hypot(p.x - p.sx, p.y - p.sy) < 10) this.tap = { x: p.x, y: p.y };
      this.cams.delete(e.pointerId);
      if (this.cams.size < 2) this.pinch = null;
    }
  }
  requestLock() { if (matchMedia('(pointer: fine)').matches && !this.locked) this.canvas.requestPointerLock?.(); }
  releaseLock() { if (this.locked) document.exitPointerLock?.(); }
  // Read and clear this frame's input.
  frame() {
    const k = this.held;
    let mx = (k.has('right') ? 1 : 0) - (k.has('left') ? 1 : 0), my = (k.has('up') ? 1 : 0) - (k.has('down') ? 1 : 0);
    const kl = Math.hypot(mx, my); if (kl > 1) { mx /= kl; my /= kl; }
    if (this.stickVec) { mx = this.stickVec.x; my = this.stickVec.y; }
    const out = { move: { x: mx, y: my, mag: Math.min(1, Math.hypot(mx, my)) }, look: { ...this.look }, zoom: this.zoom, pressed: new Set(this.pressed), held: new Set(this.held), keyboard: kl > 0 && !this.stickVec, tap: this.tap, idleLook: performance.now() - this.lastLook };
    this.look.x = this.look.y = 0; this.zoom = 1; this.pressed.clear(); this.tap = null;
    if (!this.enabled) { out.move = { x: 0, y: 0, mag: 0 }; out.pressed.clear(); }
    return out;
  }
}
