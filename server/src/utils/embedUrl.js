const ONEDRIVE_HOSTS = ['sharepoint.com', 'onedrive.live.com', '1drv.ms'];
const YOUTUBE_HOSTS = ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be', 'www.youtube-nocookie.com'];
const GDRIVE_HOSTS = ['drive.google.com'];

function parseGoogleDriveId(url) {
  const fileMatch = url.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]{10,})/);
  if (fileMatch) return fileMatch[1];
  const idParam = url.searchParams.get('id');
  if (idParam && /^[a-zA-Z0-9_-]{10,}$/.test(idParam)) return idParam;
  return null;
}

function extractRawUrl(input = '') {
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

export function parseVideoUrl(input = '') {
  const raw = extractRawUrl(input);
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new Error('Please paste a valid https video link or iframe code');
  }
  if (url.protocol !== 'https:') {
    throw new Error('Only https video links are allowed');
  }

  const host = url.hostname.toLowerCase();

  // YouTube (Unlisted / Public / Private link)
  if (YOUTUBE_HOSTS.some(h => host === h || host.endsWith('.' + h))) {
    const videoId = parseYouTubeId(url);
    if (!videoId) throw new Error('Could not find a valid YouTube video ID in that link');
    return {
      provider: 'youtube',
      embedUrl: `https://www.youtube.com/embed/${videoId}`,
      originalUrl: `https://www.youtube.com/watch?v=${videoId}`,
      thumbnailUrl: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
    };
  }

  // Google Drive (auto-converts share link to inline preview player)
  if (GDRIVE_HOSTS.some(h => host === h || host.endsWith('.' + h))) {
    const fileId = parseGoogleDriveId(url);
    if (!fileId) throw new Error('Could not find a valid Google Drive file ID in that link');
    return {
      provider: 'gdrive',
      embedUrl: `https://drive.google.com/file/d/${fileId}/preview`,
      originalUrl: `https://drive.google.com/file/d/${fileId}/view`,
      thumbnailUrl: `https://drive.google.com/thumbnail?id=${fileId}&sz=w800`,
    };
  }

  // OneDrive / SharePoint
  if (ONEDRIVE_HOSTS.some(h => host === h || host.endsWith('.' + h))) {
    return {
      provider: 'onedrive',
      embedUrl: url.toString(),
      originalUrl: url.toString(),
      thumbnailUrl: '',
    };
  }

  throw new Error('Link must be from YouTube, Google Drive, OneDrive, or SharePoint');
}

export function cleanEmbedUrl(input = '') {
  return parseVideoUrl(input).embedUrl;
}
