# SmartStudy AI — Student Master Planner

A complete, modern student productivity workspace built with **React 19 + Vite**, **Firebase** (optional) and plain CSS. It brings your timetable, assignments, AI study plan, Pomodoro focus timer, exam countdowns, daily reminders and study analytics into one calm dashboard.

> **Works instantly without Firebase.** If no Firebase environment variables are present, the app starts in a local demo workspace with realistic sample data and saves everything to `localStorage`.

---

## Table of contents

- [Features](#features)
- [Quick start](#quick-start)
- [Demo mode vs. Firebase mode](#demo-mode-vs-firebase-mode)
- [Firebase setup](#firebase-setup)
- [Firestore security rules](#firestore-security-rules)
- [How the AI planner works](#how-the-ai-planner-works)
- [Project structure](#project-structure)
- [Available scripts](#available-scripts)
- [Data & privacy](#data--privacy)
- [Troubleshooting](#troubleshooting)

---

## Features

| Area | What it does |
| --- | --- |
| **Dashboard** | Hero greeting, today's goal ring, next class, live stats, today's schedule, AI plan preview, next-exam countdown with readiness, reminders and a quick task list. |
| **Timetable** | Weekly grid (8 AM–9 PM) with subject colours, class types, rooms, a live "now" line, conflict detection when adding classes, and a mobile day-by-day view. |
| **Tasks & assignments** | Add/edit/delete tasks and assignments, priorities, subject, due dates, notes, search, filters, grouped list, completion tracking and one-click focus launch. |
| **AI study planner** | Generates a realistic 7-day study plan around your real classes using exam urgency, pending work, priorities and recent study time. Tick blocks off or start a focus session from any block. |
| **Focus timer** | Pomodoro timer with Focus / Short break / Long break modes, custom durations, subject tagging, automatic session logging, round dots and today's focus stats. |
| **Exams** | Countdown hero, upcoming exam cards, syllabus notes, readiness sliders, days-remaining urgency, past exams archive and a readiness summary. |
| **Daily reminders** | Build a daily routine (water, revision, gym…), per-day scheduling, enable/disable switches, today's timeline, browser notification permission and a weekly rhythm chart. |
| **Analytics** | Study minutes over time, subject breakdown donut, task completion, exam readiness, 28-day focus heatmap, trends and auto-generated insights. |
| **Settings** | Profile, avatar colour, subjects (add/edit/delete with colours), study preferences, theme, notification/sound toggles, account/sync status, load sample data and clear data. |
| **Design** | Professional sidebar layout, gradient hero panels, custom SVG charts (no chart library), light/dark themes, toast notifications, modals, keyboard-friendly controls and a fully responsive mobile layout. |

---

## Quick start

**Requirements:** Node.js 18+ (LTS recommended) and npm.

```bash
# 1. Install dependencies
npm install

# 2. Start the dev server
npm run dev
```

Open the URL printed in the terminal (usually `http://localhost:5173`).

With no Firebase configuration the app opens **straight into the demo workspace**, pre-filled with sample subjects, classes, tasks, exams, reminders, study sessions and an AI plan. Everything is editable and saves to your browser.

When Firebase *is* configured, the welcome screen appears while you are signed out; **Open the demo workspace** opens the same local demo without an account.

### Production build

```bash
npm run build      # outputs to dist/
npm run preview    # serve the production build locally
```

### Deploy to GitHub Pages

A ready-to-use workflow lives in [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml). Every push to `main` builds and publishes the app.

1. Create a GitHub repository (for example `student-master-planner`) and push this project to `main`:

   ```bash
   git init
   git add .
   git commit -m "Initial SmartStudy AI app"
   git branch -M main
   git remote add origin https://github.com/<your-user>/<your-repo>.git
   git push -u origin main
   ```

2. In the repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Wait for the *Deploy to GitHub Pages* workflow to finish under the **Actions** tab.
4. Your site is live at `https://<your-user>.github.io/<your-repo>/`.

The Vite `base` is set to `./`, so the same build also works on custom domains and other static hosts.

---

## Demo mode vs. Firebase mode

| | Demo mode (default) | Firebase mode |
| --- | --- | --- |
| Trigger | No Firebase env vars | All `VITE_FIREBASE_*` vars present |
| Sign-in | Auto-opens, no account needed | Email/password + Google |
| Storage | `localStorage` (`smartstudy-ai:demo:v2`) | Firestore document `planners/{uid}` |
| Sample data | Pre-loaded, fully editable | Sample-based starter planner on first sign-in |
| Use case | Trying the app, offline demos, development | Real personal use across devices |

Demo data can be reset any time from **Settings → Data → Load sample data** (or cleared with **Clear all data**).

---

## Firebase setup

1. Create a project at [console.firebase.google.com](https://console.firebase.google.com).
2. **Authentication → Sign-in method**: enable **Email/Password** and (optionally) **Google**.
3. **Firestore Database**: create a database (production mode is fine).
4. **Project settings → General → Your apps**: add a **Web app** and copy the config values.
5. Copy `.env.example` to `.env.local` in the project root and fill in the values:

```env
VITE_FIREBASE_API_KEY=AIza...
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=1234567890
VITE_FIREBASE_APP_ID=1:1234567890:web:abcdef123456
```

6. **Restart the dev server** (Vite reads env vars at startup). The app now starts on the sign-in screen, which also links to the demo workspace.

### Google sign-in

In **Authentication → Settings → Authorized domains**, add `localhost` (already present by default) and your production domain. Enable the Google provider under **Sign-in method**.

### Deploy Firestore rules

Publish the rules from [`firestore.rules`](./firestore.rules) so each student can only read/write their own planner:

```bash
firebase deploy --only firestore:rules
```

or paste the rules directly in **Firestore → Rules** in the console and click **Publish**.

---

## Firestore security rules

```rules
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {
    match /planners/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

The app stores one document per user at `planners/{uid}` containing the whole planner state (`profile`, `preferences`, `subjects`, `timetable`, `tasks`, `exams`, `sessions`, `reminders`, `plan`). Writes are debounced and show a sync status pill in the top bar.

---

## How the AI planner works

The planner is a deterministic, on-device engine (`src/utils/planner.js`). It does not call an external AI service, so it works offline and never sends your data anywhere.

1. **Score every subject** using:
   - **Exam urgency** — closer exams and lower readiness add more weight.
   - **Pending work** — overdue and high-priority tasks add weight.
   - **Recent study time** — subjects with under 45 minutes studied in the last 7 days get a boost.
2. **Build a weighted queue** so high-need subjects appear more often.
3. **Pack 7 days of blocks** using preferred slots (weekday evenings, weekend mornings/afternoons), skipping any slot that overlaps a real class.
4. **Assign block types** — Deep work, Active recall, Practice or Revision — and pull topics from exam syllabi and task titles.
5. **Summarise** the plan with human-readable insights (most urgent subject, total minutes, lowest readiness).

Regenerate the plan any time from **AI Planner → Generate plan**. Completions and focus sessions link back to plan items.

---

## Project structure

```text
Student Master Planning/
├─ index.html
├─ vite.config.js
├─ package.json
├─ .env.example
├─ firestore.rules
├─ README.md
└─ src/
   ├─ main.jsx                # React entry
   ├─ App.jsx                 # Providers, auth gate, page routing, theme
   ├─ firebase.js             # Firebase init + configuration detection
   ├─ index.css               # Imports the stylesheet modules
   ├─ data/
   │  └─ sampleData.js        # Default subjects, timetable, tasks, exams, reminders, sessions
   ├─ context/
   │  ├─ AppContext.jsx       # Auth, Firebase sync, data + mutation API
   │  ├─ FocusContext.jsx     # Pomodoro timer state (persists across pages)
   │  └─ ToastContext.jsx     # Toast notifications
   ├─ hooks/
   │  └─ useReminderAlerts.js # In-app reminder alerts + browser notifications
   ├─ components/
   │  ├─ layout/              # Sidebar, Topbar, Layout, navigation config
   │  ├─ ui/                  # Modal, ConfirmDialog, EmptyState, ProgressRing, Countdown
   │  └─ charts/              # AreaChart, DonutChart, BarList (custom SVG/CSS)
   ├─ pages/
   │  ├─ Login.jsx            # Demo entry / email + Google auth
   │  ├─ Dashboard.jsx
   │  ├─ Timetable.jsx
   │  ├─ Tasks.jsx
   │  ├─ StudyPlanner.jsx
   │  ├─ Focus.jsx
   │  ├─ Exams.jsx
   │  ├─ Reminders.jsx
   │  ├─ Analytics.jsx
   │  └─ Settings.jsx
   ├─ styles/
   │  ├─ base.css             # Tokens, reset, buttons, forms, shared primitives
   │  ├─ layout.css           # App shell, sidebar, topbar, page frame
   │  ├─ dashboard.css        # Hero, stat cards, schedule, exam spotlight
   │  ├─ pages.css            # Timetable, tasks, AI planner
   │  ├─ pages-app.css        # Focus, exams, reminders, analytics, settings
   │  ├─ login.css            # Login / demo onboarding
   │  └─ responsive.css       # Mobile timetable + breakpoints
   └─ utils/
      ├─ date.js              # Date/time helpers, week labels, formatting
      ├─ analytics.js         # Focus, task, exam and streak aggregates
      ├─ planner.js           # Local AI study-plan generator
      ├─ storage.js           # localStorage helpers + data normalisation
      └─ id.js                # Small unique id helper
```

---

## Available scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite with hot reload. |
| `npm run build` | Production build into `dist/`. |
| `npm run preview` | Preview the built app locally. |

---

## Data & privacy

- No analytics, trackers or external AI calls.
- Demo data lives only in your browser's `localStorage`.
- With Firebase configured, your planner is stored in your own Firestore document and protected by owner-only rules.
- Use **Settings → Data** to load sample data or erase everything.

---

## Troubleshooting

| Issue | Fix |
| --- | --- |
| Demo button still appears after adding env vars | Restart the dev server; Vite only reads `.env.local` at startup. |
| “Missing or insufficient permissions” | Publish `firestore.rules` and make sure you are signed in. |
| Google popup blocked | Allow popups for `localhost` or use email/password sign-in. |
| Reminders don't notify | Click **Enable notifications** on the Reminders page and allow the browser prompt. In-app toasts still work without permission. |
| Build warns about chunk size | Expected — Firebase is bundled. Use `npm run build` output as-is, or add manual chunks if you need to optimise. |

---

Built with care for calmer, more consistent studying. **SmartStudy AI · v1.0**
