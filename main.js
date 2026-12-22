(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // o logotipo do topo só entra quando o do palco sai da tela
  new IntersectionObserver(([e]) => $('.topo').classList.toggle('preso', !e.isIntersecting), { rootMargin: '-76px 0px 0px' })
    .observe($('.palco-bloco'));
  const rolou = () => $('.topo').classList.toggle('rolou', scrollY > 8);
  addEventListener('scroll', rolou, { passive: true }); rolou();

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
