// Sons da lan house, feitos na hora pelo navegador: nenhum arquivo para baixar. O navegador só libera som depois do primeiro clique.
const Som = (() => {
  const { ler, gravar } = Util;
  let ctx, saida, chiado, mudo = ler('mudo') === true;
  function ligar() {
    if (!ctx) {
      ctx = new AudioContext(); saida = ctx.createGain(); saida.gain.value = .5; saida.connect(ctx.destination);
      chiado = ctx.createBuffer(1, ctx.sampleRate * .05, ctx.sampleRate);
      const d = chiado.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
  }
  const sumir = (volume, t, dura) => { const g = ctx.createGain(); g.gain.setValueAtTime(volume, t); g.gain.exponentialRampToValueAtTime(.0001, t + dura); g.connect(saida); return g; };
  function nota(hz, quando, dura, tipo = 'square', volume = .09, ate = hz) {
    const t = ctx.currentTime + quando, o = ctx.createOscillator(); o.type = tipo;
    o.frequency.setValueAtTime(hz, t); o.frequency.exponentialRampToValueAtTime(ate, t + dura);
    o.connect(sumir(volume, t, dura)); o.start(t); o.stop(t + dura);
  }
  function estalo(hz, dura, volume) {
    const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(); s.buffer = chiado; f.type = 'bandpass'; f.frequency.value = hz;
    s.connect(f).connect(sumir(volume, t, dura)); s.start(t, Math.random() * .02, dura);
  }
  const SONS = {
    clique: () => estalo(2600, .014, .5),
    tecla: () => estalo(1500 + Math.random() * 500, .026, .5),
    certo: () => { nota(659, 0, .1); nota(988, .09, .26); },
    // Mesmo espírito da animação de erro: baixinho e sem susto.
    errou: () => { nota(262, 0, .22, 'triangle', .22, 233); nota(196, .17, .4, 'triangle', .22, 175); },
    fim: () => [523, 659, 784, 1047].forEach((hz, n) => nota(hz, n * .11, n === 3 ? .5 : .14)),
    travou: () => nota(196, 0, .9, 'triangle', .25, 65),
  };
  return {
    get mudo() { return mudo; },
    // Som é enfeite: navegador sem áudio não pode parar o jogo.
    tocar(qual) { if (mudo || !SONS[qual]) return; try { ligar(); SONS[qual](); } catch { /* segue sem som */ } },
    trocar() { mudo = !mudo; gravar('mudo', mudo); Som.tocar('certo'); return mudo; },
  };
})();
