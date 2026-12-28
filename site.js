{
const preview = 'preview' in document.documentElement.dataset;

/* Videos: the poster is a plain Vimeo link. On the live site it opens the player in place. */
if (!preview) document.addEventListener('click', ev => {
  const a = ev.target.closest('.play');
  if (!a || ev.metaKey || ev.ctrlKey || ev.shiftKey) return;
  ev.preventDefault();
  const f = document.createElement('iframe');
  f.src = `https://player.vimeo.com/video/${a.dataset.v}?autoplay=1&dnt=1&title=0&byline=0&portrait=0`;
  f.allow = 'autoplay; fullscreen; picture-in-picture';
  f.allowFullscreen = true;
  f.title = a.dataset.t;
  a.replaceWith(f);
  f.focus();
});

/* Pictures of a book: click one to see it large and leaf through the rest */
document.querySelectorAll('[data-look]').forEach(page => {
  const pics = [...page.querySelectorAll('.lead > img, .gal figure > img')], arrow = d => `<svg width="34" height="14" viewBox="0 0 34 14" fill="none" stroke="currentColor" aria-hidden="true"><path d="${d}"/></svg>`;
  const box = document.createElement('dialog'); box.className = 'look'; box.setAttribute('aria-label', 'Pictures');
  box.innerHTML = `<img alt=""><p></p><div><button type="button" aria-label="Previous picture">${arrow('M34 7H1M7 1 1 7l6 6')}</button><button type="button" aria-label="Next picture">${arrow('M0 7h33M27 1l6 6-6 6')}</button></div><button type="button" class="shut">Close</button>`;
  if (!pics.length) return; document.body.append(box); let n = 0, sx = 0;
  const [img, cap] = box.children, [prev, next, shut] = box.querySelectorAll('button');
  const show = k => { n = (k + pics.length) % pics.length; const p = pics[n]; img.src = p.currentSrc || p.src; img.alt = p.alt; cap.textContent = `${p.closest('.lead') ? p.nextElementSibling.textContent : p.closest('figure').querySelector('figcaption').textContent}  ${n + 1}/${pics.length}`; };
  pics.forEach((p, k) => { p.tabIndex = 0; p.setAttribute('role', 'button'); const open = () => { show(k); box.showModal(); }; p.addEventListener('click', open); p.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } }); });
  prev.onclick = () => show(n - 1); next.onclick = () => show(n + 1); shut.onclick = () => box.close();
  img.onclick = () => show(n + 1); box.addEventListener('click', e => { if (e.target === box) box.close(); });
  box.addEventListener('keydown', e => { if (e.key === 'ArrowRight') show(n + 1); if (e.key === 'ArrowLeft') show(n - 1); });
  box.addEventListener('touchstart', e => sx = e.touches[0].clientX, {passive: true}); box.addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - sx; if (Math.abs(d) > 45) show(n + (d < 0 ? 1 : -1)); });
  addEventListener('hashchange', () => box.close());
});

/* Preview only: every page lives in one document, switched by the address hash. */
if (preview) {
  const views = [...document.querySelectorAll('[data-view]')];
  let homeY = 0, at = 'home', linked = false;
  addEventListener('scroll', () => { if (at === 'home' && (location.hash.slice(1) || 'home').match(/^(home|works)$/)) homeY = scrollY; }, {passive: true});
  document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (a && !a.dataset.pic) linked = true; });
  const show = () => {
    const h = location.hash.slice(1), k = views.some(v => v.dataset.view === h) ? h : 'home';
    views.forEach(v => v.hidden = v.dataset.view !== k);
    if (h === 'works') document.getElementById('works').scrollIntoView(); else scrollTo({top: k === 'home' && !linked ? homeY : 0, behavior: 'instant'});
    linked = false; at = k;
  };
  addEventListener('hashchange', show); show();
}

/* The book and the screens.
   Every work is one sheet. In the book its two halves are two facing pages; scrolling turns them.
   A page in motion turns to vellum: light comes through it, its picture softens a little
   and the pages below show through. After the last page the sheets
   drift out of the book and settle into an ordered wall of screens. */
const stage = document.querySelector('.stage');
if (stage) (() => {
  const canvas = stage.querySelector('canvas'), data = JSON.parse(document.getElementById('sheets').textContent);
  const gl = canvas.getContext('webgl2', {alpha: true, antialias: true, premultipliedAlpha: true});
  if (!gl) { document.documentElement.classList.add('nogl'); return; }
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const run = stage.parentElement, mark = document.getElementById('works'), ways = [...stage.querySelectorAll('.ways button')], first = stage.querySelector('.first'), kinds = [...stage.querySelectorAll('.kinds button')], tags = stage.querySelector('.tags');
  const PW = 1.5, PH = 2, N = data.works.length, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ease = x => x*x*(3 - 2*x);

  const common = `#version 300 es
  precision highp float; precision highp int;
  uniform vec2 cam, view, size; uniform vec3 c; uniform vec4 rect; uniform float D, thL, thR, lift, q, dots, still, sy;
  const float PW = 1.5, PH = 2.;
`;
  const place3 = `
  out float sh; out float gut;
  vec3 where(vec2 a, float k01, out float face){
    float s = (a.x-.5)*2., d = abs(s)*PW, th = s < 0. ? thL : thR;
    float k = -sin(th)*.55/PW, t0 = th - k*PW*.5, an = t0 + k*d; vec3 b;
    if (abs(k) < .002) b = vec3(cos(th)*d, 0., sin(th)*d); else b = vec3((sin(an)-sin(t0))/k, 0., (cos(t0)-cos(an))/k);
    b.z += .034*sin(clamp(d/PW,0.,1.)*2.7)*abs(cos(th)); b.z = b.z*.55 + lift; b.y = (.5-a.y)*PH;
    face = mix(s < 0. ? -cos(an) : cos(an), 1., step(.001, k01));
    sh = mix(1. - .13*abs(sin(an)), 1., k01); gut = mix(exp(-d*9.), 0., k01);
    return mix(b, c + vec3((a-.5)*vec2(1.,-1.)*size, 0.), k01); }
  vec4 eye(vec3 p){ p.xy += p.z*cam; return vec4(p.x*view.x, p.y*view.y - sy*(D-p.z), (D-p.z)*.6-1.2, D-p.z); }`;
  const vs = common + place3 + `
  in vec2 a; out vec2 uv; void main(){ float f; gl_Position = eye(where(a, q, f)); uv = a; }`;
  const fs = common + `
  in vec2 uv; in float sh, gut; out vec4 o; uniform sampler2D img; uniform float alpha, fold;
  void main(){
    if (!gl_FrontFacing && q < .5) discard;
    bool right = uv.x > .5, moves = still < .5 || (still < 1.5) == right; float m = moves ? dots : 0.;
    vec2 w = mix(uv, rect.xy + uv*rect.zw, q);
    if (still > .5) w.x = right ? max(w.x, .5005) : min(w.x, .4995);
    vec3 t = texture(img, w, m*1.1).rgb; t = mix(t, vec3(.91,.915,.92), m*.30);
    o = vec4(t * sh * (1.-gut*fold), 1.)*alpha*(1. - m*.36); }`;
  /* the block of pages under the open sheets, and the shadow under the block */
  const vb = `#version 300 es
  in vec2 a; out vec2 p; uniform vec2 cam, view, off; uniform float D, z, sy;
  void main(){ p = (a-.5)*vec2(5.2,4.2); vec2 w = p + off + z*cam; gl_Position = vec4(w*view - vec2(0.,sy*(D-z)), (D-z)*.6-1.2, D-z); }`;
  const fb = `#version 300 es
  precision highp float; in vec2 p; out vec4 o; uniform float paper, alpha;
  float box(vec2 p, vec2 b){ vec2 d = abs(p)-b; return length(max(d,0.))+min(max(d.x,d.y),0.); }
  void main(){
    if (paper > .5) { float d = box(p, vec2(1.535,1.008)), w = fwidth(d); float e = smoothstep(1.5,1.6, abs(p.x)*1.05); float line = .5+.5*sin((abs(p.x)-1.5)*620.);
      vec3 c = mix(vec3(.892,.902,.906), vec3(.828,.838,.843), step(1.5,abs(p.x))*line*.7); o = vec4(c,1.)*(1.-smoothstep(-w,w,d))*alpha; }
    else { float d = box(p, vec2(1.48,.96)); float s = exp(-pow(max(d+.05,0.)*3.2,2.))*.13 + exp(-pow(max(d,0.)*13.,2.))*.09; o = vec4(vec3(.15,.165,.18)*s, s)*alpha; } }`;
  const make = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); } gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); const u = {}; return {p, u: n => u[n] ??= gl.getUniformLocation(p, n)}; };
  const P = make(vs, fs), B = make(vb, fb);
  const GX = 64, GY = 24, pts = [], idx = [];
  for (let y = 0; y <= GY; y++) for (let x = 0; x <= GX; x++) pts.push(x/GX, y/GY);
  for (let y = 0; y < GY; y++) for (let x = 0; x < GX; x++) { const i = y*(GX+1) + x, j = i + GX + 1; idx.push(i, j, i+1, i+1, j, j+1); }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pts), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);

  /* print each work on its spread, out to the edges of the paper */
  const S = [2048, 1365];
  const image = u => new Promise(r => { if (!u) return r(null); const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = u; });
  const upload = src => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t; };
  /* the paper is vellum: grey, a little cloudy, and the sheets below show faintly through it */
  const seat = (w, img) => {
    if (!img) return [84, 300, 880, 587];
    const k = img.width/img.height; let r = k < 1.2 ? [1024 + 72, (S[1] - 868/k)/2, 868, 868/k] : [84, w.whole ? 185 : 122, 1880, 1880/k];
    if (r[3] > 1160) { r[2] *= 1160/r[3]; r[3] = 1160; r[0] = (S[0] - r[2])/2; } return r;
  };
  const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; return [c, x]; };
  const noise = (w, h) => { const [c, x] = sheet(w, h), d = x.createImageData(w, h); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random()*255; d.data[i] = d.data[i+1] = d.data[i+2] = v; d.data[i+3] = 255; } x.putImageData(d, 0, 0); return c; };
  const vellum = (() => {
    const [c, x] = sheet(...S); x.fillStyle = '#e4e7e8'; x.fillRect(0, 0, ...S);
    x.globalCompositeOperation = 'soft-light'; x.globalAlpha = .11; x.drawImage(noise(30, 20), 0, 0, ...S); x.globalAlpha = .035; x.drawImage(noise(170, 113), 0, 0, ...S);
    x.globalAlpha = .13; x.drawImage(noise(1024, 683), 0, 0, ...S); return c;
  })();
  const under = (x, w, img, left) => {
    if (!img) return; const [a, p] = sheet(256, 171), [b, m] = sheet(64, 43), k = 256/S[0]; p.drawImage(img, ...seat(w, img).map(v => v*k)); m.drawImage(a, 0, 0, 64, 43); p.clearRect(0, 0, 256, 171); p.drawImage(b, 0, 0, 256, 171);
    x.save(); x.beginPath(); x.rect(left ? 0 : 1024, 0, 1024, S[1]); x.clip(); x.globalAlpha = left ? .05 : .13; if (left) { x.translate(S[0], 0); x.scale(-1, 1); } x.drawImage(a, 0, 0, ...S); x.restore();
  };
  /* a picture laid over a box, filling it */
  const fill = (x, img, X, Y, w, h) => { const k = Math.max(w/img.width, h/img.height), a = w/k, b = h/k; x.drawImage(img, (img.width - a)/2, (img.height - b)/2, a, b, X, Y, w, h); };
  const ground = img => { const [, x] = sheet(1, 1); x.drawImage(img, img.width*.02, img.height*.02, img.width*.07, img.height*.05, 0, 0, 1, 1); return `rgb(${[...x.getImageData(0, 0, 1, 1).data].slice(0, 3)})`; };
  const print = (w, img, other, before, after) => {
    const [c, x] = sheet(...S), P = S[0]/2; let r = [0, 0, ...S]; x.drawImage(vellum, 0, 0);
    if (w.way === 'paper' && img) {
      if (before) under(x, ...before, true); if (after) under(x, ...after, false);
      const h = 1944*img.height/img.width; r = [52, (S[1] - h)/2, 1944, h]; x.drawImage(img, ...r);
    } else if (img) {
      if (w.way === 'fit') { x.fillStyle = ground(img); x.fillRect(0, 0, ...S); const h = S[0]*img.height/img.width; r = [0, (S[1] - h)/2, S[0], h]; x.drawImage(img, ...r);
        if (!w.whole) { const g = ground(img), clear = g.replace('rgb', 'rgba').replace(')', ',0)'); for (const [y, to] of [[r[1] - 2, 1], [r[1] + h + 2, -1]]) { const G = x.createLinearGradient(0, y, 0, y + to*110); G.addColorStop(0, g); G.addColorStop(.12, g); G.addColorStop(1, clear); x.fillStyle = G; x.fillRect(0, Math.min(y, y + to*110), S[0], 110); } } }
      else if (w.way === 'pair') {
        const square = Math.abs(img.width/img.height - 1) < .05;
        if (square) { x.fillStyle = ground(img); x.fillRect(0, 0, ...S); const y = (S[1] - P)/2; if (other) x.drawImage(other, 0, y, P, P); r = [P, y, P, P]; x.drawImage(img, ...r); }
        else { if (other) fill(x, other, 0, 0, P, S[1]); r = [P, 0, P, S[1]]; fill(x, img, ...r); }
      } else fill(x, img, ...r);
      x.globalCompositeOperation = 'soft-light'; x.globalAlpha = .10; x.drawImage(vellum, 0, 0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
    }
    if (w.zone) { const z = w.zone; r = [z[0]*S[0], z[1]*S[1], z[2]*S[0], z[3]*S[1]]; }
    return {tex: upload(c), rect: [r[0]/S[0], r[1]/S[1], r[2]/S[0], r[3]/S[1]], ratio: r[2]/r[3]};
  };

  const books = data.works.map((s, i) => ({...s, i, ready: false, rect: [0, 0, 1, 1], now: null, a: 0, dot: 0, q: 0})), sheets = books;
  (async () => {
    const pics = books.map(s => image(s.pic)), near = async i => books[i] && [books[i], await pics[i]];
    for (const s of books) { Object.assign(s, print(s, await pics[s.i], s.with ? await image(s.with) : null, s.way === 'paper' && await near(s.i - 1), s.way === 'paper' && await near(s.i + 1)), {ready: true}); wake(); }
  })();

  /* the index: one grid, larger than the window, so it scrolls. Two works are four cells large */
  let W = 0, H = 0, D = 6, vx = 1, vy = 1, wall = null, pan = 0, panTo = 0, panMax = 0, loose = 1;
  const bar = stage.querySelector('.kinds'), two = () => W < 820;
  const half = z => [(D - z)/vx, (D - z)/vy];
  /* where each work sits: column, row, width and height in cells. On a phone, line by line; one name in a line takes its whole width */
  const SEAT = {'second-nature': [0, 0, 2, 2], 'passing': [2, 0], 'reimagining-technology': [3, 0], 'traces-of-a-present-tense': [2, 1, 2, 1], 'trace': [0, 2], 'desire': [1, 2], 'elsewhere': [0, 3], 'wasted-wonderland': [1, 3], 'between-light-and-afterimage': [2, 2, 2, 2]};
  const LINES = [['second-nature'], ['passing', 'reimagining-technology'], ['traces-of-a-present-tense'], ['trace', 'desire'], ['between-light-and-afterimage'], ['elsewhere', 'wasted-wonderland']], LOW = 'traces-of-a-present-tense';
  const measure = () => {
    const small = two(), edge = Math.max(bar.offsetLeft, (W - 1720)/2), gx = small ? 12 : 24, cap = small ? 52 : 56, top = bar.offsetTop + bar.offsetHeight + (small ? 10 : 14), full = W - edge*2;
    const w = small ? (full - gx)/2 : (full - gx*3)/4, big = w*2 + gx, H2 = big/1.5, h = small ? w/1.5 : (H2 - cap)/2; let end = 0;
    const seats = {}; let down = 0;
    if (small) for (const l of LINES) { const tall = l.length === 1 && l[0] !== LOW ? H2 : h; l.forEach((n, k) => { seats[n] = [k*(w + gx), down, l.length === 1 ? big : w, tall]; }); down += tall + cap; }
    else for (const n in SEAT) { const [c, r, a = 1, b = 1] = SEAT[n]; seats[n] = [c*(w + gx), r*(h + cap), w*a + gx*(a - 1), h*b + cap*(b - 1)]; }
    wall = books.map(s => { const [x, y, cw, ch] = seats[s.s]; end = Math.max(end, top + y + ch); return [edge + x + cw/2, top + y + ch/2, cw, ch]; });
    panMax = Math.max(0, end + (small ? 84 : 72) - H);
  };
  const place = s => { const [hx, hy] = half(0), [x, y, w, h] = wall[s.i], k = hx*2/W; return {x: x*k - hx, y: (H/2*(1 + shift()) - y)*k, z: 0, w: w*k, h: h*k}; };
  /* rows that show a chosen group as large as the window allows */
  const front = group => {
    const z = .7, [hx, hy] = half(z), px = hx*2/W, area = {w: hx*2*.93, h: hy*2 - (bar.offsetTop + bar.offsetHeight + 74)*px, gap: (W < 700 ? 14 : 30)*px, cap: 26*px}, n = group.length; let best = null;
    for (let m = 0; m < 2**(n-1); m++) {
      const lines = [[]]; group.forEach((s, i) => { lines.at(-1).push(s); if (i < n-1 && m >> i & 1) lines.push([]); });
      const hs = lines.map(l => (area.w - area.gap*(l.length-1))/l.reduce((a, s) => a + s.ratio, 0)), k = Math.min(1, (area.h - area.gap*(lines.length-1) - area.cap*lines.length)/hs.reduce((a, b) => a + b)); if (k <= 0) continue;
      const size = lines.reduce((t, l, i) => t + l.reduce((a, s) => a + s.ratio, 0)*(hs[i]*k)**2, 0); if (!best || size > best.size) best = {size, lines, hs: hs.map(h => h*k)};
    }
    if (!best) return;
    const mid = ((bar.offsetTop + bar.offsetHeight + H - 30)/2 - H/2*(1 + shift()))*px;
    let y = -mid + (best.hs.reduce((a, b) => a + b) + area.gap*(best.lines.length-1) + area.cap*best.lines.length)/2;
    best.lines.forEach((l, i) => { const h = best.hs[i]; let x = -(l.reduce((a, s) => a + s.ratio*h, 0) + area.gap*(l.length-1))/2; l.forEach(s => { s.front = {x: x + s.ratio*h/2, y: y - h/2, z, w: s.ratio*h, h}; x += s.ratio*h + area.gap; }); y -= h + area.cap + area.gap; });
  };

  let page = 0, want = 0, open = 0, openTo = 0, kept = null, mouse = [0, 0], cam = [0, 0], over = null, last = 0, live = false, seen = false, dirty = 3, clock = 0;
  const step = () => innerHeight*.8, bookEnd = () => (N - 1)*step(), lineAt = () => bookEnd() + step()*1.15;
  let keptAt = 0, speed = 0, held = null;
  const read = () => {
    const y = -run.getBoundingClientRect().top, p = clamp(y/step(), 0, N - 1);
    if (Math.abs(p - want) > .56) want = Math.round(p); openTo = y > bookEnd() + step()*.55 ? 1 : 0;
    panTo = clamp(y - lineAt() - 126, 0, panMax); if (openTo) pan = panTo;
    if (kept && (!openTo || Math.abs(y - keptAt) > 60)) keep(null);
    if (clock < .3 && openTo) { open = 1; page = N - 1; }
    wake();
  };
  const keep = b => {
    kept = b; keptAt = -run.getBoundingClientRect().top; kinds.forEach(x => x.setAttribute('aria-pressed', x === b)); sheets.forEach(s => s.front = null);
    if (b) front(b.dataset.w.split(' ').map(n => books.find(s => s.s === n)));
    wake();
  };
  const below = () => W < 640 ? 190 : W < 1000 ? 130 : 62;
  const size = () => {
    const d = Math.min(2, devicePixelRatio || 1), w = stage.clientWidth, h = stage.clientHeight; if (!w) return;
    canvas.width = Math.round(w*d); canvas.height = Math.round(h*d); W = w; H = h;
    const f = 1/Math.tan(.30); vy = f; vx = f*H/W;
    const top = innerWidth <= 640 ? 80 : 62, bottom = below(), room = H - top - bottom; D = Math.max(3.12/2*vx/.95, PH/2*vy*H/(room*.92));
    { const a = project(-1.5, 1, .03), b = project(1.5, -1, .03); Object.assign(first.style, {left: a[0] + 'px', top: a[1] + 'px', width: b[0] - a[0] + 'px', height: b[1] - a[1] + 'px'}); stage.style.setProperty('--under', W < 1000 ? b[1] + 12 + 'px' : 'auto'); stage.style.setProperty('--from', a[0] + 'px'); }
    measure(); run.style.height = lineAt() + 126 + innerHeight + panMax + 'px'; mark.style.top = lineAt() + 126 + 'px';
    if (kept) keep(kept); read(); dirty = 3;
  };
  const shift = () => (62 - (below()))/H; /* centre of the room below the menu, in clip units */
  const project = (x, y, z) => { const k = D - z; return [(1 + (x + z*cam[0])*vx/k)*W/2, (1 - (y + z*cam[1])*vy/k + shift())*H/2]; };
  const rectOf = s => {
    let a, b;
    if (s.q > .5) { const h = s.now.h; a = project(s.now.x - s.now.w/2, s.now.y + h/2, s.now.z); b = project(s.now.x + s.now.w/2, s.now.y - h/2, s.now.z); }
    else { const r = s.rect; a = project((r[0] - .5)*3, (.5 - r[1])*2, .03); b = project((r[0] + r[2] - .5)*3, (.5 - r[1] - r[3])*2, .03); }
    const o = canvas.getBoundingClientRect(); return {left: a[0] + o.left, top: a[1] + o.top - (s.q > .5 ? pan*loose : 0), width: b[0] - a[0], height: b[1] - a[1]};
  };
  const pick = (x, y) => {
    if (open > .5 && y < 62) return null;
    if (open < .5) { const s = books[Math.round(page)]; if (!s?.ready || Math.abs(page - Math.round(page)) > .1) return null; const a = project(-1.5, 1, .03), b = project(1.5, -1, .03), o = canvas.getBoundingClientRect(), r = {left: a[0] + o.left, top: a[1] + o.top, width: b[0] - a[0], height: b[1] - a[1]}; return s.pic && x > r.left && x < r.left + r.width && y > r.top && y < r.top + r.height ? s : null; }
    return sheets.filter(s => s.ready && !s.extra && s.q > .9 && s.a > .3 && (r => x > r.left && x < r.left + r.width && y > r.top && y < r.top + r.height)(rectOf(s))).sort((a, b) => b.now.z - a.now.z)[0] || null;
  };
  const labels = books.map(s => { const e = document.createElement('span'); e.innerHTML = '<em></em> <i>' + s.y + '</i>'; e.firstChild.textContent = s.t; tags.append(e); return e; });

  const told = stage.querySelector('.now'); let telling = -1;
  const tell = i => { if (i === telling) return; telling = i; told.classList.remove('on'); clearTimeout(told.t); if (i < 0) return; told.t = setTimeout(() => { told.firstChild.textContent = books[i].t; told.lastChild.textContent = books[i].y + ', ' + books[i].k; told.classList.add('on'); }, 260); };

  const frame = ms => {
    if (!live) return;
    const dt = Math.min(.05, (ms - last)/1000 || .016); last = ms; clock += dt;
    let busy = false; const go = (v, to, k) => { const n = calm || Math.abs(to - v) < .0006 ? to : v + (to - v)*(1 - Math.exp(-dt*k)); if (n !== v) busy = true; return n; };
    const o0 = open;
    /* a turn under way is finished before the book comes apart */
    const goal = openTo && !open ? (speed < 0 ? Math.floor(page) : Math.ceil(page)) : want;
    if (open > 0 || openTo && (calm || page === goal)) { page = openTo ? Math.round(page) : want; speed = 0; }
    else if (held !== null) { page = go(page, held, 20); speed = 0; busy = true; }
    else if (calm) page = want;
    else if (page !== goal) { const w = 4.6, most = 1.3; for (let i = 0; i < 4; i++) { const h = dt/4; speed = clamp(speed + (w*w*(goal - page) - 2*w*speed)*h, -most, most); page = clamp(page + speed*h, 0, N - 1); } busy = true; if (Math.abs(goal - page) < (goal === want && !openTo ? .0008 : .01) && Math.abs(speed) < (openTo ? .1 : .004)) { page = goal; speed = 0; } }
    const base = Math.round(page);
    const to = openTo && !open && page !== Math.round(page) ? 0 : openTo;
    open = calm ? openTo : clamp(open + Math.sign(to - open)*dt/(to ? 2.3 : 1.5), Math.min(open, to), Math.max(open, to));
    cam = [go(cam[0], -mouse[0]*.02, 3), go(cam[1], mouse[1]*.015, 3)];
    loose = go(loose, kept ? 0 : 1, 6); if (!openTo) pan = go(pan, 0, 8);
    const slide = pan*loose, slideW = slide*2*half(0)[0]/W; bar.style.transform = `translateY(${-slide}px)`;
    const opening = open !== o0;
    const k = Math.min(N - 2, Math.floor(page)), f = page - k, th = f*Math.PI, turn = Math.sin(th);
    tell(open > 0 || openTo ? -1 : want);
    stage.classList.toggle('walled', !!openTo); if (first.isConnected && books[0].ready && books[1].ready && books[0].a > .98) { first.classList.add('off'); setTimeout(() => first.remove(), 500); }
    ways[1].disabled = want < .5;
    const draw = [];
    sheets.forEach(s => {
      if (!s.ready) return;
      if (s.extra && open > 0 && (s.i !== base || open >= 1)) { s.q = 1; s.a = 0; return; }
      const home = place(s), t = clamp((open - s.i*.012)/.904), q = t*t*t*(t*(t*6 - 15) + 10);
      const lead = s.i === base, rise = ease(clamp((t - .30)/.70)); s.q = calm ? open : lead ? q : open > 0 ? 1 : 0;
      const g = s.front || home, mine = !kept || s.front, to = {x: g.x, y: g.y, z: g.z - (mine ? 0 : .8) + (over === s && open > .9 && !s.front ? .05 : 0), w: g.w, h: g.h};
      s.now ??= {...to}; for (const n in to) s.now[n] = go(s.now[n], to[n], s.front || kept ? 5.5 : 8);
      s.a = go(s.a, open < .02 || mine ? 1 : 0, 6);
      const apart = open > 0 && open < 1 ? lead ? Math.sin(Math.PI*q)*.55 : (1 - rise)*.8 : 0;
      s.dot = calm ? 0 : apart || go(s.dot < .004 && mine ? 0 : s.dot, mine ? 0 : .9, 6);
      const row = {s, z: s.now.z*s.q, alpha: s.a, dots: s.dot, thL: Math.PI, thR: 0, lift: 0, still: 0};
      if (s.q <= 0) {
        if (open > 0) { if (s.i !== base) return; }
        else if (s.i === k) Object.assign(row, {thR: th, lift: .004, still: 1, dots: calm ? 0 : Math.max(0, turn)}); else if (s.i === k + 1) Object.assign(row, {thL: th, still: 2, lift: .004, dots: calm ? 0 : Math.max(0, turn)}); else return;
      } else if (s.i !== base) row.alpha *= calm ? open : rise; else if (s.extra) row.alpha *= 1 - ease(clamp((t - .55)/.4));
      draw.push(row);
    });
    if (!busy && !opening && dirty <= 0) { requestAnimationFrame(frame); return; }
    dirty--;
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const fade = clamp(1 - open*3.2);
    if (fade > 0) {
      gl.depthMask(false); gl.useProgram(B.p); gl.uniform2f(B.u('cam'), ...cam); gl.uniform2f(B.u('view'), vx, vy); gl.uniform1f(B.u('D'), D); gl.uniform1f(B.u('sy'), shift()); gl.uniform1f(B.u('alpha'), fade);
      const block = (paper, z, x, y) => { gl.uniform1f(B.u('paper'), paper); gl.uniform1f(B.u('z'), z); gl.uniform2f(B.u('off'), x, y); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0); };
      block(0, -.06, .02, -.09); block(1, -.03, 0, 0); gl.depthMask(true);
    }
    gl.useProgram(P.p);
    const crop = s => { const [x, y, w, h] = s.rect, k = s.now.w/s.now.h/s.ratio; return k > 1 ? [x, y + h*(1 - 1/k)*(s.at ?? .5), w, h/k] : s.whole || s.full ? [x, y - h*(1/k - 1)/2, w, h/k] : [x + w*(1 - k)/2, y, w*k, h]; };
    draw.sort((a, b) => open > 0 ? a.z - b.z || (a.s.i === base) - (b.s.i === base) || a.s.i - b.s.i : f > .5 ? a.s.i - b.s.i : b.s.i - a.s.i).forEach(({s, alpha, dots, thL, thR, lift, still}) => {
      gl.bindTexture(gl.TEXTURE_2D, s.tex); const r = crop(s);
      gl.depthMask(s.q <= 0); gl[s.q <= 0 ? 'enable' : 'disable'](gl.DEPTH_TEST);
      gl.uniform2f(P.u('cam'), ...cam); gl.uniform2f(P.u('view'), vx, vy); gl.uniform1f(P.u('D'), D); gl.uniform1f(P.u('sy'), shift());
      gl.uniform1f(P.u('q'), s.q); gl.uniform1f(P.u('thL'), thL); gl.uniform1f(P.u('thR'), thR); gl.uniform1f(P.u('lift'), lift); gl.uniform1f(P.u('dots'), dots); gl.uniform1f(P.u('still'), still); gl.uniform1f(P.u('fold'), s.fold ?? .15); gl.uniform1f(P.u('alpha'), alpha);
      const near = s.i === base || open >= 1 ? 1 : .94 + .06*ease(clamp((open - .3)/.7)); gl.uniform3f(P.u('c'), s.now.x*near, s.now.y*near + slideW*s.q, s.now.z); gl.uniform2f(P.u('size'), s.now.w, s.now.h); gl.uniform4f(P.u('rect'), ...r);
      gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
    });
    gl.depthMask(true); gl.enable(gl.DEPTH_TEST);
    labels.forEach((e, i) => { const s = books[i], on = open > .97 && s.ready && !s.extra && (s.front || !kept); e.classList.toggle('on', !!on); if (on) { const r = rectOf(s), o = canvas.getBoundingClientRect(); e.style.width = r.width + 'px'; e.style.transform = `translate(${r.left - o.left}px,${s.front ? Math.min(H - 34, r.top - o.top + r.height + 8) : r.top - o.top + r.height + 8}px)`; } });
    requestAnimationFrame(frame);
  };
  const wake = () => { dirty = 3; };

  /* one finger: take hold of the page and push it across; or press its outer edge */
  const spread = () => { const a = project(-1.5, 1, .03), b = project(1.5, -1, .03), o = canvas.getBoundingClientRect(); return {left: a[0] + o.left, right: b[0] + o.left, top: a[1] + o.top, bottom: b[1] + o.top, width: b[0] - a[0]}; };
  const edge = (x, y) => { if (open > 0 || openTo) return 0; const r = spread(); if (y < r.top || y > r.bottom || x < r.left || x > r.right) return 0; const m = Math.min(110, r.width*.11); return x > r.right - m ? 1 : x < r.left + m && want > 0 ? -1 : 0; };
  const arrow = d => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32' fill='none' stroke-linecap='round' stroke-linejoin='round'><g transform='${d < 0 ? 'translate(32 0) scale(-1 1)' : ''}'><path d='M6 16h20m-7-7 7 7-7 7' stroke='white' stroke-width='4'/><path d='M6 16h20m-7-7 7 7-7 7' stroke='#0f1012' stroke-width='1.5'/></g></svg>`)}") 16 16, ${d < 0 ? 'w' : 'e'}-resize`;
  let grab = null, dragged = false;
  const turn = d => turnTo(openTo ? (d < 0 ? N - 1 : N) : Math.max(0, want + d));
  canvas.addEventListener('pointerdown', e => { dragged = false; if (e.button || kept || !e.isPrimary) return; grab = {x: e.clientX, y: e.clientY, at: want, t: e.timeStamp, wall: !!openTo}; });
  addEventListener('pointermove', e => {
    if (!grab || !e.isPrimary) return; const dx = e.clientX - grab.x;
    if (!dragged) { if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - grab.y)*1.2) return; dragged = true; over = null; try { canvas.setPointerCapture(e.pointerId); } catch {} }
    canvas.style.cursor = 'grabbing';
    if (!grab.wall && open === 0) held = clamp(grab.at - clamp(dx/(spread().width*.8), -1, 1), 0, N - 1);
    wake();
  });
  const drop = e => {
    if (!grab) return; const g = grab; grab = null; held = null; canvas.style.cursor = ''; if (!dragged) return;
    const dx = e.clientX - g.x, quick = Math.abs(dx)/Math.max(1, e.timeStamp - g.t) > .35;
    if (e.type === 'pointerup' && (Math.abs(dx) > spread().width*.16 || quick && Math.abs(dx) > 24)) turn(dx < 0 ? 1 : -1);
    wake(); setTimeout(() => { dragged = false; }, 0);
  };
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, drop);
  /* two fingers sideways do the same, once for each push */
  let push = 0, rest = 0, spent = false;
  canvas.addEventListener('wheel', e => { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); clearTimeout(rest); rest = setTimeout(() => { push = 0; spent = false; }, 140); push += e.deltaX; if (!spent && !kept && Math.abs(push) > 50) { spent = true; turn(push > 0 ? 1 : -1); } }, {passive: false});

  canvas.addEventListener('pointermove', e => { if (dragged) return; mouse = [e.clientX/innerWidth*2 - 1, e.clientY/innerHeight*2 - 1]; over = pick(e.clientX, e.clientY); const side = e.pointerType === 'touch' ? 0 : edge(e.clientX, e.clientY); canvas.style.cursor = side ? arrow(side) : over ? 'pointer' : ''; wake(); });
  canvas.addEventListener('pointerleave', () => { over = null; mouse = [0, 0]; wake(); });
  canvas.addEventListener('click', e => {
    if (dragged) return; const side = edge(e.clientX, e.clientY); if (side) return turn(side);
    const s = pick(e.clientX, e.clientY);
    if (s) { const a = stage.querySelector(`.all a[data-n="${s.s}"]`), r = rectOf(s); a.from = r; a.click(); return; }
    if (kept) return keep(null);
    if (open < .5) { const n = Math.round(want) + (e.clientX > innerWidth/2 ? 1 : -1); if (n >= 0) turnTo(n); }
  });
  ways.forEach(b => b.addEventListener('click', () => b.dataset.go === 'wall' ? turnTo(N) : turnTo(clamp(Math.round(want) + +b.dataset.go, 0, N))));
  const turnTo = n => { const y = run.getBoundingClientRect().top + scrollY; scrollTo({top: y + (n >= N ? lineAt() : n*step()), behavior: 'instant'}); read(); };
  kinds.forEach(b => b.addEventListener('click', () => { if (kept === b) return keep(null); if (!openTo) turnTo(N); keep(b); }));
  addEventListener('keydown', e => { if (!live || !seen || e.repeat && e.key.startsWith('Arrow')) return; if (e.key === 'Escape') keep(null); else if (e.key === 'ArrowRight') turnTo(openTo ? N : Math.round(want) + 1); else if (e.key === 'ArrowLeft') turnTo(openTo ? N - 1 : Math.max(0, Math.round(want) - 1)); });
  addEventListener('scroll', read, {passive: true});
  new ResizeObserver(size).observe(stage); addEventListener('resize', size);
  new IntersectionObserver(es => { seen = es[0].isIntersecting && stage.clientWidth > 0; const was = live; live = seen && !document.hidden; if (live && !was) { last = performance.now(); size(); requestAnimationFrame(frame); } }).observe(stage);
  document.addEventListener('visibilitychange', () => { const was = live; live = seen && !document.hidden; if (live && !was) { last = performance.now(); requestAnimationFrame(frame); } });
  canvas.addEventListener('webglcontextlost', () => { live = false; document.documentElement.classList.add('nogl'); });
  size();
  window.__stage = () => ({page, want, open, W, H, D, ready: sheets.filter(s => s.ready).length});
})();

/* Leaving the page. A picture that is pressed lifts off and
   grows until it lies exactly where the work's own page shows it. Then that page opens. */
document.addEventListener('click', ev => {
  const a = ev.target.closest('a[data-pic]');
  if (!a || a.dataset.fit === 'none' || ev.button || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  ev.preventDefault();
  if (document.querySelector('.lift')) return;
  const from = a.from || a.querySelector('.ph')?.getBoundingClientRect() || {left: innerWidth*.35, top: innerHeight*.35, width: innerWidth*.3, height: innerWidth*.17};
  a.from = null;
  const lift = document.createElement('div'), im = new Image();
  lift.className = 'lift'; im.src = a.dataset.pic; im.alt = ''; lift.append(im);
  const land = () => {
    const root = document.documentElement, bar = [...document.querySelectorAll('.top')].find(t => t.offsetHeight), gap = parseFloat(getComputedStyle(bar).paddingLeft);
    const small = innerWidth <= 640, full = root.clientWidth - gap*2, ratio = im.naturalWidth/im.naturalHeight || 1.6, video = a.dataset.fit === 'video';
    const brief = a.dataset.fit === 'brief', w = a.dataset.fit === 'full' ? full : brief ? (innerWidth >= 1000 ? (full - gap*1.3)*.66 : full) : Math.min(full, video ? innerHeight*.86*ratio : Math.min(innerHeight*.84, 980)*ratio), h = w/ratio;
    return {left: gap, top: bar.offsetHeight + (small ? 28 : 44) + 27 + (small ? 40 : 20), width: w, height: h};
  };
  const run = () => {
    const to = land(), px = o => ({left: o.left + 'px', top: o.top + 'px', width: o.width + 'px', height: o.height + 'px'});
    Object.assign(lift.style, px(from)); document.body.append(lift);
    document.documentElement.classList.add('leaving');
    const up = {left: from.left - from.width*.03, top: from.top - from.height*.03 - 6, width: from.width*1.06, height: from.height*1.06};
    lift.animate([
      {...px(from), boxShadow: '0 0 0 rgb(30 30 28/0)', easing: 'cubic-bezier(.3,0,.3,1)'},
      {...px(up), boxShadow: '0 30px 60px rgb(30 30 28/.35)', offset: .22, easing: 'cubic-bezier(.6,0,.15,1)'},
      {...px(to), boxShadow: '0 0 0 rgb(30 30 28/0)'}], {duration: 1050, fill: 'forwards'}).finished.then(() => {
        try { sessionStorage.setItem('arrive', '1'); } catch {}
        location.href = a.href;
        if (preview) setTimeout(() => {
          document.documentElement.classList.remove('leaving');
          lift.animate([{opacity: 1}, {opacity: 0}], {duration: 320, fill: 'forwards'}).finished.then(() => lift.remove());
        }, 60);
      });
  };
  im.decode().then(run, () => { location.href = a.href; });
});
/* the words of a work page come in after its picture has landed */
const settle = () => { try { if (sessionStorage.getItem('arrive')) { sessionStorage.removeItem('arrive'); document.documentElement.classList.add('arrive'); setTimeout(() => document.documentElement.classList.remove('arrive'), 1400); } } catch {} };
if (preview) addEventListener('hashchange', settle); else settle();
addEventListener('pageshow', e => { if (e.persisted) { document.querySelector('.lift')?.remove(); document.documentElement.classList.remove('leaving'); } });

/* The works. Titles in the book, pictures below it.
   Pointing at a work keeps the works that share something with it; the others stay
   on the wall as if behind frosted glass. Choosing a medium does the same
   and brings its works to the top. */
const wall = document.getElementById('wall');
if (wall) {
  const works = [...wall.children], names = [], kinds = [...document.querySelectorAll('.band button')];
  let kept = null, wait = 0;
  const look = (on, me) => {
    works.forEach(w => w.classList.toggle('after', !!on && !on.includes(w.dataset.s)));
    names.forEach(a => a.classList.toggle('off', !!on && !on.includes(a.dataset.n)));
  };
  const rest = () => look(kept && kept.dataset.w.split(' '));
  const soon = f => { clearTimeout(wait); wait = setTimeout(f, 220); };
  const point = (el, s) => {
    const of = works.find(w => w.dataset.s === s).dataset.r.split(' ');
    el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') soon(() => look(of, s)); });
    el.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') soon(rest); });
  };
  works.forEach(w => point(w.querySelector('a'), w.dataset.s));
  kinds.forEach(b => b.addEventListener('click', () => {
    kept = kept && kept.textContent === b.textContent ? null : b;
    kinds.forEach(x => x.setAttribute('aria-pressed', !!kept && x.textContent === kept.textContent));
    clearTimeout(wait);
    wall.classList.add('turn');
    wait = setTimeout(() => {
      const on = kept ? kept.dataset.w.split(' ') : [], rank = w => on.includes(w.dataset.s) ? (w.querySelector('img') ? 0 : 1) : 2;
      wall.append(...[...works].sort((a, b) => rank(a) - rank(b)));
      rest();
      const top = wall.getBoundingClientRect().top + scrollY - 128;
      if (b.closest('.band') && scrollY > top) { scrollTo({top, behavior: 'instant'}); requestAnimationFrame(() => scrollTo({top, behavior: 'instant'})); }
      wall.classList.remove('turn');
    }, 260);
  }));
}
}

/* short silent clips play only while they are in sight; a click pauses them */
{
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clips = document.querySelectorAll('video.loop');
  const seen = still || !('IntersectionObserver' in window) ? null : new IntersectionObserver(l => l.forEach(({ target: v, isIntersecting: on }) => {
    if (!on) v.pause(); else if (!v.dataset.held) v.play().catch(() => { v.controls = true; });
  }), { threshold: .25 });
  clips.forEach(v => {
    v.muted = true;
    if (!seen) { v.controls = true; return; }
    v.addEventListener('click', () => { if (v.paused) { delete v.dataset.held; v.play(); } else { v.dataset.held = 1; v.pause(); } });
    seen.observe(v);
  });
}

/* experiments: choose a kind to see only those; press it again for all */
document.querySelectorAll('.xk').forEach(row => {
  const all = [...row.querySelectorAll('button')], page = row.closest('.exp'); let on = null;
  all.forEach(b => b.addEventListener('click', () => {
    on = on === b ? null : b; all.forEach(x => x.setAttribute('aria-pressed', x === on));
    page.querySelectorAll('[data-k]').forEach(e => { e.hidden = !!on && !e.dataset.k.split(' ').includes(on.dataset.x); });
  }));
});

/* the p5 game runs in a frame of its own, only while it is on screen */
document.querySelectorAll('.game').forEach(box => {
  const base = new URL('game/', document.baseURI).href, W = 600, H = 400; let f, on = false;
  const win = () => f && f.contentWindow, fit = () => { const w = win(); if (w && w.document.body) w.document.body.style.transform = `scale(${box.clientWidth/W})`; };
  const load = () => {
    f = document.createElement('iframe'); f.title = 'Walk to My Matcha, a game played with the arrow keys';
    const d = Math.min(3, (devicePixelRatio || 1)*Math.max(1, box.clientWidth/W));
    f.srcdoc = `<!DOCTYPE html><meta charset="utf-8"><base href="${base}"><style>@font-face{font-family:"Trebuchet MS";src:local("Trebuchet MS"),url(sans.woff2)}@font-face{font-family:"Trebuchet MS";font-weight:700;src:local("Trebuchet MS Bold"),url(sans-bold.woff2)}html{overflow:hidden}body{margin:0;width:${W}px;height:${H}px;overflow:hidden;position:relative;transform-origin:0 0;touch-action:manipulation}canvas{display:block}button{cursor:pointer}</style><body><script>Object.defineProperty(window,'devicePixelRatio',{value:${d}});addEventListener('keydown',e=>{if(e.key.startsWith('Arrow'))e.preventDefault()})<\/script><script src="p5.min.js"><\/script><script>p5.disableFriendlyErrors=true;p5.prototype.loadImage=function(u){return new Promise(ok=>{const i=new Image();i.onload=()=>{const g=this.createImage(i.width,i.height);g.drawingContext.drawImage(i,0,0);ok(g)};i.onerror=()=>ok(undefined);i.src=u})}<\/script><script src="sketch.js"><\/script><script>addEventListener('click',e=>{if(e.target.tagName==='CANVAS'&&matchMedia('(pointer:coarse)').matches&&(scene==1||scene==5||scene==6))clickButton()})<\/script>`;
    f.onload = () => { fit(); const t = setInterval(() => { const w = win(); if (!w) return clearInterval(t); if (w.document.querySelector('canvas')) { clearInterval(t); box.classList.add('live'); if (!on && w.noLoop) w.noLoop(); } }, 80); };
    box.append(f);
  };
  new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !f) load(); else if (f && win().loop) on ? win().loop() : win().noLoop(); }, {rootMargin: '120px'}).observe(box);
  addEventListener('resize', fit);
  box.nextElementSibling.querySelectorAll('button').forEach(b => {
    const send = t => { const w = win(); if (w) w.dispatchEvent(new w.KeyboardEvent(t, {key: b.dataset.key, code: b.dataset.key, bubbles: true, cancelable: true})); };
    let down = false; const up = () => { if (down) { down = false; send('keyup'); } };
    b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); down = true; send('keydown'); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => b.addEventListener(t, up)); b.addEventListener('contextmenu', e => e.preventDefault());
  });
});
