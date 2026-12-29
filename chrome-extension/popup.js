const API_BASE = 'https://eezylife-training-hub.onrender.com/api';

const enabledEl = document.getElementById('toggle-enabled');
const loggedOutBox = document.getElementById('logged-out-box');
const loggedInBox = document.getElementById('logged-in-box');
const userNameEl = document.getElementById('user-name');
const userEmailEl = document.getElementById('user-email');
const msgEl = document.getElementById('status-msg');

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

enabledEl.addEventListener('change', () => {
  chrome.storage.local.set({ eezyEnabled: enabledEl.checked });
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
    renderAuth({ eezyToken: data.token, eezyUser: data.user, eezyEnabled: enabledEl.checked });
    showMsg('Connected! Open any Amazon.in product page.');
  } catch (err) {
    showMsg(err.message || 'Connection failed', true);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Connect Eezylife Account';
  }
});

document.getElementById('logout-btn').addEventListener('click', async () => {
  await chrome.storage.local.remove(['eezyToken', 'eezyUser']);
  renderAuth({ eezyEnabled: enabledEl.checked });
  showMsg('Disconnected.');
});
