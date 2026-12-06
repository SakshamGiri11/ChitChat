import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { seedDatabase } from '../src/seed/seed.js';

process.env.NODE_ENV = 'test';
const TEST_DB_URI = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/pulse_social_test';

let app;

before(async () => {
  await connectDB(TEST_DB_URI);
  await seedDatabase({ silent: true });
  app = createApp();
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

describe('Pulse Social API Integration Tests', () => {
  it('GET /api/health returns connected status', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
    assert.equal(res.body.db, 'connected');
  });

  it('handles full auth lifecycle, duplicate conflicts, refresh, and logout', async () => {
    const agent = request.agent(app);

    // Unauthenticated /me returns 401
    const unauth = await agent.get('/api/auth/me');
    assert.equal(unauth.status, 401);

    // Register new user
    const reg = await agent.post('/api/auth/register').send({
      name: 'Jordan Lee',
      handle: 'jordanlee',
      email: 'jordan@pulse.dev',
      password: 'Password123!',
    });
    assert.equal(reg.status, 201);
    assert.equal(reg.body.user.handle, 'jordanlee');

    // Duplicate handle -> 409
    const dupHandle = await request(app).post('/api/auth/register').send({
      name: 'Other Jordan',
      handle: 'jordanlee',
      email: 'jordan2@pulse.dev',
      password: 'Password123!',
    });
    assert.equal(dupHandle.status, 409);

    // Duplicate email -> 409
    const dupEmail = await request(app).post('/api/auth/register').send({
      name: 'Other Jordan',
      handle: 'jordanlee2',
      email: 'jordan@pulse.dev',
      password: 'Password123!',
    });
    assert.equal(dupEmail.status, 409);

    // Authenticated /me
    const me = await agent.get('/api/auth/me');
    assert.equal(me.status, 200);
    assert.equal(me.body.user.email, 'jordan@pulse.dev');

    // Refresh
    const refreshed = await agent.post('/api/auth/refresh');
    assert.equal(refreshed.status, 200);
    assert.equal(refreshed.body.user.handle, 'jordanlee');

    // Logout revokes session
    const logout = await agent.post('/api/auth/logout');
    assert.equal(logout.status, 200);

    const afterLogout = await agent.get('/api/auth/me');
    assert.equal(afterLogout.status, 401);
  });

  it('supports posts CRUD, engagement toggles, authorization, and comments', async () => {
    const alexAgent = request.agent(app);
    const mayaAgent = request.agent(app);

    await alexAgent
      .post('/api/auth/login')
      .send({ identifier: 'alex@pulse.dev', password: 'Password123!' })
      .expect(200);

    await mayaAgent
      .post('/api/auth/login')
      .send({ identifier: '@mayalin', password: 'Password123!' })
      .expect(200);

    // Empty post fails 400
    await alexAgent.post('/api/posts').send({ content: '   ' }).expect(400);

    // Create post with tag & mention
    const created = await alexAgent
      .post('/api/posts')
      .send({ content: 'Testing real-time threads with @mayalin #testing #mern' })
      .expect(201);

    const postId = created.body.post._id;
    assert.deepEqual(created.body.post.tags, ['testing', 'mern']);
    assert.deepEqual(created.body.post.mentions, ['mayalin']);

    // Maya likes, reposts, bookmarks
    const likeRes = await mayaAgent.post(`/api/posts/${postId}/like`).expect(200);
    assert.equal(likeRes.body.isLiked, true);
    assert.equal(likeRes.body.likesCount, 1);

    const repostRes = await mayaAgent.post(`/api/posts/${postId}/repost`).expect(200);
    assert.equal(repostRes.body.isReposted, true);
    assert.equal(repostRes.body.repostsCount, 1);

    const bmRes = await mayaAgent.post(`/api/posts/${postId}/bookmark`).expect(200);
    assert.equal(bmRes.body.isBookmarked, true);

    // Maya comments & Alex replies
    const cRes = await mayaAgent
      .post(`/api/posts/${postId}/comments`)
      .send({ content: 'Looks super crisp!' })
      .expect(201);
    const commentId = cRes.body.comment._id;

    const rRes = await alexAgent
      .post(`/api/posts/${postId}/comments`)
      .send({ content: 'Thanks Maya!', parentCommentId: commentId })
      .expect(201);
    assert.equal(rRes.body.comment.parentComment, commentId);

    // Maya cannot delete Alex's post (403)
    await mayaAgent.delete(`/api/posts/${postId}`).expect(403);

    // Alex cannot delete Maya's comment (403)
    await alexAgent.delete(`/api/comments/${commentId}`).expect(403);

    // Maya deletes her comment -> cascades reply and decrements commentsCount to 0
    await mayaAgent.delete(`/api/comments/${commentId}`).expect(200);
    const postAfterCommentDelete = await alexAgent.get(`/api/posts/${postId}`).expect(200);
    assert.equal(postAfterCommentDelete.body.post.commentsCount, 0);

    // Alex deletes own post
    await alexAgent.delete(`/api/posts/${postId}`).expect(200);
    await alexAgent.get(`/api/posts/${postId}`).expect(404);
  });

  it('handles user profiles, follow graph, search, and notifications', async () => {
    const alexAgent = request.agent(app);
    await alexAgent
      .post('/api/auth/login')
      .send({ identifier: 'alex@pulse.dev', password: 'Password123!' })
      .expect(200);

    // Self-follow rejected -> 400
    await alexAgent.post('/api/users/alexrivera/follow').expect(400);

    // Follow devonbrooks (Alex doesn't follow Devon initially)
    const f1 = await alexAgent.post('/api/users/devonbrooks/follow').expect(200);
    assert.equal(f1.body.isFollowing, true);

    // Unfollow devonbrooks
    const f2 = await alexAgent.post('/api/users/devonbrooks/follow').expect(200);
    assert.equal(f2.body.isFollowing, false);

    // Search users & posts
    const searchRes = await alexAgent.get('/api/search?q=maya').expect(200);
    assert.ok(searchRes.body.users.some((u) => u.handle === 'mayalin'));

    // Trending tags
    const trending = await alexAgent.get('/api/search/trending').expect(200);
    assert.ok(trending.body.tags.length > 0);

    // Notifications read & mark all read
    const notifRes = await alexAgent.get('/api/notifications').expect(200);
    assert.ok(notifRes.body.items.length > 0);
    assert.ok(notifRes.body.unreadCount > 0);

    await alexAgent.patch('/api/notifications/read-all').expect(200);
    const notifAfter = await alexAgent.get('/api/notifications').expect(200);
    assert.equal(notifAfter.body.unreadCount, 0);
  });
});
