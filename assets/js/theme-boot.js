/* 首帧前恢复主题与外观，避免闪白。 */
(function () {
  var root = document.documentElement;
  var query = new URLSearchParams(location.search);
  var store = null;
  try { store = localStorage; } catch (error) { /* ignore */ }

  var theme = query.get('theme') || (store && store.getItem('ld:theme')) || 'auto';
  var accent = query.get('accent') || (store && store.getItem('ld:accent')) || 'cobalt';
  var ambient = query.get('ambient') || (store && store.getItem('ld:ambient'));
  var motion = query.get('motion') || (store && store.getItem('ld:motion'));

  var media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function resolve(preference) {
    if (preference === 'dark' || preference === 'light') return preference;
    return media && media.matches ? 'dark' : 'light';
  }

  root.dataset.theme = resolve(theme);
  root.dataset.themePref = theme;
  root.dataset.accent = accent;
  root.dataset.ambient = ambient === '0' ? 'off' : 'on';
  root.dataset.motion = motion === '0' ? 'off' : 'on';
  root.style.colorScheme = root.dataset.theme;
  root.classList.add('js');

  if (media) {
    var onChange = function () {
      if (root.dataset.themePref !== 'auto') return;
      var next = media.matches ? 'dark' : 'light';
      root.dataset.theme = next;
      root.style.colorScheme = next;
    };
    if (media.addEventListener) media.addEventListener('change', onChange);
    else if (media.addListener) media.addListener(onChange);
  }
})();
