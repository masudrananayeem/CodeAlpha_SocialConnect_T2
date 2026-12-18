// Minimal hash router
//  #/  #/explore  #/tag/:t  #/post/:id  #/u/:name  #/search/:q  #/notifications  #/new  #/settings  #/login  #/register
import { state } from './state.js';
import { bumpToken, currentToken } from './nav.js';
import { highlightNav } from './navbar.js';
import { renderSidebar, highlightSidebar } from './sidebar.js';
import { renderRightRail } from './components/widgets.js';
import { loginPage, registerPage } from './pages/auth.js';
import { homePage, explorePage, tagPage, newPostPage } from './pages/feed.js';
import { profilePage } from './pages/profile.js';
import { postPage } from './pages/post.js';
import { searchPage } from './pages/search.js';
import { notificationsPage } from './pages/notifications.js';
import { settingsPage } from './pages/settings.js';
import { $ } from './utils.js';

// rail: show the right column?  auth: login required  guest: only for logged-out users
const routes = [
  { re: /^\/$/, auth: true, rail: true, view: () => homePage() },
  { re: /^\/explore$/, rail: true, view: () => explorePage() },
  { re: /^\/tag\/([^/]+)$/, rail: true, view: (m) => tagPage(decodeURIComponent(m[1])) },
  { re: /^\/post\/(\d+)$/, rail: true, view: (m) => postPage(m[1]) },
  { re: /^\/u\/([^/]+)$/, rail: true, view: (m) => profilePage(decodeURIComponent(m[1])) },
  { re: /^\/search\/(.+)$/, rail: false, view: (m) => searchPage(decodeURIComponent(m[1])) },
  { re: /^\/notifications$/, auth: true, rail: false, view: () => notificationsPage() },
  { re: /^\/new$/, auth: true, rail: false, view: () => newPostPage() },
  { re: /^\/settings$/, auth: true, rail: false, view: () => settingsPage() },
  { re: /^\/login$/, guest: true, authLayout: true, view: () => loginPage() },
  { re: /^\/register$/, guest: true, authLayout: true, view: () => registerPage() },
];

export function resolve() {
  const path = (location.hash.slice(1) || '/').split('?')[0];
  const route = routes.find((r) => r.re.test(path));

  if (!route) return (location.hash = state.user ? '#/' : '#/explore');
  if (route.auth && !state.user) return (location.hash = '#/login');
  if (route.guest && state.user) return (location.hash = '#/');

  const token = bumpToken();
  const shell = $('#shell');
  shell.className = `shell${route.authLayout ? ' auth' : ''}${route.rail ? '' : ' no-right'}`;
  $('#right').innerHTML = '';
  renderSidebar();
  highlightNav();
  highlightSidebar();
  window.scrollTo(0, 0);

  const main = $('#main');
  const result = route.view(path.match(route.re));
  if (route.rail) renderRightRail($('#right'), () => token !== currentToken());
  main.focus({ preventScroll: true });
  return result;
}

export function startRouter() {
  window.addEventListener('hashchange', resolve);
  resolve();
}
