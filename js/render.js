// Rendu Canvas 2D : lit l'état de la simulation, ne le modifie jamais.
(() => {
const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];

// Dessine un véhicule orienté vers +x, centré en (0,0). Partagé par le jeu, le garage et les vignettes.
function drawCar(g, it, t, R = 22) {
  const L = R * 1.35, W = R * .9, [c1, c2] = it.c;
  g.save();
  g.fillStyle = '#05060d';
  for (const x of [-L*.62, L*.32]) for (const y of [-W-4, W-3]) { g.beginPath(); g.roundRect(x, y, L*.42, 7, 3); g.fill(); }
  g.beginPath(); g.roundRect(-L, -W, L*2, W*2, [W*.45, W*.9, W*.9, W*.45]);
  g.save(); g.clip();
  g.fillStyle = c1; g.fillRect(-L, -W, L*2, W*2);
  g.fillStyle = c2; g.strokeStyle = c2;
  switch (it.style) {
    case 'solid': g.fillRect(-L, W*.45, L*2, W); break;
    case 'stripe': g.fillRect(-L, -W*.38, L*2, W*.25); g.fillRect(-L, W*.13, L*2, W*.25); break;
    case 'checker': { const s = W/2; for (let i = 0; i*s < L*2; i++) for (let j = 0; j < 4; j++) if ((i+j)&1) g.fillRect(-L+i*s, -W+j*s, s, s); break; }
    case 'circuit': {
      g.lineWidth = 2;
      for (const k of [-.6, 0, .6]) { g.beginPath(); g.moveTo(-L, k*W); g.lineTo(-L*.3, k*W); g.lineTo(0, k*W*.45); g.lineTo(L, k*W*.45); g.stroke();
        g.beginPath(); g.arc(-L + ((t*70 + k*40 + 200) % (L*2)), k*W*(k ? .75 : 0), 3.5, 0, TAU); g.fill(); }
      break; }
    case 'holo': {
      const gr = g.createLinearGradient(-L, -W, L, W);
      for (let i = 0; i <= 5; i++) gr.addColorStop(i/5, `hsl(${(t*90 + i*65) % 360} 100% 68%)`);
      g.fillStyle = gr; g.fillRect(-L, -W, L*2, W*2); break; }
    case 'sunset': {
      const gr = g.createLinearGradient(-L, 0, L, 0); gr.addColorStop(0, '#5b2a9d'); gr.addColorStop(.5, c1); gr.addColorStop(1, c2);
      g.fillStyle = gr; g.fillRect(-L, -W, L*2, W*2); g.fillStyle = '#12051f';
      for (let i = 0; i < 4; i++) g.fillRect(-L + i*L*.22, -W, 2 + (3-i), W*2); break; }
    case 'spots': for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(Math.sin(i*7.3)*L*.85, Math.cos(i*4.1)*W*.8, W*(.2 + .08*Math.sin(t*3+i)), 0, TAU); g.fill(); } break;
    case 'stars': {
      const gr = g.createRadialGradient(Math.sin(t)*L*.5, 0, 0, 0, 0, L*1.2); gr.addColorStop(0, c2); gr.addColorStop(1, c1);
      g.fillStyle = gr; g.fillRect(-L, -W, L*2, W*2); g.fillStyle = '#fff';
      for (let i = 0; i < 12; i++) { g.globalAlpha = .5 + .5*Math.sin(t*4 + i*2); g.fillRect(Math.sin(i*9.1)*L, Math.cos(i*5.7)*W, 2.5, 2.5); }
      g.globalAlpha = 1; break; }
  }
  g.restore();
  g.strokeStyle = '#ffffffb0'; g.lineWidth = 2; g.stroke();
  g.fillStyle = '#06101edd'; g.beginPath(); g.roundRect(-L*.12, -W*.6, L*.62, W*1.2, W*.35); g.fill();
  g.fillStyle = '#fff'; for (const y of [-W*.6, W*.6]) { g.beginPath(); g.arc(L*.9, y, 3.5, 0, TAU); g.fill(); }
  g.restore();
}

class FX {
  constructor() { this.ps = []; }
  add(p) { if (this.ps.length < 1400) { p.max = p.life; this.ps.push(p); } }
  trail(x, y, a, it, boost, dt, t, acc) {
    acc.n = (acc.n || 0) + dt * (boost ? 75 : 28);
    const bx = x - Math.cos(a)*28, by = y - Math.sin(a)*28, k = boost ? 1.45 : 1;
    while (acc.n >= 1) {
      acc.n--;
      const b = { x:bx, y:by, vx:rnd(-25, 25), vy:rnd(-25, 25), life:rnd(.35, .7)*k, size:rnd(5, 9)*k, kind:'dot', color:it.c[0] };
      switch (it.style) {
        case 'line': b.vx = b.vy = 0; break;
        case 'flame': b.color = pick(it.c); b.size *= 1.3; b.vx -= Math.cos(a)*90; b.vy -= Math.sin(a)*90; break;
        case 'pixel': b.kind = 'sq'; b.color = pick(it.c); b.size *= 1.2; break;
        case 'prism': b.color = `hsl(${(t*220) % 360} 100% 62%)`; b.vx = b.vy = 0; b.size *= 1.3; b.life *= 1.3; break;
        case 'twin': { const s = Math.random() < .5 ? -1 : 1; b.x -= Math.sin(a)*14*s; b.y += Math.cos(a)*14*s; b.color = it.c[s < 0 ? 0 : 1]; b.vx = b.vy = 0; b.size *= .75; b.life *= 1.4; break; }
        case 'blob': b.color = pick(it.c); b.size *= 1.5; b.vx *= .2; b.vy *= .2; b.life *= 1.5; break;
        case 'star': b.color = pick(it.c); b.kind = Math.random() < .3 ? 'star' : 'dot'; b.vx *= 2; b.vy *= 2; break;
      }
      this.add(b);
    }
  }
  boom(x, y, it) {
    const n = { spark:70, confetti:90, vortex:90, nova:130 }[it.style];
    for (let i = 0; i < n; i++) {
      const a = rnd(0, TAU), s = rnd(80, 620);
      const p = { x, y, vx:Math.cos(a)*s, vy:Math.sin(a)*s, life:rnd(.5, 1.2), size:rnd(3, 8), color:pick(it.c), kind:'dot', drag:3 };
      if (it.style === 'spark') p.kind = 'spark';
      if (it.style === 'confetti') { p.kind = 'conf'; p.size = rnd(7, 13); p.life += .5; p.rot = rnd(0, TAU); }
      if (it.style === 'vortex') { const r = rnd(70, 230); p.x = x + Math.cos(a)*r; p.y = y + Math.sin(a)*r; p.vx = -Math.sin(a)*330 - Math.cos(a)*r*2.2; p.vy = Math.cos(a)*330 - Math.sin(a)*r*2.2; p.drag = 1.6; }
      if (it.style === 'nova') { p.vx *= 1.4; p.vy *= 1.4; p.size *= 1.4; }
      this.add(p);
    }
    this.add({ x, y, vx:0, vy:0, life:.55, size:it.style === 'nova' ? 330 : 190, color:it.c[0], kind:'ring' });
  }
  update(dt) {
    let j = 0;
    for (const p of this.ps) {
      if ((p.life -= dt) <= 0) continue;
      const d = Math.exp(-(p.drag || 1.5) * dt);
      p.x += p.vx*dt; p.y += p.vy*dt; p.vx *= d; p.vy *= d;
      this.ps[j++] = p;
    }
    this.ps.length = j;
  }
  draw(g) {
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const p of this.ps) {
      const k = p.life / p.max, s = p.size * (.35 + .65*k);
      g.globalAlpha = Math.min(1, k * 1.4) * .85; g.fillStyle = g.strokeStyle = p.color;
      switch (p.kind) {
        case 'dot': g.beginPath(); g.arc(p.x, p.y, s, 0, TAU); g.fill(); break;
        case 'sq': g.fillRect(p.x-s, p.y-s, s*2, s*2); break;
        case 'star': g.beginPath(); for (let i = 0; i < 8; i++) { const r = i&1 ? s*.5 : s*2; g.lineTo(p.x + Math.cos(i*TAU/8)*r, p.y + Math.sin(i*TAU/8)*r); } g.fill(); break;
        case 'spark': g.lineWidth = s*.6; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx*.05, p.y - p.vy*.05); g.stroke(); break;
        case 'conf': g.save(); g.translate(p.x, p.y); g.rotate(p.rot + p.life*7); g.scale(1, Math.cos(p.life*11)); g.fillRect(-p.size/2, -p.size/3, p.size, p.size*.66); g.restore(); break;
        case 'ring': g.lineWidth = 14*k; g.beginPath(); g.arc(p.x, p.y, p.size*(1 - k*k), 0, TAU); g.stroke(); break;
      }
    }
    g.restore();
  }
}

const POWER = { shield:{c:'#4da3ff', l:'Bouclier'}, magnet:{c:'#c46bff', l:'Aimant'}, overdrive:{c:'#ffd166', l:'Surcharge'} };
function powerIcon(g, kind) {
  g.strokeStyle = '#fff'; g.lineWidth = 3.5; g.lineJoin = g.lineCap = 'round'; g.beginPath();
  if (kind === 'shield') { g.moveTo(0,-13); g.lineTo(12,-7); g.lineTo(10,7); g.lineTo(0,14); g.lineTo(-10,7); g.lineTo(-12,-7); g.closePath(); }
  if (kind === 'magnet') { g.moveTo(-10,-12); g.lineTo(-10,2); g.arc(0,2,10,Math.PI,0,true); g.lineTo(10,-12); }
  if (kind === 'overdrive') { g.moveTo(4,-15); g.lineTo(-8,3); g.lineTo(0,3); g.lineTo(-4,15); g.lineTo(8,-3); g.lineTo(0,-3); g.closePath(); }
  g.stroke();
}

class Renderer {
  constructor(canvas) {
    this.cv = canvas; this.g = canvas.getContext('2d'); this.fx = new FX();
    this.cam = {x:0, y:0, z:.7}; this.shake = 0; this.texts = []; this.accs = new WeakMap();
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const rs = () => { this.dpr = Math.min(2, devicePixelRatio || 1); this.w = innerWidth; this.h = innerHeight;
      canvas.width = this.w * this.dpr; canvas.height = this.h * this.dpr; };
    addEventListener('resize', rs); rs();
  }
  text(x, y, str, color, size = 30) { this.texts.push({x, y, str, color, size, life:1.1}); }
  draw(sim, me, dt, follow) {
    const g = this.g, C = VR.CFG, t = sim.t, cam = this.cam;
    const f = me || follow;
    if (f) {
      const k = 1 - Math.exp(-6*dt), sp = Math.hypot(f.vx, f.vy);
      cam.x += (f.x + f.vx*.18 - cam.x) * k; cam.y += (f.y + f.vy*.18 - cam.y) * k;
      const base = Math.max(.48, Math.min(1.05, Math.sqrt(this.w*this.h) / 1150));
      cam.z += (base * (1 - Math.min(.16, sp/6500)) - cam.z) * (1 - Math.exp(-3*dt));
    }
    this.shake *= Math.exp(-9*dt);
    const sh = this.reduced ? 0 : this.shake;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.fillStyle = '#080914'; g.fillRect(0, 0, this.w, this.h);
    g.translate(this.w/2 + rnd(-sh, sh), this.h/2 + rnd(-sh, sh)); g.scale(cam.z, cam.z); g.translate(-cam.x, -cam.y);
    const vw = this.w/cam.z/2 + 120, vh = this.h/cam.z/2 + 120;
    const vis = o => Math.abs(o.x-cam.x) < vw && Math.abs(o.y-cam.y) < vh;

    g.save(); g.beginPath(); g.arc(0, 0, C.arena, 0, TAU);
    g.fillStyle = '#0b0e20'; g.fill(); g.clip();
    g.strokeStyle = '#1a2045'; g.lineWidth = 1.5; g.beginPath();
    for (let x = Math.floor((cam.x-vw)/100)*100; x < cam.x+vw; x += 100) { g.moveTo(x, cam.y-vh); g.lineTo(x, cam.y+vh); }
    for (let y = Math.floor((cam.y-vh)/100)*100; y < cam.y+vh; y += 100) { g.moveTo(cam.x-vw, y); g.lineTo(cam.x+vw, y); }
    g.stroke(); g.restore();
    g.beginPath(); g.arc(0, 0, C.arena, 0, TAU);
    g.strokeStyle = '#ff3d8b33'; g.lineWidth = 26; g.stroke(); g.strokeStyle = '#ff3d8b'; g.lineWidth = 4; g.stroke();

    for (const o of sim.orbs) {
      if (!vis(o)) continue;
      const r = 7 + Math.sin(t*4 + o.hue)*1.6;
      g.fillStyle = `hsl(${o.hue} 100% 62% / .2)`; g.beginPath(); g.arc(o.x, o.y, r*2.3, 0, TAU); g.fill();
      g.fillStyle = `hsl(${o.hue} 100% 72%)`; g.beginPath(); g.arc(o.x, o.y, r, 0, TAU); g.fill();
    }
    for (const b of sim.powers) {
      if (b.wait > 0 || !vis(b)) continue;
      g.save(); g.translate(b.x, b.y + Math.sin(t*3 + b.x)*5);
      g.fillStyle = POWER[b.kind].c + '33'; g.beginPath(); g.arc(0, 0, 46, 0, TAU); g.fill();
      g.fillStyle = POWER[b.kind].c; g.beginPath(); g.arc(0, 0, 28, 0, TAU); g.fill();
      powerIcon(g, b.kind); g.restore();
    }
    for (const p of sim.players) {
      if (p.dead || sim.over) continue;
      let acc = this.accs.get(p); if (!acc) this.accs.set(p, acc = {});
      if (Math.hypot(p.vx, p.vy) > 70) this.fx.trail(p.x, p.y, p.a, VR.item(p.loadout.trail), p.boosting, dt, t, acc);
    }
    this.fx.update(dt); this.fx.draw(g);

    const lead = sim.leader();
    for (const p of sim.players) {
      if (p.dead || !vis(p)) continue;
      g.save(); g.translate(p.x, p.y);
      if (p === me) { g.strokeStyle = '#ffffff55'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 50, 0, TAU); g.stroke(); }
      if (p.boosting) { g.fillStyle = '#ffffff18'; g.beginPath(); g.arc(0, 0, 45, 0, TAU); g.fill(); }
      if (p.fx.shield > 0) { g.strokeStyle = '#4da3ff'; g.fillStyle = '#4da3ff22'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 43 + Math.sin(t*8)*2, 0, TAU); g.fill(); g.stroke(); }
      if (p.fx.magnet > 0) { g.strokeStyle = '#c46bff88'; g.lineWidth = 2; g.setLineDash([8, 14]); g.lineDashOffset = -t*60; g.beginPath(); g.arc(0, 0, 100, 0, TAU); g.stroke(); g.setLineDash([]); }
      g.save(); g.rotate(p.a); drawCar(g, VR.item(p.loadout.body), t); g.restore();
      if (p.comboT > 0) { g.strokeStyle = '#ffd166'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 58, -TAU/4, -TAU/4 + TAU*p.comboT/C.comboWindow); g.stroke(); }
      if (p === lead) {
        g.fillStyle = '#ffd166'; g.beginPath();
        [[-20,-88],[-20,-114],[-10,-101],[0,-120],[10,-101],[20,-114],[20,-88]].forEach(q => g.lineTo(...q)); g.fill();
      }
      g.font = '600 15px Inter, system-ui'; g.textAlign = 'center';
      g.fillStyle = p === me ? '#2ff3e0' : '#c8cff0'; g.fillText(p.name, 0, -66);
      g.restore();
    }

    this.texts = this.texts.filter(x => (x.life -= dt) > 0);
    for (const x of this.texts) {
      g.globalAlpha = Math.min(1, x.life*2);
      g.font = `700 ${x.size}px "Chakra Petch", system-ui`; g.textAlign = 'center';
      g.fillStyle = x.color; g.fillText(x.str, x.x, x.y - (1.1 - x.life)*90);
    }
    g.globalAlpha = 1;

    if (me && !sim.over) { // minicarte
      g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      const touch = document.body.classList.contains('touch');
      const r = this.w < 760 ? 46 : 68, mx = touch || this.w < 760 ? this.w - r - 14 : this.w - r - 18,
            my = touch || this.w < 760 ? 190 + r : this.h - r - 18, s = r / C.arena;
      g.fillStyle = '#0b0e20b0'; g.strokeStyle = '#ff3d8b88'; g.lineWidth = 1.5;
      g.beginPath(); g.arc(mx, my, r, 0, TAU); g.fill(); g.stroke();
      for (const p of sim.players) {
        if (p.dead) continue;
        g.fillStyle = p === me ? '#2ff3e0' : p === lead ? '#ffd166' : '#7d86b5';
        g.beginPath(); g.arc(mx + p.x*s, my + p.y*s, p === me || p === lead ? 3.5 : 2.5, 0, TAU); g.fill();
      }
    }
  }
}
VR.drawCar = drawCar; VR.FX = FX; VR.Renderer = Renderer; VR.POWER = POWER;
})();
