import { Router } from 'express';
import Assignment from '../models/Assignment.js';
import Training from '../models/Training.js';
import User from '../models/User.js';
import Setting from '../models/Setting.js';
import { requireAuth } from '../middleware/auth.js';
import { parseVideoUrl } from '../utils/embedUrl.js';
import { logAudit } from '../utils/audit.js';

const router = Router();
router.use(requireAuth);

function cleanThumbnail(data) {
  if (!data) return '';
  const str = String(data).trim();
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(str) && str.length <= 3_500_000) {
    return str;
  }
  return '';
}

function decodeHtmlEntities(str = '') {
  return String(str)
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .trim();
}

function extractMetaTag(html = '', propName = '') {
  const re = new RegExp(`<meta[^>]+(?:property|name)=["']${propName}["'][^>]+content=["']([^"']+)["']`, 'i');
  const m = html.match(re);
  if (m) return decodeHtmlEntities(m[1]);
  const reRev = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${propName}["']`, 'i');
  const m2 = html.match(reRev);
  return m2 ? decodeHtmlEntities(m2[1]) : '';
}

// Instant metadata lookup when pasting a YouTube / Google Drive / OneDrive link
router.post('/preview-meta', async (req, res) => {
  try {
    const parsed = parseVideoUrl(req.body?.url || '');
    let title = '';
    let authorName = '';
    let thumbnailUrl = parsed.thumbnailUrl || '';

    if (parsed.provider === 'youtube') {
      try {
        const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(parsed.originalUrl)}&format=json`;
        const resp = await fetch(oembedUrl, { signal: AbortSignal.timeout(3000) });
        if (resp.ok) {
          const data = await resp.json();
          if (data?.title) title = String(data.title).trim();
          if (data?.author_name) authorName = String(data.author_name).trim();
          if (data?.thumbnail_url) thumbnailUrl = String(data.thumbnail_url).trim();
        }
      } catch {
        // fallback to parsed thumbnail
      }
    } else if (parsed.provider === 'gdrive' || parsed.provider === 'onedrive') {
      try {
        const resp = await fetch(parsed.originalUrl, {
          signal: AbortSignal.timeout(3000),
          redirect: 'follow',
          headers: { 'User-Agent': 'Mozilla/5.0 (compatible; EezylifeBot/1.0)' },
        });
        const finalHost = resp.url ? new URL(resp.url).hostname.toLowerCase() : '';
        const allowedRedirect = ['sharepoint.com', 'onedrive.live.com', '1drv.ms', 'drive.google.com', 'accounts.google.com']
          .some(h => finalHost === h || finalHost.endsWith('.' + h));
        if (resp.ok && allowedRedirect) {
          const html = (await resp.text()).slice(0, 45000);
          const ogTitle = extractMetaTag(html, 'og:title') || (html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1] || '').trim();
          const cleanedTitle = decodeHtmlEntities(ogTitle)
            .replace(/\s*[-|]\s*(Google Drive|OneDrive|SharePoint)$/i, '')
            .trim();
          if (cleanedTitle && !/^(sign in|login|onedrive|google drive|sharepoint|error)/i.test(cleanedTitle)) {
            title = cleanedTitle;
          }
          const ogImg = extractMetaTag(html, 'og:image');
          if (ogImg && /^https:\/\//i.test(ogImg)) {
            thumbnailUrl = ogImg;
          }
        }
      } catch {
        // private SharePoint/Drive links won't return OG tags; client uses auto-generated thumbnail
      }
    }

    res.json({
      ok: true,
      provider: parsed.provider,
      embedUrl: parsed.embedUrl,
      originalUrl: parsed.originalUrl,
      thumbnailUrl,
      title,
      authorName,
    });
  } catch (err) {
    res.status(400).json({ ok: false, message: err.message });
  }
});

// Employee's own assignments (assigned by admin or submitted by employee)
router.get('/mine', async (req, res) => {
  const list = await Assignment.find({ user: req.user.id })
    .populate({
      path: 'training',
      select: 'title description topic points provider thumbnailUrl scheduledAt windowEnd submittedByRole quiz createdBy',
      populate: { path: 'createdBy', select: 'name role department' },
    })
    .sort('-createdAt')
    .lean();

  res.json(
    list
      .filter(a => a.training)
      .map(a => ({
        ...a,
        training: {
          ...a.training,
          quizCount: a.training.quiz?.length || 0,
          quiz: undefined,
        },
      }))
  );
});

// Read-only Account Managers directory (visible to employees only when Admin sets it Live)
router.get('/account-managers', async (req, res) => {
  const doc = await Setting.findOne({ key: 'account_managers_live' }).lean();
  const isLive = !!doc?.value;
  if (!isLive && req.user.role !== 'admin') {
    return res.json({ isLive: false, items: [] });
  }
  const users = await User.find({ email: { $ne: 'your.name@yourcompany.com' } })
    .select('name department designation manager managerName role managedAccounts')
    .sort({ name: 1 })
    .lean();

  res.json({ isLive, items: users });
});

// Team leaderboard: active employees ranked by earned points and completions
router.get('/leaderboard', async (req, res) => {
  const [employees, completed] = await Promise.all([
    User.find({ role: 'employee', active: true }).select('name department').lean(),
    Assignment.find({ status: 'completed' }).select('user pointsEarned').lean(),
  ]);

  const totals = new Map();
  for (const a of completed) {
    const key = String(a.user);
    if (!totals.has(key)) totals.set(key, { points: 0, completed: 0 });
    const entry = totals.get(key);
    entry.points += a.pointsEarned || 0;
    entry.completed += 1;
  }

  const ranked = employees
    .map(e => {
      const t = totals.get(String(e._id)) || { points: 0, completed: 0 };
      return {
        _id: e._id,
        name: e.name,
        department: e.department || '',
        points: t.points,
        completed: t.completed,
        isMe: String(e._id) === String(req.user.id),
      };
    })
    .sort((a, b) => b.points - a.points || b.completed - a.completed || a.name.localeCompare(b.name))
    .map((row, idx) => ({ ...row, rank: idx + 1 }));

  res.json(ranked);
});

// YouTube-style library of all trainings (for any signed-in user)
router.get('/library', async (req, res) => {
  const [trainings, myAssignments] = await Promise.all([
    Training.find({})
      .select('title description topic points provider thumbnailUrl scheduledAt windowEnd submittedByRole quiz views likes comments createdBy createdAt')
      .populate('createdBy', 'name role department')
      .sort('-scheduledAt')
      .lean(),
    Assignment.find({ user: req.user.id }).lean(),
  ]);

  const myMap = new Map(myAssignments.map(a => [String(a.training), a]));

  res.json(
    trainings.map(t => {
      const a = myMap.get(String(t._id));
      const likes = t.likes || [];
      return {
        _id: t._id,
        title: t.title,
        description: t.description,
        topic: t.topic,
        points: t.points,
        provider: t.provider,
        thumbnailUrl: t.thumbnailUrl,
        scheduledAt: t.scheduledAt,
        windowEnd: t.windowEnd,
        submittedByRole: t.submittedByRole,
        createdBy: t.createdBy,
        createdAt: t.createdAt,
        isMine: String(t.createdBy?._id || t.createdBy) === String(req.user.id),
        views: t.views || 0,
        likesCount: likes.length,
        likedByMe: likes.some(id => String(id) === String(req.user.id)),
        commentsCount: t.comments?.length || 0,
        quizCount: t.quiz?.length || 0,
        assignment: a
          ? { _id: a._id, status: a.status, source: a.source, pointsEarned: a.pointsEarned, quizScore: a.quizScore }
          : null,
      };
    })
  );
});

// Employee submits a training video (YouTube unlisted/private or OneDrive/SharePoint)
router.post('/submit', async (req, res) => {
  try {
    const { title, description, topic, embedUrl, scheduledAt, thumbnailData, autoThumbnailData, preferAutoThumbnail } = req.body;
    if (!title || !topic || !embedUrl || !scheduledAt) {
      return res.status(400).json({ message: 'Title, topic, video link, and training date are required' });
    }
    const when = new Date(scheduledAt);
    if (Number.isNaN(when.getTime())) {
      return res.status(400).json({ message: 'Please choose a valid training date and time' });
    }
    const day = when.getDate();
    const outsideWindow = day < 1 || day > 15;
    const windowEnd = outsideWindow
      ? new Date(when.getFullYear(), when.getMonth() + 1, 0, 23, 59, 59)
      : new Date(when.getFullYear(), when.getMonth(), 15, 23, 59, 59);
    const parsedVideo = parseVideoUrl(embedUrl);
    const customThumb = cleanThumbnail(thumbnailData);
    const autoThumb = cleanThumbnail(autoThumbnailData);
    const resolvedThumbnail = customThumb
      || (preferAutoThumbnail ? (autoThumb || parsedVideo.thumbnailUrl) : (parsedVideo.thumbnailUrl || autoThumb));

    const training = await Training.create({
      title: title.trim(),
      description: description?.trim() || '',
      topic: topic.trim(),
      points: 10, // points are controlled by the administrator
      provider: parsedVideo.provider,
      embedUrl: parsedVideo.embedUrl,
      originalUrl: parsedVideo.originalUrl,
      thumbnailUrl: resolvedThumbnail,
      scheduledAt: when,
      windowEnd,
      quiz: [],
      createdBy: req.user.id,
      submittedByRole: req.user.role === 'admin' ? 'admin' : 'employee',
    });

    const assignment = await Assignment.create({
      user: req.user.id,
      training: training._id,
      source: 'submitted',
      status: 'pending',
    });

    const actor = await User.findById(req.user.id).select('name email role').lean();
    await logAudit({
      req,
      user: actor,
      action: 'TRAINING_SUBMITTED',
      category: 'training',
      targetType: 'Training',
      targetLabel: training.title,
      details: `Submitted ${parsedVideo.provider} video (${training.topic}, ${training.points} pts)`,
    });

    res.status(201).json({
      trainingId: training._id,
      assignmentId: assignment._id,
      provider: parsedVideo.provider,
      thumbnailUrl: resolvedThumbnail,
      windowWarning: outsideWindow ? 'Note: Trainings should normally be scheduled between the 1st and 15th of every month.' : undefined,
    });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Watch by assignmentId (assigned employee or admin)
router.get('/:assignmentId/player', async (req, res) => {
  const a = await Assignment.findById(req.params.assignmentId).populate({
    path: 'training',
    populate: { path: 'createdBy', select: 'name role department' },
  });
  if (!a || !a.training) return res.status(404).json({ message: 'Not found' });
  if (String(a.user) !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Access denied' });
  }

  const t = a.training;
  t.views = (t.views || 0) + 1;
  await Training.updateOne({ _id: t._id }, { $inc: { views: 1 } });
  const likes = t.likes || [];

  res.json({
    assignmentId: a._id,
    trainingId: t._id,
    status: a.status,
    source: a.source,
    quizScore: a.quizScore,
    pointsEarned: a.pointsEarned,
    title: t.title,
    topic: t.topic,
    description: t.description,
    points: t.points,
    provider: t.provider,
    embedUrl: t.embedUrl,
    originalUrl: t.originalUrl || t.embedUrl,
    thumbnailUrl: t.thumbnailUrl,
    scheduledAt: t.scheduledAt,
    windowEnd: t.windowEnd,
    passMark: t.passMark,
    createdBy: t.createdBy,
    submittedByRole: t.submittedByRole,
    views: t.views,
    likesCount: likes.length,
    likedByMe: likes.some(id => String(id) === String(req.user.id)),
    comments: (t.comments || []).sort((x, y) => new Date(y.createdAt) - new Date(x.createdAt)),
    quiz: (t.quiz || []).map(q => ({ question: q.question, options: q.options })), // no answerIndex
  });
});

// Watch any video from the library by trainingId
router.get('/watch/:trainingId', async (req, res) => {
  const t = await Training.findById(req.params.trainingId).populate('createdBy', 'name role department');
  if (!t) return res.status(404).json({ message: 'Training not found' });

  t.views = (t.views || 0) + 1;
  await Training.updateOne({ _id: t._id }, { $inc: { views: 1 } });
  const likes = t.likes || [];

  const a = await Assignment.findOne({ user: req.user.id, training: t._id });
  res.json({
    assignmentId: a?._id || null,
    trainingId: t._id,
    status: a?.status || null,
    source: a?.source || null,
    quizScore: a?.quizScore,
    pointsEarned: a?.pointsEarned || 0,
    title: t.title,
    topic: t.topic,
    description: t.description,
    points: t.points,
    provider: t.provider,
    embedUrl: t.embedUrl,
    originalUrl: t.originalUrl || t.embedUrl,
    thumbnailUrl: t.thumbnailUrl,
    scheduledAt: t.scheduledAt,
    windowEnd: t.windowEnd,
    passMark: t.passMark,
    createdBy: t.createdBy,
    submittedByRole: t.submittedByRole,
    views: t.views,
    likesCount: likes.length,
    likedByMe: likes.some(id => String(id) === String(req.user.id)),
    comments: (t.comments || []).sort((x, y) => new Date(y.createdAt) - new Date(x.createdAt)),
    quiz: (t.quiz || []).map(q => ({ question: q.question, options: q.options })),
  });
});

// Toggle Helpful / Like on a video
router.post('/:trainingId/like', async (req, res) => {
  const t = await Training.findById(req.params.trainingId).select('likes');
  if (!t) return res.status(404).json({ message: 'Training not found' });

  const uid = String(req.user.id);
  const exists = (t.likes || []).some(id => String(id) === uid);
  if (exists) {
    t.likes = t.likes.filter(id => String(id) !== uid);
  } else {
    t.likes.push(req.user.id);
  }
  await t.save();
  res.json({ liked: !exists, likesCount: t.likes.length });
});

// Add a comment or question under a video
router.post('/:trainingId/comments', async (req, res) => {
  const text = String(req.body.text || '').trim();
  if (!text) return res.status(400).json({ message: 'Comment cannot be empty' });

  const [t, actor] = await Promise.all([
    Training.findById(req.params.trainingId).select('comments'),
    User.findById(req.user.id).select('name role').lean(),
  ]);
  if (!t) return res.status(404).json({ message: 'Training not found' });

  t.comments.push({
    user: req.user.id,
    userName: actor?.name || 'User',
    userRole: actor?.role || req.user.role,
    text,
  });
  await t.save();
  const created = t.comments[t.comments.length - 1];
  res.status(201).json(created);
});

// Delete a comment (author or admin)
router.delete('/:trainingId/comments/:commentId', async (req, res) => {
  const t = await Training.findById(req.params.trainingId).select('comments');
  if (!t) return res.status(404).json({ message: 'Training not found' });

  const c = t.comments.id(req.params.commentId);
  if (!c) return res.status(404).json({ message: 'Comment not found' });
  if (String(c.user) !== String(req.user.id) && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Not allowed to delete this comment' });
  }
  c.deleteOne();
  await t.save();
  res.json({ ok: true });
});

// Complete a video-only training (when there is no quiz)
router.post('/:assignmentId/complete', async (req, res) => {
  const a = await Assignment.findById(req.params.assignmentId).populate('training');
  if (!a || String(a.user) !== req.user.id) return res.status(404).json({ message: 'Not found' });
  if (a.status === 'completed') return res.json({ status: 'completed', pointsEarned: a.pointsEarned });
  if (a.training.quiz && a.training.quiz.length > 0) {
    return res.status(400).json({ message: 'Please complete the quiz to finish this training' });
  }

  a.status = 'completed';
  a.completedAt = new Date();
  a.pointsEarned = a.training.points;
  await a.save();
  const actor = await User.findById(req.user.id).select('name email role').lean();
  await logAudit({
    req,
    user: actor,
    action: 'TRAINING_COMPLETED',
    category: 'compliance',
    targetType: 'Training',
    targetLabel: a.training.title,
    details: `Marked completed (+${a.pointsEarned} pts)`,
  });
  res.json({ status: 'completed', pointsEarned: a.pointsEarned });
});

// Submit quiz: scored on the server, points awarded only on pass
router.post('/:assignmentId/quiz', async (req, res) => {
  const a = await Assignment.findById(req.params.assignmentId).populate('training');
  if (!a || String(a.user) !== req.user.id) return res.status(404).json({ message: 'Not found' });
  if (a.status === 'completed') return res.json({ passed: true, score: a.quizScore, pointsEarned: a.pointsEarned });

  const answers = Array.isArray(req.body.answers) ? req.body.answers : [];
  const quiz = a.training.quiz;
  if (!quiz.length) return res.status(400).json({ message: 'This training has no quiz' });

  const correct = quiz.reduce((n, q, i) => n + (answers[i] === q.answerIndex ? 1 : 0), 0);
  const score = Math.round((correct / quiz.length) * 100);
  const passed = score >= a.training.passMark;

  a.attempts += 1;
  a.quizScore = score;
  if (passed) {
    a.status = 'completed';
    a.completedAt = new Date();
    a.pointsEarned = a.training.points;
  }
  await a.save();
  const actor = await User.findById(req.user.id).select('name email role').lean();
  await logAudit({
    req,
    user: actor,
    action: passed ? 'QUIZ_PASSED' : 'QUIZ_FAILED',
    category: 'compliance',
    targetType: 'Training',
    targetLabel: a.training.title,
    details: `Quiz score ${score}%${passed ? ` (+${a.pointsEarned} pts)` : ' (below pass mark)'}`,
  });
  res.json({ passed, score, pointsEarned: a.pointsEarned });
});

export default router;
