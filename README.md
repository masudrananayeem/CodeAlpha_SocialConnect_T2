# CodeAlpha SocialConnect

A responsive full-stack social media platform built for CodeAlpha Full Stack Development — Task 2.

## Core experience

- Secure registration and login with JWT + bcrypt
- Personal profiles with bio, avatar, cover image, website and location
- Create, edit and delete text posts
- Attach up to four image URLs to a post
- Public and followers-only post visibility
- Like/unlike posts and comment on posts
- Follow/unfollow members; follower and following counts
- Search and discover members, with quick follow actions
- Latest and Popular feed sorting (Popular sorts the posts currently loaded in the browser)
- Light/dark theme preference saved in the browser
- Responsive desktop, tablet and mobile layouts with a bottom mobile navigation bar
- Admin studio for platform overview, member moderation and post moderation
- MongoDB persistence, API rate limiting, Helmet and CORS allow-list

## Project layout

```text
CodeAlpha_SocialConnect/
├── backend/
│   └── src/
│       ├── config/       # MongoDB connection
│       ├── middleware/  # JWT and role protection
│       ├── models/      # User, Post, Comment schemas
│       ├── routes/      # Auth, users, posts, admin APIs
│       ├── utils/       # DTO serializers
│       ├── seed.js
│       └── server.js
├── frontend/
│   ├── social/          # Member-facing React application
│   └── admin/           # Admin studio React application
├── docs/                # API, testing, deployment and submission notes
├── package.json
└── README.md
```

## Requirements

- Node.js 20 or newer
- MongoDB Atlas or local MongoDB
- npm

## Setup

1. Install root tooling and app dependencies:

   ```bash
   npm install
   npm run install:all
   ```

2. Create environment files:

   ```bash
   cp backend/.env.example backend/.env
   cp frontend/social/.env.example frontend/social/.env
   cp frontend/admin/.env.example frontend/admin/.env
   ```

   On Windows PowerShell, use `Copy-Item` instead of `cp` if needed.

3. Set `MONGODB_URI`, a long random `JWT_SECRET`, `CLIENT_URL` and `ADMIN_EMAIL` in `backend/.env`. Never commit `.env` files.

4. Seed demo accounts and sample content (development database only):

   ```bash
   npm run seed
   ```

5. Start all three apps:

   ```bash
   npm run dev
   ```

   - Social app: http://localhost:5173
   - Admin studio: http://localhost:5174
   - API health: http://localhost:5000/api/health

6. Create a production build:

   ```bash
   npm run build
   ```

## Demo accounts

The seed script creates demo credentials documented in `docs/TESTING.md`. Change or remove these accounts before deploying publicly. The seed script is destructive to matching demo accounts and must only be used with a development database.

## Image attachments

Posts currently accept image URLs and validate a maximum of four URLs at the API layer. The Cloudinary package is included for a future direct-upload flow; direct binary uploads are not yet wired into the UI. Use publicly accessible HTTPS image URLs for the current implementation.

## Deployment

Follow `docs/DEPLOYMENT.md`. Deploy the API separately from the two Vite frontends. Configure the production API URL in each frontend's `VITE_API_URL` and restrict `CLIENT_URL` to the exact deployed frontend origins.

## Task 2 mapping

| PDF requirement | Implementation |
|---|---|
| User profiles | Profile page and profile update API |
| Posts & comments | Post CRUD and comment APIs |
| Like/follow system | Like toggle and follow/unfollow APIs |
| Users, posts, comments, followers database | Mongoose models and MongoDB |
| Frontend + backend | React/Vite + Express |

## Security notes

Use a unique production JWT secret, strong admin credentials, HTTPS, a restricted CORS allow-list and a managed MongoDB user with least-privilege access. Do not expose secrets in frontend environment variables.
