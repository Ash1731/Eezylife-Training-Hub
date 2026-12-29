const API_BASE = 'https://eezylife-training-hub.onrender.com/api';

const enabledEl = document.getElementById('toggle-enabled');
const loggedOutBox = document.getElementById('logged-out-box');
const loggedInBox = document.getElementById('logged-in-box');
const userNameEl = document.getElementById('user-name');
const userEmailEl = document.getElementById('user-email');
const msgEl = document.getElementById('status-msg');
const pageStatusEl = document.getElementById('p-page-status');

function showMsg(text, isErr = false) {
  msgEl.textContent = text;
  msgEl.className = `msg ${isErr ? 'err' : 'ok'}`;
}

function renderAuth(data) {
  enabledEl.checked = data.eezyEnabled !== false;
  if (data.eezyToken && data.eezyUser) {
    loggedOutBox.style.display = 'none';
    loggedInBox.style.display = 'grid';
    userNameEl.textContent = data.eezyUser.name || 'Member';
    userEmailEl.textContent = data.eezyUser.email || '';
  } else {
    loggedOutBox.style.display = 'grid';
    loggedInBox.style.display = 'none';
  }
}

chrome.storage.local.get(['eezyToken', 'eezyUser', 'eezyEnabled'], renderAuth);

chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
  const url = tabs[0]?.url || '';
  if (/amazon\.in/i.test(url)) {
    pageStatusEl.textContent = /\/(?:dp|gp\/product)\//i.test(url) ? '● Product Page' : '● Search Page';
    pageStatusEl.style.color = '#059669';
  } else {
    pageStatusEl.textContent = 'Open amazon.in';
    pageStatusEl.style.color = '#94a3b8';
  }
});

enabledEl.addEventListener('change', () => {
  chrome.storage.local.set({ eezyEnabled: enabledEl.checked });
});

document.querySelectorAll('.sol-btn[data-tool]').forEach(btn => {
  btn.addEventListener('click', async () => {
    const { eezyToken } = await chrome.storage.local.get(['eezyToken']);
    if (!eezyToken) {
      document.getElementById('email')?.focus();
      return showMsg('Sign in with your Eezylife work email & password below first.', true);
    }
    const tool = btn.dataset.tool;
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id || !/amazon\.in/i.test(tab.url || '')) {
      return showMsg('Open an Amazon.in product or search page first.', true);
    }
    chrome.tabs.sendMessage(tab.id, { type: 'EEZY_OPEN_TOOL', tool }, res => {
      if (chrome.runtime.lastError) {
        showMsg('Refresh the Amazon.in tab and try again.', true);
      } else if (res && res.ok === false && res.reason === 'auth_required') {
        showMsg('Sign in with your Eezylife email & password below first.', true);
      } else {
        window.close();
      }
    });
  });
});

document.getElementById('login-btn').addEventListener('click', async () => {
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;
  if (!email || !password) return showMsg('Enter email and password.', true);

  const btn = document.getElementById('login-btn');
  btn.disabled = true;
  btn.textContent = 'Connecting…';
  try {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Login failed');
    await chrome.storage.local.set({ eezyToken: data.token, eezyUser: data.user });
    fetch(`${API_BASE}/amazon/ext-ping`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data.token}` },
      body: JSON.stringify({ version: chrome.runtime?.getManifest?.().version || '2.0.14', source: 'extension', isAudit: false }),
    }).catch(() => {});
    renderAuth({ eezyToken: data.token, eezyUser: data.user, eezyEnabled: enabledEl.checked });
    showMsg('Signed in! Amazon.in audit suite unlocked.');
  } catch (err) {
    showMsg(err.message || 'Connection failed', true);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Sign In to Unlock Extension';
  }
});

document.getElementById('logout-btn').addEventListener('click', async () => {
  await chrome.storage.local.remove(['eezyToken', 'eezyUser']);
  renderAuth({ eezyEnabled: enabledEl.checked });
  showMsg('Disconnected.');
});
