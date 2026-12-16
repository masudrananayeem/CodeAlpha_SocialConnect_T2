# REST API reference

Base URL: `http://localhost:5000/api`

Protected endpoints require `Authorization: Bearer <JWT>`.

## Health and authentication

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| GET | `/health` | No | API health status |
| POST | `/auth/register` | No | Register `{name, username, email, password}` |
| POST | `/auth/login` | No | Login `{identity, password}`; identity accepts email or username |
| GET | `/auth/me` | Yes | Current user |

## Users

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/users/search?q=` | Search members by name or username |
| GET | `/users/:username` | Profile and recent posts |
| PATCH | `/users/me` | Update name, bio, avatar, coverImage, website or location |
| POST | `/users/:id/follow` | Follow/unfollow member |
| GET | `/users/:id/followers` | List followers |
| GET | `/users/:id/following` | List followed members |

## Posts and comments

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/posts?page=1&limit=10` | Feed with pagination |
| POST | `/posts` | Create `{content, images?, visibility?}` |
| GET | `/posts/:id` | Get one post |
| PATCH | `/posts/:id` | Edit own post (or admin) |
| DELETE | `/posts/:id` | Delete own post (or admin) and its comments |
| POST | `/posts/:id/like` | Toggle like/unlike |
| GET | `/posts/:id/comments` | List comments |
| POST | `/posts/:id/comments` | Create `{content}` comment |
| DELETE | `/posts/:postId/comments/:commentId` | Delete own comment (or admin) |

## Admin (admin role required)

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/admin/overview` | Member, active account, post and comment totals |
| GET | `/admin/users?page=1` | Paginated member list |
| PATCH | `/admin/users/:id/status` | Set `{isActive: true/false}` |
| GET | `/admin/posts?page=1` | Paginated post list |
| DELETE | `/admin/posts/:id` | Remove a post and its comments |

## Common response behavior

- `400`: invalid or missing input
- `401`: missing, invalid or expired JWT / invalid credentials
- `403`: insufficient permission or follower-only content access
- `404`: resource not found
- `409`: duplicate email or username
- `429`: rate limit exceeded

All JSON errors use a `message` field.
