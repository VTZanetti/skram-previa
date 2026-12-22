// Fresa o logotipo num bloco azul sobre a mesa da máquina.
// Altura (canvas H) + cor (canvas C) viram texturas; o shader ilumina. Sem WebGL, fica o SVG.
(() => {
  const palco = document.querySelector('.palco'), caixa = palco.querySelector('.palco-bloco');
  const tela = palco.querySelector('.tela'), frente = palco.querySelector('.frente'), dica = palco.querySelector('.palco-dica');
  const gl = tela.getContext('webgl', { alpha: false, antialias: false });
  if (!gl) return;

  const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FS = `precision highp float;
  uniform sampler2D uC,uH;uniform vec2 uR;uniform vec3 uL;uniform float uE;
  float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float ruido(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
  float alt(vec2 p){vec4 t=texture2D(uH,p/uR);return (t.r*34.+(t.g-.5)*7.)*uE;}
  void main(){
    vec2 p=gl_FragCoord.xy;vec4 m=texture2D(uH,p/uR);vec3 cor=texture2D(uC,p/uR).rgb;
    float h=alt(p);vec2 q=p/uE;
    // escovado: horizontal na mesa, vertical no bloco
    float bloco=step(.7,m.r);
    float risco=ruido(mix(q*vec2(.012,1.1),q*vec2(1.3,.02),bloco))-.5;
    vec3 n=normalize(vec3(alt(p-vec2(1,0))-alt(p+vec2(1,0)),alt(p-vec2(0,1))-alt(p+vec2(0,1)),2.6)+vec3(risco*.10*bloco,risco*.10*(1.-bloco),0.));
    vec3 l=normalize(vec3(uL.xy-p,uL.z));
    vec2 d=normalize(uL.xy-p);float s=0.;
    for(int i=1;i<20;i++){float t=(float(i)-hash(p)*.8)*1.4*uE;s=max(s,(alt(p+d*t)-h-t*.62)/(5.*uE));}
    s=clamp(s,0.,1.);
    vec3 crua=vec3(.925,.94,.95);cor=mix(cor,crua,m.b);
    float dif=max(dot(n,l),0.);
    float brilho=pow(max(dot(n,normalize(l+vec3(0,0,1))),0.),mix(26.,60.,m.b))*mix(mix(.13,.03,bloco),.24,m.b);
    vec3 c=cor*(.47+.56*dif)*(1.+risco*.09)*(1.-s*.42)+brilho*(1.-s);
    gl_FragColor=vec4(c,1.);}`;
  const prog = gl.createProgram();
  for (const [t, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
    const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return console.warn(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(prog, 'a'), 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(prog, n), uR = U('uR'), uL = U('uL'), uE = U('uE');
  const textura = (i, n) => {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.uniform1i(U(n), i);
  };
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  textura(0, 'uC'); textura(1, 'uH');

  // ---- geometria: tudo em unidades do logotipo original ----
  const NS = 'http://www.w3.org/2000/svg', d = id => document.getElementById(id).getAttribute('d');
  const pontos = (dd, passo) => {
    const p = document.createElementNS(NS, 'path'); p.setAttribute('d', dd);
    const L = p.getTotalLength(), out = [];
    for (let s = 0; s <= L; s += passo) { const q = p.getPointAtLength(s); out.push([q.x, q.y]); }
    return out;
  };
  const AZUL = '#21659e', FUNDO = 105, TOPO = 210, CORTE = 112;
  const letras = ['l-s', 'l-haste', 'l-braco', 'l-r', 'l-a', 'l-m'].map(id => d(id));
  const nome = [...document.querySelectorAll('#l-usinagem path')].map(p => p.getAttribute('d'));
  const passes = [
    ...letras.map(dd => ({ clip: new Path2D(dd), pts: pontos(dd, 7), r: 68, v: 3300, fundo: CORTE })),
    { dobra: true },
    ...nome.map(dd => ({ clip: new Path2D(dd), pts: pontos(dd, 5), r: 17, v: 5200, fundo: 84, tinta: true })),
  ];
  const livre = new Path2D(d('l-bloco')); letras.forEach(dd => livre.addPath(new Path2D(dd)));

  const novo = () => document.createElement('canvas').getContext('2d', { alpha: false });
  const C = novo(), H = novo(), H0 = novo(), F = frente.getContext('2d');
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let q, W, A, e, ox, oy, vaga, sujoC, sujoH, luz = [0, 0], alvoLuz = [0, 0];

  const disco = (r, prof, tinta) => { // marca da fresa: fundo liso com a crista que sobra na borda
    const c = document.createElement('canvas'), n = c.width = c.height = Math.ceil(r * 2 * e) + 2, x = c.getContext('2d');
    x.arc(n / 2, n / 2, r * e, 0, 7); x.fillStyle = `rgb(${prof},122,${tinta ? 0 : 255})`; x.fill();
    x.lineWidth = Math.max(1, 2.6 * e); x.strokeStyle = `rgb(${prof},150,${tinta ? 0 : 255})`;
    x.beginPath(); x.arc(n / 2, n / 2, r * e - x.lineWidth / 2, 0, 7); x.stroke();
    return c;
  };
  const emLogo = x => x.setTransform(e, 0, 0, e, ox, oy);

  function montar() {
    const b = palco.getBoundingClientRect(), k = caixa.getBoundingClientRect();
    q = Math.min(devicePixelRatio || 1, 1.5, 2100 / b.width);
    W = Math.round(b.width * q); A = Math.round(b.height * q);
    for (const c of [tela, frente, C.canvas, H.canvas, H0.canvas]) { c.width = W; c.height = A; }
    e = k.width * q / 1552; ox = (k.left - b.left) * q - 200 * e; oy = (k.top - b.top) * q - 170 * e;
    // onde a fresa descansa: à direita do bloco, senão abaixo dele, senão fora da tela
    const sobra = b.width - (k.right - b.left);
    vaga = sobra > 170 ? [1752 + sobra * q / e * .5, 520] : (palco.querySelector('.palco-texto h1').getBoundingClientRect().top - k.bottom > 200 * e / q && innerWidth <= 768) ? [1640, 1235] : [2500, 520];

    C.setTransform(1, 0, 0, 1, 0, 0); H.setTransform(1, 0, 0, 1, 0, 0);
    C.fillStyle = '#d3d8db'; C.fillRect(0, 0, W, A);
    H.fillStyle = `rgb(${FUNDO},128,0)`; H.fillRect(0, 0, W, A);
    for (const y of [35, 256, 477, 698, 919]) { // rasgos em T da mesa
      const y0 = oy + (y - 14) * e, h = 28 * e;
      C.fillStyle = '#848e95'; C.fillRect(0, y0, W, h);
      H.fillStyle = 'rgb(28,128,0)'; H.fillRect(0, y0, W, h);
    }
    emLogo(C); emLogo(H);
    C.save(); C.shadowColor = '#0f1d29b0'; C.shadowBlur = 34 * e; C.shadowOffsetX = 12 * e; C.shadowOffsetY = 18 * e;
    C.fillStyle = AZUL; C.fillRect(200, 285, 1552, 590); C.restore();
    H.fillStyle = `rgb(${TOPO},128,0)`; H.fillRect(200, 285, 1552, 590);
    for (const p of passes) if (p.pts) p.marca = disco(p.r, p.fundo, p.tinta);
    mao.marca = disco(mao.r, 172);
    sujoC = sujoH = true;
    luz = [W * .3, A * 1.05]; alvoLuz = [...luz];
  }

  const cortar = (p, de, ate) => {
    H.save(); H.clip(p.clip);
    const t = p.marca.width / e;
    for (let i = de; i < ate; i++) H.drawImage(p.marca, p.pts[i][0] - t / 2, p.pts[i][1] - t / 2, t, t);
    H.restore(); sujoH = true;
    if (p.tinta) {
      C.save(); C.clip(p.clip); C.fillStyle = AZUL;
      for (let i = de; i < ate; i++) { C.beginPath(); C.arc(p.pts[i][0], p.pts[i][1], p.r, 0, 7); C.fill(); }
      C.restore(); sujoC = true;
    }
  };

  // ---- fresa, mangueira de fluido e cavacos ----
  const fresa = { x: 1900, y: 300, r: 54, giro: 0, alto: 1 }, mao = { r: 34, clip: null };
  let cavacos = [];
  const soltar = (x, y, vx, vy, n, cor) => {
    for (; n--;) {
      const a = Math.atan2(vy, vx) + Math.PI + (Math.random() - .5) * 2.2, f = 500 + Math.random() * 1500;
      cavacos.push({ x, y, vx: Math.cos(a) * f, vy: Math.sin(a) * f, a: Math.random() * 7, g: (Math.random() - .5) * 26, t: 6 + Math.random() * 13, v: 1, cor });
    }
    if (cavacos.length > 260) cavacos.splice(0, cavacos.length - 260);
  };
  function desenharFrente(dt) {
    F.setTransform(1, 0, 0, 1, 0, 0); F.clearRect(0, 0, W, A); emLogo(F);
    F.lineCap = 'round';
    for (const c of cavacos) {
      c.x += c.vx * dt; c.y += c.vy * dt; c.a += c.g * dt; const atrito = Math.exp(-5.5 * dt); c.vx *= atrito; c.vy *= atrito; c.g *= atrito; c.v -= dt * .5;
      F.globalAlpha = Math.min(1, Math.max(0, c.v * 2)); F.lineWidth = 3.4; F.strokeStyle = c.cor;
      F.beginPath(); F.arc(c.x, c.y, c.t, c.a, c.a + 2.1); F.stroke();
    }
    cavacos = cavacos.filter(c => c.v > 0); F.globalAlpha = 1;

    const { x, y, alto } = fresa, r = 58;
    // sombra afasta quando a fresa sobe
    F.fillStyle = '#0c182238'; F.beginPath(); F.arc(x + 14 + alto * 26, y + 20 + alto * 34, r * 1.06, 0, 7); F.fill();
    // mangueira articulada azul com bico laranja, igual à da máquina
    const teto = (84 * q - oy) / e + 24; // base do menu
    const hx = (W - ox) / e + 60, bx = x + 128, by = Math.max(teto, y - 96), hy = Math.max(teto, by - 60);
    const cx = x + 420, cy = Math.max(teto, by - 200), n = Math.ceil((Math.hypot(cx - bx, cy - by) + Math.hypot(hx - cx, hy - cy)) / 23);
    const curva = t => [(1 - t) ** 2 * hx + 2 * t * (1 - t) * cx + t * t * bx, (1 - t) ** 2 * hy + 2 * t * (1 - t) * cy + t * t * by];
    for (let i = 0; i <= n; i++) {
      const [mx, my] = curva(i / n);
      F.fillStyle = '#0d2c47'; F.beginPath(); F.arc(mx, my, 21, 0, 7); F.fill();
      F.fillStyle = '#1d5588'; F.beginPath(); F.arc(mx - 4, my - 5, 14, 0, 7); F.fill();
    }
    const an = Math.atan2(y - by, x - bx); F.save(); F.translate(bx, by); F.rotate(an);
    F.fillStyle = '#ff6d1f'; F.beginPath(); F.moveTo(-8, -20); F.lineTo(58, -8); F.lineTo(58, 8); F.lineTo(-8, 20); F.fill();
    F.fillStyle = '#ffa271'; F.fillRect(-8, -13, 58, 6); F.restore();
    // porta-ferramenta visto de cima
    const g = F.createLinearGradient(x - r, y - r, x + r, y + r);
    g.addColorStop(0, '#8d989f'); g.addColorStop(.5, '#3a444b'); g.addColorStop(1, '#161c21');
    F.fillStyle = g; F.beginPath(); F.arc(x, y, r, 0, 7); F.fill();
    F.fillStyle = '#20282e'; F.beginPath(); F.arc(x, y, r * .74, 0, 7); F.fill();
    F.save(); F.translate(x, y); F.rotate(fresa.giro);
    F.fillStyle = '#b9c2c8'; F.beginPath();
    for (let i = 0; i < 6; i++) F.lineTo(Math.cos(i * Math.PI / 3) * r * .6, Math.sin(i * Math.PI / 3) * r * .6);
    F.fill(); F.fillStyle = '#4c575f'; F.beginPath(); F.arc(0, 0, r * .27, 0, 7); F.fill();
    F.strokeStyle = '#ffffffb0'; F.lineWidth = 4; F.beginPath(); F.arc(0, 0, r * .87, .2, 1.1); F.stroke(); F.beginPath(); F.arc(0, 0, r * .87, 3.3, 4.2); F.stroke();
    F.restore();
  }

  function render() {
    gl.viewport(0, 0, W, A);
    if (sujoC) { gl.activeTexture(gl.TEXTURE0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, C.canvas); sujoC = false; }
    if (sujoH) { gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, H.canvas); sujoH = false; }
    gl.uniform2f(uR, W, A); gl.uniform3f(uL, luz[0], luz[1], Math.max(W, A) * .55); gl.uniform1f(uE, Math.max(.6, e * 1.5));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // ---- roteiro ----
  let etapa = 0, i = 0, espera = 0, pronto = false, ultimo = 0, rodando = false, visivel = true, restaura = 0, ponteiro = null;
  const ir = (tx, ty, dt, v) => { // avanço rápido, com a fresa levantada
    const dx = tx - fresa.x, dy = ty - fresa.y, L = Math.hypot(dx, dy), p = v * dt;
    fresa.alto = Math.min(1, fresa.alto + dt * 9);
    if (L <= p) { fresa.x = tx; fresa.y = ty; return true; }
    fresa.x += dx / L * p; fresa.y += dy / L * p; return false;
  };
  function roteiro(dt) {
    const p = passes[etapa];
    if (!p) { if (ir(vaga[0], vaga[1], dt, 2600)) terminar(); return; }
    if (p.dobra) { palco.classList.add('dobra'); espera += dt; ir(passes[etapa + 1].pts[0][0], passes[etapa + 1].pts[0][1], dt, 3000); if (espera > .75) etapa++; return; }
    if (i === 0 && !ir(p.pts[0][0], p.pts[0][1], dt, 7500)) return;
    fresa.alto = Math.max(0, fresa.alto - dt * 14);
    const passo = i ? Math.hypot(p.pts[1][0] - p.pts[0][0], p.pts[1][1] - p.pts[0][1]) : 7;
    const ate = Math.min(p.pts.length, i + Math.max(1, Math.round(p.v * dt / (passo || 7))));
    cortar(p, i, ate);
    const [nx, ny] = p.pts[ate - 1]; soltar(nx, ny, nx - fresa.x, ny - fresa.y, p.tinta ? 1 : 3, Math.random() < .3 ? '#2f77b3' : '#f4f7f8');
    fresa.x = nx; fresa.y = ny; i = ate;
    if (i >= p.pts.length) { etapa++; i = 0; }
  }
  function guardar() { H0.drawImage(H.canvas, 0, 0); }
  function terminar() {
    pronto = true; etapa = passes.length; guardar();
    if (matchMedia('(hover: hover)').matches) dica.hidden = false;
  }
  function direto() { // estado final sem animação: redimensionar ou movimento reduzido
    for (const p of passes) if (p.pts) cortar(p, 0, p.pts.length);
    palco.classList.add('dobra'); fresa.x = vaga[0]; fresa.y = vaga[1]; fresa.alto = 1; terminar();
  }

  function usarMao(dt) {
    if (ponteiro) {
      const x0 = fresa.x, y0 = fresa.y, k = 1 - Math.exp(-14 * dt);
      fresa.x += (ponteiro[0] - x0) * k; fresa.y += (ponteiro[1] - y0) * k;
      const L = Math.hypot(fresa.x - x0, fresa.y - y0), t = mao.marca.width / e, dentro = fresa.x > 200 && fresa.x < 1752 && fresa.y > 285 && fresa.y < 875;
      fresa.alto = Math.max(0, fresa.alto - dt * 8);
      if (L > .4 && fresa.alto < .3) {
        H.save(); H.clip(livre, 'evenodd');
        for (let s = 0; s <= L; s += 7) H.drawImage(mao.marca, x0 + (fresa.x - x0) * s / L - t / 2, y0 + (fresa.y - y0) * s / L - t / 2, t, t);
        H.restore(); sujoH = true; restaura = 0;
        if (dentro && L > 3) soltar(fresa.x, fresa.y, fresa.x - x0, fresa.y - y0, 2, '#3b86c4');
      }
      return true;
    }
    const parada = ir(vaga[0], vaga[1], dt, 2200);
    // sem ninguém usando, o bloco volta ao logotipo
    if (mao.usada) {
      restaura += dt;
      if (restaura > 1.6) {
        H.setTransform(1, 0, 0, 1, 0, 0); H.globalAlpha = restaura > 3 ? 1 : .09; H.drawImage(H0.canvas, 0, 0); H.globalAlpha = 1; emLogo(H); sujoH = true;
        if (restaura > 3) mao.usada = false;
      }
    }
    return !parada || mao.usada || cavacos.length > 0;
  }

  function quadro(t) {
    const dt = Math.min(.04, Math.max(0, t - ultimo) / 1000 || .016); ultimo = t;
    let vivo = true;
    if (!pronto) roteiro(dt); else vivo = usarMao(dt);
    const lx = alvoLuz[0] - luz[0], ly = alvoLuz[1] - luz[1]; luz[0] += lx * dt * 4; luz[1] += ly * dt * 4;
    if (fresa.alto < 1 || !pronto || ponteiro) fresa.giro += dt * 34;
    render(); desenharFrente(dt);
    if (visivel && (vivo || Math.hypot(lx, ly) > 2)) requestAnimationFrame(quadro); else rodando = false;
  }
  const acordar = () => { if (!rodando && visivel) { rodando = true; ultimo = performance.now(); requestAnimationFrame(quadro); } };

  palco.addEventListener('pointermove', ev => {
    const b = palco.getBoundingClientRect(), x = (ev.clientX - b.left) * q, y = (ev.clientY - b.top) * q;
    alvoLuz = [x * .7 + W * .1, A * 1.15 - y * .5];
    const lx = (x - ox) / e, ly = (y - oy) / e;
    ponteiro = pronto && lx > 150 && lx < 1802 && ly > 235 && ly < 925 ? [lx, ly] : null;
    if (ponteiro) { mao.usada = true; dica.hidden = true; }
    acordar();
  });
  for (const n of ['pointerleave', 'pointercancel', 'pointerup']) palco.addEventListener(n, ev => { if (n !== 'pointerup' || ev.pointerType !== 'mouse') { ponteiro = null; acordar(); } });
  new IntersectionObserver(([x]) => { visivel = x.isIntersecting; acordar(); }).observe(palco);
  tela.addEventListener('webglcontextlost', () => palco.classList.remove('vivo'));

  montar(); palco.classList.add('vivo');
  if (calmo) direto(); else { fresa.x = vaga[0]; fresa.y = vaga[1]; }
  acordar();

  let largura = innerWidth, agenda;
  addEventListener('resize', () => { // no celular a barra do navegador muda só a altura: ignora
    clearTimeout(agenda);
    agenda = setTimeout(() => { if (innerWidth === largura && matchMedia('(hover: none)').matches) return; largura = innerWidth; montar(); direto(); acordar(); }, 180);
  });
})();
