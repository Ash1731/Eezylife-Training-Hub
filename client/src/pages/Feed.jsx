import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getCached, setCached } from '../api.js';
import Layout from '../components/Layout.jsx';
import VideoCard, { initialsOf } from '../components/VideoCard.jsx';
import CustomSelect from '../components/CustomSelect.jsx';
import { DarkWave } from '../components/WaveGrid.jsx';
import {
  IconArrowLeft,
  IconGlobe,
  IconHome,
  IconMessage,
  IconPlay,
  IconSearch,
  IconThumbsUp,
} from '../components/Icons.jsx';

function providerLabel(p) {
  if (p === 'youtube') return 'YouTube';
  if (p === 'gdrive') return 'Google Drive';
  return 'OneDrive';
}

function videoHref(item) {
  return item.assignment?._id ? `/train/${item.assignment._id}` : `/watch/${item._id}`;
}

export default function Feed({ user, onLogout, onPasswordChanged }) {
  const [items, setItems] = useState(() => getCached('feed:library', []));
  const [loading, setLoading] = useState(() => getCached('feed:library', []).length === 0);
  const [search, setSearch] = useState('');
  const [ownerFilter, setOwnerFilter] = useState('all'); // all | mine | admin | team
  const [topicFilter, setTopicFilter] = useState('All');
  const [providerFilter, setProviderFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [layoutMode, setLayoutMode] = useState('grid'); // grid | list

  useEffect(() => {
    if (items.length === 0) setLoading(true);
    api.get('/trainings/library')
      .then(({ data }) => {
        const list = Array.isArray(data) ? data : [];
        setItems(list);
        setCached('feed:library', list);
      })
      .finally(() => setLoading(false));
  }, []);

  const stats = useMemo(() => {
    const totalVideos = items.length;
    const totalViews = items.reduce((s, i) => s + (i.views || 0), 0);
    const totalLikes = items.reduce((s, i) => s + (i.likesCount || 0), 0);
    const totalComments = items.reduce((s, i) => s + (i.commentsCount || 0), 0);
    return { totalVideos, totalViews, totalLikes, totalComments };
  }, [items]);

  const ownerCounts = useMemo(() => ({
    all: items.length,
    mine: items.filter(i => i.isMine).length,
    admin: items.filter(i => i.submittedByRole === 'admin').length,
    team: items.filter(i => i.submittedByRole === 'employee').length,
  }), [items]);

  const topics = useMemo(() => {
    const uniq = Array.from(new Set(items.map(i => i.topic).filter(Boolean))).sort();
    return ['All', ...uniq];
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = items.filter(item => {
      if (ownerFilter === 'mine' && !item.isMine) return false;
      if (ownerFilter === 'admin' && item.submittedByRole !== 'admin') return false;
      if (ownerFilter === 'team' && item.submittedByRole !== 'employee') return false;
      if (topicFilter !== 'All' && item.topic !== topicFilter) return false;
      if (providerFilter !== 'all' && item.provider !== providerFilter) return false;
      if (!q) return true;
      return (
        item.title?.toLowerCase().includes(q) ||
        item.topic?.toLowerCase().includes(q) ||
        item.description?.toLowerCase().includes(q) ||
        item.createdBy?.name?.toLowerCase().includes(q)
      );
    });

    const sorted = [...list];
    if (sortBy === 'views') sorted.sort((a, b) => (b.views || 0) - (a.views || 0));
    else if (sortBy === 'likes') sorted.sort((a, b) => (b.likesCount || 0) - (a.likesCount || 0));
    else if (sortBy === 'points') sorted.sort((a, b) => (b.points || 0) - (a.points || 0));
    else sorted.sort((a, b) => new Date(b.createdAt || b.scheduledAt) - new Date(a.createdAt || a.scheduledAt));
    return sorted;
  }, [items, ownerFilter, topicFilter, providerFilter, search, sortBy]);

  const hasActiveFilter = ownerFilter !== 'all' || topicFilter !== 'All' || providerFilter !== 'all' || search.trim() !== '';
  const featured = !loading && !hasActiveFilter && filtered.length > 0 ? filtered[0] : null;
  const gridItems = featured ? filtered.slice(1) : filtered;

  const navItems = [
    { key: 'dashboard', label: 'Back to Dashboard', icon: <IconHome />, to: '/dashboard' },
    { key: 'feed', label: 'All Videos Feed', icon: <IconGlobe />, to: '/feed' },
  ];

  function resetFilters() {
    setOwnerFilter('all');
    setTopicFilter('All');
    setProviderFilter('all');
    setSearch('');
  }

  return (
    <Layout
      user={user}
      onLogout={onLogout}
      onPasswordChanged={onPasswordChanged}
      search={search}
      onSearchChange={setSearch}
      navItems={navItems}
      activeKey="feed"
    >
      <div style={{ display: 'grid', gap: 18, marginBottom: 18 }}>
        <div className="amz-hub-hero">
          <DarkWave />
          <div className="amz-hub-hero-left">
            <div className="amz-hub-badges">
              <span className="amz-hub-badge-main">Eezylife Systems · Learning Hub</span>
              <span className="amz-hub-badge-inr">{stats.totalVideos} Videos</span>
            </div>
            <h1>All Videos Feed</h1>
            <p>
              Shared company learning hub — watch YouTube, Google Drive &amp; OneDrive trainings shared by your team.
            </p>
          </div>
          <div className="amz-hub-hero-actions">
            <Link to="/dashboard" className="btn btn-sm aa-hero-btn">
              <IconArrowLeft size={14} />
              Dashboard
            </Link>
          </div>
        </div>

        {/* KPI Summary Strip */}
        <div className="stat-grid acct-stat-grid" style={{ marginBottom: 0 }}>
          <button type="button" className={`stat-card stat-card-btn${providerFilter === 'all' && topicFilter === 'All' && sortBy === 'newest' ? ' is-active-stat' : ''}`} onClick={resetFilters}>
            <div className="stat-label">Total Videos</div>
            <div className="stat-value">{stats.totalVideos}</div>
          </button>
          <button type="button" className={`stat-card stat-card-btn${sortBy === 'views' ? ' is-active-stat' : ''}`} onClick={() => setSortBy('views')}>
            <div className="stat-label">Total Views</div>
            <div className="stat-value" style={{ color: 'var(--brand)' }}>{stats.totalViews}</div>
          </button>
          <button type="button" className={`stat-card stat-card-btn${sortBy === 'likes' ? ' is-active-stat' : ''}`} onClick={() => setSortBy('likes')}>
            <div className="stat-label">Helpful Votes</div>
            <div className="stat-value" style={{ color: '#059669' }}>{stats.totalLikes}</div>
          </button>
          <div className="stat-card">
            <div className="stat-label">Team Q&amp;A Comments</div>
            <div className="stat-value" style={{ color: '#5b21b6' }}>{stats.totalComments}</div>
          </div>
        </div>
      </div>

      {/* Featured Spotlight Video */}
      {featured && (
        <Link to={videoHref(featured)} className={`feed-hero-card is-provider-${featured.provider || 'onedrive'}`}>
          <div className="feed-hero-thumb">
            {featured.thumbnailUrl ? (
              <>
                <img src={featured.thumbnailUrl} alt={featured.title} />
                <div className="feed-hero-play" aria-hidden="true">
                  <span className={`play-circle is-provider-${featured.provider || 'onedrive'}`}>
                    <IconPlay size={22} />
                  </span>
                </div>
              </>
            ) : (
              <div className={`video-thumb-placeholder is-provider-${featured.provider || 'onedrive'}`}>
                <span className={`play-circle is-provider-${featured.provider || 'onedrive'}`}>
                  <IconPlay size={22} />
                </span>
                <span className="thumb-topic">{featured.topic}</span>
              </div>
            )}
            <span className="feed-hero-badge">Latest Video</span>
          </div>

          <div className="feed-hero-body">
            <div className="feed-hero-meta-top">
              <span className={`badge ${featured.provider}`}>{providerLabel(featured.provider)}</span>
              <span className="badge info">{featured.topic}</span>
            </div>

            <h2>{featured.title}</h2>
            <p className="feed-hero-desc">
              {featured.description || 'Watch this training video, mark completion, and share questions with the team.'}
            </p>

            <div className="feed-hero-foot">
              <div className="emp-cell-user" style={{ gap: 9 }}>
                <div>
                  <strong style={{ fontSize: 13, color: 'var(--navy)' }}>
                    {featured.createdBy?.name || 'Team Member'}
                  </strong>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                    {featured.views || 0} views · {featured.likesCount || 0} helpful · {featured.commentsCount || 0} comments
                  </div>
                </div>
              </div>
              <span className={`btn btn-sm btn-provider-${featured.provider || 'onedrive'}`}>
                <IconPlay size={13} />
                Watch now
              </span>
            </div>
          </div>
        </Link>
      )}

      {/* Interactive Toolbar */}
      <div className="emp-table-toolbar" style={{ marginTop: 6, marginBottom: 10 }}>
        <div className="emp-search-box">
          <IconSearch size={15} />
          <input
            type="search"
            placeholder="Search videos by title, topic, description, or creator…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div className="lib-controls">
          <div className="view-toggle-group" role="tablist" aria-label="Feed layout">
            <button
              type="button"
              className={`view-toggle-btn${layoutMode === 'grid' ? ' active' : ''}`}
              onClick={() => setLayoutMode('grid')}
            >
              Grid
            </button>
            <button
              type="button"
              className={`view-toggle-btn${layoutMode === 'list' ? ' active' : ''}`}
              onClick={() => setLayoutMode('list')}
            >
              List
            </button>
          </div>
          <CustomSelect
            value={topicFilter}
            onChange={setTopicFilter}
            ariaLabel="Filter by topic"
            options={topics.map(t => ({ value: t, label: t === 'All' ? 'All topics' : t }))}
          />
          <CustomSelect
            value={providerFilter}
            onChange={setProviderFilter}
            ariaLabel="Filter by source"
            options={[
              { value: 'all', label: 'All sources' },
              { value: 'youtube', label: 'YouTube' },
              { value: 'gdrive', label: 'Google Drive' },
              { value: 'onedrive', label: 'OneDrive' },
            ]}
          />
          <CustomSelect
            value={sortBy}
            onChange={setSortBy}
            ariaLabel="Sort videos"
            options={[
              { value: 'newest', label: 'Newest first' },
              { value: 'views', label: 'Most viewed' },
              { value: 'likes', label: 'Most helpful' },
              { value: 'points', label: 'Highest points' },
            ]}
          />
        </div>
      </div>

      <div className="chip-row" style={{ marginBottom: 16 }}>
        {[
          { key: 'all', label: 'All Videos', count: ownerCounts.all },
          { key: 'mine', label: 'My Videos', count: ownerCounts.mine },
          { key: 'admin', label: 'By Admin', count: ownerCounts.admin },
          { key: 'team', label: 'By Team', count: ownerCounts.team },
        ].map(f => (
          <button
            key={f.key}
            type="button"
            className={`chip${ownerFilter === f.key ? ' active' : ''}`}
            onClick={() => setOwnerFilter(f.key)}
          >
            {f.label}
            <span className="chip-count">{f.count}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="video-grid">
          {[1, 2, 3, 4].map(n => (
            <div key={n} className="feed-skeleton-card">
              <div className="feed-skel-thumb" />
              <div className="feed-skel-line w-80" />
              <div className="feed-skel-line w-50" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <h3>No videos found</h3>
          <p>Try switching filters or clearing your search.</p>
          <div style={{ marginTop: 12 }}>
            <button type="button" className="btn btn-sm" onClick={resetFilters}>
              Reset filters
            </button>
          </div>
        </div>
      ) : layoutMode === 'list' ? (
        <div className="feed-list">
          {filtered.map(item => (
            <Link key={item._id} to={videoHref(item)} className="feed-list-row">
              <div className="feed-list-thumb">
                {item.thumbnailUrl ? (
                  <img src={item.thumbnailUrl} alt={item.title} loading="lazy" />
                ) : (
                  <div className="video-thumb-placeholder">
                    <span className="play-circle"><IconPlay size={16} /></span>
                  </div>
                )}
              </div>
              <div className="feed-list-body">
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                  <span className={`badge ${item.provider}`}>{providerLabel(item.provider)}</span>
                  <span className="badge acct-other">{item.topic}</span>
                  <span className="badge completed">{item.points} pts</span>
                </div>
                <h3>{item.title}</h3>
                <div className="feed-list-meta">
                  <span>{item.createdBy?.name || 'Team Member'}</span>
                  <span>·</span>
                  <span>{item.views || 0} views</span>
                  <span>·</span>
                  <span className="feed-mini-stat"><IconThumbsUp size={12} /> {item.likesCount || 0}</span>
                  <span className="feed-mini-stat"><IconMessage size={12} /> {item.commentsCount || 0}</span>
                </div>
              </div>
              <span className={`btn btn-sm btn-provider-${item.provider || 'onedrive'} feed-list-cta`}>
                <IconPlay size={12} />
                Watch
              </span>
            </Link>
          ))}
        </div>
      ) : (
        <div className="video-grid">
          {(gridItems.length > 0 ? gridItems : filtered).map(item => (
            <VideoCard key={item._id} item={item} />
          ))}
        </div>
      )}
    </Layout>
  );
}
