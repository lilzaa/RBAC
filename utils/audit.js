const AuditLog = require('../models/AuditLog');

/**
 * Fire-and-forget audit log writer. Never throws — a logging failure must
 * not break the request that triggered it.
 */
function logAudit({ userId, action, module, resourceId = null, before = null, after = null, ipAddress = null, userAgent = null }) {
  AuditLog.create({ userId, action, module, resourceId, before, after, ipAddress, userAgent }).catch(
    (err) => {
      // eslint-disable-next-line no-console
      console.error(`[audit] failed to write: ${err.message}`);
    },
  );
}

module.exports = { logAudit };
