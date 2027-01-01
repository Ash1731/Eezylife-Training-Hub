import { useEffect, useState } from 'react';
import { IconExternalLink, IconPlay } from './Icons.jsx';

export default function TrainingPreviewCard({
  parsed,
  title,
  topic,
  authorName,
  scheduledAt,
  points,
  passMark,
  quizCount,
  customThumbnail = '',
  remoteThumbnail = '',
  autoThumbnail = '',
  onRemoteThumbnailError,
  summaryRows = [],
}) {
  const [viewMode, setViewMode] = useState('card'); // 'card' | 'player'
  const [remoteFailed, setRemoteFailed] = useState(false);

  useEffect(() => {
    setRemoteFailed(false);
  }, [remoteThumbnail, parsed?.embedUrl]);

  useEffect(() => {
    if (!parsed?.valid && viewMode === 'player') {
      setViewMode('card');
    }
  }, [parsed?.valid, viewMode]);

  const activeThumb = customThumbnail
    || (!remoteFailed && remoteThumbnail)
    || autoThumbnail;

  const thumbBadgeLabel = customThumbnail
    ? 'Custom thumbnail'
    : (!remoteFailed && remoteThumbnail)
      ? `${parsed?.providerLabel || 'Video'} auto thumbnail`
      : parsed?.valid || title || topic
        ? 'Auto thumbnail'
        : 'Waiting for link';

  const canDirectEmbed = parsed?.valid && (
    parsed.provider !== 'onedrive' ||
    /embed\.aspx|\/embed\b/i.test(parsed.embedUrl || '')
  );

  return (
    <div className="panel preview-panel">
      <div className="preview-panel-head">
        <div>
          <div className="preview-label" style={{ marginBottom: 2 }}>Live Library Preview</div>
          <span className={`preview-thumb-pill${customThumbnail ? ' is-custom' : parsed?.valid ? ' is-auto' : ''}`}>
            {thumbBadgeLabel}
          </span>
        </div>

        {parsed?.valid && (
          <div className="view-toggle-group" role="tablist" aria-label="Preview mode">
            <button
              type="button"
              className={`view-toggle-btn${viewMode === 'card' ? ' active' : ''}`}
              onClick={() => setViewMode('card')}
            >
              Card
            </button>
            <button
              type="button"
              className={`view-toggle-btn${viewMode === 'player' ? ' active' : ''}`}
              onClick={() => setViewMode('player')}
            >
              Play Video
            </button>
          </div>
        )}
      </div>

      {viewMode === 'player' && parsed?.valid ? (
        <div className="preview-player-box">
          {canDirectEmbed ? (
            <div className="preview-iframe-wrap">
              <iframe
                key={parsed.embedUrl}
                src={parsed.embedUrl}
                title={title || 'Training video preview'}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          ) : (
            <div className="preview-onedrive-box">
              {activeThumb && (
                <img src={activeThumb} alt="Auto generated thumbnail" className="preview-onedrive-thumb" />
              )}
              <div className="preview-onedrive-note">
                <strong>OneDrive / SharePoint Link Ready</strong>
                <span>Some SharePoint links require clicking Open directly when not using embed code.</span>
                <a href={parsed.originalUrl} target="_blank" rel="noreferrer" className="btn btn-sm btn-brand">
                  <IconExternalLink size={14} />
                  Test link in new tab
                </a>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="video-card" style={{ boxShadow: 'none' }}>
          <div className="video-thumb">
            {activeThumb ? (
              <img
                src={activeThumb}
                alt={title || 'Thumbnail preview'}
                onError={() => {
                  if (!customThumbnail && remoteThumbnail && !remoteFailed) {
                    setRemoteFailed(true);
                    onRemoteThumbnailError?.();
                  }
                }}
              />
            ) : (
              <div className={`video-thumb-placeholder${parsed?.provider ? ` is-provider-${parsed.provider}` : ''}`}>
                <div className={`play-circle${parsed?.provider ? ` is-provider-${parsed.provider}` : ''}`}>
                  <IconPlay size={18} />
                </div>
                <span className="thumb-topic">{topic || 'Topic'}</span>
              </div>
            )}

            {parsed?.valid && (
              <button
                type="button"
                className="preview-play-overlay"
                onClick={() => setViewMode('player')}
                title="Preview video playback"
              >
                <span className="preview-play-pill">
                  <IconPlay size={12} />
                  Preview Video
                </span>
              </button>
            )}

            <span className="thumb-badge-tl">
              {parsed?.valid ? parsed.providerLabel : 'Video'}
            </span>
            {points !== undefined && (
              <span className="thumb-badge-br">{points || 0} pts</span>
            )}
          </div>

          <div className="video-info">
            <div className="video-meta">
              <h3 className="video-title">{title || 'Your training title'}</h3>
              <p className="video-sub">
                {authorName || 'You'} · {topic || 'Topic'}
              </p>
              <p className="video-sub">
                {scheduledAt
                  ? new Date(scheduledAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
                  : 'Pick a date'}
              </p>
              {(passMark !== undefined || quizCount !== undefined) && (
                <div className="video-badges">
                  {passMark !== undefined && <span className="badge pending">Pass: {passMark || 70}%</span>}
                  {quizCount !== undefined && (
                    <span className="badge">{quizCount > 0 ? `${quizCount} quiz Q` : 'Video only'}</span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {summaryRows.length > 0 && (
        <div className="publish-summary">
          {summaryRows.map((row, idx) => (
            <div key={idx} className="publish-summary-row">
              <span>{row.label}</span>
              <strong>{row.value}</strong>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
