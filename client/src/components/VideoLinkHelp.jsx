import { useEffect, useRef, useState } from 'react';
import { IconInfo, IconX } from './Icons.jsx';

export default function VideoLinkHelp() {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = e => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = e => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <span className="vlh-wrap" ref={wrapRef}>
      <button
        type="button"
        className={`vlh-btn${open ? ' open' : ''}`}
        onClick={() => setOpen(o => !o)}
        aria-label="How to add YouTube or OneDrive video links"
        title="Video link instructions"
      >
        <IconInfo size={14} />
      </button>

      {open && (
        <div className="vlh-popover" role="dialog" aria-label="Video link instructions">
          <div className="vlh-head">
            <strong>Supported Video Links</strong>
            <button type="button" className="vlh-close" onClick={() => setOpen(false)} aria-label="Close">
              <IconX size={13} />
            </button>
          </div>
          <div className="vlh-item is-yt">
            <strong>YouTube (Unlisted — Recommended)</strong>
            <p>
              Unlimited free storage. Set video visibility to <strong>Unlisted</strong> and paste the normal link (e.g. <code>youtu.be/...</code>). Plays inline with auto-thumbnail — no login needed.
            </p>
          </div>
          <div className="vlh-item is-gd">
            <strong>Google Drive (Auto-Embed)</strong>
            <p>
              Set sharing to <strong>Anyone with the link → Viewer</strong> and paste the normal link (<code>drive.google.com/file/d/.../view</code>). Automatically plays inline — no <code>&lt;iframe&gt;</code> needed.
            </p>
          </div>
          <div className="vlh-item is-od">
            <strong>OneDrive / SharePoint</strong>
            <p>
              To play inline inside the portal, click <strong>Share → Embed</strong> in SharePoint and paste the <code>&lt;iframe&gt;</code> code (with <code>embed.aspx</code>). Regular share links open in a new tab.
            </p>
          </div>
        </div>
      )}
    </span>
  );
}
