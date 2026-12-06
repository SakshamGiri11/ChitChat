import mongoose from 'mongoose';

const mediaItemSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    alt: { type: String, default: '', trim: true, maxlength: 200 },
  },
  { _id: false }
);

const postSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    content: {
      type: String,
      default: '',
      trim: true,
      maxlength: 500,
    },
    media: {
      type: [mediaItemSchema],
      default: [],
      validate: {
        validator: (arr) => arr.length <= 4,
        message: 'Maximum 4 media items allowed per post',
      },
    },
    tags: {
      type: [String],
      default: [],
    },
    mentions: {
      type: [String],
      default: [],
    },
    likes: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: 'User',
      default: [],
    },
    reposts: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: 'User',
      default: [],
    },
    bookmarks: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: 'User',
      default: [],
    },
    likesCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    repostsCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    commentsCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    bookmarksCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

postSchema.index({ createdAt: -1, _id: -1 });
postSchema.index({ author: 1, createdAt: -1 });
postSchema.index({ tags: 1, createdAt: -1 });
postSchema.index({ likes: 1, createdAt: -1 });
postSchema.index({ reposts: 1, createdAt: -1 });
postSchema.index({ bookmarks: 1, createdAt: -1 });
postSchema.index({ content: 'text', tags: 'text' });

export const Post = mongoose.model('Post', postSchema);
