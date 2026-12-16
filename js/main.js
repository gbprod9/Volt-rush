// Boucle de jeu, entrées (clavier / souris / tactile) et orchestration.
(async () => {
// PWA : service worker, GitHub Pages seulement (jamais dans l'iframe itch.io).
try {
  if ('serviceWorker' in navigator && location.hostname.endsWith('github.io')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
} catch (e) {}
const { $ } = VR.UI, UI = VR.UI, A = VR.Account;
await A.init();
const TIPS = [
  'Astuce : percute un rival en plein boost pour faire un KO (+100 points).',
  'Astuce : les orbes rechargent ton boost (+14) et donnent +5 points.',
  'Astuce : éjecte le porteur de la couronne pour doubler tes points de KO.',
  'Astuce : enchaîne les KO en moins de 4 secondes pour monter ton combo jusqu’à x5.',
  'Astuce : le bouclier te protège 1,6 s après chaque réapparition.',
];
A.dailyBonus().then(b => { if (b > 0) { UI.toast('Bonus du jour : +100 jetons'); UI.refresh(); } });
const R = new VR.Renderer($('#game'));
let sim, me = null, state = 'title', endT = 0;

function newMatch(withPlayer) {
  sim = new VR.Sim(); me = null; R.fx.ps.length = 0; R.texts.length = 0;
  const names = [...VR.BOTS].sort(() => Math.random() - .5);
  if (withPlayer) me = sim.addPlayer(A.data.name || 'Toi', { ...A.data.loadout }, false);
  const rand = t => { const l = VR.ITEMS.filter(i => i.type === t); return l[Math.random()*l.length|0].id; };
  while (sim.players.length < VR.CFG.players)
    sim.addPlayer(names.pop(), { body:rand('body'), trail:rand('trail'), boom:rand('boom') }, true);
  if (!withPlayer) sim.time = 1e9;
  if (me) { R.cam.x = me.x; R.cam.y = me.y; }
}

const input = { keys:new Set(), mx:0, my:0, mode:'mouse', down:false, stick:null, tboost:false };
const KEYMAP = { KeyW:[0,-1], ArrowUp:[0,-1], KeyS:[0,1], ArrowDown:[0,1], KeyA:[-1,0], ArrowLeft:[-1,0], KeyD:[1,0], ArrowRight:[1,0] };
function readInput() {
  const boost = input.keys.has('Space') || input.keys.has('ShiftLeft') || input.down || input.tboost;
  let x = 0, y = 0;
  if (input.mode === 'keys') { for (const k of input.keys) if (KEYMAP[k]) { x += KEYMAP[k][0]; y += KEYMAP[k][1]; } }
  else if (input.mode === 'touch') { if (input.stick) { x = input.stick.dx; y = input.stick.dy; } }
  else {
    x = ((input.mx - R.w/2) / R.cam.z + R.cam.x - me.x) / 130; y = ((input.my - R.h/2) / R.cam.z + R.cam.y - me.y) / 130;
  }
  return { x, y, boost };
}

addEventListener('keydown', e => {
  if (e.target.matches?.('input')) { if (e.key === 'Enter') start(); return; }
  if (state === 'play' && (KEYMAP[e.code] || e.code === 'Space')) e.preventDefault();
  if (KEYMAP[e.code]) input.mode = 'keys';
  input.keys.add(e.code);
  if (state === 'over' && !$('#over').hidden && (e.code === 'KeyR' || e.code === 'Enter') && !e.repeat) { e.preventDefault(); start(); }
  if (e.code === 'Escape') {
    if (!$('#modal').hidden) { if (!$('#mNo').disabled) $('#modal').hidden = true; }
    else if (!$('#garage').hidden) UI.closeGarage();
    else if (state === 'play' || state === 'over') menu();
  }
});
addEventListener('keyup', e => input.keys.delete(e.code));
addEventListener('blur', () => { input.keys.clear(); input.down = input.tboost = false; });

const cv = $('#game');
cv.addEventListener('pointerdown', e => {
  if (e.pointerType === 'touch') {
    if (state !== 'play' || input.stick) return;
    input.mode = 'touch'; touchUI();
    input.stick = { id:e.pointerId, ox:e.clientX, oy:e.clientY, dx:0, dy:0 };
    cv.setPointerCapture(e.pointerId);
    Object.assign($('#stick').style, { display:'block', left:e.clientX+'px', top:e.clientY+'px' });
  } else if (e.button === 0) { input.down = true; input.mode = 'mouse'; }
});
addEventListener('pointermove', e => {
  if (e.pointerType === 'touch') {
    const s = input.stick; if (!s || s.id !== e.pointerId) return;
    let dx = (e.clientX - s.ox) / 50, dy = (e.clientY - s.oy) / 50; const l = Math.hypot(dx, dy);
    if (l > 1) { dx /= l; dy /= l; }
    s.dx = dx; s.dy = dy; $('#stick i').style.transform = `translate(${dx*38}px,${dy*38}px)`;
  } else { input.mode = 'mouse'; input.mx = e.clientX; input.my = e.clientY; }
});
function release(e) {
  if (e.pointerType === 'touch') {
    if (input.stick?.id === e.pointerId) { input.stick = null; $('#stick').style.display = 'none'; }
  } else input.down = false;
}
addEventListener('pointerup', release); addEventListener('pointercancel', release);
const bb = $('#boostBtn');
bb.addEventListener('pointerdown', e => { e.preventDefault(); bb.setPointerCapture(e.pointerId); input.tboost = true; });
for (const ev of ['pointerup','pointercancel','lostpointercapture']) bb.addEventListener(ev, () => input.tboost = false);
function touchUI() {
  document.body.classList.add('touch'); $('#touch').hidden = false;
  $('#hint').textContent = 'Glisse pour conduire, BOOST pour foncer';
}
if (matchMedia('(pointer: coarse)').matches) { input.mode = 'touch'; touchUI(); }

function start() {
  VR.Audio.unlock();
  A.data.name = $('#name').value.trim(); A.save();
  document.activeElement?.blur?.();
  newMatch(true); state = 'play'; input.down = false;
  input.mx = R.w/2; input.my = R.h/2 - 100;
  if (!document.body.classList.contains('touch')) $('#hint').textContent = 'Souris ou WASD pour conduire · Espace ou clic pour booster · Percute en boost pour faire un KO';
  $('#hint').hidden = false; clearTimeout(start.t); start.t = setTimeout(() => $('#hint').hidden = true, 6500);
  $('#feed').innerHTML = ''; UI.show(null);
}
function menu() { state = 'title'; newMatch(false); UI.show('title');
  const tip = $('#tip'); if (tip) tip.textContent = TIPS[Math.random() * TIPS.length | 0]; }
function finish() {
  state = 'over'; endT = .9;
  const T = VR.CFG.tokens, rank = [...sim.players].sort((a, b) => b.score - a.score).indexOf(me);
  const earned = T.base + Math.floor(me.score / T.per) + (rank === 0 ? T.win : rank < 3 ? T.podium : 0);
  A.data.best = Math.max(A.data.best, me.score);
  A.credit(earned); UI.refresh(); finish.earned = earned;
}

function handle(e) {
  const mine = me && (e.killer === me || e.victim === me || e.p === me || e.a === me || e.b === me);
  switch (e.type) {
    case 'ko':
      R.fx.boom(e.x, e.y, VR.item(e.killer.loadout.boom));
      if (state !== 'play') break;
      UI.feed(`${e.killer.name} a éjecté ${e.victim.name}${e.crowned ? ' (couronne)' : ''}`);
      if (e.killer === me) {
        R.shake = 16; VR.Audio.play('ko', me.combo); R.text(e.x, e.y - 40, '+' + e.pts, '#ffd166', 38 + me.combo*5);
        const c = $('#combo'); c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop');
        if (me.combo >= 3) UI.feed(`Série de ${me.combo} KO !`);
        navigator.vibrate?.(35);
      } else if (e.victim === me) { R.shake = 26; VR.Audio.play('dead'); navigator.vibrate?.(90); }
      break;
    case 'clash':
      for (let i = 0; i < 12; i++) { const a = Math.random()*6.28; R.fx.add({ x:e.x, y:e.y, vx:Math.cos(a)*380, vy:Math.sin(a)*380, life:.35, size:4, color:'#fff', kind:'spark', drag:5 }); }
      if (mine) { R.shake = Math.max(R.shake, 8); VR.Audio.play('clash'); }
      break;
    case 'orb':
      R.fx.add({ x:e.x, y:e.y, vx:0, vy:0, life:.3, size:55, color:`hsl(${e.hue} 100% 65%)`, kind:'ring' });
      if (mine) VR.Audio.play('orb');
      break;
    case 'power':
      if (mine) { VR.Audio.play('power'); R.text(e.x, e.y - 40, VR.POWER[e.kind].l, VR.POWER[e.kind].c); }
      break;
    case 'end': if (state === 'play') finish(); break;
  }
}

// UI
$('#name').value = A.data.name;
$('#play').onclick = start; $('#again').onclick = start;
$('#quit').onclick = () => { if (!$('#garage').hidden) UI.from = 'title'; menu(); };
$('#closeGarage').onclick = () => UI.closeGarage();
$('#mute').onclick = e => { VR.Audio.on = !VR.Audio.on; VR.Audio.unlock(); e.currentTarget.textContent = 'Son : ' + (VR.Audio.on ? 'oui' : 'non'); e.currentTarget.blur(); };
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.open === 'garage') { VR.Audio.unlock(); UI.openGarage(state === 'over' ? 'over' : 'title'); }
  else if (b.dataset.tab) UI.setTab(b.dataset.tab);
  else if (b.dataset.id) UI.select(b.dataset.id);
  else if (b.dataset.act) UI.act(b.dataset.act, b);
  else if (b.dataset.buytokens) UI.buyTokens(b.dataset.buytokens);
});
UI.refresh(); menu();

// Boucle : simulation à pas fixe (60 Hz), rendu à la fréquence de l'écran.
const STEP = 1/60; let last = performance.now(), acc = 0;
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now; acc += dt;
  while (acc >= STEP) {
    acc -= STEP;
    sim.step(STEP, me && state === 'play' ? { [me.id]: readInput() } : {});
    for (const e of sim.events.splice(0)) handle(e);
  }
  const garage = !$('#garage').hidden;
  if (!garage) R.draw(sim, state === 'play' ? me : null, dt, me || sim.players[0]);
  if (state === 'play') UI.hud(sim, me, dt);
  if (state === 'over' && endT > 0 && (endT -= dt) <= 0) UI.end(sim, me, finish.earned);
  const t = now / 1000;
  if (garage) { UI.stage($('#preview'), UI.previewLoadout, t, dt, true); UI.thumbs(t); }
  else if (!$('#title').hidden) UI.stage($('#profile'), A.data.loadout, t, dt, false);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__vr = { get sim(){ return sim; }, get me(){ return me; }, get state(){ return state; } };
})();
