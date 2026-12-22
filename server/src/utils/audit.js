import AuditLog from '../models/AuditLog.js';

export async function logAudit({
  req,
  user,
  action,
  category = 'system',
  targetType = '',
  targetLabel = '',
  details = '',
}) {
  try {
    const actorId = user?._id || user?.id || req?.user?.id || undefined;
    const actorName = user?.name || req?.user?.name || (actorId ? 'User' : 'System');
    const actorEmail = user?.email || req?.user?.email || '';
    const actorRole = user?.role || req?.user?.role || 'system';
    const ip = req?.headers?.['x-forwarded-for']?.split(',')[0]?.trim() || req?.ip || '';

    await AuditLog.create({
      actor: actorId,
      actorName,
      actorEmail,
      actorRole,
      action,
      category,
      targetType,
      targetLabel,
      details,
      ip,
    });
  } catch (err) {
    console.error('Audit log error:', err.message);
  }
}
