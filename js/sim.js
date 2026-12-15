// Simulation pure : aucun DOM, aucun rendu, aucun son.
// Entrée : { [playerId]: {x, y, boost} } ; sortie : état + liste d'événements.
// C'est ce fichier qui tournera sur le serveur en multijoueur.
VR.Sim = class {
  constructor() {
    this.C = VR.CFG; this.players = []; this.orbs = []; this.powers = [];
    this.events = []; this.time = this.C.duration; this.t = 0; this.nextId = 1; this.over = false;
    for (let i = 0; i < this.C.orbs; i++) this.orbs.push(this.newOrb());
    for (let i = 0; i < this.C.powerups; i++) this.powers.push(this.newPower());
  }
  point(max = .93) {
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * this.C.arena * max;
    return { x: Math.cos(a) * r, y: Math.sin(a) * r };
  }
  newOrb() { return { ...this.point(), vx:0, vy:0, hue: Math.random() * 360, ttl: Infinity }; }
  newPower() {
    const k = ['shield','magnet','overdrive'][Math.random() * 3 | 0];
    return { ...this.point(.85), kind:k, wait:0 };
  }
  addPlayer(name, loadout, bot) {
    const p = { id:this.nextId++, name, loadout, bot, score:0, kos:0, combo:0, comboT:0, bestCombo:0,
      fx:{shield:0, magnet:0, overdrive:0}, ai:{t:0, x:1, y:0, boost:false, aggro:.35 + Math.random() * .5,
        skill: bot ? .72 + Math.random() * .23 : 1} };
    this.spawn(p); this.players.push(p); return p;
  }
  spawn(p) {
    let best = null, bd = -1;
    for (let i = 0; i < 8; i++) {
      const q = this.point(.8);
      let d = Infinity;
      for (const o of this.players) if (o !== p && !o.dead) d = Math.min(d, (o.x-q.x)**2 + (o.y-q.y)**2);
      if (d > bd) { bd = d; best = q; }
    }
    Object.assign(p, best, { vx:0, vy:0, a:Math.atan2(-best.y, -best.x), dead:0, boosting:false, bumpT:0,
      energy:this.C.energyStart });
    p.fx.shield = this.C.shieldSpawn; p.fx.magnet = p.fx.overdrive = 0;
  }
  leader() {
    let l = null;
    for (const p of this.players) if (p.score > 0 && (!l || p.score > l.score)) l = p;
    return l;
  }
  think(p, dt) {
    const ai = p.ai; ai.t -= dt;
    if (ai.t > 0) return ai;
    ai.t = .12 + Math.random() * .2; ai.boost = false;
    let target = null, td = 520 ** 2;
    for (const o of this.players) {
      if (o === p || o.dead || o.fx.shield > 0) continue;
      const d = (o.x-p.x)**2 + (o.y-p.y)**2;
      if (d < td) { td = d; target = o; }
    }
    let gx, gy;
    if (target && p.energy > 30 && Math.random() < ai.aggro) {
      gx = target.x + target.vx * .25; gy = target.y + target.vy * .25;
      ai.boost = td < 340 ** 2;
    } else {
      let bd = Infinity; gx = 0; gy = 0;
      for (const o of this.orbs) {
        const d = (o.x-p.x)**2 + (o.y-p.y)**2;
        if (d < bd) { bd = d; gx = o.x; gy = o.y; }
      }
    }
    const l = Math.hypot(gx-p.x, gy-p.y) || 1;
    ai.x = (gx-p.x) / l; ai.y = (gy-p.y) / l;
    return ai;
  }
  ko(killer, victim) {
    const C = this.C, crowned = this.leader() === victim;
    if (killer.comboT <= 0) killer.combo = 0;
    killer.combo = Math.min(C.comboMax, killer.combo + 1); killer.comboT = C.comboWindow;
    killer.bestCombo = Math.max(killer.bestCombo, killer.combo);
    const pts = C.koScore * killer.combo * (crowned ? 2 : 1);
    killer.score += pts; killer.kos++; killer.energy = Math.min(C.energyMax, killer.energy + 30);
    victim.dead = C.respawn; victim.combo = 0; victim.comboT = 0;
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * Math.PI * 2, s = 150 + Math.random() * 350;
      this.orbs.push({ x:victim.x, y:victim.y, vx:Math.cos(a)*s, vy:Math.sin(a)*s, hue:Math.random()*360, ttl:9 });
    }
    this.events.push({ type:'ko', killer, victim, pts, crowned, x:victim.x, y:victim.y });
  }
  step(dt, inputs) {
    const C = this.C; this.t += dt;
    if (this.over) return;
    this.time -= dt;
    if (this.time <= 0) { this.time = 0; this.over = true; this.events.push({type:'end'}); return; }

    for (const p of this.players) {
      if (p.dead) { p.dead -= dt; if (p.dead <= 0) this.spawn(p); continue; }
      for (const k in p.fx) p.fx[k] = Math.max(0, p.fx[k] - dt);
      p.comboT = Math.max(0, p.comboT - dt); p.bumpT -= dt;
      const inp = p.bot ? this.think(p, dt) : (inputs[p.id] || {x:0, y:0});
      let ix = +inp.x || 0, iy = +inp.y || 0;
      const il = Math.hypot(ix, iy);
      if (il > 1) { ix /= il; iy /= il; }
      if (il > .05) {
        let da = Math.atan2(iy, ix) - p.a;
        da = Math.atan2(Math.sin(da), Math.cos(da));
        p.a += da * Math.min(1, 14 * dt);
      }
      p.boosting = !!inp.boost && (p.energy > 1 || p.fx.overdrive > 0);
      if (p.boosting && !p.fx.overdrive) p.energy = Math.max(0, p.energy - C.boostDrain * dt);
      if (!p.boosting) p.energy = Math.min(C.energyMax, p.energy + 5 * dt);
      const skill = p.bot ? p.ai.skill : 1;
      if (p.boosting) { p.vx += Math.cos(p.a) * C.boostAccel * skill * dt; p.vy += Math.sin(p.a) * C.boostAccel * skill * dt; }
      else { p.vx += ix * C.accel * skill * dt; p.vy += iy * C.accel * skill * dt; }
      // glisse : la vitesse latérale s'amortit plus vite que la vitesse frontale
      const fx = Math.cos(p.a), fy = Math.sin(p.a);
      let f = p.vx*fx + p.vy*fy, s = -p.vx*fy + p.vy*fx;
      f *= Math.exp(-C.drag * dt); s *= Math.exp(-C.grip * dt);
      p.vx = f*fx - s*fy; p.vy = f*fy + s*fx;
      p.x += p.vx * dt; p.y += p.vy * dt;
      const d = Math.hypot(p.x, p.y), lim = C.arena - C.radius;
      if (d > lim) {
        const nx = p.x/d, ny = p.y/d, vn = p.vx*nx + p.vy*ny;
        p.x = nx*lim; p.y = ny*lim;
        if (vn > 0) { p.vx -= 1.7*vn*nx; p.vy -= 1.7*vn*ny; }
      }
    }

    // collisions entre véhicules
    const R2 = C.radius * 2;
    for (let i = 0; i < this.players.length; i++) for (let j = i+1; j < this.players.length; j++) {
      const a = this.players[i], b = this.players[j];
      if (a.dead || b.dead) continue;
      const dx = b.x-a.x, dy = b.y-a.y, d = Math.hypot(dx, dy);
      if (d >= R2) continue;
      // Chevauchement exact (d === 0) : on sépare sur l'axe x au lieu de rester collés.
      let nx, ny, dd = d;
      if (d === 0) { nx = 1; ny = 0; dd = 0.001; } else { nx = dx/d; ny = dy/d; }
      const av = a.vx*nx + a.vy*ny, bv = -(b.vx*nx + b.vy*ny);
      const aHit = a.boosting && av > C.koSpeed, bHit = b.boosting && bv > C.koSpeed;
      if (aHit && !bHit && b.fx.shield <= 0) { this.ko(a, b); continue; }
      if (bHit && !aHit && a.fx.shield <= 0) { this.ko(b, a); continue; }
      const push = (R2 - dd) / 2;
      a.x -= nx*push; a.y -= ny*push; b.x += nx*push; b.y += ny*push;
      const imp = Math.max(0, av + bv) * .75 + (aHit || bHit ? 350 : 60);
      a.vx -= nx*imp; a.vy -= ny*imp; b.vx += nx*imp; b.vy += ny*imp;
      if (imp > 250 && a.bumpT <= 0) {
        a.bumpT = .25;
        this.events.push({ type:'clash', x:a.x+dx/2, y:a.y+dy/2, a, b });
      }
    }

    // orbes
    for (let i = this.orbs.length - 1; i >= 0; i--) {
      const o = this.orbs[i];
      o.x += o.vx*dt; o.y += o.vy*dt; o.vx *= Math.exp(-4*dt); o.vy *= Math.exp(-4*dt); o.ttl -= dt;
      let taken = o.ttl <= 0;
      if (!taken) for (const p of this.players) {
        if (p.dead) continue;
        const dx = p.x-o.x, dy = p.y-o.y, d2 = dx*dx + dy*dy;
        if (p.fx.magnet > 0 && d2 < 260**2) { const d = Math.sqrt(d2) || 1; o.x += dx/d*800*dt; o.y += dy/d*800*dt; }
        if (d2 < (C.radius+14)**2) {
          p.energy = Math.min(C.energyMax, p.energy + C.orbEnergy); p.score += C.orbScore;
          this.events.push({ type:'orb', p, x:o.x, y:o.y, hue:o.hue });
          taken = true; break;
        }
      }
      if (taken) { if (o.ttl === Infinity) this.orbs[i] = this.newOrb(); else this.orbs.splice(i, 1); }
    }

    // bonus
    for (const b of this.powers) {
      if (b.wait > 0) { b.wait -= dt; if (b.wait <= 0) Object.assign(b, this.newPower()); continue; }
      for (const p of this.players) {
        if (p.dead || (p.x-b.x)**2 + (p.y-b.y)**2 > (C.radius+26)**2) continue;
        p.fx[b.kind] = C.powerTime[b.kind];
        if (b.kind === 'overdrive') p.energy = C.energyMax;
        b.wait = 5; this.events.push({ type:'power', p, kind:b.kind, x:b.x, y:b.y }); break;
      }
    }
  }
};
