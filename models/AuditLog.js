const mongoose = require('mongoose');

const { Schema } = mongoose;

/**
 * Immutable audit log. There are intentionally no update/delete endpoints.
 * The pre hooks below block any mutation after creation.
 */
const auditLogSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    action: { type: String, required: true, index: true },
    module: { type: String, required: true, index: true },
    resourceId: { type: Schema.Types.ObjectId, default: null },
    before: { type: Schema.Types.Mixed, default: null },
    after: { type: Schema.Types.Mixed, default: null },
    ipAddress: { type: String, default: null },
    userAgent: { type: String, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ action: 1, module: 1 });

['findOneAndUpdate', 'updateOne', 'updateMany', 'replaceOne', 'deleteOne', 'deleteMany'].forEach(
  (op) => {
    auditLogSchema.pre(op, function block(next) {
      next(new Error(`AuditLog is immutable: ${op} not allowed`));
    });
  },
);

module.exports = mongoose.model('AuditLog', auditLogSchema);
