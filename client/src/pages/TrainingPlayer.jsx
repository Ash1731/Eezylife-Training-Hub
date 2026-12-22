import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api.js';
import Layout from '../components/Layout.jsx';
import Countdown from '../components/Countdown.jsx';
import { initialsOf } from '../components/VideoCard.jsx';
import { Alert, useToast } from '../components/Toast.jsx';
import { IconArrowLeft, IconPlay, IconThumbsUp, IconTrash } from '../components/Icons.jsx';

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

  return (
    <Layout user={user} onLogout={onLogout} onPasswordChanged={onPasswordChanged}>
      <div style={{ marginBottom: 14, display: 'flex', gap: 8 }}>
        <Link to="/feed" className="btn btn-ghost btn-sm">
          <IconArrowLeft size={15} />
          All Videos Feed
        </Link>
        <Link to="/dashboard" className="btn btn-ghost btn-sm">
          Dashboard
        </Link>
      </div>

      {error ? (
        <Alert type="error">{error}</Alert>
      ) : !data ? (
        <p className="page-subtitle">Loading video…</p>
      ) : (
        <div className="watch-layout">
          <div>
            <div className="player-frame">
              <iframe
                src={data.embedUrl}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
                title={data.title}
              />
            </div>

            <h1 className="watch-title">{data.title}</h1>

            <div className="watch-bar">
              <div className="watch-channel">
                <span className="avatar muted">{initialsOf(authorName)}</span>
                <div>
                  <strong style={{ display: 'block', fontSize: 14 }}>{authorName}</strong>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {data.topic} · {data.points} pts · {data.views || 0} views
                  </span>
                </div>
              </div>

              <div className="watch-actions">
                <button
                  type="button"
                  className={`btn btn-sm${data.likedByMe ? ' btn-brand' : ''}`}
                  onClick={toggleLike}
                >
                  <IconThumbsUp size={14} />
                  Helpful ({data.likesCount || 0})
                </button>
                <span className={`badge ${data.provider}`}>
                  {data.provider === 'youtube' ? 'YouTube' : 'OneDrive'}
                </span>
                {data.status && <span className={`badge ${data.status}`}>{data.status}</span>}
                <a
                  href={data.originalUrl || data.embedUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-sm"
                >
                  Open link
                </a>
              </div>
            </div>

            <div className="watch-desc">
              <div className="watch-desc-meta">
                <span>Scheduled: {new Date(data.scheduledAt).toLocaleString()}</span>
                {data.status && <Countdown date={data.scheduledAt} status={data.status} />}
                <span>Views: {data.views || 0}</span>
              </div>
              <p>{data.description || 'No description provided for this training.'}</p>
            </div>

            {actionError && (
              <Alert type="error" onClose={() => setActionError('')} style={{ marginTop: 14 }}>
                {actionError}
              </Alert>
            )}

            {data.assignmentId && user?.role !== 'admin' && (
              <>
                {data.status === 'completed' ? (
                  <Alert type="success" style={{ marginTop: 16 }}>
                    <strong>Training completed.</strong> You earned {data.pointsEarned || data.points} points
                    {data.quizScore !== undefined ? ` (Quiz score: ${data.quizScore}%).` : '.'}
                  </Alert>
                ) : data.status === 'missed' ? (
                  <Alert type="error" style={{ marginTop: 16 }}>
                    This training is marked missed. Contact your admin if you need access.
                  </Alert>
                ) : data.quiz.length > 0 ? (
                  <div className="quiz-box">
                    <div className="panel-header" style={{ marginBottom: 8 }}>
                      <h3>Quiz</h3>
                      <span className="badge">Pass mark: {data.passMark}%</span>
                    </div>
                    {data.quiz.map((q, qi) => (
                      <div key={qi} className="quiz-q">
                        <p style={{ fontWeight: 600 }}>{qi + 1}. {q.question}</p>
                        {q.options.map((opt, oi) => (
                          <label key={oi} className="quiz-opt">
                            <input
                              type="radio"
                              name={`q${qi}`}
                              checked={answers[qi] === oi}
                              onChange={() => setAnswers(a => { const n = [...a]; n[qi] = oi; return n; })}
                            />
                            <span>{opt}</span>
                          </label>
                        ))}
                      </div>
                    ))}
                    <div style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 12 }}>
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={submitQuiz}
                        disabled={busy || answers.length < data.quiz.length}
                      >
                        {busy ? 'Submitting…' : 'Submit quiz'}
                      </button>
                      {result && !result.passed && (
                        <span style={{ color: 'var(--red)', fontSize: 13 }}>
                          Score {result.score}% — not passed yet. Review the video and try again.
                        </span>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="quiz-box" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                    <div>
                      <strong>Finished watching?</strong>
                      <p className="page-subtitle">Mark this training as completed to claim {data.points} points.</p>
                    </div>
                    <button type="button" className="btn btn-primary" onClick={markComplete} disabled={busy}>
                      {busy ? 'Saving…' : 'Mark as completed'}
                    </button>
                  </div>
                )}
              </>
            )}

            <section className="comments-section">
              <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>
                {(data.comments || []).length} Comments & Q&A
              </h3>

              <form className="comment-form" onSubmit={addComment}>
                <input
                  placeholder="Ask a question or share a takeaway…"
                  value={commentText}
                  onChange={e => setCommentText(e.target.value)}
                  maxLength={800}
                />
                <button type="submit" className="btn btn-primary btn-sm" disabled={commentBusy || !commentText.trim()}>
                  {commentBusy ? 'Posting…' : 'Post'}
                </button>
              </form>

              <div className="comment-list">
                {(data.comments || []).length === 0 ? (
                  <p className="page-subtitle">No comments yet. Be the first to ask a question or share feedback.</p>
                ) : (
                  (data.comments || []).map(c => {
                    const canDelete = user?.role === 'admin' || String(c.user) === String(user?.id);
                    return (
                      <div key={c._id} className="comment-item">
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

          <aside>
            <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>Up next</h3>
            <div className="upnext-list">
              {upNext.length === 0 ? (
                <p className="page-subtitle">No other videos yet.</p>
              ) : (
                upNext.map(item => {
                  const href = item.assignment?._id ? `/train/${item.assignment._id}` : `/watch/${item._id}`;
                  return (
                    <Link key={item._id} to={href} className="upnext-item">
                      <div className="upnext-thumb">
                        {item.thumbnailUrl ? (
                          <img src={item.thumbnailUrl} alt={item.title} loading="lazy" />
                        ) : (
                          <div className="video-thumb-placeholder" style={{ padding: 6 }}>
                            <IconPlay size={16} />
                          </div>
                        )}
                      </div>
                      <div>
                        <div className="upnext-title">{item.title}</div>
                        <div className="upnext-sub">{item.topic} · {item.points} pts</div>
                        <div className="upnext-sub">
                          {item.views || 0} views · {item.likesCount || 0} helpful
                        </div>
                      </div>
                    </Link>
                  );
                })
              )}
            </div>
          </aside>
        </div>
      )}
    </Layout>
  );
}
