const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const request = require('supertest');
const { createApp } = require('../src/server');
const { connectDB } = require('../src/config/db');

const TEST_DB_URI = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/student_study_planner_test';

describe('Student Study Planner API', () => {
  let app;
  let token;
  let subjectId;
  let scheduleId;
  let assignmentId;
  let examId;
  let goalId;
  let noteId;

  before(async () => {
    process.env.NODE_ENV = 'test';
    await connectDB(TEST_DB_URI);
    await mongoose.connection.db.dropDatabase();
    app = createApp();
  });

  after(async () => {
    await mongoose.connection.db.dropDatabase();
    await mongoose.disconnect();
  });

  it('registers a student account and returns JWT token', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Aarav Sharma',
      email: 'aarav@example.edu',
      password: 'Password123',
      course: 'B.Tech Computer Science',
      semester: 'Semester 5',
      dailyGoalMinutes: 150,
    });

    assert.equal(res.status, 201);
    assert.ok(res.body.token);
    assert.equal(res.body.user.email, 'aarav@example.edu');
    assert.equal(res.body.user.dailyGoalMinutes, 150);
    token = res.body.token;
  });

  it('logs in an existing student and blocks invalid credentials', async () => {
    const badRes = await request(app).post('/api/auth/login').send({
      email: 'aarav@example.edu',
      password: 'wrong',
    });
    assert.equal(badRes.status, 401);

    const goodRes = await request(app).post('/api/auth/login').send({
      email: 'aarav@example.edu',
      password: 'Password123',
    });
    assert.equal(goodRes.status, 200);
    assert.ok(goodRes.body.token);
  });

  it('creates a subject and manages syllabus topics', async () => {
    const createRes = await request(app)
      .post('/api/subjects')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Database Management Systems',
        code: 'CS301',
        instructor: 'Dr. Nair',
        color: '#2563EB',
        syllabusTopics: [{ title: 'ER Modeling' }, { title: 'Normalization' }],
      });

    assert.equal(createRes.status, 201);
    assert.equal(createRes.body.syllabusTopics.length, 2);
    subjectId = createRes.body._id;

    const firstTopicId = createRes.body.syllabusTopics[0]._id;
    const toggleRes = await request(app)
      .patch(`/api/subjects/${subjectId}/topics/${firstTopicId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ completed: true });

    assert.equal(toggleRes.status, 200);
    assert.equal(toggleRes.body.syllabusTopics[0].completed, true);

    const addTopicRes = await request(app)
      .post(`/api/subjects/${subjectId}/topics`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Transactions & Concurrency' });

    assert.equal(addTopicRes.status, 201);
    assert.equal(addTopicRes.body.syllabusTopics.length, 3);
  });

  it('creates, updates, and deletes study schedules with time validation', async () => {
    const invalidTimeRes = await request(app)
      .post('/api/schedules')
      .set('Authorization', `Bearer ${token}`)
      .send({
        subject: subjectId,
        title: 'Invalid Schedule',
        date: '2026-12-07',
        startTime: '14:00',
        endTime: '13:00',
      });
    assert.equal(invalidTimeRes.status, 400);

    const createRes = await request(app)
      .post('/api/schedules')
      .set('Authorization', `Bearer ${token}`)
      .send({
        subject: subjectId,
        title: 'Revise Normalization Forms',
        date: new Date().toISOString().slice(0, 10),
        startTime: '16:00',
        endTime: '17:30',
        notes: 'Focus on BCNF examples',
      });

    assert.equal(createRes.status, 201);
    scheduleId = createRes.body._id;

    const updateRes = await request(app)
      .put(`/api/schedules/${scheduleId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'completed' });

    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.status, 'completed');
  });

  it('manages study goals, assignments, exams, notes, and focus sessions', async () => {
    const goalRes = await request(app)
      .post('/api/goals')
      .set('Authorization', `Bearer ${token}`)
      .send({
        subject: subjectId,
        title: 'Complete DBMS Unit 1 & 2',
        targetHours: 10,
        completedHours: 5,
        period: 'weekly',
      });
    assert.equal(goalRes.status, 201);
    goalId = goalRes.body._id;

    const soonDate = new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString();
    const assignmentRes = await request(app)
      .post('/api/assignments')
      .set('Authorization', `Bearer ${token}`)
      .send({
        subject: subjectId,
        title: 'SQL Lab Sheet 4',
        dueDate: soonDate,
        priority: 'high',
        reminderHoursBefore: 24,
      });
    assert.equal(assignmentRes.status, 201);
    assignmentId = assignmentRes.body._id;

    const examDate = new Date(Date.now() + 30 * 60 * 60 * 1000).toISOString();
    const examRes = await request(app)
      .post('/api/exams')
      .set('Authorization', `Bearer ${token}`)
      .send({
        subject: subjectId,
        title: 'DBMS Mid-Term Exam',
        examDate,
        durationMinutes: 90,
        location: 'Block A - Room 204',
        reminderHoursBefore: 48,
      });
    assert.equal(examRes.status, 201);
    examId = examRes.body._id;

    const noteRes = await request(app)
      .post('/api/notes')
      .set('Authorization', `Bearer ${token}`)
      .send({
        subject: subjectId,
        title: 'BCNF Checklist',
        content: 'Every determinant must be a candidate key.',
        tags: 'dbms, normalization',
      });
    assert.equal(noteRes.status, 201);
    assert.deepEqual(noteRes.body.tags, ['dbms', 'normalization']);
    noteId = noteRes.body._id;

    const focusRes = await request(app)
      .post('/api/focus')
      .set('Authorization', `Bearer ${token}`)
      .send({
        subject: subjectId,
        durationMinutes: 25,
        mode: 'focus',
      });
    assert.equal(focusRes.status, 201);
    assert.equal(focusRes.body.durationMinutes, 25);
  });

  it('aggregates personalized dashboard metrics and reminders', async () => {
    const dashRes = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${token}`);

    assert.equal(dashRes.status, 200);
    assert.equal(dashRes.body.tasks.completedCount, 1);
    assert.equal(dashRes.body.tasks.pendingCount, 1);
    assert.equal(dashRes.body.upcomingExams.length, 1);
    assert.equal(dashRes.body.reminders.length, 2);
    assert.equal(dashRes.body.syllabus.totalTopics, 3);
    assert.equal(dashRes.body.syllabus.completedTopics, 1);
    assert.equal(dashRes.body.focus.todayMinutes, 25);
    assert.ok(dashRes.body.overallProgressPercent > 0);
    assert.equal(dashRes.body.weeklyActivity.length, 7);
    assert.deepEqual(
      dashRes.body.weeklyActivity.map((d) => d.day),
      ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    );
    const todayBar = dashRes.body.weeklyActivity.find((d) => d.isToday);
    assert.ok(todayBar);
    assert.equal(todayBar.focusMinutes, 25);
    assert.equal(todayBar.scheduleMinutes, 90);
    assert.equal(todayBar.totalMinutes, 115);
  });

  it('deletes created records cleanly', async () => {
    const delNote = await request(app)
      .delete(`/api/notes/${noteId}`)
      .set('Authorization', `Bearer ${token}`);
    assert.equal(delNote.status, 200);

    const delGoal = await request(app)
      .delete(`/api/goals/${goalId}`)
      .set('Authorization', `Bearer ${token}`);
    assert.equal(delGoal.status, 200);

    const delAssignment = await request(app)
      .delete(`/api/assignments/${assignmentId}`)
      .set('Authorization', `Bearer ${token}`);
    assert.equal(delAssignment.status, 200);

    const delExam = await request(app)
      .delete(`/api/exams/${examId}`)
      .set('Authorization', `Bearer ${token}`);
    assert.equal(delExam.status, 200);

    const delSchedule = await request(app)
      .delete(`/api/schedules/${scheduleId}`)
      .set('Authorization', `Bearer ${token}`);
    assert.equal(delSchedule.status, 200);

    const delSubject = await request(app)
      .delete(`/api/subjects/${subjectId}`)
      .set('Authorization', `Bearer ${token}`);
    assert.equal(delSubject.status, 200);
  });

  it('serves the public privacy policy HTML page', async () => {
    const res = await request(app).get('/privacy-policy');
    assert.equal(res.status, 200);
    assert.match(res.headers['content-type'], /text\/html/);
    assert.match(res.text, /Privacy Policy/);
    assert.match(res.text, /com\.priyadharshini9515\.studyflow/);
  });
});
