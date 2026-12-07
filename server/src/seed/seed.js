import bcrypt from "bcryptjs";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { connectDB } from "../config/db.js";
import { env } from "../config/env.js";
import { Comment } from "../models/Comment.js";
import { Follow } from "../models/Follow.js";
import { Notification } from "../models/Notification.js";
import { Post } from "../models/Post.js";
import { User } from "../models/User.js";
import { extractTagsAndMentions } from "../utils/textParser.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SEED_UPLOAD_DIR = path.resolve(__dirname, "../../uploads/seed");

export function ensureSeedAssets() {
  fs.mkdirSync(SEED_UPLOAD_DIR, { recursive: true });

  const avatars = [
    { file: "avatar-alex.svg", initials: "AR", c1: "#4f46e5", c2: "#06b6d4" },
    { file: "avatar-maya.svg", initials: "ML", c1: "#e11d48", c2: "#f59e0b" },
    { file: "avatar-marcus.svg", initials: "MV", c1: "#059669", c2: "#0d9488" },
    { file: "avatar-elena.svg", initials: "ER", c1: "#7c3aed", c2: "#ec4899" },
    { file: "avatar-devon.svg", initials: "DB", c1: "#ea580c", c2: "#eab308" },
    { file: "avatar-sora.svg", initials: "ST", c1: "#2563eb", c2: "#8b5cf6" },
  ];

  for (const a of avatars) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" width="160" height="160">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${a.c1}"/>
      <stop offset="100%" stop-color="${a.c2}"/>
    </linearGradient>
  </defs>
  <rect width="160" height="160" rx="80" fill="url(#g)"/>
  <circle cx="80" cy="80" r="74" fill="none" stroke="#ffffff" stroke-opacity="0.22" stroke-width="2"/>
  <text x="80" y="94" text-anchor="middle" fill="#ffffff" font-family="system-ui, -apple-system, sans-serif" font-size="52" font-weight="700" letter-spacing="-1">${a.initials}</text>
</svg>`;
    fs.writeFileSync(path.join(SEED_UPLOAD_DIR, a.file), svg, "utf8");
  }

  const banners = [
    { file: "banner-alex.svg", c1: "#1e1b4b", c2: "#312e81", c3: "#0284c7" },
    { file: "banner-maya.svg", c1: "#4c0519", c2: "#9f1239", c3: "#d97706" },
    { file: "banner-marcus.svg", c1: "#064e3b", c2: "#065f46", c3: "#0f766e" },
    { file: "banner-elena.svg", c1: "#3b0764", c2: "#6b21a8", c3: "#be185d" },
    { file: "banner-devon.svg", c1: "#431407", c2: "#9a3412", c3: "#ca8a04" },
    { file: "banner-sora.svg", c1: "#172554", c2: "#1e40af", c3: "#6d28d9" },
  ];

  for (const b of banners) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 360" width="1200" height="360">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${b.c1}"/>
      <stop offset="55%" stop-color="${b.c2}"/>
      <stop offset="100%" stop-color="${b.c3}"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="360" fill="url(#bg)"/>
  <circle cx="960" cy="80" r="210" fill="#ffffff" fill-opacity="0.06"/>
  <circle cx="240" cy="310" r="180" fill="#ffffff" fill-opacity="0.05"/>
</svg>`;
    fs.writeFileSync(path.join(SEED_UPLOAD_DIR, b.file), svg, "utf8");
  }
}

export async function seedDatabase({ silent = false } = {}) {
  ensureSeedAssets();

  await Promise.all([
    Notification.deleteMany({}),
    Comment.deleteMany({}),
    Follow.deleteMany({}),
    Post.deleteMany({}),
    User.deleteMany({}),
  ]);

  const passwordHash = await bcrypt.hash("Password123!", 10);
  const now = Date.now();
  const hoursAgo = (h) => new Date(now - h * 60 * 60 * 1000);
  const daysAgo = (d) => new Date(now - d * 24 * 60 * 60 * 1000);

  const usersData = [
    {
      name: "Alex Rivera",
      handle: "alexrivera",
      email: "alex@chitchat.dev",
      passwordHash,
      bio: "Staff Frontend Architect • Building design systems & fast web apps. Coffee, mechanical keyboards & synthwave.",
      avatarUrl: "/uploads/seed/avatar-alex.svg",
      bannerUrl: "/uploads/seed/banner-alex.svg",
      location: "San Francisco, CA",
      website: "https://alexrivera.dev",
      verified: true,
      createdAt: daysAgo(180),
    },
    {
      name: "Maya Lin",
      handle: "mayalin",
      email: "maya@chitchat.dev",
      passwordHash,
      bio: "Product Designer @ StudioK • Obsessed with typography, tactile micro-interactions, and accessible interfaces.",
      avatarUrl: "/uploads/seed/avatar-maya.svg",
      bannerUrl: "/uploads/seed/banner-maya.svg",
      location: "Seattle, WA",
      website: "https://mayalin.design",
      verified: true,
      createdAt: daysAgo(150),
    },
    {
      name: "Marcus Vance",
      handle: "marcusvance",
      email: "marcus@chitchat.dev",
      passwordHash,
      bio: "Distributed systems & Node.js performance nerd. Writing about databases, queues, and clean APIs.",
      avatarUrl: "/uploads/seed/avatar-marcus.svg",
      bannerUrl: "/uploads/seed/banner-marcus.svg",
      location: "Austin, TX",
      website: "https://vance.engineering",
      verified: false,
      createdAt: daysAgo(120),
    },
    {
      name: "Elena Rostova",
      handle: "elenarostova",
      email: "elena@chitchat.dev",
      passwordHash,
      bio: "Data visualization & creative coder. Turning messy datasets into stories people actually want to explore.",
      avatarUrl: "/uploads/seed/avatar-elena.svg",
      bannerUrl: "/uploads/seed/banner-elena.svg",
      location: "Berlin, DE",
      website: "https://elenaviz.io",
      verified: true,
      createdAt: daysAgo(95),
    },
    {
      name: "Devon Brooks",
      handle: "devonbrooks",
      email: "devon@chitchat.dev",
      passwordHash,
      bio: "Indie builder & weekend landscape photographer. Shipping small tools that solve real friction.",
      avatarUrl: "/uploads/seed/avatar-devon.svg",
      bannerUrl: "/uploads/seed/banner-devon.svg",
      location: "Denver, CO",
      website: "https://devonbrooks.co",
      verified: false,
      createdAt: daysAgo(70),
    },
    {
      name: "Sora Takahashi",
      handle: "soratakahashi",
      email: "sora@chitchat.dev",
      passwordHash,
      bio: "ML systems engineer & gravel cyclist. Exploring local inference, evals, and developer ergonomics.",
      avatarUrl: "/uploads/seed/avatar-sora.svg",
      bannerUrl: "/uploads/seed/banner-sora.svg",
      location: "Tokyo, JP",
      website: "https://sora.codes",
      verified: false,
      createdAt: daysAgo(45),
    },
  ];

  const users = await User.insertMany(usersData);
  const byHandle = Object.fromEntries(users.map((u) => [u.handle, u]));

  const followPairs = [
    ["alexrivera", "mayalin"],
    ["alexrivera", "marcusvance"],
    ["alexrivera", "elenarostova"],
    ["alexrivera", "soratakahashi"],
    ["mayalin", "alexrivera"],
    ["mayalin", "elenarostova"],
    ["mayalin", "devonbrooks"],
    ["marcusvance", "alexrivera"],
    ["marcusvance", "soratakahashi"],
    ["elenarostova", "alexrivera"],
    ["elenarostova", "mayalin"],
    ["devonbrooks", "alexrivera"],
    ["devonbrooks", "mayalin"],
    ["soratakahashi", "alexrivera"],
    ["soratakahashi", "marcusvance"],
  ];

  await Follow.insertMany(
    followPairs.map(([followerHandle, followingHandle], idx) => ({
      follower: byHandle[followerHandle]._id,
      following: byHandle[followingHandle]._id,
      createdAt: hoursAgo(72 - idx * 3),
    })),
  );

  const postSpecs = [
    {
      author: "mayalin",
      content:
        "Just wrapped our v3 token refresh with @alexrivera. Moving dialogs onto native <dialog> + CSS overscroll containment cut 180 lines of focus-trap glue and feels instant on mobile. #designsystems #webdev",
      media: [
        {
          url: "/uploads/seed/design-system.svg",
          alt: "Design Tokens v3 dashboard preview",
        },
      ],
      likes: ["alexrivera", "marcusvance", "elenarostova", "soratakahashi"],
      reposts: ["alexrivera", "elenarostova"],
      bookmarks: ["alexrivera", "devonbrooks"],
      createdAt: hoursAgo(2),
    },
    {
      author: "devonbrooks",
      content:
        "Caught first light on the ridge trail at 6:15 AM before opening the laptop. Nothing resets product brain fog faster than cold mountain air. #photography #indiedev",
      media: [
        {
          url: "/uploads/seed/golden-ridge.svg",
          alt: "Mountain ridge during morning golden hour",
        },
      ],
      likes: ["alexrivera", "mayalin", "soratakahashi"],
      reposts: ["mayalin"],
      bookmarks: ["mayalin"],
      createdAt: hoursAgo(5),
    },
    {
      author: "marcusvance",
      content:
        "Hot take: 90% of slow feeds aren’t a database hardware issue—they’re missing compound indexes and N+1 permission checks on every card. Measure your query plans before reaching for another cache layer. #mongodb #backend",
      media: [
        {
          url: "/uploads/seed/architecture-diagram.svg",
          alt: "Edge gateway to event stream to replica set architecture",
        },
      ],
      likes: ["alexrivera", "soratakahashi", "elenarostova"],
      reposts: ["alexrivera", "soratakahashi"],
      bookmarks: ["alexrivera", "soratakahashi"],
      createdAt: hoursAgo(9),
    },
    {
      author: "alexrivera",
      content:
        "Optimistic UI rule I swear by: update the cache immediately, keep the exact previous snapshot for rollback, and never swallow the error silently. Users forgive a rare retry; they hate buttons that feel dead. #typescript #react",
      media: [],
      likes: [
        "mayalin",
        "marcusvance",
        "elenarostova",
        "devonbrooks",
        "soratakahashi",
      ],
      reposts: ["mayalin", "marcusvance"],
      bookmarks: ["mayalin", "marcusvance"],
      createdAt: hoursAgo(14),
    },
    {
      author: "elenarostova",
      content:
        "Weekend workspace setup check: refactored our interactive scatter-plot renderer to batch canvas draws per animation frame. Smooth 120fps even with 40k points. #dataviz #webdev",
      media: [
        {
          url: "/uploads/seed/morning-desk.svg",
          alt: "Minimal desk with code editor and coffee mug",
        },
      ],
      likes: ["alexrivera", "mayalin", "devonbrooks"],
      reposts: [],
      bookmarks: ["alexrivera"],
      createdAt: hoursAgo(20),
    },
    {
      author: "soratakahashi",
      content:
        "Testing small quantized models locally vs cloud endpoints for structured JSON extraction. Latency under 180ms on a laptop changes what UI patterns feel viable. #ai #engineering",
      media: [],
      likes: ["marcusvance", "alexrivera"],
      reposts: ["marcusvance"],
      bookmarks: ["alexrivera", "marcusvance"],
      createdAt: hoursAgo(28),
    },
    {
      author: "mayalin",
      content:
        "Friendly accessibility reminder: never rely on color alone for form errors. Pair border shifts with clear inline copy and wait until blur or submit (:user-invalid) before shouting at the user! #accessibility #designsystems",
      media: [],
      likes: ["alexrivera", "elenarostova", "devonbrooks"],
      reposts: ["alexrivera"],
      bookmarks: ["alexrivera", "devonbrooks"],
      createdAt: hoursAgo(36),
    },
    {
      author: "alexrivera",
      content:
        "Shipped cursor-based feed pagination + keyboard-friendly search filtering on chitchat today. Shoutout to @marcusvance for reviewing the Mongoose index strategy! #webdev #mongodb",
      media: [],
      likes: ["marcusvance", "mayalin", "soratakahashi"],
      reposts: ["marcusvance"],
      bookmarks: [],
      createdAt: hoursAgo(44),
    },
    {
      author: "devonbrooks",
      content:
        "Lesson from launching three micro-products this year: the onboarding flow matters twice as much as feature #12 on your roadmap. One-click demo access alone doubled trial completions. #indiedev #product",
      media: [],
      likes: ["mayalin", "alexrivera", "elenarostova"],
      reposts: ["mayalin"],
      bookmarks: ["alexrivera"],
      createdAt: hoursAgo(56),
    },
    {
      author: "elenarostova",
      content:
        "Whenever a chart needs a 4-paragraph legend to explain what the colors mean, that’s usually a sign to simplify the encoding. Direct labels beat legends almost every time. #dataviz #designsystems",
      media: [],
      likes: ["mayalin", "alexrivera"],
      reposts: [],
      bookmarks: ["mayalin"],
      createdAt: hoursAgo(68),
    },
  ];

  const createdPosts = [];
  for (const spec of postSpecs) {
    const { tags, mentions } = extractTagsAndMentions(spec.content);
    const likeIds = spec.likes.map((h) => byHandle[h]._id);
    const repostIds = spec.reposts.map((h) => byHandle[h]._id);
    const bookmarkIds = spec.bookmarks.map((h) => byHandle[h]._id);

    const post = await Post.create({
      author: byHandle[spec.author]._id,
      content: spec.content,
      media: spec.media,
      tags,
      mentions,
      likes: likeIds,
      reposts: repostIds,
      bookmarks: bookmarkIds,
      likesCount: likeIds.length,
      repostsCount: repostIds.length,
      bookmarksCount: bookmarkIds.length,
      commentsCount: 0,
      createdAt: spec.createdAt,
      updatedAt: spec.createdAt,
    });
    createdPosts.push(post);
  }

  // Create realistic threaded comments
  const c1 = await Comment.create({
    post: createdPosts[0]._id,
    author: byHandle.alexrivera._id,
    content:
      'Native <dialog> with closedby="any" + overscroll containment was such a huge cleanup. Zero layout shift!',
    likes: [byHandle.mayalin._id, byHandle.elenarostova._id],
    likesCount: 2,
    repliesCount: 1,
    createdAt: hoursAgo(1.5),
  });

  await Comment.create({
    post: createdPosts[0]._id,
    author: byHandle.mayalin._id,
    parentComment: c1._id,
    content:
      "Agreed — especially on iOS Safari where body scroll-lock used to jump the sticky header.",
    likes: [byHandle.alexrivera._id],
    likesCount: 1,
    createdAt: hoursAgo(1.1),
  });

  await Comment.create({
    post: createdPosts[0]._id,
    author: byHandle.marcusvance._id,
    content:
      "Love the token contrast numbers in that preview too. Clean work both of you.",
    likes: [byHandle.mayalin._id],
    likesCount: 1,
    createdAt: hoursAgo(0.8),
  });

  await Comment.create({
    post: createdPosts[1]._id,
    author: byHandle.mayalin._id,
    content: "That morning palette is unreal. Worth the 6 AM alarm!",
    likes: [byHandle.devonbrooks._id],
    likesCount: 1,
    createdAt: hoursAgo(4.2),
  });

  await Comment.create({
    post: createdPosts[2]._id,
    author: byHandle.alexrivera._id,
    content:
      "Compound index on { createdAt: -1, _id: -1 } + lean projections saved us so much tail latency.",
    likes: [byHandle.marcusvance._id, byHandle.soratakahashi._id],
    likesCount: 2,
    createdAt: hoursAgo(7.5),
  });

  await Comment.create({
    post: createdPosts[3]._id,
    author: byHandle.soratakahashi._id,
    content:
      "TanStack Query onMutate + context rollback makes this pattern super clean to standardize across a codebase.",
    likes: [byHandle.alexrivera._id],
    likesCount: 1,
    createdAt: hoursAgo(11),
  });

  // Sync comment counts on posts
  const commentCounts = await Comment.aggregate([
    { $group: { _id: "$post", count: { $sum: 1 } } },
  ]);
  for (const row of commentCounts) {
    await Post.updateOne(
      { _id: row._id },
      { $set: { commentsCount: row.count } },
    );
  }

  // Sync user follower/following/post counts
  for (const u of users) {
    const [followersCount, followingCount, postsCount] = await Promise.all([
      Follow.countDocuments({ following: u._id }),
      Follow.countDocuments({ follower: u._id }),
      Post.countDocuments({ author: u._id }),
    ]);
    await User.updateOne(
      { _id: u._id },
      { $set: { followersCount, followingCount, postsCount } },
    );
  }

  // Seed realistic notifications for Alex & Maya (demo users)
  await Notification.insertMany([
    {
      recipient: byHandle.alexrivera._id,
      actor: byHandle.mayalin._id,
      type: "mention",
      post: createdPosts[0]._id,
      previewText: "Just wrapped our v3 token refresh with @alexrivera...",
      read: false,
      createdAt: hoursAgo(2),
    },
    {
      recipient: byHandle.alexrivera._id,
      actor: byHandle.mayalin._id,
      type: "reply",
      post: createdPosts[0]._id,
      comment: c1._id,
      previewText:
        "Agreed — especially on iOS Safari where body scroll-lock used to jump...",
      read: false,
      createdAt: hoursAgo(1.1),
    },
    {
      recipient: byHandle.alexrivera._id,
      actor: byHandle.soratakahashi._id,
      type: "comment",
      post: createdPosts[3]._id,
      previewText:
        "TanStack Query onMutate + context rollback makes this pattern...",
      read: false,
      createdAt: hoursAgo(11),
    },
    {
      recipient: byHandle.alexrivera._id,
      actor: byHandle.marcusvance._id,
      type: "repost",
      post: createdPosts[3]._id,
      previewText:
        "Optimistic UI rule I swear by: update the cache immediately...",
      read: true,
      createdAt: hoursAgo(12),
    },
    {
      recipient: byHandle.alexrivera._id,
      actor: byHandle.devonbrooks._id,
      type: "follow",
      previewText: "started following you",
      read: true,
      createdAt: hoursAgo(30),
    },
    {
      recipient: byHandle.mayalin._id,
      actor: byHandle.alexrivera._id,
      type: "comment",
      post: createdPosts[0]._id,
      comment: c1._id,
      previewText:
        'Native <dialog> with closedby="any" + overscroll containment...',
      read: false,
      createdAt: hoursAgo(1.5),
    },
    {
      recipient: byHandle.mayalin._id,
      actor: byHandle.marcusvance._id,
      type: "like",
      post: createdPosts[0]._id,
      previewText: "Just wrapped our v3 token refresh with @alexrivera...",
      read: false,
      createdAt: hoursAgo(0.8),
    },
  ]);

  if (!silent) {
    console.log(
      `Seeded ${users.length} users, ${createdPosts.length} posts, ${followPairs.length} follows, and demo notifications.`,
    );
    console.log(
      "Demo accounts: alex@chitchat.dev / maya@chitchat.dev (password: Password123!)",
    );
  }
}

const isMainModule =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainModule) {
  connectDB(env.mongodbUri)
    .then(() => seedDatabase())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("Seed failed:", err);
      process.exit(1);
    });
}
