import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const api = axios.create({ baseURL });

api.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Per-user in-memory + sessionStorage cache for instant, zero-flicker tab & page switches
const memCache = new Map();

function userScope() {
  try {
    const u = JSON.parse(localStorage.getItem('user') || 'null');
    return u?.id || u?._id || 'anon';
  } catch {
    return 'anon';
  }
}

export function getCached(key, fallback = null) {
  const fullKey = `eezy:${userScope()}:${key}`;
  if (memCache.has(fullKey)) return memCache.get(fullKey);
  try {
    const raw = sessionStorage.getItem(fullKey);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    memCache.set(fullKey, parsed);
    return parsed;
  } catch {
    return fallback;
  }
}

export function setCached(key, val) {
  const fullKey = `eezy:${userScope()}:${key}`;
  memCache.set(fullKey, val);
  try {
    sessionStorage.setItem(fullKey, JSON.stringify(val));
  } catch {
    // Ignore storage quota errors cleanly
  }
  return val;
}

export function clearCache() {
  memCache.clear();
  try {
    Object.keys(sessionStorage).forEach(k => {
      if (k.startsWith('eezy:')) sessionStorage.removeItem(k);
    });
  } catch {}
}

export default api;
