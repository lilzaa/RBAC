const mongoose = require('mongoose');

const { Schema } = mongoose;

const resourceSchema = new Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 120,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: '',
    },
    status: {
      type: String,
      enum: ['draft', 'published', 'archived'],
      default: 'draft',
      index: true,
    },
    category: { type: String, trim: true, maxlength: 60, default: 'general' },
    tags: [{ type: String, trim: true, maxlength: 30 }],
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

// Compound index for common owner + status queries.
resourceSchema.index({ owner: 1, status: 1 });
// Text index for full-text search on title and description.
resourceSchema.index({ title: 'text', description: 'text' });

module.exports = mongoose.model('Resource', resourceSchema);
