const express = require('express');

const router = express.Router();

const PRIVACY_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Privacy Policy - Student Study Planner</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      max-width: 780px;
      margin: 40px auto;
      padding: 0 20px 48px;
      line-height: 1.65;
      color: #191530;
      background: #f7f7fc;
    }
    .card {
      background: #ffffff;
      border: 1px solid #eae7f5;
      border-radius: 16px;
      padding: 28px;
    }
    h1 { color: #5e42e8; margin-top: 0; }
    h2 { color: #191530; margin-top: 24px; font-size: 18px; }
    .meta { color: #6e6a85; font-size: 14px; margin-bottom: 20px; }
    a { color: #5e42e8; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Privacy Policy</h1>
    <p class="meta">
      <strong>Application:</strong> Student Study Planner (StudyFlow)<br />
      <strong>Package Name:</strong> com.priyadharshini9515.studyflow<br />
      <strong>Effective Date:</strong> December 8, 2026
    </p>

    <p>
      Student Study Planner ("we", "our", or "the app") is a mobile academic planning application
      designed to help students organize subjects, study schedules, assignments, examinations,
      notes, and focus timer sessions. We respect your privacy and are committed to protecting
      your personal data.
    </p>

    <h2>1. Information We Collect</h2>
    <ul>
      <li><strong>Account Information:</strong> When you register, we collect your name, email address, password (stored securely as a bcrypt hash), and optional academic details such as course, semester, and daily study goal.</li>
      <li><strong>Academic Planning Data:</strong> We store the subjects, syllabus topics, study schedules, study goals, assignments, exam dates, notes, and focus timer logs that you choose to create in the app.</li>
      <li><strong>Local Device Preferences:</strong> Theme mode, reminder toggle, and authentication token are stored locally on your device using AsyncStorage.</li>
    </ul>

    <h2>2. How We Use Information</h2>
    <p>
      Your information is used solely to provide core app functionality: authenticating your
      account, syncing your study schedules, computing dashboard progress, and displaying your
      deadlines and study activity charts.
    </p>

    <h2>3. No Third-Party Sharing, Ads, or AI</h2>
    <p>
      Student Study Planner operates independently without third-party advertising SDKs,
      behavioral tracking, or external artificial intelligence APIs. We do not sell, rent, or
      trade your personal information to third parties.
    </p>

    <h2>4. Data Security &amp; Retention</h2>
    <p>
      Communication between the app and backend API uses HTTPS encryption, and passwords are
      hashed prior to storage in MongoDB. Your data is retained while your account remains active.
    </p>

    <h2>5. Data Deletion &amp; User Rights</h2>
    <p>
      You may edit or delete your subjects, schedules, goals, assignments, exams, and notes
      directly within the app at any time. To request deletion of your account and all
      associated records, please submit a request via our support page:
      <a href="https://github.com/Priyadharshini9515/study_planner/issues">GitHub Support</a>.
    </p>

    <h2>6. Children's Privacy</h2>
    <p>
      The app is intended for students organizing their academic coursework. We do not knowingly
      collect unnecessary personal information beyond what is required to create a study account.
    </p>

    <h2>7. Changes to This Policy</h2>
    <p>
      We may update this Privacy Policy from time to time. Updates will be posted on this page
      with a revised effective date.
    </p>
  </div>
</body>
</html>`;

router.get('/privacy-policy', (req, res) => {
  res.type('html').send(PRIVACY_HTML);
});

module.exports = router;
