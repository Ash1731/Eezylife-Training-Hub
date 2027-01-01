import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const extDir = path.join(rootDir, 'chrome-extension');
const outFile = path.join(rootDir, 'client', 'public', 'eezylife-amazon.user.js');
const payloadOutFile = path.join(rootDir, 'client', 'public', 'eezylife-amazon-payload.json');
const zipOutFile = path.join(rootDir, 'client', 'public', 'eezylife-amazon-extension.zip');
const serverMetaFile = path.join(rootDir, 'server', 'src', 'extension-meta.json');

const manifest = JSON.parse(fs.readFileSync(path.join(extDir, 'manifest.json'), 'utf8'));
const EXT_VERSION = String(manifest.version || '2.0.39').trim();

const contentCss = fs.readFileSync(path.join(extDir, 'content.css'), 'utf8');
const indiaMapJs = fs.readFileSync(path.join(extDir, 'india-map.js'), 'utf8');
const contentJs = fs.readFileSync(path.join(extDir, 'content.js'), 'utf8');
const logoPath = path.join(rootDir, 'client', 'public', 'eezylife-logo.png');
const logoDataUri = `data:image/png;base64,${fs.readFileSync(logoPath).toString('base64')}`;

const extraCss = `
#eezy-login-backdrop {
  position: fixed;
  inset: 0;
  z-index: 2147483647;
  background: rgba(11, 28, 44, 0.56);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
}
#eezy-login-card {
  width: 100%;
  max-width: 390px;
  background: #ffffff;
  border-radius: 14px;
  overflow: hidden;
  box-shadow: 0 24px 60px rgba(11, 28, 44, 0.35);
  border: 1px solid #d7e2ed;
  color: #0b1c2c;
}
#eezy-login-card .ezl-head {
  background: linear-gradient(135deg, #2E1A2E 0%, #563054 55%, #7D4A78 100%);
  color: #ffffff;
  padding: 16px 18px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
#eezy-login-card .ezl-brand {
  display: flex;
  align-items: center;
  gap: 10px;
}
#eezy-login-card .ezl-logo-pill {
  background: #ffffff;
  border-radius: 8px;
  padding: 4px 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
#eezy-login-card .ezl-logo-pill img {
  height: 22px;
  width: auto;
  display: block;
}
#eezy-login-card .ezl-brand strong {
  display: block;
  font-size: 15px;
  line-height: 1.2;
}
#eezy-login-card .ezl-brand small {
  display: block;
  font-size: 11px;
  color: #cbd5e1;
}
#eezy-login-card .ezl-close {
  background: rgba(255, 255, 255, 0.14);
  border: 0;
  color: #ffffff;
  width: 28px;
  height: 28px;
  border-radius: 7px;
  font-size: 18px;
  line-height: 1;
  cursor: pointer;
}
#eezy-login-card .ezl-close:hover {
  background: rgba(255, 255, 255, 0.24);
}
#eezy-login-card .ezl-body {
  padding: 18px;
  display: grid;
  gap: 11px;
}
#eezy-login-card label {
  display: block;
  font-size: 12px;
  font-weight: 700;
  color: #334155;
  margin-bottom: 4px;
}
#eezy-login-card input {
  width: 100%;
  box-sizing: border-box;
  padding: 9px 11px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  font-size: 13px;
  color: #0b1c2c;
  background: #ffffff;
}
#eezy-login-card input:focus {
  outline: none;
  border-color: #1f6fa8;
  box-shadow: 0 0 0 3px rgba(31, 111, 168, 0.16);
}
#eezy-login-card .ezl-submit {
  width: 100%;
  padding: 10px 14px;
  border: 0;
  border-radius: 9px;
  background: #1f6fa8;
  color: #ffffff;
  font-weight: 700;
  font-size: 13px;
  cursor: pointer;
  margin-top: 2px;
}
#eezy-login-card .ezl-submit:hover:not(:disabled) {
  background: #175987;
}
#eezy-login-card .ezl-submit:disabled {
  opacity: 0.7;
  cursor: wait;
}
#eezy-login-card .ezl-msg {
  font-size: 12px;
  padding: 8px 10px;
  border-radius: 8px;
  display: none;
}
#eezy-login-card .ezl-msg.err {
  display: block;
  background: #fef2f2;
  color: #991b1b;
  border: 1px solid #fecaca;
}
#eezy-login-card .ezl-msg.ok {
  display: block;
  background: #ecfdf5;
  color: #065f46;
  border: 1px solid #a7f3d0;
}
#eezy-login-card .ezl-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11px;
  color: #64748b;
  padding-top: 6px;
  border-top: 1px solid #e2e8f0;
}
#eezy-login-card .ezl-foot a {
  color: #1f6fa8;
  font-weight: 700;
  text-decoration: none;
}
#eezy-login-card .ezl-logout {
  width: 100%;
  padding: 8px 12px;
  border: 1px solid #fecaca;
  background: #fef2f2;
  color: #b91c1c;
  border-radius: 8px;
  font-weight: 700;
  font-size: 12.5px;
  cursor: pointer;
}
`;

const userscript = `// ==UserScript==
// @name         Eezylife Amazon.in Seller Audit
// @namespace    https://eezylife-training-hub.vercel.app
// @version      ${EXT_VERSION}
// @description  Free company-only SellerApp-style Amazon.in audit suite (LQI, Keywords, Profit & GST INR, Delivery Timelines & Eezylife Hub Sync). Auto-updates from Eezylife Systems.
// @author       Eezylife
// @match        https://www.amazon.in/*
// @match        https://eezylife-training-hub.vercel.app/*
// @match        http://localhost:5173/*
// @grant        GM_addStyle
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_xmlhttpRequest
// @grant        GM_registerMenuCommand
// @connect      eezylife-training-hub.onrender.com
// @connect      eezylife-training-hub.vercel.app
// @updateURL    https://eezylife-training-hub.vercel.app/eezylife-amazon.user.js
// @downloadURL  https://eezylife-training-hub.vercel.app/eezylife-amazon.user.js
// @run-at       document-idle
// ==/UserScript==

(function () {
  'use strict';

  const API_ORIGIN = 'https://eezylife-training-hub.onrender.com';
  const API_BASE = API_ORIGIN + '/api';
  const LOGO_DATA_URI = ${JSON.stringify(logoDataUri)};

  function cmpCloudVer(a = '0.0.0', b = '0.0.0') {
    const pa = String(a).replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
    const pb = String(b).replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
    for (let i = 0; i < 3; i++) {
      if ((pa[i] || 0) < (pb[i] || 0)) return -1;
      if ((pa[i] || 0) > (pb[i] || 0)) return 1;
    }
    return 0;
  }

  // Zero-login Portal-to-Extension Sync Bridge when visiting Eezylife Training Hub
  const curHost = window.location.hostname || '';
  if (curHost.includes('eezylife-training-hub.vercel.app') || curHost === 'localhost' || curHost === '127.0.0.1') {
    const cachedPortalCloud = GM_getValue('eezyCloudPayload', null);
    const activeVer = (cachedPortalCloud && cachedPortalCloud.version && cmpCloudVer(cachedPortalCloud.version, '${EXT_VERSION}') > 0)
      ? cachedPortalCloud.version
      : '${EXT_VERSION}';

    const syncPortalSession = (forcePing = false) => {
      try {
        const portalToken = window.localStorage?.getItem('token') || '';
        const portalUserRaw = window.localStorage?.getItem('user') || '';
        let portalUser = null;
        try { portalUser = portalUserRaw ? JSON.parse(portalUserRaw) : null; } catch (_) {}

        if (portalToken && portalUser) {
          GM_setValue('eezyToken', portalToken);
          GM_setValue('eezyUser', portalUser);
          GM_setValue('eezyEnabled', true);
          const lastBridgePing = Number(GM_getValue('eezyLastPortalPingAt', 0)) || 0;
          if (forcePing || (Date.now() - lastBridgePing) > 45000) {
            GM_setValue('eezyLastPortalPingAt', Date.now());
            GM_xmlhttpRequest({
              method: 'POST',
              url: API_BASE + '/amazon/ext-ping',
              headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + portalToken },
              data: JSON.stringify({ version: activeVer, source: 'userscript', isAudit: false }),
            });
          }
        }
      } catch (_) {}
    };

    syncPortalSession(true);
    window.addEventListener('eezy-sync-extension-now', () => syncPortalSession(true));
    window.addEventListener('focus', () => syncPortalSession(false));
    if (typeof GM_xmlhttpRequest === 'function') {
      GM_xmlhttpRequest({
        method: 'GET',
        url: 'https://eezylife-training-hub.vercel.app/eezylife-amazon-payload.json?t=' + Date.now(),
        onload: res => {
          if (!res || res.status < 200 || res.status >= 300) return;
          try {
            const payload = JSON.parse(res.responseText || '{}');
            if (payload && payload.version && payload.code && cmpCloudVer(payload.version, activeVer) > 0) {
              GM_setValue('eezyCloudPayload', payload);
            }
          } catch (_) {}
        },
      });
    }
    return;
  }

  window.__EEZY_LOGO__ = LOGO_DATA_URI;

  // Inject styles (bypasses page CSP)
  const FULL_CSS = ${JSON.stringify(contentCss + '\n' + extraCss)};
  if (typeof GM_addStyle === 'function') {
    GM_addStyle(FULL_CSS);
  } else {
    const st = document.createElement('style');
    st.textContent = FULL_CSS;
    document.head.appendChild(st);
  }

  // GM-backed storage shim mirroring chrome.storage.local + onChanged
  const storageListeners = [];
  const runtimeListeners = [];

  function notifyStorageChanges(changes) {
    storageListeners.forEach(fn => {
      try { fn(changes, 'local'); } catch (_) {}
    });
  }

  function gmGet(keys, cb) {
    const keyList = Array.isArray(keys) ? keys : typeof keys === 'string' ? [keys] : Object.keys(keys || {});
    const out = {};
    keyList.forEach(k => {
      const val = GM_getValue(k, undefined);
      if (val !== undefined) out[k] = val;
    });
    if (typeof cb === 'function') cb(out);
    return Promise.resolve(out);
  }

  function gmSet(obj, cb) {
    const changes = {};
    Object.keys(obj || {}).forEach(k => {
      const oldValue = GM_getValue(k, undefined);
      const newValue = obj[k];
      GM_setValue(k, newValue);
      changes[k] = { oldValue, newValue };
    });
    notifyStorageChanges(changes);
    if (typeof cb === 'function') cb();
    return Promise.resolve();
  }

  function gmRemove(keys, cb) {
    const keyList = Array.isArray(keys) ? keys : [keys];
    const changes = {};
    keyList.forEach(k => {
      const oldValue = GM_getValue(k, undefined);
      GM_deleteValue(k);
      changes[k] = { oldValue, newValue: undefined };
    });
    notifyStorageChanges(changes);
    if (typeof cb === 'function') cb();
    return Promise.resolve();
  }

  const chromeShim = {
    storage: {
      local: { get: gmGet, set: gmSet, remove: gmRemove },
      onChanged: { addListener: fn => storageListeners.push(fn) },
    },
    runtime: {
      lastError: null,
      onMessage: { addListener: fn => runtimeListeners.push(fn) },
    },
  };

  // GM_xmlhttpRequest fetch wrapper ONLY for Eezylife Render API (bypasses Amazon CSP/CORS)
  function eezyFetch(url, opts = {}) {
    const target = String(url || '');
    if (!target.startsWith(API_ORIGIN) || typeof GM_xmlhttpRequest !== 'function') {
      return window.fetch(url, opts);
    }
    return new Promise((resolve, reject) => {
      GM_xmlhttpRequest({
        method: opts.method || 'GET',
        url: target,
        headers: opts.headers || {},
        data: opts.body,
        onload: res => {
          const text = res.responseText || '';
          resolve({
            ok: res.status >= 200 && res.status < 300,
            status: res.status,
            text: () => Promise.resolve(text),
            json: () => {
              try {
                return Promise.resolve(JSON.parse(text || '{}'));
              } catch (e) {
                return Promise.reject(e);
              }
            },
          });
        },
        onerror: () => reject(new Error('Network error reaching Eezylife API.')),
        ontimeout: () => reject(new Error('Request timed out. Wait a moment if server is waking up.')),
      });
    });
  }

  // Built-in Eezylife Employee Login Modal right on Amazon.in
  function closeLoginModal() {
    document.getElementById('eezy-login-backdrop')?.remove();
  }

  function openLoginModal() {
    closeLoginModal();
    const user = GM_getValue('eezyUser', null);
    const token = GM_getValue('eezyToken', '');

    const bg = document.createElement('div');
    bg.id = 'eezy-login-backdrop';
    bg.addEventListener('mousedown', e => {
      if (e.target === bg) closeLoginModal();
    });

    const card = document.createElement('div');
    card.id = 'eezy-login-card';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-modal', 'true');

    if (token && user) {
      const safeName = String(user.name || 'Employee').replace(/</g, '&lt;');
      const safeEmail = String(user.email || '').replace(/</g, '&lt;');
      card.innerHTML = \`
        <div class="ezl-head">
          <div class="ezl-brand">
            <span class="ezl-logo-pill"><img src="\${LOGO_DATA_URI}" alt="Eezylife Systems" /></span>
            <div><strong>Seller Audit</strong><small>Signed in · Company Access Active</small></div>
          </div>
          <button type="button" class="ezl-close" aria-label="Close">&times;</button>
        </div>
        <div class="ezl-body">
          <div style="padding:10px 12px;border:1px solid #e2e8f0;border-radius:9px;background:#f8fafc;">
            <strong style="display:block;font-size:13.5px;">\${safeName}</strong>
            <span style="font-size:12px;color:#64748b;">\${safeEmail}</span>
          </div>
          <button type="button" class="ezl-logout" id="ezl-logout-btn">Sign Out of Eezylife</button>
          <div class="ezl-foot">
            <span>Eezylife Systems · v\${EXT_VERSION}</span>
            <a href="https://eezylife-training-hub.vercel.app" target="_blank" rel="noreferrer">Open Hub ↗</a>
          </div>
        </div>
      \`;
      bg.appendChild(card);
      document.body.appendChild(bg);
      card.querySelector('.ezl-close').onclick = closeLoginModal;
      card.querySelector('#ezl-logout-btn').onclick = () => {
        gmRemove(['eezyToken', 'eezyUser']);
        closeLoginModal();
      };
      return;
    }

    card.innerHTML = \`
      <div class="ezl-head">
        <div class="ezl-brand">
          <span class="ezl-logo-pill"><img src="\${LOGO_DATA_URI}" alt="Eezylife Systems" /></span>
          <div><strong>Seller Audit</strong><small>Company-Only Employee Sign In</small></div>
        </div>
        <button type="button" class="ezl-close" aria-label="Close">&times;</button>
      </div>
      <form class="ezl-body" id="ezl-login-form">
        <div>
          <label for="ezl-email">Eezylife Work Email</label>
          <input id="ezl-email" type="email" required placeholder="name@eezylife.in" autocomplete="username" />
        </div>
        <div>
          <label for="ezl-password">Password</label>
          <input id="ezl-password" type="password" required placeholder="Enter your password" autocomplete="current-password" />
        </div>
        <div id="ezl-msg" class="ezl-msg"></div>
        <button type="submit" class="ezl-submit" id="ezl-submit-btn">Sign In &amp; Unlock Amazon.in Audit</button>
        <div class="ezl-foot">
          <span>Use your Eezylife Systems login</span>
          <a href="https://eezylife-training-hub.vercel.app" target="_blank" rel="noreferrer">Open Hub ↗</a>
        </div>
      </form>
    \`;
    bg.appendChild(card);
    document.body.appendChild(bg);

    card.querySelector('.ezl-close').onclick = closeLoginModal;
    const emailInput = card.querySelector('#ezl-email');
    const passInput = card.querySelector('#ezl-password');
    const msgEl = card.querySelector('#ezl-msg');
    const btn = card.querySelector('#ezl-submit-btn');
    setTimeout(() => emailInput?.focus(), 40);

    const onKey = e => {
      if (e.key === 'Escape') {
        closeLoginModal();
        window.removeEventListener('keydown', onKey);
      }
    };
    window.addEventListener('keydown', onKey);

    card.querySelector('#ezl-login-form').addEventListener('submit', async e => {
      e.preventDefault();
      const email = emailInput.value.trim();
      const password = passInput.value;
      if (!email || !password) {
        msgEl.textContent = 'Enter your Eezylife email and password.';
        msgEl.className = 'ezl-msg err';
        return;
      }
      btn.disabled = true;
      btn.textContent = 'Signing in…';
      msgEl.className = 'ezl-msg';
      try {
        const res = await eezyFetch(API_BASE + '/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password, client: 'extension' }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Invalid email or password.');
        gmSet({ eezyToken: data.token, eezyUser: data.user, eezyEnabled: true });
        eezyFetch(API_BASE + '/amazon/ext-ping', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + data.token },
          body: JSON.stringify({ version: '${EXT_VERSION}', source: 'userscript', isAudit: false }),
        }).catch(() => {});
        msgEl.textContent = 'Signed in! Unlocking Amazon.in audit suite…';
        msgEl.className = 'ezl-msg ok';
        setTimeout(closeLoginModal, 500);
      } catch (err) {
        msgEl.textContent = err.message || 'Sign in failed. Please try again.';
        msgEl.className = 'ezl-msg err';
        btn.disabled = false;
        btn.textContent = 'Sign In & Unlock Amazon.in Audit';
      }
    });
  }

  window.__EEZY_SOURCE__ = 'userscript';
  window.__EEZY_VERSION__ = '${EXT_VERSION}';
  window.__EEZY_OPEN_LOGIN__ = openLoginModal;

  function injectCssString(cssStr) {
    if (!cssStr) return;
    if (typeof GM_addStyle === 'function') {
      GM_addStyle(cssStr);
    } else {
      const st = document.createElement('style');
      st.textContent = cssStr;
      document.head.appendChild(st);
    }
  }

  if (typeof GM_registerMenuCommand === 'function') {
    GM_registerMenuCommand('Eezylife: Sign In / Account', openLoginModal);
    GM_registerMenuCommand('Eezylife: Sign Out', () => gmRemove(['eezyToken', 'eezyUser']));
  }

  // Run cached cloud payload if newer than bundled version; otherwise run bundled script immediately
  const cachedCloud = GM_getValue('eezyCloudPayload', null);
  let ranCloud = false;
  if (cachedCloud && cachedCloud.version && cachedCloud.code && cmpCloudVer(cachedCloud.version, '${EXT_VERSION}') > 0) {
    try {
      if (cachedCloud.css) injectCssString(cachedCloud.css);
      window.__EEZY_VERSION__ = cachedCloud.version;
      const runner = new Function('chrome', 'fetch', 'window', 'document', cachedCloud.code);
      runner(chromeShim, eezyFetch, window, document);
      ranCloud = true;
    } catch (_) {
      window.__EEZY_VERSION__ = '${EXT_VERSION}';
      ranCloud = false;
    }
  }

  if (!ranCloud) {
    // Real geographic India states SVG data (@svg-maps/india, CC-BY-4.0)
${indiaMapJs}
    (function (chrome, fetch) {
${contentJs}
    })(chromeShim, eezyFetch);
  }

  // Silently fetch latest cloud payload in background so all laptops auto-update with zero clicks
  if (typeof GM_xmlhttpRequest === 'function') {
    GM_xmlhttpRequest({
      method: 'GET',
      url: 'https://eezylife-training-hub.vercel.app/eezylife-amazon-payload.json?t=' + Date.now(),
      onload: res => {
        if (!res || res.status < 200 || res.status >= 300) return;
        try {
          const payload = JSON.parse(res.responseText || '{}');
          if (payload && payload.version && payload.code && cmpCloudVer(payload.version, window.__EEZY_VERSION__) > 0) {
            GM_setValue('eezyCloudPayload', payload);
          }
        } catch (_) {}
      },
    });
  }
})();
`;

fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, userscript, 'utf8');
console.log(`Generated ${outFile} (v${EXT_VERSION}, ${Buffer.byteLength(userscript, 'utf8')} bytes)`);

const cloudPayload = {
  version: EXT_VERSION,
  updatedAt: new Date().toISOString(),
  css: contentCss + '\n' + extraCss,
  code: `${indiaMapJs}\n${contentJs}`,
};
fs.writeFileSync(payloadOutFile, JSON.stringify(cloudPayload), 'utf8');
console.log(`Generated ${payloadOutFile} (v${EXT_VERSION}, ${Buffer.byteLength(JSON.stringify(cloudPayload), 'utf8')} bytes)`);

// Keep server/src/extension-meta.json synced to chrome-extension/manifest.json version
try {
  const existingMeta = fs.existsSync(serverMetaFile) ? JSON.parse(fs.readFileSync(serverMetaFile, 'utf8')) : {};
  existingMeta.version = EXT_VERSION;
  existingMeta.userscriptUrl = existingMeta.userscriptUrl || 'https://eezylife-training-hub.vercel.app/eezylife-amazon.user.js';
  existingMeta.zipUrl = existingMeta.zipUrl || 'https://eezylife-training-hub.vercel.app/eezylife-amazon-extension.zip';
  existingMeta.guideUrl = existingMeta.guideUrl || 'https://eezylife-training-hub.vercel.app/amazon-hub';
  fs.writeFileSync(serverMetaFile, JSON.stringify(existingMeta, null, 2) + '\n', 'utf8');
  console.log(`Synced ${serverMetaFile} to v${EXT_VERSION}`);
} catch (err) {
  console.warn('Could not sync extension-meta.json:', err.message);
}

// Rebuild client/public/eezylife-amazon-extension.zip cleanly
try {
  if (process.platform === 'win32') {
    execSync(
      `powershell -NoProfile -Command "Compress-Archive -Path '${extDir}\\*' -DestinationPath '${zipOutFile}' -Force"`,
      { stdio: 'pipe' },
    );
  } else {
    execSync(`cd "${extDir}" && zip -r "${zipOutFile}" .`, { stdio: 'pipe' });
  }
  console.log(`Packaged ${zipOutFile} (${fs.statSync(zipOutFile).size} bytes)`);
} catch (err) {
  console.warn('Could not package extension .zip automatically:', err.message);
}
