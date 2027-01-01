import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { getCached, setCached } from '../api.js';
import Layout from '../components/Layout.jsx';
import VideoCard from '../components/VideoCard.jsx';
import Countdown from '../components/Countdown.jsx';
import VideoLinkHelp from '../components/VideoLinkHelp.jsx';
import TrainingPreviewCard from '../components/TrainingPreviewCard.jsx';
import { parseClientVideoUrl, generateAutoThumbnailDataUrl } from '../utils/videoPreview.js';
import AccountManagers from './AccountManagers.jsx';
import BrandMeetings from './BrandMeetings.jsx';
import AmazonSellerHub from './AmazonSellerHub.jsx';
import AccountAudit from './AccountAudit.jsx';
import { Alert, useToast } from '../components/Toast.jsx';
import {
  IconHome,
  IconVideo,
  IconUpload,
  IconAward,
  IconPlay,
  IconClock,
  IconGlobe,
  IconBriefcase,
  IconCalendar,
  IconSearch,
  IconTrendingUp,
  IconCheckCircle,
} from '../components/Icons.jsx';

function defaultWindowDatetime(dayOverride) {
  const d = new Date();
  if (dayOverride) {
    if (d.getDate() > dayOverride) d.setMonth(d.getMonth() + 1, dayOverride);
    else d.setDate(dayOverride);
  } else if (d.getDate() > 15) {
    d.setMonth(d.getMonth() + 1, 5);
  }
  d.setHours(10, 0, 0, 0);
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function getTier(points) {
  if (points >= 200) return { label: 'Champion', next: null, base: 200 };
  if (points >= 100) return { label: 'Contributor', next: 200, base: 100 };
  if (points >= 40) return { label: 'Learner', next: 100, base: 40 };
  return { label: 'Starter', next: 40, base: 0 };
}

export default function EmployeeDashboard({ user, onLogout, onPasswordChanged }) {
  const toast = useToast();
  const navigate = useNavigate();
  const initialEmpSection = getCached('emp:section', 'home');
  const safeEmpSection = initialEmpSection === 'points' ? 'home' : initialEmpSection;
  const [section, setSection] = useState(safeEmpSection);
  const [visitedSections, setVisitedSections] = useState(() => new Set([safeEmpSection]));
  const [search, setSearch] = useState('');
  const [topicFilter, setTopicFilter] = useState('All');
  const [providerFilter, setProviderFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [mineFilter, setMineFilter] = useState('all');

  const [library, setLibrary] = useState(() => getCached('emp:library', []));
  const [mine, setMine] = useState(() => getCached('emp:mine', []));
  const [leaderboard, setLeaderboard] = useState(() => getCached('emp:leaderboard', []));
  const [acctData, setAcctData] = useState(() => getCached('emp:acctData', { isLive: false, items: [] }));
  const [loading, setLoading] = useState(() => getCached('emp:library', []).length === 0 && getCached('emp:mine', []).length === 0);

  const [form, setForm] = useState({
    title: '',
    topic: '',
    description: '',
    embedUrl: '',
    scheduledAt: defaultWindowDatetime(),
    thumbnailData: '',
  });
  const [submitState, setSubmitState] = useState({ type: '', text: '', busy: false });
  const [empMeta, setEmpMeta] = useState({ url: '', title: '', authorName: '', thumbnailUrl: '' });
  const [empRemoteThumbError, setEmpRemoteThumbError] = useState(false);

  const parsedEmpVideo = useMemo(() => parseClientVideoUrl(form.embedUrl), [form.embedUrl]);

  useEffect(() => {
    setEmpRemoteThumbError(false);
    if (!parsedEmpVideo.valid) {
      setEmpMeta({ url: '', title: '', authorName: '', thumbnailUrl: '' });
      return;
    }
    const targetUrl = parsedEmpVideo.originalUrl;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.post('/trainings/preview-meta', { url: targetUrl });
        if (cancelled || !data?.ok) return;
        setEmpMeta({
          url: targetUrl,
          title: data.title || '',
          authorName: data.authorName || '',
          thumbnailUrl: data.thumbnailUrl || '',
        });
        if (data.title) {
          setForm(prev => (prev.title.trim() ? prev : { ...prev, title: data.title }));
        }
      } catch {
        // silent fallback
      }
    }, 220);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [parsedEmpVideo.valid, parsedEmpVideo.originalUrl]);

  const empAutoThumb = useMemo(() => {
    if (!parsedEmpVideo.valid && !form.title.trim() && !form.topic.trim()) return '';
    return generateAutoThumbnailDataUrl({
      title: form.title || empMeta.title,
      topic: form.topic,
      provider: parsedEmpVideo.provider,
      providerLabel: parsedEmpVideo.providerLabel,
      authorName: user?.name || empMeta.authorName || 'Team Member',
      url: parsedEmpVideo.originalUrl || form.embedUrl,
    });
  }, [
    parsedEmpVideo.valid,
    parsedEmpVideo.provider,
    parsedEmpVideo.providerLabel,
    parsedEmpVideo.originalUrl,
    form.embedUrl,
    form.title,
    form.topic,
    empMeta.title,
    empMeta.authorName,
    user?.name,
  ]);

  function handleThumbFile(file) {
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      toast?.error('Please upload a PNG, JPG, or WebP image.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast?.error('Thumbnail image must be smaller than 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setForm(f => ({ ...f, thumbnailData: String(reader.result || '') }));
    reader.readAsDataURL(file);
  }

  async function loadAll(silent = false) {
    if (!silent && library.length === 0 && mine.length === 0) setLoading(true);
    try {
      const [libRes, mineRes, boardRes, acctRes] = await Promise.all([
        api.get('/trainings/library'),
        api.get('/trainings/mine'),
        api.get('/trainings/leaderboard'),
        api.get('/trainings/account-managers'),
      ]);
      const nextAcct = acctRes.data || { isLive: false, items: [] };
      setLibrary(libRes.data);
      setMine(mineRes.data);
      setLeaderboard(boardRes.data);
      setAcctData(nextAcct);
      setCached('emp:library', libRes.data);
      setCached('emp:mine', mineRes.data);
      setCached('emp:leaderboard', boardRes.data);
      setCached('emp:acctData', nextAcct);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    setCached('emp:section', section);
    setVisitedSections(prev => (prev.has(section) ? prev : new Set([...prev, section])));
  }, [section]);

  const navItems = [
    { key: 'home', label: 'Video Library', icon: <IconHome /> },
    { key: 'feed', label: 'All Videos Feed', icon: <IconGlobe /> },
    { key: 'mine', label: 'My Trainings', icon: <IconVideo /> },
    { key: 'submit', label: 'Submit Video', icon: <IconUpload /> },
    ...(acctData.isLive ? [{ key: 'accounts', label: 'Account Managers', icon: <IconBriefcase /> }] : []),
    { key: 'meetings', label: 'Brand Meetings', icon: <IconCalendar /> },
    { key: 'amazon', label: 'Amazon Seller Hub', icon: <IconTrendingUp /> },
    { key: 'accountAudit', label: 'Account Audit', icon: <IconCheckCircle /> },
  ];

  const topicCounts = useMemo(() => {
    const map = { All: library.length };
    for (const item of library) {
      if (!item.topic) continue;
      map[item.topic] = (map[item.topic] || 0) + 1;
    }
    return map;
  }, [library]);

  const topics = useMemo(() => Object.keys(topicCounts).sort((a, b) => (a === 'All' ? -1 : b === 'All' ? 1 : a.localeCompare(b))), [topicCounts]);

  const filteredLibrary = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = library.filter(item => {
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
    if (sortBy === 'due') {
      sorted.sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt));
    } else if (sortBy === 'points') {
      sorted.sort((a, b) => (b.points || 0) - (a.points || 0));
    } else if (sortBy === 'title') {
      sorted.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
    } else {
      sorted.sort((a, b) => new Date(b.createdAt || b.scheduledAt) - new Date(a.createdAt || a.scheduledAt));
    }
    return sorted;
  }, [library, topicFilter, providerFilter, search, sortBy]);

  const stats = useMemo(() => {
    const completed = mine.filter(m => m.status === 'completed');
    const pending = mine.filter(m => m.status === 'pending');
    const missed = mine.filter(m => m.status === 'missed');
    const points = mine.reduce((sum, m) => sum + (m.pointsEarned || 0), 0);
    const pct = mine.length ? Math.round((completed.length / mine.length) * 100) : 0;
    const nextPending = [...pending].sort((a, b) => new Date(a.training.scheduledAt) - new Date(b.training.scheduledAt))[0] || null;
    return { total: mine.length, completed: completed.length, pending: pending.length, missed: missed.length, points, pct, nextPending };
  }, [mine]);

  const filteredMine = useMemo(() => {
    if (mineFilter === 'all') return mine;
    return mine.filter(a => a.status === mineFilter);
  }, [mine, mineFilter]);

  const tier = getTier(stats.points);
  const tierPct = tier.next ? Math.min(100, Math.round(((stats.points - tier.base) / (tier.next - tier.base)) * 100)) : 100;

  const selectedDay = form.scheduledAt ? new Date(form.scheduledAt).getDate() : null;
  const dateInvalid = selectedDay !== null && (selectedDay < 1 || selectedDay > 15);

  async function submitVideo(e) {
    e.preventDefault();
    setSubmitState({ type: '', text: '', busy: true });
    try {
      const effectiveRemote = empMeta.thumbnailUrl || parsedEmpVideo.remoteThumbnailUrl;
      const { data } = await api.post('/trainings/submit', {
        ...form,
        scheduledAt: new Date(form.scheduledAt).toISOString(),
        autoThumbnailData: empAutoThumb || undefined,
        preferAutoThumbnail: Boolean(!form.thumbnailData && (empRemoteThumbError || !effectiveRemote)),
      });
      setSubmitState({ type: 'success', text: 'Video submitted and added to your trainings and the library.', busy: false });
      toast?.success('Training video submitted successfully.');
      if (data.windowWarning) {
        toast?.warning(data.windowWarning, 6000);
      }
      setForm({
        title: '',
        topic: '',
        description: '',
        embedUrl: '',
        scheduledAt: defaultWindowDatetime(),
        thumbnailData: '',
      });
      setEmpMeta({ url: '', title: '', authorName: '', thumbnailUrl: '' });
      await loadAll();
    } catch (err) {
      setSubmitState({
        type: 'error',
        text: err.response?.data?.message || 'Could not submit video',
        busy: false,
      });
    }
  }

  return (
    <Layout
      user={user}
      onLogout={onLogout}
      onPasswordChanged={onPasswordChanged}
      search={search}
      onSearchChange={section === 'home' ? setSearch : undefined}
      navItems={navItems}
      activeKey={section}
      onSelectNav={key => {
        if (key === 'feed') { navigate('/feed'); return; }
        setSection(key);
      }}
    >
      {section === 'home' && (
        <>
          <div className="emp-hero">
            <div className="emp-hero-main">
              <div className="emp-greet-row">
                <h1>Welcome back, {user?.name?.split(' ')[0] || 'there'}</h1>
                <span className="badge completed">{tier.label} · {stats.points} pts</span>
              </div>
              <p className="page-subtitle">
                {stats.pending > 0
                  ? `You have ${stats.pending} pending training${stats.pending === 1 ? '' : 's'} to finish.`
                  : stats.total > 0
                    ? 'You are all caught up on your assigned trainings.'
                    : 'Browse company training videos or submit your own.'}
              </p>

              <div className="emp-progress-wrap">
                <div className="emp-progress-labels">
                  <span>Monthly progress</span>
                  <strong>{stats.completed}/{stats.total} completed ({stats.pct}%)</strong>
                </div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${stats.pct}%` }} />
                </div>
              </div>
            </div>

            <div className="emp-hero-side">
              {stats.nextPending ? (
                <Link to={`/train/${stats.nextPending._id}`} className="next-due-card">
                  <div className="next-due-label">
                    <IconClock size={14} />
                    <span>Next due training</span>
                  </div>
                  <strong>{stats.nextPending.training.title}</strong>
                  <div className="next-due-meta">
                    <Countdown date={stats.nextPending.training.scheduledAt} status={stats.nextPending.status} />
                    <span>· {stats.nextPending.training.points} pts</span>
                  </div>
                </Link>
              ) : (
                <button type="button" className="btn btn-brand" onClick={() => setSection('submit')}>
                  <IconUpload size={16} />
                  Submit training video
                </button>
              )}
              {stats.nextPending && (
                <button type="button" className="btn btn-sm" onClick={() => setSection('submit')}>
                  <IconUpload size={14} />
                  Submit video
                </button>
              )}
            </div>
          </div>

          <div className="emp-table-toolbar" style={{ marginBottom: 10 }}>
            <div className="emp-search-box">
              <IconSearch size={15} />
              <input
                type="search"
                placeholder="Search library by title, topic, or creator…"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>

            <div className="lib-controls">
              <select
                className="audit-limit-select"
                value={providerFilter}
                onChange={e => setProviderFilter(e.target.value)}
                aria-label="Filter by source"
              >
                <option value="all">All sources</option>
                <option value="youtube">YouTube</option>
                <option value="gdrive">Google Drive</option>
                <option value="onedrive">OneDrive</option>
              </select>
              <select
                className="audit-limit-select"
                value={sortBy}
                onChange={e => setSortBy(e.target.value)}
                aria-label="Sort videos"
              >
                <option value="newest">Newest first</option>
                <option value="due">Due soonest</option>
                <option value="points">Highest points</option>
                <option value="title">Title A–Z</option>
              </select>
            </div>
          </div>

          <div className="chip-row" style={{ marginBottom: 16 }}>
            {topics.map(t => (
              <button
                key={t}
                type="button"
                className={`chip${topicFilter === t ? ' active' : ''}`}
                onClick={() => setTopicFilter(t)}
              >
                {t}
                <span className="chip-count">{topicCounts[t]}</span>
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
          ) : filteredLibrary.length === 0 ? (
            <div className="empty-state">
              <h3>No training videos match</h3>
              <p>Try clearing your filters or submit a new training video link.</p>
              <div style={{ marginTop: 12 }}>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => { setTopicFilter('All'); setProviderFilter('all'); setSearch(''); }}
                >
                  Reset filters
                </button>
              </div>
            </div>
          ) : (
            <div className="video-grid">
              {filteredLibrary.map(item => (
                <VideoCard key={item._id} item={item} />
              ))}
            </div>
          )}
        </>
      )}

      {section === 'mine' && (
        <>
          <div className="page-header">
            <div>
              <h1>My Trainings</h1>
              <p className="page-subtitle">Track due dates, live countdowns, and completion status for every assigned session.</p>
            </div>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setSection('submit')}>
              <IconUpload size={14} />
              Submit video
            </button>
          </div>

          <div className="stat-grid">
            <button type="button" className="stat-card stat-card-btn" onClick={() => setMineFilter('all')}>
              <div className="stat-label">Assigned & Submitted</div>
              <div className="stat-value">{stats.total}</div>
            </button>
            <button type="button" className="stat-card stat-card-btn" onClick={() => setMineFilter('completed')}>
              <div className="stat-label">Completed</div>
              <div className="stat-value" style={{ color: 'var(--green)' }}>{stats.completed}</div>
            </button>
            <button type="button" className="stat-card stat-card-btn" onClick={() => setMineFilter('pending')}>
              <div className="stat-label">Pending</div>
              <div className="stat-value" style={{ color: 'var(--amber)' }}>{stats.pending}</div>
            </button>
            <div className="stat-card">
              <div className="stat-label">Points Earned</div>
              <div className="stat-value" style={{ color: 'var(--brand)' }}>{stats.points}</div>
            </div>
          </div>

          <div className="chip-row">
            {[
              { key: 'all', label: 'All', count: stats.total },
              { key: 'pending', label: 'Pending', count: stats.pending },
              { key: 'completed', label: 'Completed', count: stats.completed },
              { key: 'missed', label: 'Missed', count: stats.missed },
            ].map(f => (
              <button
                key={f.key}
                type="button"
                className={`chip${mineFilter === f.key ? ' active' : ''}`}
                onClick={() => setMineFilter(f.key)}
              >
                {f.label}
                <span className="chip-count">{f.count}</span>
              </button>
            ))}
          </div>

          {filteredMine.length === 0 ? (
            <div className="empty-state">
              <h3>No trainings in this view</h3>
              <p>Try switching the status filter or check the Video Library.</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Training</th>
                    <th>Topic</th>
                    <th>Source</th>
                    <th>Date & Time</th>
                    <th>Countdown</th>
                    <th>Points</th>
                    <th>Status</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMine.map(a => (
                    <tr key={a._id}>
                      <td><strong>{a.training.title}</strong></td>
                      <td>{a.training.topic}</td>
                      <td>
                        <span className={`badge ${a.training.provider}`}>
                          {a.training.provider === 'youtube' ? 'YouTube' : 'OneDrive'}
                        </span>
                      </td>
                      <td>{new Date(a.training.scheduledAt).toLocaleString()}</td>
                      <td><Countdown date={a.training.scheduledAt} status={a.status} /></td>
                      <td>{a.status === 'completed' ? `${a.pointsEarned}/${a.training.points}` : a.training.points}</td>
                      <td><span className={`badge ${a.status}`}>{a.status}</span></td>
                      <td>
                        <Link to={`/train/${a._id}`} className={`btn btn-sm${a.status === 'pending' ? ' btn-primary' : ''}`}>
                          {a.status === 'completed' ? 'Review' : 'Watch'}
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {section === 'submit' && (
        <>
          <div className="page-header">
            <div>
              <h1>Submit Training Video</h1>
              <p className="page-subtitle">
                Upload your video to YouTube (Unlisted or Private) or OneDrive, then paste the link here.
              </p>
            </div>
          </div>

          <div className="submit-split">
            <form className="panel form-grid" onSubmit={submitVideo}>
              <Alert type="warning">
                <strong>Monthly guideline:</strong> Trainings are normally scheduled from the <strong>1st to 15th</strong> of each month. For smooth embedded playback on YouTube, set visibility to <strong>Unlisted</strong>.
              </Alert>

              <div className="field">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <label htmlFor="sub-url" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    YouTube, Google Drive, or OneDrive / SharePoint link
                    <VideoLinkHelp />
                  </label>
                  {parsedEmpVideo.valid ? (
                    <span className={`badge ${parsedEmpVideo.provider}`}>
                      {parsedEmpVideo.providerLabel} detected · Ready
                    </span>
                  ) : form.embedUrl.trim() ? (
                    <span className="badge missed">Paste a valid YouTube, Google Drive, or OneDrive link</span>
                  ) : null}
                </div>
                <input
                  id="sub-url"
                  required
                  placeholder="https://youtu.be/... or https://drive.google.com/... or OneDrive link"
                  value={form.embedUrl}
                  onChange={e => setForm({ ...form, embedUrl: e.target.value })}
                />
              </div>

              <div className="field">
                <label htmlFor="sub-thumb">Thumbnail (auto-generated from link, or upload to replace)</label>
                <label htmlFor="sub-thumb" className="upload-dropzone">
                  <IconUpload size={18} />
                  <div>
                    <strong>{form.thumbnailData ? 'Custom thumbnail active — click to replace' : 'Upload custom thumbnail (optional)'}</strong>
                    <span>
                      {form.thumbnailData
                        ? 'Your uploaded image overrides the automatic thumbnail'
                        : 'An automatic thumbnail is generated when empty · PNG, JPG, WebP · max 2 MB'}
                    </span>
                  </div>
                  <input
                    id="sub-thumb"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="sr-only"
                    onChange={e => handleThumbFile(e.target.files?.[0])}
                  />
                </label>
                {(form.thumbnailData || (!empRemoteThumbError && (empMeta.thumbnailUrl || parsedEmpVideo.remoteThumbnailUrl)) || empAutoThumb) && (
                  <div className="thumb-auto-strip">
                    <img
                      src={form.thumbnailData || (!empRemoteThumbError && (empMeta.thumbnailUrl || parsedEmpVideo.remoteThumbnailUrl)) || empAutoThumb}
                      alt="Active thumbnail"
                      className="thumb-auto-mini"
                      onError={() => setEmpRemoteThumbError(true)}
                    />
                    <div className="thumb-auto-info">
                      <strong>{form.thumbnailData ? 'Custom uploaded thumbnail' : 'Auto-generated thumbnail'}</strong>
                      <span>
                        {form.thumbnailData
                          ? 'Your custom image replaced the automatic thumbnail.'
                          : 'Generated automatically from your link & title. Upload above to replace.'}
                      </span>
                    </div>
                    {form.thumbnailData && (
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => setForm(f => ({ ...f, thumbnailData: '' }))}
                      >
                        Use auto
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="form-row-2">
                <div className="field">
                  <label htmlFor="sub-title">Title</label>
                  <input
                    id="sub-title"
                    required
                    placeholder="e.g. Monthly Security Walkthrough"
                    value={form.title}
                    onChange={e => setForm({ ...form, title: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label htmlFor="sub-topic">Topic</label>
                  <input
                    id="sub-topic"
                    required
                    placeholder="e.g. Cybersecurity, Excel, Sales"
                    value={form.topic}
                    onChange={e => setForm({ ...form, topic: e.target.value })}
                  />
                </div>
              </div>

              <div className="field">
                <label htmlFor="sub-desc">Description</label>
                <textarea
                  id="sub-desc"
                  placeholder="Briefly summarize what this training covers and key takeaways."
                  value={form.description}
                  onChange={e => setForm({ ...form, description: e.target.value })}
                />
              </div>

              <div className="field">
                <label htmlFor="sub-date">Training date & time</label>
                <input
                  id="sub-date"
                  type="datetime-local"
                  required
                  value={form.scheduledAt}
                  onChange={e => setForm({ ...form, scheduledAt: e.target.value })}
                />
                <div className="quick-date-row">
                  {[
                    { day: 1, label: '1st' },
                    { day: 5, label: '5th' },
                    { day: 10, label: '10th' },
                    { day: 15, label: '15th' },
                  ].map(({ day, label }) => (
                    <button
                      key={day}
                      type="button"
                      className="quick-date-btn"
                      onClick={() => setForm({ ...form, scheduledAt: defaultWindowDatetime(day) })}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {dateInvalid && (
                  <span style={{ color: 'var(--amber)', fontSize: 12 }}>
                    Reminder: Day {selectedDay} is outside the 1st–15th guideline (still allowed).
                  </span>
                )}
                <span className="hint">Points are assigned by the administrator (default: 10 pts).</span>
              </div>

              {submitState.text && (
                <Alert type={submitState.type} onClose={() => setSubmitState({ type: '', text: '', busy: false })}>
                  {submitState.text}
                </Alert>
              )}

              <div style={{ display: 'flex', gap: 10 }}>
                <button type="submit" className="btn btn-brand" disabled={submitState.busy}>
                  {submitState.busy ? 'Submitting…' : 'Submit video'}
                </button>
                <button type="button" className="btn" onClick={() => setSection('home')}>
                  Cancel
                </button>
              </div>
            </form>

            <TrainingPreviewCard
              parsed={parsedEmpVideo}
              title={form.title || empMeta.title}
              topic={form.topic}
              authorName={user?.name || 'You'}
              scheduledAt={form.scheduledAt}
              points={10}
              customThumbnail={form.thumbnailData}
              remoteThumbnail={empMeta.thumbnailUrl || parsedEmpVideo.remoteThumbnailUrl}
              autoThumbnail={empAutoThumb}
              onRemoteThumbnailError={() => setEmpRemoteThumbError(true)}
            />
          </div>
        </>
      )}

      {visitedSections.has('accounts') && acctData.isLive && (
        <div style={{ display: section === 'accounts' ? 'block' : 'none' }}>
          <AccountManagers employees={acctData.items} readOnly />
        </div>
      )}
      {visitedSections.has('meetings') && (
        <div style={{ display: section === 'meetings' ? 'block' : 'none' }}>
          <BrandMeetings user={user} isAdmin={false} />
        </div>
      )}
      {visitedSections.has('amazon') && (
        <div style={{ display: section === 'amazon' ? 'block' : 'none' }}>
          <AmazonSellerHub user={user} isAdmin={false} isVisible={section === 'amazon'} />
        </div>
      )}
      {visitedSections.has('accountAudit') && (
        <div style={{ display: section === 'accountAudit' ? 'block' : 'none' }}>
          <AccountAudit user={user} isAdmin={false} isVisible={section === 'accountAudit'} />
        </div>
      )}

      {section === 'points' && (
        <>
          <div className="page-header">
            <div>
              <h1>Points & History</h1>
              <p className="page-subtitle">Your learning level, earned points, and completed trainings.</p>
            </div>
          </div>

          <div className="panel milestone-card" style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
              <div>
                <span className="creds-label">Current Level</span>
                <h2 style={{ fontSize: 22, marginTop: 2 }}>{tier.label}</h2>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 26, fontWeight: 700, color: 'var(--brand)' }}>{stats.points} pts</div>
                <div className="page-subtitle">
                  {tier.next ? `${tier.next - stats.points} pts to next level` : 'Top level reached'}
                </div>
              </div>
            </div>
            <div className="progress-track" style={{ marginTop: 14 }}>
              <div className="progress-fill" style={{ width: `${tierPct}%` }} />
            </div>
          </div>

          <div className="stat-grid">
            <div className="stat-card">
              <div className="stat-label">Completed Trainings</div>
              <div className="stat-value">{stats.completed}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Pending</div>
              <div className="stat-value">{stats.pending}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Missed</div>
              <div className="stat-value">{stats.missed}</div>
            </div>
          </div>

          <div className="panel" style={{ marginBottom: 20 }}>
            <div className="panel-header" style={{ marginBottom: 12 }}>
              <h3>Team Leaderboard</h3>
              <span className="badge">{leaderboard.length} learners</span>
            </div>
            <div className="leaderboard-list">
              {leaderboard.length === 0 ? (
                <p className="page-subtitle">No learners ranked yet.</p>
              ) : (
                leaderboard.slice(0, 10).map(row => (
                  <div key={row._id} className={`leaderboard-row${row.isMe ? ' is-me' : ''}`}>
                    <span className={`rank-pill rank-${row.rank <= 3 ? row.rank : 'other'}`}>
                      #{row.rank}
                    </span>
                    <div className="leaderboard-user">
                      <strong>
                        {row.name}
                        {row.isMe && <span className="me-tag">You</span>}
                      </strong>
                      <span>{row.department || 'Team member'} · {row.completed} completed</span>
                    </div>
                    <strong className="leaderboard-pts">{row.points} pts</strong>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Topic</th>
                  <th>Completed On</th>
                  <th>Quiz Score</th>
                  <th>Points Earned</th>
                </tr>
              </thead>
              <tbody>
                {mine.filter(a => a.status === 'completed').length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 28 }}>
                      No completed trainings yet.
                    </td>
                  </tr>
                ) : (
                  mine.filter(a => a.status === 'completed').map(a => (
                    <tr key={a._id}>
                      <td><strong>{a.training.title}</strong></td>
                      <td>{a.training.topic}</td>
                      <td>{a.completedAt ? new Date(a.completedAt).toLocaleString() : '—'}</td>
                      <td>{a.quizScore !== undefined ? `${a.quizScore}%` : 'Video only'}</td>
                      <td><strong>+{a.pointsEarned}</strong></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Layout>
  );
}
