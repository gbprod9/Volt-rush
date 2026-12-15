// Écrans, HUD, garage et boutique (DOM uniquement).
(() => {
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = n => Math.round(n).toLocaleString('fr-CA');
const A = VR.Account;
const TABS = [['body','Carrosseries'],['trail','Sillages'],['boom','Explosions'],['packs','Packs'],['tokens','Jetons']];

const UI = VR.UI = {
  $, tab:'body', sel:null, previewLoadout:null, boardT:0,
  toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(this.tt); this.tt = setTimeout(() => t.classList.remove('on'), 2200); },
  refresh() {
    $('#wallet b').textContent = fmt(A.data.tokens);
    $('#best').textContent = A.data.best ? `Record : ${fmt(A.data.best)} points` : '';
  },
  show(id) {
    for (const s of ['title','over','garage']) $('#'+s).hidden = s !== id;
    $('#hud').hidden = id !== null;
    $('#quit').hidden = id !== null;
    $('#topbar').style.opacity = id === null ? .75 : 1;
  },
  openGarage(from) {
    this.from = from; this.show('garage'); this.setTab(this.tab);
  },
  closeGarage() { this.show(this.from || 'title'); },
  setTab(tab) {
    this.tab = tab;
    $('#tabs').innerHTML = TABS.map(([k, l]) => `<button type="button" data-tab="${k}" class="${k === tab ? 'on' : ''}">${l}</button>`).join('');
    this.select(tab === 'packs' ? VR.PACKS[0].id : tab === 'tokens' ? null : A.data.loadout[tab]);
  },
  select(id) {
    this.sel = id;
    const L = { ...A.data.loadout };
    if (this.tab === 'packs') VR.ITEMS.filter(i => i.pack === id).forEach(i => L[i.type] = i.id);
    else if (id) L[VR.item(id).type] = id;
    this.previewLoadout = L; this.pfx.ps.length = 0; this.boomNow = true;
    this.renderItems(); this.renderDetail();
  },
  renderItems() {
    const box = $('#items');
    if (this.tab === 'tokens') {
      box.innerHTML = VR.TOKEN_PACKS.map(p => `<button type="button" class="item" data-buytokens="${p.id}">
        <b>${p.name}</b><span><i class="coin"></i>${fmt(p.tokens)} jetons</span><small>${p.price} · simulé</small><span>Acheter un pack</span></button>`).join('');
      return;
    }
    const list = this.tab === 'packs' ? VR.PACKS : VR.ITEMS.filter(i => i.type === this.tab);
    box.innerHTML = list.map(it => {
      const pk = this.tab === 'packs';
      const owned = pk ? A.ownsPack(it.id) : A.owns(it.id);
      const state = pk ? (owned ? 'Possédé' : fmt(it.price) + ' jetons')
        : A.data.loadout[it.type] === it.id ? 'Équipé' : owned ? 'Possédé'
        : it.pack ? 'Pack ' + VR.PACKS.find(p => p.id === it.pack).name : fmt(it.price) + ' jetons';
      const r = pk ? (it.id === 'cosmos' ? 3 : 2) : it.r;
      return `<button type="button" class="item ${it.id === this.sel ? 'sel' : ''}" data-id="${it.id}">
        <canvas width="240" height="140" data-thumb="${it.id}"></canvas>
        <span class="r r${r}">${pk ? '3 items' : VR.RARITY[r]}</span><b>${it.name}</b><small>${state}</small></button>`;
    }).join('');
  },
  renderDetail() {
    const d = $('#detail');
    if (this.tab === 'tokens') { d.innerHTML = `<h3>Jetons</h3><p>Tu en gagnes à chaque partie. Les packs ci-contre simulent un achat pour tester le parcours : rien n'est débité.</p>`; return; }
    let name, desc, price, owned, equipped, locked = null;
    if (this.tab === 'packs') {
      const p = VR.PACKS.find(p => p.id === this.sel);
      name = 'Pack ' + p.name; desc = p.desc + ' Contient : ' + VR.ITEMS.filter(i => i.pack === p.id).map(i => i.name).join(', ') + '.';
      price = p.price; owned = A.ownsPack(p.id);
      equipped = VR.ITEMS.filter(i => i.pack === p.id).every(i => A.data.loadout[i.type] === i.id);
    } else {
      const it = VR.item(this.sel);
      name = it.name; price = it.price; owned = A.owns(it.id); equipped = A.data.loadout[it.type] === it.id;
      desc = VR.RARITY[it.r] + (it.type === 'boom' ? ' · se déclenche quand tu élimines un rival' : it.type === 'trail' ? ' · visible derrière toi, amplifié en boost' : ' · visible par tous dans l’arène');
      if (it.pack && !owned) locked = VR.PACKS.find(p => p.id === it.pack);
    }
    let btn;
    if (equipped) btn = `<button type="button" disabled>Équipé</button>`;
    else if (owned) btn = `<button type="button" class="primary" data-act="equip">Équiper</button>`;
    else if (locked) btn = `<button type="button" class="primary" data-act="gopack" data-pack="${locked.id}">Voir le pack ${locked.name}</button>`;
    else if (A.data.tokens >= price) btn = `<button type="button" class="primary" data-act="buy">Débloquer pour ${fmt(price)} jetons</button>`;
    else btn = `<button type="button" data-act="tokens">Il te manque ${fmt(price - A.data.tokens)} jetons</button>`;
    d.innerHTML = `<h3>${esc(name)}</h3><p>${esc(desc)}</p><div>${btn}</div>`;
  },
  async act(a, el) {
    const id = this.sel, pk = this.tab === 'packs';
    if (a === 'tokens') return this.setTab('tokens');
    if (a === 'gopack') { this.setTab('packs'); return this.select(el.dataset.pack); }
    if (a === 'equip') {
      if (pk) for (const i of VR.ITEMS.filter(i => i.pack === id)) await A.equip(i.id);
      else await A.equip(id);
      this.toast('Équipé');
    }
    if (a === 'buy' && await (pk ? A.buyPack(id) : A.buyItem(id))) { VR.Audio.play('buy'); this.toast('Débloqué et équipé'); }
    this.refresh(); this.select(id);
  },
  buyTokens(id) {
    const p = VR.TOKEN_PACKS.find(p => p.id === id), m = $('#modal'), ok = $('#mOk');
    m.querySelector('h3').textContent = p.name;
    m.querySelector('p').textContent = `${fmt(p.tokens)} jetons pour ${p.price}`;
    m.hidden = false; ok.disabled = false; ok.textContent = "Confirmer l'achat"; $('#mNo').disabled = false;
    $('#mNo').onclick = () => m.hidden = true;
    ok.onclick = async () => {
      ok.disabled = $('#mNo').disabled = true; ok.textContent = 'Paiement en cours…';
      const r = await VR.Payments.purchase(id);
      m.hidden = true;
      if (r.ok) { VR.Audio.play('buy'); this.toast(`+${fmt(r.tokens)} jetons`); this.refresh(); this.renderDetail(); }
    };
  },
  hud(sim, me, dt) {
    const s = Math.ceil(sim.time), tm = $('#timer');
    tm.textContent = `${s/60|0}:${String(s%60).padStart(2,'0')}`; tm.classList.toggle('low', s <= 10);
    $('#score').textContent = fmt(me.score) + ' pts';
    $('#energy i').style.transform = `scaleX(${me.energy / VR.CFG.energyMax})`;
    $('#respawn').hidden = !me.dead;
    $('#combo').textContent = me.comboT > 0 && me.combo > 1 ? 'COMBO x' + me.combo : '';
    if ((this.boardT -= dt) > 0) return;
    this.boardT = .2;
    $('#board').innerHTML = this.rows(sim, me, 6);
  },
  rows(sim, me, n) {
    const r = [...sim.players].sort((a, b) => b.score - a.score);
    let show = r.slice(0, n);
    if (!show.includes(me)) show[n-1] = me;
    return show.map(p => `<li class="${p === me ? 'me' : ''}"><span>${r.indexOf(p)+1}.</span><span>${esc(p.name)}</span><span>${fmt(p.score)}</span></li>`).join('');
  },
  feed(msg) {
    const e = document.createElement('div'); e.textContent = msg;
    const f = $('#feed'); f.prepend(e); while (f.children.length > 4) f.lastChild.remove();
    setTimeout(() => e.remove(), 4000);
  },
  end(sim, me, earned) {
    const rank = [...sim.players].sort((a, b) => b.score - a.score).indexOf(me) + 1;
    $('#overTitle').textContent = rank === 1 ? 'Victoire' : `${rank}e place`;
    $('#overStats').innerHTML = `<div><b>${fmt(me.score)}</b>points</div><div><b>${me.kos}</b>KO</div><div><b>x${me.bestCombo || 1}</b>meilleur combo</div><div class="g"><b>+${fmt(earned)}</b>jetons</div>`;
    $('#overBoard').innerHTML = this.rows(sim, me, 5);
    this.show('over');
  },

  // Aperçus animés : profil (titre), garage et vignettes
  pfx: new VR.FX(), pacc:{}, bt:0,
  stage(cv, L, t, dt, withBoom) {
    const g = cv.getContext('2d'), w = cv.width, h = cv.height, s = w / 520;
    g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,w,h);
    g.setTransform(s,0,0,s,w/2,h/2);
    const rx = withBoom ? 165 : 170, ry = withBoom ? 120 : 52, th = t*1.7;
    const x = Math.cos(th)*rx, y = Math.sin(th)*ry, a = Math.atan2(Math.cos(th)*ry, -Math.sin(th)*rx);
    this.pfx.trail(x, y, a, VR.item(L.trail), true, dt, t, this.pacc);
    if (withBoom && ((this.bt -= dt) <= 0 || this.boomNow)) { this.boomNow = false; this.bt = 2.3; this.pfx.boom(0, 0, VR.item(L.boom)); }
    this.pfx.update(dt); this.pfx.draw(g);
    g.translate(x, y); g.rotate(a); g.scale(1.7, 1.7); VR.drawCar(g, VR.item(L.body), t);
  },
  thumbs(t) {
    for (const cv of document.querySelectorAll('[data-thumb]')) {
      const g = cv.getContext('2d'), id = cv.dataset.thumb;
      let it = VR.item(id);
      g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,240,140); g.translate(120, 70);
      if (!it) it = VR.ITEMS.find(i => i.pack === id && i.type === 'body');
      if (it.type === 'body') { g.rotate(-.3); g.scale(2.3, 2.3); VR.drawCar(g, it, t); }
      else if (it.type === 'trail') {
        for (let i = 0; i < 15; i++) {
          g.globalAlpha = (i+2)/17;
          g.fillStyle = it.style === 'prism' ? `hsl(${i*24 + t*90} 100% 62%)` : it.c[i % it.c.length];
          const x = -95 + i*13.5, y = Math.sin(i*.55 + t*3)*22 + (it.style === 'twin' ? (i&1 ? 15 : -15) : 0), r = 5 + i*.7;
          g.beginPath(); if (it.style === 'pixel') g.rect(x-r, y-r, r*2, r*2); else g.arc(x, y, r, 0, 7); g.fill();
        }
      } else {
        const k = (t*.6) % 1;
        for (let i = 0; i < 22; i++) {
          const a = i*2.4 + (it.style === 'vortex' ? k*3 : 0), r = (it.style === 'vortex' ? 1-k : k) * (30 + i*1.6) + 6;
          g.globalAlpha = 1 - k*.8; g.fillStyle = it.c[i % it.c.length];
          g.beginPath(); if (it.style === 'confetti') g.rect(Math.cos(a)*r, Math.sin(a)*r, 10, 6); else g.arc(Math.cos(a)*r, Math.sin(a)*r, it.style === 'nova' ? 7 : 4.5, 0, 7); g.fill();
        }
      }
      g.globalAlpha = 1;
    }
  },
};
})();
