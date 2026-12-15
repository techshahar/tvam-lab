// Renders content.json into the page. Shared by index.html (public site) and admin.html (live preview).
(function () {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const SHARED = { news: 1, team: 1, projects: 1, papers: 1 }; // these types list items from content.data, shared across pages
  let E = false, resolve = u => u, C = null;

  const t = (tag, path, val, cls = '') =>
    (!E && !val) ? '' :
    `<${tag}${cls ? ` class="${cls}"` : ''}${E ? ` data-k="${path}" contenteditable="plaintext-only" spellcheck="true"` : ''}>${esc(val)}</${tag}>`;
  const url = u => { u = String(u || ''); return /^\s*javascript:/i.test(u) ? '#' : esc(resolve(u)); };
  const initials = n => String(n || '?').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const head = (s, p) => t('h2', p + '.heading', s.heading) + t('p', p + '.intro', s.intro, 'lead') + t('p', p + '.note', s.note, 'note');
  const more = s => s.linkLabel && s.linkTo ? `<p class="more-row"><a class="more" href="${url(s.linkTo)}">${esc(s.linkLabel)} <span aria-hidden="true">→</span></a></p>` : '';
  const img = (src, alt, ph) => src ? `<img src="${url(src)}" alt="${esc(alt)}" loading="lazy">` : `<span class="ph-txt">${esc(ph)}</span>`;

  function list(s, p, fn) {
    let items, base;
    if (SHARED[s.type]) { items = (C.data && C.data[s.type]) || []; base = `data.${s.type}`; }
    else { items = s.items || []; base = `${p}.items`; }
    const lim = parseInt(s.limit, 10);
    const shown = lim > 0 ? items.slice(0, lim) : items;
    if (!shown.length) return E ? '<p class="empty">No items yet. Add one in the panel on the left.</p>' : '';
    return shown.map((it, j) => fn(it, `${base}.${j}`)).join('');
  }

  const R = {
    hero: (s, p) => `<div class="wrap">${t('h1', p + '.title', s.title)}${t('p', p + '.subtitle', s.subtitle, 'sub')}</div>`,
    pagehead: (s, p) => `<div class="wrap">${t('h1', p + '.title', s.title)}${t('p', p + '.text', s.text, 'sub')}</div>`,
    intro: (s, p) => `<div class="wrap">${t('h2', p + '.heading', s.heading)}${t('p', p + '.text', s.text, 'lead')}</div>`,
    figure: (s, p) => `<div class="wrap"><figure>${s.image ? `<img src="${url(s.image)}" alt="${esc(s.alt)}">` : (E ? '<p class="empty">Choose an image in the panel on the left.</p>' : '')}${t('figcaption', p + '.caption', s.caption)}</figure></div>`,
    pillars: (s, p) => `<div class="wrap"><div class="pillar-row">${list(s, p, (it, q) =>
      `<article class="pillar"><div class="pillar-txt">${t('h2', q + '.title', it.title)}${t('p', q + '.text', it.text)}</div><div class="pillar-img">${img(it.image, it.alt, 'Add a photo')}</div></article>`)}</div></div>`,
    topics: (s, p) => `<div class="wrap">${head(s, p)}<div class="grid">${list(s, p, (it, q) =>
      `<div class="topic">${t('h3', q + '.title', it.title)}${t('p', q + '.text', it.text)}</div>`)}</div>${more(s)}</div>`,
    papers: (s, p) => `<div class="wrap">${head(s, p)}${list(s, p, (it, q) =>
      `<div class="paper">${t('div', q + '.year', it.year, 'yr')}<div>${it.link && !E ? `<h3><a href="${url(it.link)}">${esc(it.title)}</a></h3>` : t('h3', q + '.title', it.title)}${t('p', q + '.authors', it.authors)}${t('p', q + '.venue', it.venue)}</div></div>`)}${more(s)}</div>`,
    news: (s, p) => `<div class="wrap">${head(s, p)}<div class="news-list">${list(s, p, (it, q) =>
      `<div class="news-item">${t('div', q + '.date', it.date, 'date')}<div>${it.link && !E ? `<h3><a href="${url(it.link)}">${esc(it.title)}</a></h3>` : t('h3', q + '.title', it.title)}${t('p', q + '.text', it.text)}</div></div>`)}</div>${more(s)}</div>`,
    experiments: (s, p) => `<div class="wrap">${head(s, p)}${list(s, p, (it, q) =>
      `<div class="exp"><div class="exp-img">${img(it.image, it.title, 'Add a photo')}</div><div>${t('h3', q + '.title', it.title)}${t('p', q + '.text', it.text)}</div></div>`)}</div>`,
    projects: (s, p) => `<div class="wrap">${head(s, p)}<div class="grid">${list(s, p, (it, q) =>
      `<div class="proj"><div class="chips">${it.level ? `<span class="chip">${esc(it.level)}</span>` : ''}${it.status ? `<span class="chip ${/open/i.test(it.status) ? 'open' : ''}">${esc(it.status)}</span>` : ''}</div>${t('h3', q + '.title', it.title)}${t('p', q + '.text', it.text)}</div>`)}</div></div>`,
    team: (s, p) => `<div class="wrap">${head(s, p)}<div class="team-grid">${list(s, p, (it, q) => {
      const inner = `<div class="ph">${it.photo ? `<img src="${url(it.photo)}" alt="${esc(it.name)}">` : esc(initials(it.name))}</div>${t('h3', q + '.name', it.name)}${t('div', q + '.role', it.role, 'role')}${t('p', q + '.bio', it.bio, 'bio')}`;
      return `<div class="person">${it.link && !E ? `<a href="${url(it.link)}">${inner}</a>` : inner}</div>`;
    })}</div>${more(s)}</div>`,
    measurement: (s, p) => `<div class="wrap meas-grid"><div class="meas-txt">${t('h2', p + '.heading', s.heading)}${t('p', p + '.text', s.text)}
      <div class="stats">${(s.items || []).map((it, j) => `<div>${t('div', `${p}.items.${j}.value`, it.value, 'big')}${t('div', `${p}.items.${j}.label`, it.label, 'lbl')}</div>`).join('')}</div></div>
      <figure class="meas-fig"><canvas aria-label="Animated illustration of a laser vibrometer scanning a vibrating membrane"></canvas>
      <div class="meas-ctl"><button type="button" class="m-play">Pause</button><label class="m-lab">Mode <input type="range" class="m-range" min="0" max="5" value="0"></label><span class="m-out" aria-live="polite"></span><button type="button" class="m-scan">Scan again</button></div>
      ${t('figcaption', p + '.caption', s.caption)}</figure></div>`,
    join: (s, p) => `<div class="wrap">${t('h2', p + '.heading', s.heading, 'huge')}<div class="join-row">${t('p', p + '.text', s.text)}${s.buttonLabel ? `<a class="btn" href="${url(s.buttonLink)}"${E ? ` data-k="${p}.buttonLabel" contenteditable="plaintext-only"` : ''}>${esc(s.buttonLabel)}</a>` : ''}</div></div>`,
    contact: (s, p) => `<div class="wrap">${t('h2', p + '.heading', s.heading)}<div>${t('address', p + '.address', s.address)}${s.email ? `<p><a href="mailto:${esc(s.email)}">${esc(s.email)}</a></p>` : ''}</div></div>`
  };

  // ---------- vibrometer scan animation ----------
  const MODES = [[1, 1], [2, 1], [2, 2], [3, 1], [3, 2], [3, 3]];
  let anims = [];
  function stopAll() { anims.forEach(a => a()); anims = []; }
  function mountMeasurement(fig) {
    const cv = fig.querySelector('canvas'), ctx = cv.getContext('2d');
    const play = fig.querySelector('.m-play'), range = fig.querySelector('.m-range'), out = fig.querySelector('.m-out'), again = fig.querySelector('.m-scan');
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const N = 15, TOTAL = N * N;
    let W = 0, H = 0, mode = 0, t = 0, scan = still ? TOTAL : 0, running = !still, started = still, raf = 0, last = 0;
    const order = []; for (let j = 0; j < N; j++) for (let k = 0; k < N; k++) order.push([j % 2 ? N - 1 - k : k, j]); // serpentine raster
    const rank = new Map(order.map(([i, j], r) => [i + ',' + j, r]));
    const mix = (a, b, f) => a.map((v, i) => Math.round(v + (b[i] - v) * f));
    const SKY = [79, 179, 232], MID = [232, 240, 248], ORG = [255, 122, 26];
    const col = z => `rgb(${(z < 0 ? mix(MID, SKY, Math.min(1, -z)) : mix(MID, ORG, Math.min(1, z))).join(',')})`;
    function label() { const [m, n] = MODES[mode]; out.textContent = `${'ABCDEF'[mode]} · mode (${m},${n}) · f / f₁₁ = ${Math.sqrt((m * m + n * n) / 2).toFixed(2)}`; }
    function size() { const r = window.devicePixelRatio || 1; W = cv.clientWidth; H = Math.round(W * 0.72); cv.style.height = H + 'px'; cv.width = W * r; cv.height = H * r; ctx.setTransform(r, 0, 0, r, 0, 0); draw(); }
    function draw() {
      if (!W) return;
      const [m, n] = MODES[mode], ratio = Math.sqrt((m * m + n * n) / 2), amp = Math.cos(2 * Math.PI * ratio * t * 0.55);
      const s = W * 0.54, cx = W * 0.47, cy = H * 0.52;
      const P = (i, j) => {
        const u = i / (N - 1) - .5, v = j / (N - 1) - .5;
        const seen = rank.get(i + ',' + j) < scan;
        const z = seen ? Math.sin(m * Math.PI * (u + .5)) * Math.sin(n * Math.PI * (v + .5)) * amp : 0;
        return { x: cx + (u - v) * s * .866, y: cy + (u + v) * s * .5 - z * s * .2, z, seen };
      };
      ctx.clearRect(0, 0, W, H);
      const g = []; for (let i = 0; i < N; i++) { g[i] = []; for (let j = 0; j < N; j++) g[i][j] = P(i, j); }
      const quads = []; for (let i = 0; i < N - 1; i++) for (let j = 0; j < N - 1; j++) quads.push([i, j]);
      quads.sort((a, b) => (a[0] + a[1]) - (b[0] + b[1]));
      ctx.lineWidth = 1;
      for (const [i, j] of quads) {
        const a = g[i][j], b = g[i + 1][j], c = g[i + 1][j + 1], d = g[i][j + 1];
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath();
        if (a.seen && b.seen && c.seen && d.seen) { ctx.fillStyle = col((a.z + b.z + c.z + d.z) / 4); ctx.fill(); ctx.strokeStyle = 'rgba(16,34,58,.35)'; }
        else ctx.strokeStyle = 'rgba(191,227,247,.28)';
        ctx.stroke();
      }
      // clamped frame
      const c0 = g[0][0], c1 = g[N - 1][0], c2 = g[N - 1][N - 1], c3 = g[0][N - 1];
      ctx.strokeStyle = '#bfe3f7'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(c0.x, c0.y); ctx.lineTo(c1.x, c1.y); ctx.lineTo(c2.x, c2.y); ctx.lineTo(c3.x, c3.y); ctx.closePath(); ctx.stroke();
      // laser head and beam while scanning
      const hx = W * 0.9, hy = H * 0.1;
      ctx.fillStyle = '#1d3a5c'; ctx.strokeStyle = '#4fb3e8'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(hx - 26, hy - 16, 52, 32, 6) : ctx.rect(hx - 26, hy - 16, 52, 32); ctx.fill(); ctx.stroke();
      if (scan < TOTAL && started) {
        const [i, j] = order[Math.floor(scan)], q = g[i][j];
        ctx.strokeStyle = 'rgba(255,60,60,.9)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(hx - 20, hy + 8); ctx.lineTo(q.x, q.y); ctx.stroke();
        ctx.fillStyle = '#ff3c3c'; ctx.beginPath(); ctx.arc(q.x, q.y, 3.5, 0, 7); ctx.fill();
      }
      ctx.fillStyle = '#bfe3f7'; ctx.font = '13px Inter, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('Scanning laser vibrometer', hx - 20, hy + 34 > H ? H - 4 : hy + 34);
      ctx.textAlign = 'left';
      ctx.fillText(scan < TOTAL ? `Scanning point ${Math.min(TOTAL, Math.floor(scan) + 1)} of ${TOTAL}` : 'Scan complete: playing back, slowed down', 12, H - 12);
    }
    function frame(now) {
      const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
      if (running) { t += dt; if (started && scan < TOTAL) scan = Math.min(TOTAL, scan + dt * 55); }
      draw(); raf = requestAnimationFrame(frame);
    }
    play.onclick = () => { running = !running; play.textContent = running ? 'Pause' : 'Play'; if (running) started = true; };
    range.oninput = () => { mode = +range.value; label(); draw(); };
    again.onclick = () => { scan = 0; started = true; if (!running) { running = true; play.textContent = 'Pause'; } };
    if (still) { play.textContent = 'Play'; }
    label();
    const ro = new ResizeObserver(size); ro.observe(cv);
    const io = new IntersectionObserver(es => { if (es[0].isIntersecting) started = true; }, { threshold: .4 }); io.observe(cv);
    raf = requestAnimationFrame(frame);
    anims.push(() => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); });
  }

  // ---------- page ----------
  function render(c, root, opts = {}) {
    stopAll();
    C = c; E = !!opts.editable; resolve = opts.resolve || (u => u);
    const site = c.site || {}, pages = c.pages || [];
    const pi = Math.max(0, opts.page ?? 0), page = pages[pi] || { sections: [] };
    if (site.accent) root.style.setProperty('--accent', site.accent);
    root.className = 'mode-' + (site.style || 'standard') + (E ? ' editing' : '');
    const nav = pages.filter((pg, i) => i > 0 && pg.enabled && pg.nav).map(pg => `<a href="#${esc(pg.id)}"${pg === page ? ' aria-current="page"' : ''}>${esc(pg.nav)}</a>`).join('');
    const body = (page.sections || []).map((s, i) => {
      if (!s.enabled) return '';
      const html = (R[s.type] || (() => ''))(s, `pages.${pi}.sections.${i}`);
      if (!E && !html.replace(/<[^>]*>/g, '').trim() && !/<img|<canvas/.test(html)) return '';
      return `<section class="${esc(s.type)}" id="${esc(s.id)}" data-i="${i}">${html}</section>`;
    }).join('');
    root.innerHTML =
      `<header class="top"><div class="wrap"><a class="brand" href="#">${esc(site.name)}<small>${esc(site.department)}</small></a><nav>${nav}</nav></div></header>` +
      `<main>${body}</main>` +
      `<footer><div class="wrap"><span>${esc(site.name)} · ${esc(site.department)}</span>${site.email ? `<a href="mailto:${esc(site.email)}">${esc(site.email)}</a>` : ''}</div></footer>`;
    root.querySelectorAll('.meas-fig').forEach(mountMeasurement);
    if (!E) document.title = (pi > 0 ? page.nav + ' · ' : '') + (site.name || 'Lab');
  }

  window.LabSite = { render, esc, SHARED };
})();
