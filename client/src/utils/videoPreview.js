const ONEDRIVE_HOSTS = ['sharepoint.com', 'onedrive.live.com', '1drv.ms'];
const YOUTUBE_HOSTS = ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be', 'www.youtube-nocookie.com'];
const GDRIVE_HOSTS = ['drive.google.com'];

export function extractRawVideoUrl(input = '') {
  const trimmed = String(input || '').trim();
  const srcMatch = trimmed.match(/src=["']([^"']+)["']/i);
  return srcMatch ? srcMatch[1].trim() : trimmed;
}

function parseYouTubeId(url) {
  const host = url.hostname.toLowerCase();
  if (host === 'youtu.be') {
    const id = url.pathname.slice(1).split('/')[0];
    return /^[a-zA-Z0-9_-]{6,20}$/.test(id) ? id : null;
  }
  if (url.pathname === '/watch') {
    const id = url.searchParams.get('v');
    return id && /^[a-zA-Z0-9_-]{6,20}$/.test(id) ? id : null;
  }
  const embedMatch = url.pathname.match(/^\/(embed|shorts|live)\/([a-zA-Z0-9_-]{6,20})/);
  if (embedMatch) return embedMatch[2];
  return null;
}

function parseGoogleDriveId(url) {
  const fileMatch = url.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]{10,})/);
  if (fileMatch) return fileMatch[1];
  const idParam = url.searchParams.get('id');
  if (idParam && /^[a-zA-Z0-9_-]{10,}$/.test(idParam)) return idParam;
  return null;
}

export function parseClientVideoUrl(input = '') {
  const raw = extractRawVideoUrl(input);
  if (!raw) {
    return { valid: false, provider: '', providerLabel: 'Video', embedUrl: '', originalUrl: '', remoteThumbnailUrl: '' };
  }
  let url;
  try {
    url = new URL(raw);
  } catch {
    return { valid: false, provider: '', providerLabel: 'Video', embedUrl: '', originalUrl: '', remoteThumbnailUrl: '' };
  }
  if (url.protocol !== 'https:') {
    return { valid: false, provider: '', providerLabel: 'Video', embedUrl: '', originalUrl: '', remoteThumbnailUrl: '' };
  }

  const host = url.hostname.toLowerCase();

  if (YOUTUBE_HOSTS.some(h => host === h || host.endsWith('.' + h))) {
    const videoId = parseYouTubeId(url);
    if (!videoId) {
      return { valid: false, provider: 'youtube', providerLabel: 'YouTube', embedUrl: '', originalUrl: raw, remoteThumbnailUrl: '' };
    }
    return {
      valid: true,
      provider: 'youtube',
      providerLabel: 'YouTube',
      videoId,
      embedUrl: `https://www.youtube.com/embed/${videoId}`,
      originalUrl: `https://www.youtube.com/watch?v=${videoId}`,
      remoteThumbnailUrl: `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`,
    };
  }

  if (GDRIVE_HOSTS.some(h => host === h || host.endsWith('.' + h))) {
    const fileId = parseGoogleDriveId(url);
    if (!fileId) {
      return { valid: false, provider: 'gdrive', providerLabel: 'Google Drive', embedUrl: '', originalUrl: raw, remoteThumbnailUrl: '' };
    }
    return {
      valid: true,
      provider: 'gdrive',
      providerLabel: 'Google Drive',
      fileId,
      embedUrl: `https://drive.google.com/file/d/${fileId}/preview`,
      originalUrl: `https://drive.google.com/file/d/${fileId}/view`,
      remoteThumbnailUrl: `https://drive.google.com/thumbnail?id=${fileId}&sz=w800`,
    };
  }

  if (ONEDRIVE_HOSTS.some(h => host === h || host.endsWith('.' + h))) {
    return {
      valid: true,
      provider: 'onedrive',
      providerLabel: 'OneDrive',
      embedUrl: url.toString(),
      originalUrl: url.toString(),
      remoteThumbnailUrl: '',
    };
  }

  return { valid: false, provider: '', providerLabel: 'Video', embedUrl: '', originalUrl: raw, remoteThumbnailUrl: '' };
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapLines(ctx, text, maxWidth, maxLines = 3) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(test).width <= maxWidth) {
      cur = test;
    } else {
      if (cur) lines.push(cur);
      cur = w;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  if (lines.length === maxLines && words.join(' ') !== lines.join(' ')) {
    const last = lines[maxLines - 1];
    lines[maxLines - 1] = last.length > 3 ? `${last.slice(0, -2)}…` : last;
  }
  return lines;
}

function fallbackTitleFromUrl(url = '', providerLabel = 'Training') {
  try {
    const u = new URL(url);
    const seg = u.pathname.split('/').filter(Boolean).pop() || '';
    const cleaned = decodeURIComponent(seg).replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[_-]+/g, ' ').trim();
    if (cleaned && cleaned.length >= 3 && !/^(watch|view|preview|redir|embed)$/i.test(cleaned)) {
      return cleaned.slice(0, 68);
    }
  } catch {
    // ignore invalid URL
  }
  return `${providerLabel || 'Training'} Video Session`;
}

export function generateAutoThumbnailDataUrl({
  title = '',
  topic = '',
  provider = '',
  providerLabel = '',
  authorName = '',
  url = '',
} = {}) {
  if (typeof document === 'undefined') return '';
  const width = 960;
  const height = 540;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Rich Berry Plum gradient backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  if (provider === 'youtube') {
    bgGrad.addColorStop(0, '#2E1A2E');
    bgGrad.addColorStop(0.55, '#563054');
    bgGrad.addColorStop(1, '#8B3A5E');
  } else if (provider === 'gdrive') {
    bgGrad.addColorStop(0, '#251936');
    bgGrad.addColorStop(0.55, '#4A3168');
    bgGrad.addColorStop(1, '#2D6A8E');
  } else {
    bgGrad.addColorStop(0, '#2E1A2E');
    bgGrad.addColorStop(0.52, '#563054');
    bgGrad.addColorStop(1, '#7D4A78');
  }
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle decorative glow orbs
  const orb1 = ctx.createRadialGradient(width * 0.85, height * 0.18, 10, width * 0.85, height * 0.18, 320);
  orb1.addColorStop(0, 'rgba(242, 228, 243, 0.24)');
  orb1.addColorStop(1, 'rgba(242, 228, 243, 0)');
  ctx.fillStyle = orb1;
  ctx.fillRect(0, 0, width, height);

  const orb2 = ctx.createRadialGradient(width * 0.15, height * 0.88, 10, width * 0.15, height * 0.88, 280);
  orb2.addColorStop(0, 'rgba(165, 107, 159, 0.28)');
  orb2.addColorStop(1, 'rgba(165, 107, 159, 0)');
  ctx.fillStyle = orb2;
  ctx.fillRect(0, 0, width, height);

  // Subtle architectural dot grid
  ctx.fillStyle = 'rgba(242, 228, 243, 0.085)';
  for (let gx = 36; gx < width; gx += 32) {
    for (let gy = 36; gy < height; gy += 32) {
      ctx.beginPath();
      ctx.arc(gx, gy, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Outer subtle glass frame
  ctx.strokeStyle = 'rgba(242, 228, 243, 0.2)';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, 22, 22, width - 44, height - 44, 24);
  ctx.stroke();

  // Top bar pills
  const pLabel = (providerLabel || 'Training Video').toUpperCase();
  ctx.font = '700 18px system-ui, -apple-system, Segoe UI, sans-serif';
  const pillW = Math.max(130, ctx.measureText(pLabel).width + 44);
  drawRoundedRect(ctx, 56, 56, pillW, 40, 20);
  ctx.fillStyle = 'rgba(242, 228, 243, 0.16)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(242, 228, 243, 0.34)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#F2E4F3';
  ctx.textBaseline = 'middle';
  ctx.fillText(pLabel, 78, 77);

  // Topic pill beside provider
  const cleanTopic = String(topic || '').trim();
  if (cleanTopic) {
    const tText = cleanTopic.slice(0, 26);
    const tW = ctx.measureText(tText).width + 38;
    const tX = 56 + pillW + 14;
    drawRoundedRect(ctx, tX, 56, tW, 40, 20);
    ctx.fillStyle = 'rgba(46, 26, 46, 0.45)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(210, 167, 200, 0.38)';
    ctx.stroke();
    ctx.fillStyle = '#D2A7C8';
    ctx.fillText(tText, tX + 19, 77);
  }

  // Brand label top-right
  ctx.font = '800 17px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillStyle = 'rgba(242, 228, 243, 0.78)';
  ctx.textAlign = 'right';
  ctx.fillText('EEZYLIFE SYSTEMS', width - 56, 77);
  ctx.textAlign = 'left';

  // Play emblem right-center
  const playCx = width - 134;
  const playCy = height * 0.52;
  ctx.beginPath();
  ctx.arc(playCx, playCy, 56, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(242, 228, 243, 0.16)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(242, 228, 243, 0.42)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(playCx - 12, playCy - 20);
  ctx.lineTo(playCx + 22, playCy);
  ctx.lineTo(playCx - 12, playCy + 20);
  ctx.closePath();
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();

  // Main Title text
  const displayTitle = String(title || '').trim() || fallbackTitleFromUrl(url, providerLabel);
  ctx.font = '800 46px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.textBaseline = 'top';
  const lines = wrapLines(ctx, displayTitle, width - 290, 3);
  const startY = lines.length === 1 ? 225 : lines.length === 2 ? 196 : 168;
  lines.forEach((line, idx) => {
    ctx.fillText(line, 56, startY + idx * 58);
  });

  // Footer strip
  ctx.fillStyle = 'rgba(242, 228, 243, 0.18)';
  ctx.fillRect(56, height - 102, width - 112, 1.5);

  ctx.font = '600 20px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillStyle = '#F2E4F3';
  ctx.textBaseline = 'middle';
  ctx.fillText(authorName ? `Shared by ${authorName}` : 'Training Hub Session', 56, height - 66);

  ctx.font = '600 17px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillStyle = '#D2A7C8';
  ctx.textAlign = 'right';
  ctx.fillText('Training Library Preview', width - 56, height - 66);
  ctx.textAlign = 'left';

  try {
    return canvas.toDataURL('image/jpeg', 0.88);
  } catch {
    return '';
  }
}
