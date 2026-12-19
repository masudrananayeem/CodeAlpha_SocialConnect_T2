# CodeAlpha_SocialMediaPlatform

**Circle** - a full-stack mini social media platform (Facebook / Instagram style) built for the
**CodeAlpha Full Stack Development Internship - Task 2**.

![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)

## Features
**Accounts**
- Register / login (username or email) with JWT + bcrypt, session-expiry handling
- Change password, delete account (removes all your data and uploaded files)

**Profiles**
- Avatar upload, display name, bio, joined date, post / follower / following counts
- Instagram-style profile with **Posts** list and photo **Grid** tabs
- Followers / Following lists, follow & unfollow everywhere

**Posts**
- Text (max 500 chars) + optional photo with live preview and character counter
- **Edit** and **delete** your own posts ("edited" label)
- **#hashtags**, **@mentions** and clickable links, trending hashtags, hashtag pages
- Double-click a photo to like it (heart animation)
- Single-post page with a shareable link, copy-link button

**Interaction**
- Likes, comments (post owner or author can delete), live counters
- **Notifications** for likes, comments and new followers with an unread badge
- Home feed (you + people you follow), Explore feed, infinite scroll
- Live search dropdown for people and `#hashtags`, "Who to follow" suggestions

**UI / UX**
- Facebook / Instagram inspired layout: 3-column desktop, 2-column tablet, mobile app-style bottom navigation
- Stories-style people row, photo lightbox, per-user gradient avatars and profile covers, glass navbar
- Light / dark / system theme (no flash on load), skeleton loaders, toasts, accessible modals
- Keyboard & screen-reader friendly (labels, focus states, reduced-motion support)

**Reliability & security**
- Input validation on every endpoint, parameterised SQL, XSS-safe rendering (everything is escaped first)
- Uploads: type filter **and** real file-signature check, size limit, random file names, orphan clean-up
- helmet (strict CSP), rate limiting, CORS config, graceful shutdown, `/api/health`
- Cursor-based pagination, DB transactions, foreign keys with cascade deletes, safe DB migration
- **12 automated API tests** (`npm test`) using Node's built-in test runner and an in-memory database

## Tech Stack
| Layer | Tech |
|-------|------|
| Frontend | HTML, CSS, vanilla JavaScript (ES modules, hash router, no build step) |
| Backend | Node.js 22.13+, Express 5 |
| Database | SQLite via Node's built-in `node:sqlite` (no native build, no Visual Studio needed) |
| Auth / security | JWT, bcryptjs, helmet, express-rate-limit, multer |

## Project Structure
```
CodeAlpha_SocialMediaPlatform/
├── LICENSE                      # MIT
├── README.md
├── client/                      # Frontend (served by Express)
│   ├── index.html
│   ├── css/style.css
│   └── js/
│       ├── main.js  router.js  navbar.js  sidebar.js
│       ├── api.js  state.js  utils.js  icons.js  theme.js  nav.js
│       ├── components/          # post, composer, lists (infinite scroll), user, widgets
│       └── pages/               # auth, feed, profile, post, search, notifications, settings
└── server/                      # Backend REST API
    ├── .env.example
    ├── package.json
    ├── tests/api.test.js        # automated API tests
    ├── data/                    # SQLite database (auto-created)
    ├── uploads/                 # uploaded images
    └── src/
        ├── server.js  app.js  seed.js
        ├── config/              # env.js, db.js (schema + migration)
        ├── controllers/         # auth, user, post, comment, notification
        ├── routes/
        ├── middleware/          # auth, upload, rateLimiters, errorHandler
        └── utils/
```

## Getting Started
Requires **Node.js 22.13 or newer** (uses the built-in SQLite module, so `npm install` never needs a C++ compiler).
```bash
cd server
npm install
cp .env.example .env      # set JWT_SECRET to a long random string
npm run seed              # optional demo data (login: nayeem / password123)
npm start                 # http://localhost:5000
```
Other scripts: `npm run dev` (auto-reload) and `npm test` (run the test-suite).

### Environment variables
| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `5000` | Server port |
| `JWT_SECRET` | dev value | **Required in production** |
| `JWT_EXPIRES_IN` | `7d` | Token lifetime |
| `DB_PATH` | `server/data/social.db` | SQLite file (`:memory:` for tests) |
| `CORS_ORIGIN` | `*` | Allowed origin(s), comma separated |
| `TRUST_PROXY` | `false` | Set `true` behind Nginx / Render / Railway |
| `MAX_UPLOAD_MB` | `3` | Max image size |

### Deploying
Any Node host works (Render, Railway, Fly.io, a VPS). Set `NODE_ENV=production`, `JWT_SECRET`, `TRUST_PROXY=true`
and point `DB_PATH` + the `server/uploads` folder to a **persistent disk**, because SQLite and uploads are files.

### Troubleshooting
- **`Cannot find module 'node:sqlite'`** - your Node.js is too old. Install the current LTS from nodejs.org and run `node -v` (must be 22.13+).
- **`npm install` fails with `EPERM` on Windows** - close VS Code terminals / antivirus scans touching the folder, delete `server/node_modules`, then run `npm install` again.
- **Port already in use** - change `PORT` in `server/.env`.

## REST API
`✔` = login required.

| Method | Endpoint | | Description |
|--------|----------|-|-------------|
| POST | `/api/auth/register` | | Create account |
| POST | `/api/auth/login` | | Login (username or email) |
| GET | `/api/auth/me` | ✔ | Current user |
| PUT | `/api/auth/password` | ✔ | Change password |
| DELETE | `/api/auth/account` | ✔ | Delete account |
| GET | `/api/users/search?q=` | | Search people |
| GET | `/api/users/suggestions` | | Who to follow |
| GET | `/api/users/:username` | | Profile + counts |
| PUT | `/api/users/me` | ✔ | Update name / bio / avatar (multipart) |
| POST | `/api/users/:username/follow` | ✔ | Toggle follow |
| GET | `/api/users/:username/followers` / `following` | | Lists |
| GET | `/api/posts/feed?before=` | ✔ | Home feed |
| GET | `/api/posts/explore?before=` | | All posts |
| GET | `/api/posts/tag/:tag` | | Posts for a hashtag |
| GET | `/api/posts/trending-tags` | | Top hashtags |
| GET | `/api/posts/user/:username` | | A user's posts |
| POST | `/api/posts` | ✔ | Create post (multipart: `content`, `image`) |
| GET | `/api/posts/:id` | | Single post |
| PUT | `/api/posts/:id` | ✔ | Edit own post |
| DELETE | `/api/posts/:id` | ✔ | Delete own post |
| POST | `/api/posts/:id/like` | ✔ | Toggle like |
| GET / POST | `/api/posts/:id/comments` | POST ✔ | List / add comments |
| DELETE | `/api/comments/:id` | ✔ | Delete comment |
| GET | `/api/notifications` | ✔ | Latest notifications |
| GET | `/api/notifications/unread-count` | ✔ | Unread badge count |
| POST | `/api/notifications/read` | ✔ | Mark all as read |
| GET | `/api/health` | | Health check |

## License
Released under the [MIT License](LICENSE) - Copyright (c) 2026 Masud Rana Nayeem.
