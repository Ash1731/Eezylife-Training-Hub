import { Link } from 'react-router-dom';
import { IconPlay, IconThumbsUp, IconMessage } from './Icons.jsx';
import Countdown from './Countdown.jsx';

export function initialsOf(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(p => p[0]?.toUpperCase() || '')
    .join('') || 'U';
}

export default function VideoCard({ item }) {
  const assignment = item.assignment;
  const href = assignment?._id
    ? `/train/${assignment._id}`
    : `/watch/${item._id}`;
  const status = assignment?.status;
  const authorName = item.createdBy?.name || 'Admin';
  const dateLabel = new Date(item.scheduledAt).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <Link to={href} className={`video-card is-provider-${item.provider || 'onedrive'}`}>
      <div className="video-thumb">
        {item.thumbnailUrl ? (
          <>
            <img src={item.thumbnailUrl} alt={item.title} loading="lazy" />
            <div className="video-hover-play" aria-hidden="true">
              <span className={`play-circle is-provider-${item.provider || 'onedrive'}`}>
                <IconPlay size={18} />
              </span>
            </div>
          </>
        ) : (
          <div className={`video-thumb-placeholder is-provider-${item.provider || 'onedrive'}`}>
            <div className={`play-circle is-provider-${item.provider || 'onedrive'}`}>
              <IconPlay size={18} />
            </div>
            <span className="thumb-topic">{item.topic}</span>
          </div>
        )}
        <span className={`thumb-badge-tl is-provider-${item.provider || 'onedrive'}`}>
          {item.provider === 'youtube' ? 'YouTube' : item.provider === 'gdrive' ? 'Google Drive' : 'OneDrive'}
        </span>
        <span className="thumb-badge-br">{item.points} pts</span>
      </div>

      <div className="video-info">
        <span className="avatar sm muted">{initialsOf(authorName)}</span>
        <div className="video-meta">
          <h3 className="video-title">{item.title}</h3>
          <p className="video-sub">
            {authorName}{' '}
            {item.isMine && <span className="me-tag" style={{ verticalAlign: 'middle' }}>You</span>}
            {' '}· {item.topic}
          </p>
          <p className="video-sub">
            {item.views || 0} views · {dateLabel}
          </p>
          <div className="video-badges">
            {status === 'completed' && <span className="badge completed">Completed</span>}
            {status === 'missed' && <span className="badge missed">Missed</span>}
            {status === 'pending' && <span className="badge pending">Pending</span>}
            {status === 'pending' && <Countdown date={item.scheduledAt} status={status} />}
            <span className="feed-mini-stat"><IconThumbsUp size={12} /> {item.likesCount || 0}</span>
            <span className="feed-mini-stat"><IconMessage size={12} /> {item.commentsCount || 0}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
