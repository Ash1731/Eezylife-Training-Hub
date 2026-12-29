import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api.js';
import Layout from '../components/Layout.jsx';
import Countdown from '../components/Countdown.jsx';
import { initialsOf } from '../components/VideoCard.jsx';
import { Alert, useToast } from '../components/Toast.jsx';
import {
  IconArrowLeft,
  IconPlay,
  IconThumbsUp,
  IconTrash,
  IconClock,
  IconMessage,
} from '../components/Icons.jsx';

export default function TrainingPlayer({ user, onLogout, onPasswordChanged }) {
  const { assignmentId, trainingId } = useParams();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [upNext, setUpNext] = useState([]);
  const [answers, setAnswers] = useState([]);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);

  const [commentText, setCommentText] = useState('');
  const [commentBusy, setCommentBusy] = useState(false);

  useEffect(() => {
    setError('');
    setResult(null);
    setAnswers([]);
    setActionError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    const endpoint = assignmentId
      ? `/trainings/${assignmentId}/player`
      : `/trainings/watch/${trainingId}`;

    Promise.all([
      api.get(endpoint),
      api.get('/trainings/library'),
    ])
      .then(([playerRes, libRes]) => {
        setData(playerRes.data);
        setUpNext(libRes.data.filter(t => String(t._id) !== String(playerRes.data.trainingId)).slice(0, 8));
      })
      .catch(() => setError('Training not found or you do not have access to it.'));
  }, [assignmentId, trainingId]);

  function copyShareLink() {
    navigator.clipboard?.writeText(window.location.href).then(
      () => toast?.success('Video link copied to clipboard.'),
      () => toast?.error('Could not copy link.')
    );
  }

  async function toggleLike() {
    if (!data?.trainingId) return;
    try {
      const { data: res } = await api.post(`/trainings/${data.trainingId}/like`);
      setData(d => ({ ...d, likedByMe: res.liked, likesCount: res.likesCount }));
    } catch {
      toast?.error('Could not update like.');
    }
  }

  async function addComment(e) {
    e.preventDefault();
    if (!commentText.trim() || !data?.trainingId) return;
    setCommentBusy(true);
    try {
      const { data: created } = await api.post(`/trainings/${data.trainingId}/comments`, {
        text: commentText.trim(),
      });
      setData(d => ({ ...d, comments: [created, ...(d.comments || [])] }));
      setCommentText('');
      toast?.success('Comment posted.');
    } catch (err) {
      toast?.error(err.response?.data?.message || 'Could not post comment');
    } finally {
      setCommentBusy(false);
    }
  }

  async function deleteComment(commentId) {
    try {
      await api.delete(`/trainings/${data.trainingId}/comments/${commentId}`);
      setData(d => ({ ...d, comments: (d.comments || []).filter(c => c._id !== commentId) }));
      toast?.info('Comment removed.');
    } catch {
      toast?.error('Could not delete comment.');
    }
  }

  async function submitQuiz() {
    if (!data?.assignmentId) return;
    setBusy(true);
    setActionError('');
    try {
      const { data: r } = await api.post(`/trainings/${data.assignmentId}/quiz`, { answers });
      setResult(r);
      if (r.passed) {
        setData(d => ({ ...d, status: 'completed', quizScore: r.score, pointsEarned: r.pointsEarned }));
        toast?.success(`Passed (${r.score}%)! Earned ${r.pointsEarned} pts.`);
      }
    } catch (err) {
      setActionError(err.response?.data?.message || 'Could not submit quiz');
    } finally {
      setBusy(false);
    }
  }

  async function markComplete() {
    if (!data?.assignmentId) return;
    setBusy(true);
    setActionError('');
    try {
      const { data: r } = await api.post(`/trainings/${data.assignmentId}/complete`);
      setData(d => ({ ...d, status: r.status, pointsEarned: r.pointsEarned }));
      toast?.success(`Training completed! +${r.pointsEarned} pts.`);
    } catch (err) {
      setActionError(err.response?.data?.message || 'Could not mark completed');
    } finally {
      setBusy(false);
    }
  }

  const authorName = data?.createdBy?.name || 'Team member';
  const answeredCount = answers.filter(a => a !== undefined && a !== null).length;
  const quizTotal = data?.quiz?.length || 0;
  const quizPct = quizTotal ? Math.round((answeredCount / quizTotal) * 100) : 0;

  return (
    <Layout user={user} onLogout={onLogout} onPasswordChanged={onPasswordChanged}>
      <div className="watch-topbar">
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Link to="/feed" className="btn btn-sm">
            <IconArrowLeft size={14} />
            All Videos Feed
          </Link>
          <Link to="/dashboard" className="btn btn-ghost btn-sm">
            Dashboard
          </Link>
        </div>
        {data && (
          <button type="button" className="btn btn-sm" onClick={copyShareLink}>
            Copy share link
          </button>
        )}
      </div>

      {error ? (
        <Alert type="error">{error}</Alert>
      ) : !data ? (
        <div className="panel" style={{ padding: 36, textAlign: 'center' }}>
          <p className="page-subtitle">Loading video player…</p>
        </div>
      ) : (
        <div className="watch-layout">
          <div className="watch-main">
            <div className="player-frame watch-player-shadow">
              {data.provider === 'onedrive' && !/embed\.aspx|\/embed\b/i.test(data.embedUrl || '') ? (
                <div className="onedrive-fallback">
                  <div className="onedrive-fallback-icon">
                    <IconPlay size={28} />
                  </div>
                  <h3>Ready to watch on OneDrive / SharePoint</h3>
                  <p>
                    Microsoft SharePoint blocks direct framing of regular share links inside external websites.
                    Click below to play it cleanly in a new tab.
                  </p>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
                    <a
                      href={data.originalUrl || data.embedUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-brand"
                    >
                      <IconPlay size={14} />
                      Watch on SharePoint / OneDrive
                    </a>
                  </div>
                  <span className="onedrive-fallback-tip">
                    Admin tip: To play inside this box, use <strong>Share → Embed</strong> in SharePoint and paste the <code>&lt;iframe&gt;</code> code.
                  </span>
                </div>
              ) : (
                <iframe
                  src={data.embedUrl}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                  allowFullScreen
                  title={data.title}
                />
              )}
            </div>

            <div className="panel watch-info-card">
              <div className="watch-title-row">
                <h1 className="watch-title" style={{ marginTop: 0 }}>{data.title}</h1>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <span className={`badge ${data.provider}`}>
                    {data.provider === 'youtube' ? 'YouTube' : data.provider === 'gdrive' ? 'Google Drive' : 'OneDrive'}
                  </span>
                  {data.status && <span className={`badge ${data.status}`}>{data.status}</span>}
                </div>
              </div>

              <div className="watch-bar">
                <div className="watch-channel">
                  <span className="avatar" style={{ background: 'var(--brand)', width: 38, height: 38 }}>
                    {initialsOf(authorName)}
                  </span>
                  <div>
                    <strong style={{ display: 'block', fontSize: 14, color: 'var(--navy)' }}>{authorName}</strong>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {data.topic} · {data.views || 0} views
                    </span>
                  </div>
                </div>

                <div className="watch-actions">
                  <span className="table-pts">{data.points} pts</span>
                  <button
                    type="button"
                    className={`btn btn-sm${data.likedByMe ? ' btn-brand' : ''}`}
                    onClick={toggleLike}
                  >
                    <IconThumbsUp size={14} />
                    Helpful ({data.likesCount || 0})
                  </button>
                  <a
                    href={data.originalUrl || data.embedUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-sm"
                  >
                    Open original
                  </a>
                </div>
              </div>

              <div className="watch-desc">
                <div className="watch-desc-meta">
                  <span className="watch-meta-chip">
                    <IconClock size={13} />
                    {new Date(data.scheduledAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                    {' · '}
                    {new Date(data.scheduledAt).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  {data.status && (
                    <span className="watch-meta-chip">
                      <Countdown date={data.scheduledAt} status={data.status} />
                    </span>
                  )}
                  <span className="watch-meta-chip">
                    <IconMessage size={13} />
                    {(data.comments || []).length} comments
                  </span>
                </div>
                <p style={{ lineHeight: 1.6 }}>
                  {data.description || 'No description provided for this training.'}
                </p>
              </div>
            </div>

            {actionError && (
              <Alert type="error" onClose={() => setActionError('')}>
                {actionError}
              </Alert>
            )}

            {data.assignmentId && user?.role !== 'admin' && (
              <>
                {data.status === 'completed' ? (
                  <Alert type="success">
                    <strong>Training completed.</strong> You earned <strong>{data.pointsEarned || data.points} points</strong>
                    {data.quizScore !== undefined ? ` (Quiz score: ${data.quizScore}%).` : '.'}
                  </Alert>
                ) : data.status === 'missed' ? (
                  <Alert type="error">
                    This training is marked missed. Contact your admin if you need access.
                  </Alert>
                ) : quizTotal > 0 ? (
                  <div className="panel quiz-box" style={{ marginTop: 0 }}>
                    <div className="panel-header" style={{ marginBottom: 10 }}>
                      <div>
                        <h3 style={{ color: 'var(--navy)' }}>Knowledge Check Quiz</h3>
                        <p className="page-subtitle">Answer all questions and score at least {data.passMark}% to earn {data.points} pts.</p>
                      </div>
                      <span className="badge info">Pass: {data.passMark}%</span>
                    </div>

                    <div className="emp-progress-wrap" style={{ maxWidth: '100%', marginTop: 0, marginBottom: 12 }}>
                      <div className="emp-progress-labels">
                        <span>Answered {answeredCount} of {quizTotal}</span>
                        <strong>{quizPct}%</strong>
                      </div>
                      <div className="progress-track">
                        <div className="progress-fill" style={{ width: `${quizPct}%` }} />
                      </div>
                    </div>

                    {data.quiz.map((q, qi) => (
                      <div key={qi} className="quiz-q">
                        <p style={{ fontWeight: 600, color: 'var(--navy)', marginBottom: 8 }}>
                          <span className="badge info" style={{ marginRight: 8 }}>Q{qi + 1}</span>
                          {q.question}
                        </p>
                        <div className="quiz-emp-opts">
                          {q.options.map((opt, oi) => {
                            const selected = answers[qi] === oi;
                            return (
                              <label key={oi} className={`quiz-opt-card${selected ? ' selected' : ''}`}>
                                <input
                                  type="radio"
                                  name={`q${qi}`}
                                  checked={selected}
                                  onChange={() => setAnswers(a => { const n = [...a]; n[qi] = oi; return n; })}
                                />
                                <span className="quiz-opt-letter">{String.fromCharCode(65 + oi)}</span>
                                <span>{opt}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    ))}

                    <div style={{ marginTop: 16, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn btn-brand"
                        onClick={submitQuiz}
                        disabled={busy || answeredCount < quizTotal}
                      >
                        {busy ? 'Submitting…' : 'Submit quiz'}
                      </button>
                      {result && !result.passed && (
                        <span style={{ color: 'var(--red)', fontSize: 13, fontWeight: 500 }}>
                          Score {result.score}% — not passed yet. Review the video and try again.
                        </span>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="panel watch-complete-banner">
                    <div>
                      <strong style={{ color: 'var(--navy)', fontSize: 15 }}>Finished watching?</strong>
                      <p className="page-subtitle">Mark this training as completed to claim <strong>{data.points} points</strong>.</p>
                    </div>
                    <button type="button" className="btn btn-brand" onClick={markComplete} disabled={busy}>
                      {busy ? 'Saving…' : 'Mark as completed'}
                    </button>
                  </div>
                )}
              </>
            )}

            <section className="panel comments-card">
              <div className="panel-header" style={{ marginBottom: 14 }}>
                <h3 style={{ color: 'var(--navy)' }}>Comments & Q&A</h3>
                <span className="badge">{(data.comments || []).length}</span>
              </div>

              <form className="comment-form" onSubmit={addComment}>
                <span className="avatar sm" style={{ background: 'var(--navy)' }}>
                  {initialsOf(user?.name)}
                </span>
                <input
                  placeholder="Ask a question or share a takeaway…"
                  value={commentText}
                  onChange={e => setCommentText(e.target.value)}
                  maxLength={800}
                />
                <button type="submit" className="btn btn-brand btn-sm" disabled={commentBusy || !commentText.trim()}>
                  {commentBusy ? 'Posting…' : 'Post'}
                </button>
              </form>

              <div className="comment-list">
                {(data.comments || []).length === 0 ? (
                  <div className="quiz-empty-hint" style={{ textAlign: 'center' }}>
                    No comments yet. Start the discussion by asking a question or sharing feedback.
                  </div>
                ) : (
                  (data.comments || []).map(c => {
                    const canDelete = user?.role === 'admin' || String(c.user) === String(user?.id);
                    return (
                      <div key={c._id} className="comment-item comment-item-card">
                        <span className="avatar sm muted">{initialsOf(c.userName)}</span>
                        <div className="comment-body">
                          <div className="comment-head">
                            <strong>{c.userName}</strong>
                            <span className="comment-time">
                              {new Date(c.createdAt).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          <p>{c.text}</p>
                        </div>
                        {canDelete && (
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm audit-del-btn"
                            onClick={() => deleteComment(c._id)}
                            title="Delete comment"
                            aria-label="Delete comment"
                          >
                            <IconTrash size={13} />
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          </div>

          <aside style={{ display: 'grid', gap: 14, position: 'sticky', top: 'calc(var(--header-h) + 18px)' }}>
            <div className="panel" style={{ padding: 16, display: 'grid', gap: 10 }}>
              <div className="panel-header" style={{ marginBottom: 0 }}>
                <h3 style={{ fontSize: 13.5, color: 'var(--navy)' }}>Session Summary</h3>
                <span className="table-pts">{data.points} pts</span>
              </div>
              <div className="publish-summary" style={{ marginTop: 0, paddingTop: 10 }}>
                <div className="publish-summary-row">
                  <span>Topic</span>
                  <strong>{data.topic}</strong>
                </div>
                <div className="publish-summary-row">
                  <span>Source</span>
                  <strong>{data.provider === 'youtube' ? 'YouTube' : 'OneDrive'}</strong>
                </div>
                <div className="publish-summary-row">
                  <span>Views</span>
                  <strong>{data.views || 0}</strong>
                </div>
                <div className="publish-summary-row">
                  <span>Helpful</span>
                  <strong>{data.likesCount || 0}</strong>
                </div>
                <div className="publish-summary-row">
                  <span>Completion</span>
                  <strong>{quizTotal > 0 ? `${quizTotal} quiz Q (${data.passMark}%)` : 'Video only'}</strong>
                </div>
              </div>
            </div>

            <div className="panel upnext-panel" style={{ position: 'static' }}>
              <div className="panel-header" style={{ marginBottom: 12 }}>
                <h3 style={{ fontSize: 14, color: 'var(--navy)' }}>Up next</h3>
                <span className="badge">{upNext.length}</span>
              </div>
              <div className="upnext-list">
                {upNext.length === 0 ? (
                  <div className="quiz-empty-hint" style={{ textAlign: 'center', display: 'grid', gap: 8 }}>
                    <span>No other videos yet. More trainings will show here as they are added.</span>
                    <Link to="/dashboard" className="btn btn-sm btn-brand" style={{ justifySelf: 'center' }}>
                      Go to Dashboard
                    </Link>
                  </div>
                ) : (
                  upNext.map(item => {
                    const href = item.assignment?._id ? `/train/${item.assignment._id}` : `/watch/${item._id}`;
                    return (
                      <Link key={item._id} to={href} className="upnext-item upnext-item-card">
                        <div className="upnext-thumb">
                          {item.thumbnailUrl ? (
                            <img src={item.thumbnailUrl} alt={item.title} loading="lazy" />
                          ) : (
                            <div className="video-thumb-placeholder" style={{ padding: 6 }}>
                              <IconPlay size={16} />
                            </div>
                          )}
                          <span className="upnext-pts-badge">{item.points} pts</span>
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div className="upnext-title">{item.title}</div>
                          <div className="upnext-sub">{item.topic}</div>
                          <div className="upnext-sub">
                            {item.views || 0} views · {item.likesCount || 0} helpful
                          </div>
                        </div>
                      </Link>
                    );
                  })
                )}
              </div>
            </div>
          </aside>
        </div>
      )}
    </Layout>
  );
}
