// Seul endroit qui connaît la persistance et le paiement.
// Plus tard : remplacer Storage par des appels à ton API, et Payments par Stripe Checkout.
// L'UI appelle uniquement VR.Account et VR.Payments, en async.
VR.Storage = {
  key: 'voltrush.v1',
  async load() { try { return JSON.parse(localStorage.getItem(this.key)); } catch { return null; } },
  async save(data) { try { localStorage.setItem(this.key, JSON.stringify(data)); } catch {} },
};

VR.Account = {
  data: { name:'', tokens:250, best:0, lastDaily:'', owned:['b_cyan','b_citron','t_neon','e_spark'], loadout:{...VR.DEFAULT_LOADOUT} },
  async init() {
    const s = await VR.Storage.load();
    if (s && typeof s === 'object') {
      // La sauvegarde vient du navigateur du joueur : elle peut être absente,
      // incomplète ou corrompue. On ne reprend que les valeurs valides.
      if (Number.isFinite(s.tokens)) this.data.tokens = s.tokens;
      if (Number.isFinite(s.best)) this.data.best = Math.max(0, s.best);
      if (typeof s.name === 'string') this.data.name = s.name.slice(0, 14);
      if (typeof s.lastDaily === 'string') this.data.lastDaily = s.lastDaily;
      if (Array.isArray(s.owned)) {
        const kept = [...new Set(s.owned.filter(id => VR.item(id)))];
        if (kept.length) this.data.owned = kept;
      }
      if (s.loadout && typeof s.loadout === 'object')
        for (const k in VR.DEFAULT_LOADOUT)
          if (VR.item(s.loadout[k])) this.data.loadout[k] = s.loadout[k];
    }
  },
  save() { return VR.Storage.save(this.data); },
  owns(id) { return this.data.owned.includes(id); },
  ownsPack(id) { return VR.ITEMS.filter(i => i.pack === id).every(i => this.owns(i.id)); },
  // Bonus de connexion : 100 jetons une fois par jour calendaire.
  async dailyBonus() {
    const today = new Date().toISOString().slice(0, 10);
    if (this.data.lastDaily === today) return 0;
    this.data.lastDaily = today;
    await this.credit(100);
    return 100;
  },
  // Ces mutations devront être validées côté serveur en production.
  async buyItem(id) {
    const it = VR.item(id);
    if (!it || it.pack || this.owns(id) || this.data.tokens < it.price) return false;
    this.data.tokens -= it.price; this.data.owned.push(id);
    this.data.loadout[it.type] = id; await this.save(); return true;
  },
  async buyPack(id) {
    const p = VR.PACKS.find(p => p.id === id);
    if (!p || this.ownsPack(id) || this.data.tokens < p.price) return false;
    this.data.tokens -= p.price;
    for (const it of VR.ITEMS.filter(i => i.pack === id)) {
      if (!this.owns(it.id)) this.data.owned.push(it.id);
      this.data.loadout[it.type] = it.id;
    }
    await this.save(); return true;
  },
  async equip(id) {
    if (!this.owns(id)) return;
    this.data.loadout[VR.item(id).type] = id; await this.save();
  },
  async credit(n) { this.data.tokens += n; await this.save(); },
};

VR.Payments = {
  // Contrat : résout { ok, tokens }. Version Stripe : créer une session Checkout côté serveur,
  // rediriger, puis créditer les jetons depuis le webhook (jamais depuis le client).
  async purchase(packId) {
    const p = VR.TOKEN_PACKS.find(p => p.id === packId);
    if (!p) return { ok:false };
    await new Promise(r => setTimeout(r, 700));
    await VR.Account.credit(p.tokens);
    return { ok:true, tokens:p.tokens };
  },
};
