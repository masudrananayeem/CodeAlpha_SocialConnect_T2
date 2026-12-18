import { loadUser, refreshUnread, logout, state } from './state.js';
import { renderNavbar } from './navbar.js';
import { startRouter } from './router.js';
import { bindFollowButtons } from './components/user.js';
import { applyTheme } from './theme.js';
import { toast } from './utils.js';

applyTheme();

(async function init() {
  await loadUser();
  await refreshUnread();
  renderNavbar();
  bindFollowButtons();
  startRouter();

  // keep the notification badge fresh
  setInterval(() => !document.hidden && refreshUnread(), 30000);
  document.addEventListener('visibilitychange', () => !document.hidden && refreshUnread());

  // token expired or account deleted
  window.addEventListener('session-expired', () => {
    if (!state.user) return;
    logout();
    renderNavbar();
    toast('Your session expired, please log in again', 'error');
    location.hash = '#/login';
  });
})();
