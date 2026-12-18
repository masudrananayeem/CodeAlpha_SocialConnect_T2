// Runs before first paint so there is no light/dark flash
(function () {
  var pref = localStorage.getItem('circle_theme') || 'system';
  var dark = pref === 'dark' || (pref === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
})();
