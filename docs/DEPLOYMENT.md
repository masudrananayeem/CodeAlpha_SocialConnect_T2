# Deployment guide

Recommended layout: one MongoDB Atlas database, one Node/Express API service, and two static frontend deployments.

## 1. MongoDB Atlas

1. Create a production cluster and database user.
2. Restrict network access to the hosting provider where practical (avoid a permanent `0.0.0.0/0` rule if the host provides stable egress IPs).
3. Copy the MongoDB connection URI and replace the password placeholder.
4. Back up the database before migrations or operational changes.

## 2. Backend service

- Root directory: `backend`
- Install command: `npm install`
- Start command: `npm start`
- Health check: `/api/health`
- Environment variables:
  - `NODE_ENV=production`
  - `PORT` (provided by host)
  - `MONGODB_URI` (Atlas URI)
  - `JWT_SECRET` (long, random, private value)
  - `JWT_EXPIRES_IN=7d`
  - `CLIENT_URL=https://your-social-site.example,https://your-admin-site.example`
  - `ADMIN_EMAIL` and `ADMIN_PASSWORD` (private credentials)
  - Cloudinary variables only when image upload integration is enabled

Seed only a new, empty database. The included seed script intentionally clears existing SocialConnect collections; do not run it against production data.

## 3. Social frontend

- Root directory: `frontend/social`
- Build command: `npm install && npm run build`
- Publish directory: `dist`
- Environment: `VITE_API_URL=https://your-api.example/api`

## 4. Admin frontend

- Root directory: `frontend/admin`
- Build command: `npm install && npm run build`
- Publish directory: `dist`
- Environment: `VITE_API_URL=https://your-api.example/api`

## 5. Final checks

- Add both exact frontend origins to backend `CLIENT_URL`.
- Confirm API health endpoint returns `{status: "ok"}`.
- Register a new production member and test profile, post, comment, like and follow flows.
- Test admin login with the configured admin credentials.
- Confirm frontend requests target the deployed API, not localhost.
- Rotate demo credentials, protect the admin site and configure database backups.
