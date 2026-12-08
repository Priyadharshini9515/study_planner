# Student Study Planner

A cross-platform mobile application built with **React Native (Expo)**, **Node.js / Express.js**, and **MongoDB** to help students organize daily study schedules, manage subjects, track assignments, schedule examinations, organize subject-wise notes, track syllabus completion, and stay consistent with an integrated Focus Timer.

Operates completely independently with zero external third-party APIs or AI services.

## Project Structure

- `backend/` — Node.js + Express.js + Mongoose REST API & automated tests
- `mobile/` — React Native (Expo) mobile application (Android, iOS, Web)

## Features

- **Student Authentication**: Registration, login, JWT session persistence, and editable student profile & daily focus goal.
- **Personalized Dashboard**: Displays overall study progress, pending vs. completed tasks, deadline reminders, today's study schedule, upcoming examinations, and syllabus progress.
- **Study Planner**:
  - **Study Schedules**: Create, update, delete, and mark daily/time-blocked study sessions complete.
  - **Assignments**: Track deadlines, priority (`low` / `medium` / `high`), reminder windows, and completion status.
  - **Examinations**: Schedule upcoming exams with date/time, duration, room/location, and syllabus scope.
  - **Study Goals**: Set daily/weekly/monthly target study hours and log progress.
- **Subjects, Syllabus Tracker & Notes**:
  - Manage subjects with color tags, course codes, and instructors.
  - Track unit/topic-level syllabus completion per subject.
  - Create, search, tag, edit, and delete subject-wise notes.
- **Focus Timer**: Built-in Pomodoro & deep-work countdown timer that logs completed study sessions directly to MongoDB.

## Getting Started

### 1. Start MongoDB
Ensure MongoDB is running locally on `mongodb://127.0.0.1:27017`:
```powershell
mongod --dbpath C:\data\db
```

### 2. Backend Setup
```powershell
cd backend
npm install
npm test
npm start
```
The API listens on `http://localhost:5000` by default (configurable via `backend/.env`).

### 3. React Native (Expo) Frontend Setup
```powershell
cd mobile
npm install
npm start
```
Press `a` for Android Emulator, `i` for iOS Simulator, `w` for Web, or scan the QR code with Expo Go. If running on a physical device over Wi-Fi, tap **API Server** on the login screen to set your computer's local IP (e.g. `http://192.168.1.10:5000/api`).
