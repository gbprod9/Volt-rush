// Effets sonores synthétisés (Web Audio), aucun fichier à charger.
VR.Audio = {
  ctx:null, on:true,
  unlock() {
    try {
      this.ctx ||= new (window.AudioContext || window.webkitAudioContext)();
      if (this.ctx.state === 'suspended') this.ctx.resume();
    } catch {}
  },
  tone(f0, f1, dur, type='sine', vol=.12, delay=0) {
    const c = this.ctx; if (!c || !this.on) return;
    const t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur);
  },
  play(name, k=1) {
    switch (name) {
      case 'orb':   this.tone(620, 1100, .09, 'sine', .05); break;
      case 'ko':    this.tone(220, 40, .4, 'sawtooth', .13);
                    for (let i=0;i<Math.min(k,5);i++) this.tone(440+i*130, 880+i*130, .14, 'square', .045, i*.06); break;
      case 'dead':  this.tone(300, 35, .7, 'sawtooth', .14); break;
      case 'clash': this.tone(900, 180, .16, 'triangle', .08); break;
      case 'power': [0,.07,.14].forEach((d,i) => this.tone(500+i*200, 800+i*250, .15, 'triangle', .08, d)); break;
      case 'buy':   [0,.09,.18].forEach((d,i) => this.tone(660+i*220, 990+i*220, .2, 'sine', .09, d)); break;
    }
  },
};
