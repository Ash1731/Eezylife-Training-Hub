import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api.js';
import Layout from '../components/Layout.jsx';
import VideoCard from '../components/VideoCard.jsx';
import { IconArrowLeft, IconGlobe, IconHome } from '../components/Icons.jsx';

export default function Feed({ user, onLogout, onPasswordChanged }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [ownerFilter, setOwnerFilter] = useState('all'); // all | mine | admin | team
  const [topicFilter, setTopicFilter] = useState('All');
  const [providerFilter, setProviderFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');

  useEffect(() => {
    setLoading(true);
    api.get('/trainings/library')
      .then(({ data }) => setItems(data))
      .finally(() => setLoading(false));
  }, []);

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

  const navItems = [
    { key: 'dashboard', label: 'Back to Dashboard', icon: <IconHome />, to: '/dashboard' },
    { key: 'feed', label: 'All Videos Feed', icon: <IconGlobe />, to: '/feed' },
  ];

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
      <div className="page-header">
        <div>
          <h1>All Videos Feed</h1>
          <p className="page-subtitle">
            Shared company hub — watch your own videos and every video shared by your team and admin.
          </p>
        </div>
        <Link to="/dashboard" className="btn btn-sm">
          <IconArrowLeft size={14} />
          Dashboard
        </Link>
      </div>

      <div className="lib-toolbar">
        <div className="chip-row" style={{ marginBottom: 0 }}>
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

        <div className="lib-controls">
          <select
            className="audit-limit-select"
            value={topicFilter}
            onChange={e => setTopicFilter(e.target.value)}
            aria-label="Filter by topic"
          >
            {topics.map(t => (
              <option key={t} value={t}>{t === 'All' ? 'All topics' : t}</option>
            ))}
          </select>
          <select
            className="audit-limit-select"
            value={providerFilter}
            onChange={e => setProviderFilter(e.target.value)}
            aria-label="Filter by source"
          >
            <option value="all">All sources</option>
            <option value="youtube">YouTube</option>
            <option value="onedrive">OneDrive</option>
          </select>
          <select
            className="audit-limit-select"
            value={sortBy}
            onChange={e => setSortBy(e.target.value)}
            aria-label="Sort videos"
          >
            <option value="newest">Newest first</option>
            <option value="views">Most viewed</option>
            <option value="likes">Most helpful</option>
            <option value="points">Highest points</option>
          </select>
        </div>
      </div>

      {loading ? (
        <p className="page-subtitle">Loading shared feed…</p>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <h3>No videos found</h3>
          <p>Try switching filters or clearing your search.</p>
          <div style={{ marginTop: 12 }}>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => { setOwnerFilter('all'); setTopicFilter('All'); setProviderFilter('all'); setSearch(''); }}
            >
              Reset filters
            </button>
          </div>
        </div>
      ) : (
        <div className="video-grid">
          {filtered.map(item => (
            <VideoCard key={item._id} item={item} />
          ))}
        </div>
      )}
    </Layout>
  );
}
