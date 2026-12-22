(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // o logotipo do topo só entra quando o do palco sai da tela
  new IntersectionObserver(([e]) => $('.topo').classList.toggle('preso', !e.isIntersecting), { rootMargin: '-76px 0px 0px' })
    .observe($('.placa'));
  const rolou = () => $('.topo').classList.toggle('rolou', scrollY > 8);
  addEventListener('scroll', rolou, { passive: true }); rolou();

  // a abertura espera a página ficar fluida: em navegador recém-aberto os primeiros quadros travam e comeriam parte da logo
  const abertura = $('.palco').getAnimations({ subtree: true });
  abertura.forEach(a => a.pause());
  let bons = 0, ultimo = performance.now();
  const limite = ultimo + 2000;
  if (abertura.length) requestAnimationFrame(function espera(t) {
    bons = t - ultimo < 40 ? bons + 1 : 0; ultimo = t;
    if (bons > 11 || t > limite) abertura.forEach(a => a.play()); else requestAnimationFrame(espera);
  });

  // faíscas na ponta do corte enquanto as letras são traçadas; no fim o canvas sai da página
  const cortes = matchMedia('(prefers-reduced-motion:reduce)').matches ? [] : [
    [$('.placa .lg-corte'), $$('#l-s,#l-haste,#l-braco,#l-r,#l-a,#l-m'), 1],
    [$('.placa .lg-nome'), $$('#l-usinagem path'), .5],
  ].map(([g, letras, forca]) => ({ anim: g.getAnimations()[0], forca, letras: letras.map(p => [p, p.getTotalLength()]) })).filter(c => c.anim);
  if (cortes.length) {
    const palco = $('.palco'), svg = $('.logo-palco'), tela = document.createElement('canvas'), c = tela.getContext('2d');
    const nitidez = Math.min(devicePixelRatio, 2);
    tela.className = 'faiscas'; $('.placa').after(tela);
    tela.width = palco.clientWidth * nitidez; tela.height = palco.clientHeight * nitidez;
    let faiscas = [], antes = performance.now();
    requestAnimationFrame(function quadro(agora) {
      const dt = Math.min(.04, Math.max(0, agora - antes) / 1000); antes = agora;
      const m = svg.getScreenCTM(), r = palco.getBoundingClientRect(), pontas = [];
      for (const { anim, forca, letras } of cortes) {
        const p = (anim.effect.getComputedTiming().progress ?? 1) / .72; // 72%: fim do traçado em @keyframes traca
        if (p > 0 && p < 1) for (const [letra, total] of letras) {
          const o = letra.getPointAtLength(p * total);
          pontas.push([o.x * m.a + m.e - r.left, o.y * m.d + m.f - r.top, forca]);
        }
      }
      for (const [x, y, forca] of pontas) for (let n = Math.random() < forca * .5 ? 2 : 1; n--;) {
        const a = Math.random() * Math.PI * 2, v = (80 + Math.random() * 340) * (.5 + forca / 2);
        faiscas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, vida: 1, gasto: 1.6 + Math.random() * 2.6 });
      }
      c.setTransform(nitidez, 0, 0, nitidez, 0, 0); c.clearRect(0, 0, r.width, r.height); c.lineCap = 'round';
      faiscas = faiscas.filter(f => (f.vida -= f.gasto * dt) > 0);
      for (const f of faiscas) {
        f.vy += 1500 * dt; f.x += f.vx * dt; f.y += f.vy * dt;
        c.strokeStyle = f.vida > .7 ? '#fff3d6' : f.vida > .35 ? '#ff9a3d' : '#e2500c';
        c.globalAlpha = Math.min(1, f.vida * 2); c.lineWidth = .8 + f.vida * 1.4;
        c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(f.x - f.vx * .022, f.y - f.vy * .022); c.stroke();
      }
      c.globalAlpha = 1;
      for (const [x, y, forca] of pontas) {
        const raio = 16 * forca, g = c.createRadialGradient(x, y, 0, x, y, raio);
        g.addColorStop(0, '#fff'); g.addColorStop(.25, '#ffd08a'); g.addColorStop(.5, '#ff6d1f88'); g.addColorStop(1, '#ff6d1f00');
        c.fillStyle = g; c.fillRect(x - raio, y - raio, raio * 2, raio * 2);
      }
      if (faiscas.length || cortes.some(k => k.anim.playState !== 'finished')) requestAnimationFrame(quadro); else tela.remove();
    });
  }

  $$('#menu a').forEach(a => a.addEventListener('click', () => $('#menu').hidePopover()));

  const faixa = $('.comparar input');
  faixa.addEventListener('input', () => faixa.parentElement.style.setProperty('--p', faixa.value));

  // serviço e material escolhidos na página já entram na ficha
  const ficha = $('#form-orcamento');
  $$('[data-servico],[data-material]').forEach(a => a.addEventListener('click', () => {
    if (a.dataset.servico) ficha.servico.value = a.dataset.servico;
    if (a.dataset.material) ficha.material.value = a.dataset.material;
  }));

  ficha.addEventListener('submit', e => {
    e.preventDefault();
    const d = new FormData(ficha), linha = (r, v) => v?.trim() && `${r}: ${v.trim()}`;
    const texto = [
      'Olá, quero um orçamento.',
      linha('Nome', d.get('nome')), linha('Empresa', d.get('empresa')), linha('Serviço', d.get('servico')),
      linha('Material', d.get('material')), linha('Quantidade', d.get('quantidade')), linha('Peça', d.get('descricao')),
    ].filter(Boolean).join('\n');
    window.open('https://wa.me/551532287000?text=' + encodeURIComponent(texto), '_blank', 'noopener');
  });

  // fotos e vídeos abrem no mesmo visor; o Vimeo só carrega depois do clique
  const visor = $('.visor'), corpo = $('.visor-corpo');
  $$('.galeria button').forEach(b => {
    const { src, alt } = $('img', b);
    b.setAttribute('aria-label', 'Ampliar: ' + alt);
    b.addEventListener('click', () => {
      const img = new Image(), p = document.createElement('p');
      img.src = src; img.alt = ''; p.textContent = alt;
      corpo.replaceChildren(img, p); visor.showModal();
    });
  });
  $$('.filme button').forEach(b => b.addEventListener('click', () => {
    const f = document.createElement('iframe'), { video, hash } = b.dataset;
    f.src = `https://player.vimeo.com/video/${video}?autoplay=1&dnt=1${hash ? '&h=' + hash : ''}`;
    f.allow = 'autoplay; fullscreen'; f.title = b.textContent.trim();
    corpo.replaceChildren(f); visor.showModal();
  }));
  $('.visor-fechar').addEventListener('click', () => visor.close());
  visor.addEventListener('click', e => e.target === visor && visor.close());
  visor.addEventListener('close', () => corpo.replaceChildren());
})();
