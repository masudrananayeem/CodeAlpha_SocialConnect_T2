# QA / manual test checklist

Run the backend, social frontend and admin frontend using the README instructions. Seed a fresh development database first.

## Authentication

- [ ] Register with valid name, unique username, email and password.
- [ ] Registration rejects missing required fields and passwords shorter than 8 characters.
- [ ] Duplicate email/username is rejected.
- [ ] Login works with email and with username.
- [ ] Wrong password is rejected; protected routes reject missing/expired tokens.
- [ ] Logout clears the browser session.

## Profile and discovery

- [ ] Search members by partial name and username.
- [ ] Open another member profile and verify bio, location, website, post and follower/following counts.
- [ ] Edit own profile fields and reload to confirm persistence.
- [ ] Follow a member; verify following state and follower count update.
- [ ] Unfollow the same member and verify counts/state reverse.
- [ ] Self-follow is rejected.

## Posts, likes and comments

- [ ] Create a text post; verify it appears at the top of the feed and on the profile.
- [ ] Empty post content is rejected.
- [ ] Like and unlike a post; verify count and state.
- [ ] Open comments, submit a comment and verify it appears with author/time.
- [ ] Empty comments are rejected.
- [ ] Delete own post and verify it disappears along with its comments.
- [ ] Verify another member cannot edit/delete the post.
- [ ] Verify follower-only post is visible to its author and followers, not unrelated members.
- [ ] Verify feed pagination returns additional records when more than one page exists.

## Admin

- [ ] A regular member cannot access `/api/admin/*` or admin studio.
- [ ] Admin can see platform totals.
- [ ] Admin member list paginates and shows account status.
- [ ] Admin can suspend and restore a non-admin member.
- [ ] Admin cannot suspend own account.
- [ ] Admin can remove a post and its comments.

## Security / deployment

- [ ] Passwords are stored as bcrypt hashes (never plaintext).
- [ ] `.env` is ignored by Git and secrets are not committed.
- [ ] CORS permits only configured frontend origins.
- [ ] API rate limiting and Helmet headers are enabled.
- [ ] Production uses HTTPS and a strong JWT secret.

## UI and responsive regression checks (v2.0)

- [ ] At 1440px desktop, the member feed, left navigation and right discovery rail fit without horizontal scrolling.
- [ ] At 1024px tablet, the discovery rail is hidden and the feed remains readable.
- [ ] At 390px mobile, the navigation is fixed at the bottom, all content stays above it, and there is no horizontal overflow.
- [ ] Switch light/dark theme; reload and confirm the selected theme persists.
- [ ] Create a text post and a post with one public HTTPS image URL.
- [ ] Confirm the attachment preview appears before publishing.
- [ ] Switch Latest/Popular and confirm the loaded posts reorder by creation date/likes.
- [ ] Search a member in Explore, follow them, then unfollow them.
- [ ] Edit profile bio, avatar URL and cover image URL.
- [ ] Like/unlike, open comments, add a comment, edit own post and delete own post.
- [ ] Confirm followers-only posts are visible to the author and followers, not unrelated accounts.
- [ ] Sign in to the admin studio and test member suspension/restoration and post removal.

Popular sorting is client-side and applies to the currently loaded feed page(s); it is not a server-wide trending algorithm.
