// Admin editor: edits content.json, previews it live, and publishes it to GitHub.
{
  const $ = s => document.querySelector(s), esc = LabSite.esc;
  const root = $('#site'), pane = root.parentElement;
  let LOCAL = false, C = null, pg = 0, sel = -1, hist = [], fut = [], burst = null, dragFrom = null;
  const blobs = {}; // freshly uploaded image path -> data URL, so the preview shows it before Pages redeploys

  const LABEL = { pagehead: 'Page title', pillars: 'Three boxes', news: 'News', measurement: 'Measurement animation', hero: 'Big title', intro: 'Text block', figure: 'Image', topics: 'Topics', papers: 'Papers', experiments: 'Experiments', projects: 'Available projects', team: 'Team', join: 'Call to action', contact: 'Contact' };
  const ITEM = {
    pillars: { title: 'New box', text: '', image: '', alt: '' },
    measurement: { value: '', label: '' },
    news: { date: '', title: 'New item', text: '', link: '' },
    topics: { title: 'New topic', text: '' },
    papers: { year: '', title: 'New paper', authors: '', venue: '', link: '' },
    experiments: { title: 'New experiment', text: '', image: '' },
    projects: { title: 'New project', text: '', level: 'MSc', status: 'Open' },
    team: { name: 'New member', role: '', bio: '', photo: '', link: '' }
  };
  const NEW = {
    pagehead: { title: 'Page title', text: '' }, pillars: { items: [] }, news: { heading: 'News', intro: '', limit: '', linkLabel: '', linkTo: '' },
    measurement: { heading: 'A measurement', text: '', caption: 'Illustration, not measured data.', items: [] },
    hero: { title: 'Big title', subtitle: '' }, intro: { heading: 'Heading', text: 'Write something here.' },
    figure: { image: '', alt: '', caption: '' }, topics: { heading: 'Topics', items: [] },
    papers: { heading: 'Papers', intro: '', limit: '' }, experiments: { heading: 'Experiments', items: [] },
    projects: { heading: 'Available projects', intro: '' }, team: { heading: 'Team', intro: '' },
    join: { heading: 'Join us', text: '', buttonLabel: 'Get in touch', buttonLink: '#contact' },
    contact: { heading: 'Contact', address: '', email: '' }
  };
  const LONG = /^(text|bio|intro|address|caption|alt|note)$/, IMG = /^(image|photo)$/;
  const NICE = { limit: 'Show at most (empty = all)', linkLabel: 'Link text (e.g. All news)', linkTo: 'Link target (e.g. #news)', nav: 'Menu label', id: 'Link name (#…)', buttonLabel: 'Button text', buttonLink: 'Button link', alt: 'Image description (for screen readers)', note: 'Small note' };

  const store = {
    get: k => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
    del: k => { try { localStorage.removeItem(k); } catch {} }
  };
  const status = (m, err) => { const s = $('#status'); s.textContent = m; s.className = err ? 'err' : ''; };

  // ---- state ----
  function setP(p, v) { const ks = p.split('.'), last = ks.pop(); ks.reduce((o, k) => o[k], C)[last] = v; }
  function snapshot() { hist.push(JSON.stringify(C)); if (hist.length > 150) hist.shift(); fut = []; }
  function changed() { store.set('labDraft', JSON.stringify(C)); status('Unpublished changes'); }
  function typing() { if (!burst) snapshot(); clearTimeout(burst); burst = setTimeout(() => burst = null, 900); }
  function act(fn) { snapshot(); fn(); changed(); all(); }
  const secs = () => C.pages[pg].sections;
  function clamp() { if (pg >= C.pages.length) pg = C.pages.length - 1; if (sel >= secs().length) sel = secs().length - 1; }
  function undo() { if (!hist.length) return; fut.push(JSON.stringify(C)); C = JSON.parse(hist.pop()); clamp(); changed(); all(); }
  function redo() { if (!fut.length) return; hist.push(JSON.stringify(C)); C = JSON.parse(fut.pop()); clamp(); changed(); all(); }

  // ---- rendering ----
  function all() { renderPreview(); renderList(); renderEditor(); }
  function renderPreview() {
    const y = pane.scrollTop;
    LabSite.render(C, root, { editable: true, page: pg, resolve: u => blobs[u] || u });
    markSel(); pane.scrollTop = y;
  }
  function markSel() { root.querySelectorAll('section').forEach(s => s.classList.toggle('sel', +s.dataset.i === sel)); }

  function renderList() {
    $('#pages').innerHTML = C.pages.map((p, i) => `<li data-p="${i}" class="${i === pg ? 'on' : ''} ${p.enabled ? '' : 'off'}"><span class="nm">${esc(p.nav || p.id)}</span>${i ? `<label class="sw" title="Show this page"><input type="checkbox" data-ptog ${p.enabled ? 'checked' : ''} aria-label="Show the ${esc(p.nav)} page"><span></span></label>` : ''}</li>`).join('');
    $('#list').innerHTML =
      `<li data-i="-1" class="${sel === -1 ? 'on' : ''}"><span class="grip">·</span><span class="nm">${pg ? 'Page settings' : 'Site settings'} <small>${pg ? 'menu label, link' : 'name, colour, style'}</small></span></li>` +
      secs().map((s, i) => `<li draggable="true" data-i="${i}" class="${i === sel ? 'on' : ''} ${s.enabled ? '' : 'off'}">
        <span class="grip" aria-hidden="true">⋮⋮</span>
        <span class="nm">${esc(LABEL[s.type] || s.type)} <small>${esc(s.heading || s.title || '')}</small></span>
        <button class="mv" data-mv="-1" aria-label="Move up">↑</button><button class="mv" data-mv="1" aria-label="Move down">↓</button>
        <label class="sw" title="Show on site"><input type="checkbox" data-tog ${s.enabled ? 'checked' : ''} aria-label="Show ${esc(LABEL[s.type] || s.type)} on the site"><span></span></label>
      </li>`).join('');
  }

  function field(path, key, val) {
    const lab = esc(NICE[key] || key[0].toUpperCase() + key.slice(1));
    if (IMG.test(key)) return `<label>${lab}<span class="img-row"><input type="text" data-k="${path}" value="${esc(val)}" placeholder="assets/uploads/photo.jpg"><button type="button" data-up="${path}">Upload</button></span></label>`;
    if (LONG.test(key)) return `<label>${lab}<textarea data-k="${path}">${esc(val)}</textarea></label>`;
    return `<label>${lab}<input type="text" data-k="${path}" value="${esc(val)}"></label>`;
  }

  function renderEditor() {
    const ed = $('#editor');
    if (sel === -1 && pg > 0) {
      const P = C.pages[pg];
      ed.innerHTML = `<h3>Page settings</h3>
        <label>Menu label<input type="text" data-k="pages.${pg}.nav" value="${esc(P.nav)}"></label>
        <label>Link name (the page opens at #…)<input type="text" data-k="pages.${pg}.id" value="${esc(P.id)}"></label>
        <p class="hint">Use the switch next to the page name above to hide or show the whole page.</p>
        <p><button data-delpage class="danger">Delete this page</button></p>`;
      return;
    }
    if (sel === -1) {
      const s = C.site;
      ed.innerHTML = `<h3>Site settings</h3>
        <label>Lab name<input type="text" data-k="site.name" value="${esc(s.name)}"></label>
        <label>Department<input type="text" data-k="site.department" value="${esc(s.department)}"></label>
        <label>Contact email (footer)<input type="text" data-k="site.email" value="${esc(s.email)}"></label>
        <label>Accent colour<input type="color" data-k="site.accent" value="${esc(s.accent || '#ff7a1a')}"></label>
        <label>Style<select data-k="site.style"><option value="standard">Standard: deep blue title band</option><option value="minimal">Minimal: white, lines only</option></select></label>`;
      ed.querySelector('select').value = s.style || 'standard';
      return;
    }
    const s = secs()[sel], p = `pages.${pg}.sections.${sel}`;
    let h = `<h3>${esc(LABEL[s.type] || s.type)}</h3>` + field(p + '.id', 'id', s.id);
    for (const [k, v] of Object.entries(s)) if (!['id', 'type', 'enabled', 'nav', 'items'].includes(k)) h += field(p + '.' + k, k, v);
    if (ITEM[s.type]) {
      h += `<h3>Items</h3>`;
      const shared = LabSite.SHARED[s.type], items = shared ? (C.data[s.type] = C.data[s.type] || []) : (s.items || []);
      if (shared) h += `<p class="hint">These ${esc(s.type)} are shared: editing them here changes them everywhere this list appears.</p>`;
      items.forEach((it, j) => {
        const q = shared ? `data.${s.type}.${j}` : `${p}.items.${j}`;
        h += `<div class="item"><div class="ih"><span>${j + 1}. ${esc(it.title || it.name || '')}</span>
          <button data-im="${j}" data-d="-1" aria-label="Move item up">↑</button><button data-im="${j}" data-d="1" aria-label="Move item down">↓</button>
          <button data-rm="${j}" class="danger">Remove</button></div>
          ${Object.keys(ITEM[s.type]).map(k => field(q + '.' + k, k, it[k] ?? '')).join('')}</div>`;
      });
      h += `<p><button data-additem>Add item</button></p>`;
    }
    h += `<p><button data-delsec class="danger">Delete this section</button></p>`;
    ed.innerHTML = h;
  }

  function select(i, scroll) {
    sel = i; renderList(); renderEditor(); markSel();
    if (scroll && i >= 0) root.querySelector(`section[data-i="${i}"]`)?.scrollIntoView({ block: 'start' });
  }
  function moveSection(from, to) {
    if (to < 0 || to >= secs().length || from === to) return;
    act(() => { const S = secs(); const [s] = S.splice(from, 1); S.splice(to, 0, s); if (sel === from) sel = to; else if (sel > from && sel <= to) sel--; else if (sel < from && sel >= to) sel++; });
  }

  // ---- pages ----
  const pl = $('#pages');
  pl.addEventListener('click', e => { const li = e.target.closest('li'); if (!li || e.target.closest('.sw')) return; pg = +li.dataset.p; sel = -1; all(); pane.scrollTop = 0; });
  pl.addEventListener('change', e => { if (!e.target.matches('[data-ptog]')) return; const k = +e.target.closest('li').dataset.p; act(() => C.pages[k].enabled = e.target.checked); });
  $('#addPage').addEventListener('click', () => {
    let id = 'page', n = 2; while (C.pages.some(p => p.id === id)) id = 'page-' + n++;
    act(() => { C.pages.push({ id, nav: 'New page', enabled: true, sections: [{ id: id + '-head', type: 'pagehead', enabled: true, title: 'New page', text: '' }] }); pg = C.pages.length - 1; sel = -1; });
  });

  // ---- section list ----
  const list = $('#list');
  list.addEventListener('click', e => {
    const li = e.target.closest('li'); if (!li) return; const i = +li.dataset.i;
    const mv = e.target.closest('[data-mv]');
    if (mv) return moveSection(i, i + +mv.dataset.mv);
    if (e.target.closest('.sw')) return;
    select(i, true);
  });
  list.addEventListener('change', e => {
    if (!e.target.matches('[data-tog]')) return;
    const i = +e.target.closest('li').dataset.i;
    act(() => secs()[i].enabled = e.target.checked);
  });
  list.addEventListener('dragstart', e => { const li = e.target.closest('li'); dragFrom = +li.dataset.i; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(dragFrom)); });
  list.addEventListener('dragover', e => { const li = e.target.closest('li[draggable]'); if (!li || dragFrom === null) return; e.preventDefault(); list.querySelectorAll('.over').forEach(x => x.classList.remove('over')); li.classList.add('over'); });
  list.addEventListener('dragleave', e => e.target.closest?.('li')?.classList.remove('over'));
  list.addEventListener('drop', e => { const li = e.target.closest('li[draggable]'); if (!li || dragFrom === null) return; e.preventDefault(); const to = +li.dataset.i, from = dragFrom; dragFrom = null; moveSection(from, to); });
  list.addEventListener('dragend', () => { dragFrom = null; list.querySelectorAll('.over').forEach(x => x.classList.remove('over')); });

  $('#addBtn').addEventListener('click', () => {
    const type = $('#addType').value, base = structuredClone(NEW[type]);
    let id = type, n = 2; while (secs().some(s => s.id === id)) id = type + '-' + n++;
    const at = sel >= 0 ? sel + 1 : secs().length;
    act(() => { secs().splice(at, 0, { id, type, enabled: true, ...base }); sel = at; });
    select(at, true);
  });

  // ---- form editor ----
  const ed = $('#editor');
  ed.addEventListener('input', e => {
    const k = e.target.dataset.k; if (!k) return;
    typing(); setP(k, e.target.value); changed(); renderPreview();
  });
  // refresh list labels in place (rebuilding the list here would swallow the click that caused the blur)
  function labels() {
    list.querySelectorAll('li[data-i]').forEach(li => { const x = secs()[+li.dataset.i], sm = li.querySelector('.nm small'); if (x && sm) sm.textContent = x.heading || x.title || ''; });
    $('#pages').querySelectorAll('li[data-p]').forEach(li => { const p = C.pages[+li.dataset.p]; if (p) li.querySelector('.nm').textContent = p.nav || p.id; });
  }
  ed.addEventListener('change', e => { if (e.target.dataset.k) labels(); });
  ed.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-delpage')) { const k = pg; act(() => { C.pages.splice(k, 1); pg = 0; sel = -1; }); return status('Page deleted. Press Undo to bring it back.'); }
    const s = secs()[sel], items = s && (LabSite.SHARED[s.type] ? C.data[s.type] : s.items);
    if (b.dataset.up) return upload(b.dataset.up);
    if (b.dataset.im) { const j = +b.dataset.im, k = j + +b.dataset.d; if (k < 0 || k >= items.length) return; return act(() => { const [x] = items.splice(j, 1); items.splice(k, 0, x); }); }
    if (b.dataset.rm) return act(() => items.splice(+b.dataset.rm, 1));
    if (b.hasAttribute('data-additem')) return act(() => { if (LabSite.SHARED[s.type]) C.data[s.type].push(structuredClone(ITEM[s.type])); else (s.items = s.items || []).push(structuredClone(ITEM[s.type])); });
    if (b.hasAttribute('data-delsec')) { act(() => { secs().splice(sel, 1); clamp(); }); status('Section deleted. Press Undo to bring it back.'); }
  });

  // ---- inline editing in the preview ----
  root.addEventListener('input', e => {
    const el = e.target.closest('[data-k]'); if (!el) return;
    typing(); setP(el.dataset.k, el.textContent); changed();
    const f = ed.querySelector(`[data-k="${el.dataset.k}"]`); if (f) f.value = el.textContent;
  });
  root.addEventListener('focusout', e => { if (e.target.closest?.('[data-k]')) labels(); });
  root.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.closest('[data-k]') && !e.target.closest('address, .lead, .bio, p')) { e.preventDefault(); e.target.blur(); } });
  root.addEventListener('click', e => {
    const a = e.target.closest('a');
    if (a) { e.preventDefault(); if (!a.isContentEditable && !e.target.closest('[data-k]')) { const id = (a.getAttribute('href') || '').slice(1); const k = id ? C.pages.findIndex(p => p.id === id) : 0; if (k >= 0) { pg = k; sel = -1; all(); pane.scrollTop = 0; } } return; }
    const s = e.target.closest('section[data-i]'); if (s && +s.dataset.i !== sel) select(+s.dataset.i, false);
  });

  // ---- images ----
  const fi = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*' });
  async function shrink(f) {
    const asURL = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); });
    if (/svg|gif/.test(f.type)) return asURL(f);
    const img = await createImageBitmap(f), k = Math.min(1, 1600 / Math.max(img.width, img.height));
    const cv = Object.assign(document.createElement('canvas'), { width: Math.round(img.width * k), height: Math.round(img.height * k) });
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
    return cv.toDataURL('image/jpeg', .85);
  }
  function upload(path) {
    fi.onchange = async () => {
      const f = fi.files[0]; fi.value = ''; if (!f) return;
      let data; try { data = await shrink(f); } catch { return status('Could not read that image.', true); }
      const c = cfg();
      if (LOCAL) {
        const name = 'assets/uploads/' + Date.now() + '-' + f.name.replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) + (data.startsWith('data:image/jpeg') ? '.jpg' : '.' + (f.name.split('.').pop() || 'img').toLowerCase());
        try { await saveLocal(name, dataBytes(data)); blobs[name] = data; act(() => setP(path, name)); status('Image saved to ' + name + '. Press Save to keep the page change.'); }
        catch (e) { status('Could not save the image: ' + e.message, true); }
        return;
      }
      if (!c) { act(() => setP(path, data)); return status('Image added inside content.json. Connect GitHub to store images as separate files.'); }
      const ext = data.startsWith('data:image/jpeg') ? '.jpg' : '.' + (f.name.split('.').pop() || 'img');
      const name = 'assets/uploads/' + Date.now() + '-' + f.name.replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) + ext;
      status('Uploading image…');
      try { await putFile(c, name, data.split(',')[1], 'Upload ' + f.name); blobs[name] = data; act(() => setP(path, name)); status('Image uploaded. Press Publish to save the page change.'); }
      catch (e) { status(netMsg(e, 'Upload failed'), true); }
    };
    fi.click();
  }

  // ---- local server (serve.ps1 / serve.py) ----
  async function saveLocal(path, bytes) {
    const r = await fetch('__save?path=' + encodeURIComponent(path), { method: 'POST', headers: { 'X-Lab-Admin': '1' }, body: bytes });
    if (!r.ok) throw new Error(await r.text());
  }
  const dataBytes = d => Uint8Array.from(atob(d.split(',')[1]), c => c.charCodeAt(0));

  // ---- GitHub ----
  function cfg() { try { const c = JSON.parse(store.get('labGh') || 'null'); return c && c.owner && c.repo && c.token ? c : null; } catch { return null; } }
  async function gh(c, path, opt = {}) {
    const u = `https://api.github.com/repos/${encodeURIComponent(c.owner)}/${encodeURIComponent(c.repo)}/contents/${path}` + (opt.method ? '' : '?ref=' + encodeURIComponent(c.branch || 'main'));
    const r = await fetch(u, { method: opt.method || 'GET', headers: { Authorization: 'Bearer ' + c.token, Accept: 'application/vnd.github+json' }, body: opt.body, cache: 'no-store' });
    if (r.status === 404 && !opt.method) return null;
    if (!r.ok) { let m = 'GitHub said ' + r.status; try { m = (await r.json()).message || m; } catch {} throw new Error(m); }
    return r.json();
  }
  async function putFile(c, path, b64data, message) {
    const cur = await gh(c, path);
    return gh(c, path, { method: 'PUT', body: JSON.stringify({ message, content: b64data, branch: c.branch || 'main', ...(cur ? { sha: cur.sha } : {}) }) });
  }
  const b64 = s => { const b = new TextEncoder().encode(s); let x = ''; for (let i = 0; i < b.length; i += 0x8000) x += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(x); };
  const netMsg = (e, what) => e instanceof TypeError ? `${what}: GitHub can't be reached from this preview. It works on the admin page of your GitHub Pages site. For now, use Copy JSON.` : `${what}: ${e.message}`;

  async function publish() {
    if (LOCAL) {
      try { await saveLocal('content.json', new TextEncoder().encode(JSON.stringify(C, null, 2) + '\n')); store.del('labDraft'); status('Saved to content.json on this computer. Refresh the site tab to see it.'); }
      catch (e) { status('Save failed: ' + e.message + '. Is the site window still open?', true); }
      return;
    }
    const c = cfg(); if (!c) { openSettings(); return status('Add your GitHub details first.'); }
    status('Publishing…');
    try { await putFile(c, 'content.json', b64(JSON.stringify(C, null, 2) + '\n'), 'Update site content from admin'); store.del('labDraft'); status('Published. The live site updates in a minute or two.'); }
    catch (e) { status(netMsg(e, 'Publish failed'), true); }
  }
  $('#publish').addEventListener('click', publish);
  document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); publish(); } });

  const dlg = $('#settings'), F = ['owner', 'repo', 'branch', 'token'];
  function openSettings() {
    const c = (() => { try { return JSON.parse(store.get('labGh') || '{}'); } catch { return {}; } })();
    F.forEach(k => $('#gh' + k[0].toUpperCase() + k.slice(1)).value = c[k] || (k === 'branch' ? 'main' : ''));
    if (!c.owner && /github\.io$/.test(location.hostname)) { $('#ghOwner').value = location.hostname.split('.')[0]; $('#ghRepo').value = location.pathname.split('/')[1] || ''; }
    dlg.showModal();
  }
  $('#settingsBtn').addEventListener('click', openSettings);
  dlg.addEventListener('close', () => {
    if (dlg.returnValue !== 'ok') return;
    const c = {}; F.forEach(k => c[k] = $('#gh' + k[0].toUpperCase() + k.slice(1)).value.trim());
    store.set('labGh', JSON.stringify(c)); status('GitHub settings saved in this browser.');
  });

  // ---- toolbar ----
  $('#undo').addEventListener('click', undo);
  $('#redo').addEventListener('click', redo);
  document.addEventListener('keydown', e => {
    if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'z') return;
    const a = document.activeElement; if (a && (a.isContentEditable || /INPUT|TEXTAREA/.test(a.tagName))) return;
    e.preventDefault(); e.shiftKey ? redo() : undo();
  });
  $('#copy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(JSON.stringify(C, null, 2)); status('Copied. Paste it over content.json in your repository.'); }
    catch { status('Copy was blocked by the browser.', true); }
  });
  $('#download').addEventListener('click', () => {
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([JSON.stringify(C, null, 2)], { type: 'application/json' })), download: 'content.json' });
    a.click(); status('Downloaded content.json. If nothing appeared, use Copy JSON.');
  });

  // ---- load ----
  fetch('content.json', { cache: 'no-store' }).then(r => r.json()).then(data => {
    C = data; all(); status('Ready');
    fetch('__ping', { cache: 'no-store' }).then(r => r.ok ? r.text() : '').then(t => {
      if (t !== 'ok') return;
      LOCAL = true; $('#publish').textContent = 'Save'; $('#settingsBtn').hidden = true;
      status('Local mode: Save (Ctrl+S) writes to the files on this computer.');
    }).catch(() => {});
    const d = store.get('labDraft');
    if (d && d !== JSON.stringify(data)) {
      $('#draftBar').hidden = false;
      $('#restore').onclick = () => { snapshot(); try { C = JSON.parse(d); } catch {} clamp(); all(); $('#draftBar').hidden = true; status('Draft restored. Publish when ready.'); };
      $('#discard').onclick = () => { store.del('labDraft'); $('#draftBar').hidden = true; };
    }
  }).catch(() => status('Could not load content.json.', true));
}
