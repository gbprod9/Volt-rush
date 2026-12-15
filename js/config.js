// Réglages de gameplay + catalogue. Pour équilibrer ou ajouter un item : tout est ici.
const VR = {};
VR.CFG = {
  duration: 90, arena: 1500, players: 10, radius: 22,
  accel: 1500, drag: 2.6, grip: 7, boostAccel: 2900, boostDrain: 34,
  energyMax: 100, energyStart: 55, orbEnergy: 14, orbScore: 5, orbs: 150,
  koScore: 100, koSpeed: 390, comboWindow: 4, comboMax: 5,
  respawn: 1.8, shieldSpawn: 1.6,
  powerups: 5, powerTime: { shield: 7, magnet: 8, overdrive: 5 },
  tokens: { per: 8, base: 25, win: 150, podium: 70 }, // 1 jeton / 8 points + bonus
};
VR.BOTS = ['Zéphyr','Pixelle','Turbo_Tom','NovaKid','Mistral','Ricochet','Kimchi','Ampère','Lynx','Orbital','Chrono','Vex'];

VR.RARITY = ['Commun','Rare','Épique','Légendaire'];
// pack: si présent, l'item ne s'obtient que via ce pack thématique
VR.ITEMS = [
  {id:'b_cyan',   type:'body', name:'Volt',     r:0, price:0,    style:'solid',   c:['#2ff3e0','#0b7f8a']},
  {id:'b_citron', type:'body', name:'Citron',   r:0, price:0,    style:'stripe',  c:['#e8ff47','#4b5200']},
  {id:'b_damier', type:'body', name:'Damier',   r:1, price:300,  style:'checker', c:['#f5f5f5','#e0303f']},
  {id:'b_circuit',type:'body', name:'Circuit',  r:2, price:750,  style:'circuit', c:['#0c3b2a','#4dff9b']},
  {id:'b_holo',   type:'body', name:'Holo',     r:3, price:1800, style:'holo',    c:['#ffffff','#ffffff']},
  {id:'b_sunset', type:'body', name:'Sunset 84',r:2, pack:'synth',  style:'sunset',c:['#ff3d8b','#ffb347']},
  {id:'b_bio',    type:'body', name:'Biohazard',r:2, pack:'toxic',  style:'spots', c:['#a6ff00','#4a1a7a']},
  {id:'b_nebula', type:'body', name:'Nébuleuse',r:3, pack:'cosmos', style:'stars', c:['#3b1d8f','#e58bff']},

  {id:'t_neon',   type:'trail', name:'Néon',    r:0, price:0,    style:'line',   c:['#2ff3e0']},
  {id:'t_flame',  type:'trail', name:'Flammes', r:1, price:400,  style:'flame',  c:['#ffe066','#ff7a1a','#ff2d2d']},
  {id:'t_pixel',  type:'trail', name:'Pixels',  r:2, price:650,  style:'pixel',  c:['#ff3d8b','#2ff3e0','#e8ff47']},
  {id:'t_prism',  type:'trail', name:'Prisme',  r:3, price:1400, style:'prism',  c:[]},
  {id:'t_grid',   type:'trail', name:'Laser 84',r:2, pack:'synth',  style:'twin', c:['#ff3d8b','#7b61ff']},
  {id:'t_slime',  type:'trail', name:'Bave',    r:2, pack:'toxic',  style:'blob', c:['#a6ff00','#5fbf00']},
  {id:'t_star',   type:'trail', name:'Comète',  r:3, pack:'cosmos', style:'star', c:['#ffffff','#e58bff','#7aa2ff']},

  {id:'e_spark',  type:'boom', name:'Étincelles',r:0, price:0,    style:'spark',   c:['#2ff3e0','#ffffff']},
  {id:'e_confetti',type:'boom',name:'Confettis', r:1, price:350,  style:'confetti',c:['#ff3d8b','#2ff3e0','#e8ff47','#7b61ff']},
  {id:'e_vortex', type:'boom', name:'Vortex',    r:2, price:800,  style:'vortex',  c:['#7b61ff','#2ff3e0']},
  {id:'e_nova',   type:'boom', name:'Supernova', r:3, price:1600, style:'nova',    c:['#ffffff','#ffd166','#ff7a1a']},
  {id:'e_retro',  type:'boom', name:'Game Over', r:2, pack:'synth',  style:'confetti',c:['#ff3d8b','#ffb347','#7b61ff']},
  {id:'e_acid',   type:'boom', name:'Acide',     r:2, pack:'toxic',  style:'spark',   c:['#a6ff00','#e8ff47','#4dff9b']},
  {id:'e_hole',   type:'boom', name:'Trou noir', r:3, pack:'cosmos', style:'vortex',  c:['#e58bff','#3b1d8f']},
];
VR.PACKS = [
  {id:'synth', name:'Synthwave', price:1500, desc:'Coucher de soleil, lasers doubles et explosion rétro.'},
  {id:'toxic', name:'Toxique',   price:1900, desc:'Carrosserie contaminée, sillage de bave et KO à l’acide.'},
  {id:'cosmos',name:'Cosmos',    price:2800, desc:'Nébuleuse, traînée de comète et KO en trou noir.'},
];
VR.TOKEN_PACKS = [
  {id:'starter', name:'Pack Débutant',   tokens:500,  price:'2,99 $'},
  {id:'pro',     name:'Pack Pro',        tokens:2500, price:'9,99 $'},
  {id:'legend',  name:'Pack Légendaire', tokens:8000, price:'24,99 $'},
];
VR.item = id => VR.ITEMS.find(i => i.id === id);
VR.DEFAULT_LOADOUT = {body:'b_cyan', trail:'t_neon', boom:'e_spark'};
