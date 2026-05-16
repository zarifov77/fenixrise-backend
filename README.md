# 🔥 FenixRise — EdTech Platform

> **Your Dream University Isn't a Dream. It's a Roadmap.**

A full-stack EdTech platform for SAT & IELTS preparation, AI-powered university admission roadmaps, and structured online courses.

---

## 📁 Project Structure

```
fenixrise/              ← React frontend (Vite + Tailwind)
fenixrise-backend/      ← Node.js REST API (Express + MongoDB)
```

---

## 🚀 Quick Start

### 1. Prerequisites
- Node.js 18+
- MongoDB (local or [MongoDB Atlas](https://www.mongodb.com/atlas) free tier)

### 2. Backend Setup

```bash
cd fenixrise-backend
npm install

# Copy and fill in the environment file
cp .env.example .env
```

Edit `.env`:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/fenixrise
JWT_SECRET=your_super_secret_32_char_string_here
JWT_EXPIRES_IN=7d
JWT_REFRESH_EXPIRES_IN=30d
CLIENT_URL=http://localhost:5173
```

```bash
# Seed the database with demo data, test questions, and courses
npm run seed

# Start the dev server
npm run dev
```

API is now running at **http://localhost:5000**

### 3. Frontend Setup

```bash
cd fenixrise
npm install

# Copy env file
cp .env.example .env
# .env already contains: VITE_API_URL=http://localhost:5000/api
```

```bash
npm run dev
```

App is now running at **http://localhost:5173**

---

## 🔑 Demo Accounts (after `npm run seed`)

| Role    | Email                        | Password       |
|---------|------------------------------|----------------|
| Admin   | admin@fenixrise.uz           | Admin@1234     |
| Student | student@fenixrise.uz         | Student@1234   |

---

## 📐 Architecture

### Backend (`fenixrise-backend/src/`)

| Path | Purpose |
|------|---------|
| `server.js` | Entry point |
| `app.js` | Express setup, CORS, rate limiting |
| `config/db.js` | MongoDB connection |
| `models/User.model.js` | User accounts, profiles, subscriptions, scores |
| `models/Test.model.js` | Tests with sections and question references |
| `models/Question.model.js` | Question bank (MCQ, True/False, Fill-blank, Essay) |
| `models/Attempt.model.js` | Student test sessions, per-question answers, scores |
| `models/Course.model.js` | Video courses with modules and lessons |
| `models/Roadmap.model.js` | Personalised week-by-week admission roadmaps |
| `controllers/` | Business logic for each feature |
| `routes/` | REST API route definitions |
| `middleware/auth.middleware.js` | JWT auth, role guard, premium guard |
| `scripts/seed.js` | Database seeder |

### Frontend (`fenixrise/src/`)

| Path | Purpose |
|------|---------|
| `lib/api.js` | Axios client with auto token refresh |
| `stores/useAuthStore.js` | Zustand global auth state |
| `stores/useTestStore.js` | Live test session (answers, timer, navigation) |
| `components/ProtectedRoute.jsx` | Route guard for authenticated pages |
| `components/dashboard/DashboardLayout.jsx` | Sidebar + mobile nav layout |
| `pages/auth/Login.jsx` | Login page |
| `pages/auth/Register.jsx` | Registration with exam selector |
| `pages/dashboard/Dashboard.jsx` | Main dashboard (stats, roadmap widget, history) |
| `pages/dashboard/Roadmap.jsx` | Week-by-week roadmap with milestone tracking |
| `pages/dashboard/DashboardPages.jsx` | Progress charts, Settings, Courses list |
| `pages/tests/TestsCollection.jsx` | Filterable test grid |
| `pages/tests/TestDetail.jsx` | Pre-test info, sections overview, past attempts |
| `pages/tests/TestSession.jsx` | Live exam UI (timer, flagging, autosave, submit) |
| `pages/tests/TestReview.jsx` | Full results with per-question breakdown |
| `pages/courses/CourseDetail.jsx` | Course page with curriculum and lesson viewer |

---

## 🗺️ API Reference

### Auth
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | — | Register new account |
| POST | `/api/auth/login` | — | Login, returns tokens |
| POST | `/api/auth/refresh` | — | Refresh access token |
| POST | `/api/auth/logout` | ✅ | Invalidate refresh token |
| GET  | `/api/auth/me` | ✅ | Get current user |
| PATCH | `/api/auth/change-password` | ✅ | Change password |

### Users
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/users/dashboard` | ✅ | Full dashboard data |
| GET | `/api/users/progress` | ✅ | Score history by exam type |
| GET | `/api/users/profile` | ✅ | User profile |
| PATCH | `/api/users/profile` | ✅ | Update profile |
| PATCH | `/api/users/scores` | ✅ | Update SAT/IELTS scores |

### Tests
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/tests` | Optional | List tests (with filters) |
| GET | `/api/tests/:slug` | Optional | Test detail (no answers) |
| GET | `/api/tests/:slug/answers` | ✅ | Full answers (after submission) |
| POST | `/api/tests` | Admin | Create test |
| PATCH | `/api/tests/:id` | Admin | Update test |
| DELETE | `/api/tests/:id` | Admin | Delete test |

### Questions
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/questions` | Admin/Mentor | List question bank |
| POST | `/api/questions` | Admin | Create question |
| POST | `/api/questions/bulk` | Admin | Bulk insert questions (JSON array) |
| PATCH | `/api/questions/:id` | Admin | Update question |
| DELETE | `/api/questions/:id` | Admin | Soft-delete question |

### Attempts
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/attempts/start` | ✅ | Start a test attempt |
| PATCH | `/api/attempts/:id/answer` | ✅ | Autosave an answer |
| POST | `/api/attempts/:id/submit` | ✅ | Submit and grade |
| GET | `/api/attempts/:id/review` | ✅ | Full review with answers |
| GET | `/api/attempts` | ✅ | User's attempt history |

### Courses
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/courses` | Optional | List courses |
| GET | `/api/courses/:slug` | Optional | Course detail |
| POST | `/api/courses/:id/enroll` | ✅ | Enroll in course |
| POST | `/api/courses` | Admin/Mentor | Create course |

### Roadmap
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/roadmap` | ✅ | Get user's roadmap |
| PATCH | `/api/roadmap` | ✅ | Update roadmap settings |
| POST | `/api/roadmap/milestones` | ✅ | Add milestone |
| PATCH | `/api/roadmap/milestones/:id` | ✅ | Update milestone (e.g. complete) |
| DELETE | `/api/roadmap/milestones/:id` | ✅ | Delete milestone |

---

## ➕ Adding Questions & Tests (Admin Guide)

### Option A — Bulk JSON via API

Send a `POST` to `/api/questions/bulk` with your admin token:

```json
{
  "questions": [
    {
      "examType": "SAT",
      "section": "Math",
      "type": "mcq",
      "difficulty": "medium",
      "points": 1,
      "questionText": "If 2x + 4 = 12, what is x?",
      "options": [
        { "id": "A", "text": "2" },
        { "id": "B", "text": "4" },
        { "id": "C", "text": "6" },
        { "id": "D", "text": "8" }
      ],
      "correctAnswer": "B",
      "explanation": "2x = 8, so x = 4.",
      "tags": ["algebra", "linear-equations"]
    }
  ]
}
```

### Option B — Expand the seed file

Open `fenixrise-backend/src/scripts/seed.js` and add your questions to the `SAT_MATH_QUESTIONS`, `SAT_READING_QUESTIONS`, or `IELTS_READING_QUESTIONS` arrays, following the exact same structure. Then re-run:

```bash
npm run seed
```

### Supported Question Types
| Type | Description | `correctAnswer` format |
|------|-------------|----------------------|
| `mcq` | Single choice | `"A"` |
| `true_false` | TRUE / FALSE / NOT GIVEN | `"TRUE"` |
| `fill_blank` | Text input | `"answer"` or `["ans1","ans2"]` |
| `multi_select` | Multiple correct | `["A","C"]` |
| `essay` | Long form | `null` (graded manually) |

---

## 🎨 Design System

- **Fonts**: Syne (headings) + Plus Jakarta Sans (body)
- **Primary**: `#FE7F2D` (Pumpkin)
- **Background**: `#212223` (Eerie Black)
- **Cards**: `#28292A` with `rgba(255,255,255,0.07)` border
- **Text**: `#F5F4F2` primary · `#9B9C9E` secondary · `#5E5F61` muted

### CSS utility classes (defined in `index.css`)
```
.card           — standard dark card with hover effect
.btn-primary    — orange filled button
.btn-ghost      — transparent bordered button
.pill           — small orange badge
.gradient-text  — animated orange gradient text
.num-shine      — shimmer number animation
.glow-orb       — blurred background decoration
.grad-border-wrap — animated gradient border wrapper
```

---

## 🔐 Subscription Plans

| Feature | Free | Rise | Phoenix |
|---------|------|------|---------|
| Free tests | ✅ | ✅ | ✅ |
| Premium tests | ❌ | ✅ | ✅ |
| All courses | ❌ | ✅ | ✅ |
| AI Roadmap | Basic | Full | Full |
| Mentor sessions | ❌ | 1/mo | Unlimited |
| Essay review | ❌ | 3 rounds | Unlimited |

---

## 🚢 Production Deployment

### Backend (Railway / Render / VPS)
1. Set `NODE_ENV=production` in environment
2. Use MongoDB Atlas connection string for `MONGODB_URI`
3. Set a strong `JWT_SECRET` (32+ random chars)
4. Set `CLIENT_URL` to your frontend domain

### Frontend (Vercel / Netlify)
1. Set `VITE_API_URL` to your backend URL: `https://api.fenixrise.uz/api`
2. `npm run build` → deploy `dist/` folder
3. Add redirect rule: `/* → /index.html` (for SPA routing)

---

Built with 🔥 in Tashkent, Uzbekistan.
