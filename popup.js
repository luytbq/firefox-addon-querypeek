// ── State ─────────────────────────────────────────────────
let currentUrl = '';
let params = [];         // [{ key, value }] — all params from current URL
let starred = new Set(); // keys pinned to top (persisted)
let hidden  = new Set(); // keys suppressed from list (persisted)

// ── Boot ──────────────────────────────────────────────────
async function init() {
  // Load version
  try {
    const manifest = await fetch(browser.runtime.getURL('manifest.json')).then(r => r.json());
    document.getElementById('versionBadge').textContent = `v${manifest.version}`;
  } catch { /* version badge stays default */ }

  try {
    const stored = await browser.storage.local.get(['starred', 'hidden']);
    starred = new Set(stored.starred || []);
    hidden  = new Set(stored.hidden  || []);
  } catch { /* storage unavailable, continue without */ }

  try {
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    currentUrl = tab.url;
    parseUrl(currentUrl);
  } catch {
    showToast('Could not read tab URL', true);
  }

  render();
}

init();

// ── Persistence ───────────────────────────────────────────
async function savePrefs() {
  try {
    await browser.storage.local.set({
      starred: [...starred],
      hidden:  [...hidden],
    });
  } catch { /* silently ignore */ }
}

// ── URL helpers ───────────────────────────────────────────
function parseUrl(url) {
  try {
    const u = new URL(url);
    params = [];
    u.searchParams.forEach((value, key) => params.push({ key, value }));
  } catch { params = []; }
}

function buildUrl() {
  try {
    const u = new URL(currentUrl);
    u.search = '';
    params.forEach(p => u.searchParams.append(p.key, p.value));
    return u.toString();
  } catch { return currentUrl; }
}

function buildQueryString() {
  return params
    .map(p => `${encodeURIComponent(p.key)}=${encodeURIComponent(p.value)}`)
    .join('&');
}

// ── Render — main view ────────────────────────────────────
function render() {
  const filter = document.getElementById('searchInput').value.toLowerCase();

  document.getElementById('urlDisplay').textContent = currentUrl || '—';
  document.getElementById('paramCount').textContent =
    `${params.length} param${params.length !== 1 ? 's' : ''}`;

  // Visible: not hidden, matches filter, starred float to top
  const visible = params
    .filter(p => !hidden.has(p.key))
    .filter(p =>
      !filter ||
      p.key.toLowerCase().includes(filter) ||
      p.value.toLowerCase().includes(filter)
    )
    .sort((a, b) => {
      const as = starred.has(a.key), bs = starred.has(b.key);
      if (as && !bs) return -1;
      if (!as && bs) return 1;
      return 0;
    });

  // Hidden notice
  const hiddenOnPage = params.filter(p => hidden.has(p.key));
  const notice = document.getElementById('hiddenNotice');
  if (hiddenOnPage.length > 0) {
    notice.style.display = 'flex';
    document.getElementById('hiddenNoticeText').textContent =
      `${hiddenOnPage.length} key${hiddenOnPage.length > 1 ? 's' : ''} hidden on this page`;
  } else {
    notice.style.display = 'none';
  }

  const list    = document.getElementById('paramsList');
  const empty   = document.getElementById('emptyState');
  const noMatch = document.getElementById('noMatch');
  list.innerHTML = '';

  if (params.length === 0) {
    empty.style.display = 'block';
    noMatch.style.display = 'none';
    list.style.display = 'none';
    return;
  }

  empty.style.display = 'none';

  if (visible.length === 0) {
    const allHidden = params.every(p => hidden.has(p.key));
    if (!allHidden) {
      noMatch.style.display = 'block';
      document.getElementById('searchTerm').textContent = filter;
    } else {
      noMatch.style.display = 'none';
    }
    list.style.display = 'none';
    return;
  }

  noMatch.style.display = 'none';
  list.style.display = 'block';

  visible.forEach(param => {
    const idx       = params.indexOf(param);
    const isStarred = starred.has(param.key);

    const row = document.createElement('div');
    row.className = 'param-row' + (isStarred ? ' is-starred' : '');
    row.innerHTML = `
      <button class="param-star ${isStarred ? 'starred' : ''}" data-key="${escHtml(param.key)}" title="${isStarred ? 'Unstar' : 'Star'} key">
        <svg width="11" height="11" viewBox="0 0 24 24"
          fill="${isStarred ? '#f5c542' : 'none'}"
          stroke="${isStarred ? '#f5c542' : 'currentColor'}"
          stroke-width="1.5">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
        </svg>
      </button>
      <div class="param-key" title="${escHtml(param.key)}">${highlight(escHtml(param.key), filter)}</div>
      <div class="param-value-wrap">
        <input class="param-value" value="${escHtml(param.value)}"
          data-idx="${idx}" title="${escHtml(param.value)}" spellcheck="false" />
      </div>
      <div class="row-actions">
        <button class="row-btn copy-btn" data-idx="${idx}" title="Copy value">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
        </button>
        <button class="row-btn hide-btn" data-key="${escHtml(param.key)}" title="Hide this key">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
        </button>
        <button class="row-btn delete-btn" data-idx="${idx}" title="Remove param from URL">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
    `;
    list.appendChild(row);
  });

  list.querySelectorAll('.param-star').forEach(btn => {
    btn.addEventListener('click', e => {
      const key = e.currentTarget.dataset.key;
      if (starred.has(key)) { starred.delete(key); } else { starred.add(key); }
      savePrefs();
      render();
    });
  });

  list.querySelectorAll('.param-value').forEach(input => {
    input.addEventListener('change', e => {
      params[+e.target.dataset.idx].value = e.target.value;
    });
  });

  list.querySelectorAll('.copy-btn').forEach(btn => {
    btn.addEventListener('click', e => {
      const i = +e.currentTarget.dataset.idx;
      copyText(params[i].value);
      showToast(`Copied "${params[i].key}" value`);
    });
  });

  list.querySelectorAll('.hide-btn').forEach(btn => {
    btn.addEventListener('click', e => {
      const key = e.currentTarget.dataset.key;
      hidden.add(key);
      savePrefs();
      render();
      showToast(`"${key}" hidden`);
    });
  });

  list.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', e => {
      params.splice(+e.currentTarget.dataset.idx, 1);
      render();
    });
  });
}

// ── Render — manage view ──────────────────────────────────
function renderManage() {
  // Starred
  const starredList = document.getElementById('starredList');
  const starredArr  = [...starred];
  document.getElementById('starredCount').textContent = starredArr.length;
  starredList.innerHTML = '';

  if (starredArr.length === 0) {
    starredList.innerHTML = '<div class="manage-empty">No starred keys yet. Star a key from the main view.</div>';
  } else {
    starredArr.forEach(key => {
      const row = document.createElement('div');
      row.className = 'manage-row';
      row.innerHTML = `
        <span class="manage-row-key starred-key">${escHtml(key)}</span>
        <button class="manage-row-btn unstar" data-key="${escHtml(key)}">★ Unstar</button>
      `;
      starredList.appendChild(row);
    });
    starredList.querySelectorAll('.unstar').forEach(btn => {
      btn.addEventListener('click', e => {
        starred.delete(e.currentTarget.dataset.key);
        savePrefs();
        renderManage();
        showToast('Unstarred');
      });
    });
  }

  // Hidden
  const hiddenList = document.getElementById('hiddenList');
  const hiddenArr  = [...hidden];
  document.getElementById('hiddenCount').textContent = hiddenArr.length;
  hiddenList.innerHTML = '';

  if (hiddenArr.length === 0) {
    hiddenList.innerHTML = '<div class="manage-empty">No hidden keys. Hide a key from the main view to suppress it.</div>';
  } else {
    hiddenArr.forEach(key => {
      const row = document.createElement('div');
      row.className = 'manage-row';
      row.innerHTML = `
        <span class="manage-row-key hidden-key">${escHtml(key)}</span>
        <button class="manage-row-btn unhide" data-key="${escHtml(key)}">Unhide</button>
      `;
      hiddenList.appendChild(row);
    });
    hiddenList.querySelectorAll('.unhide').forEach(btn => {
      btn.addEventListener('click', e => {
        hidden.delete(e.currentTarget.dataset.key);
        savePrefs();
        renderManage();
        render();
        showToast('Key restored');
      });
    });
  }
}

// ── View switching ────────────────────────────────────────
function showMain() {
  document.getElementById('viewMain').style.display = 'block';
  document.getElementById('viewManage').style.display = 'none';
  render();
}

function showManage() {
  document.getElementById('viewMain').style.display = 'none';
  document.getElementById('viewManage').style.display = 'block';
  renderManage();
}

document.getElementById('btnOpenManage').addEventListener('click', showManage);
document.getElementById('btnBack').addEventListener('click', showMain);
document.getElementById('btnGoManage').addEventListener('click', showManage);

// ── Main view events ──────────────────────────────────────
document.getElementById('searchInput').addEventListener('input', render);

document.getElementById('btnCopyAll').addEventListener('click', () => {
  const obj = {};
  params.forEach(p => {
    obj[p.key] = obj[p.key] !== undefined ? [].concat(obj[p.key], p.value) : p.value;
  });
  copyText(JSON.stringify(obj, null, 2));
  showToast('Copied as JSON ✓');
});

document.getElementById('btnCopyUrl').addEventListener('click', () => {
  copyText(buildUrl());
  showToast('URL copied ✓');
});

document.getElementById('btnCopyJson').addEventListener('click', () => {
  const obj = {};
  params.forEach(p => {
    obj[p.key] = obj[p.key] !== undefined ? [].concat(obj[p.key], p.value) : p.value;
  });
  copyText(JSON.stringify(obj, null, 2));
  showToast('Copied as JSON ✓');
});

document.getElementById('btnCopyQuery').addEventListener('click', () => {
  const qs = buildQueryString();
  copyText(qs ? '?' + qs : '');
  showToast('Query string copied ✓');
});

document.getElementById('btnClearAll').addEventListener('click', () => {
  if (!params.length) return;
  params = [];
  render();
  showToast('All params cleared');
});

document.getElementById('btnAdd').addEventListener('click', addParam);
document.getElementById('newValue').addEventListener('keydown', e => { if (e.key === 'Enter') addParam(); });
document.getElementById('newKey').addEventListener('keydown', e => { if (e.key === 'Enter') document.getElementById('newValue').focus(); });

function addParam() {
  const key   = document.getElementById('newKey').value.trim();
  const value = document.getElementById('newValue').value.trim();
  if (!key) { showToast('Key is required', true); return; }
  params.push({ key, value });
  document.getElementById('newKey').value   = '';
  document.getElementById('newValue').value = '';
  render();
  showToast(`Added "${key}" ✓`);
}

document.getElementById('btnNavigate').addEventListener('click', () => {
  browser.tabs.update({ url: buildUrl() });
  showToast('Navigating…');
});

document.getElementById('btnOpenNew').addEventListener('click', () => {
  browser.tabs.create({ url: buildUrl() });
  showToast('Opened in new tab ✓');
});

// ── Helpers ───────────────────────────────────────────────
function escHtml(s) {
  return String(s)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;')
    .replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function highlight(text, filter) {
  if (!filter) return text;
  const re = new RegExp(`(${filter.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')})`, 'gi');
  return text.replace(re, '<mark style="background:rgba(127,255,110,0.25);color:#7fff6e;border-radius:2px">$1</mark>');
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  }
}

let toastTimer;
function showToast(msg, isError = false) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.className = 'toast show' + (isError ? ' error' : '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.className = 'toast'; }, 2000);
}
