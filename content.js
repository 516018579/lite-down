/* 在网页里接管 Ctrl+J（macOS 同时兼容 ⌘J / ⌘⇧J），打开 Lite Down 弹窗。 */
(function () {
  if (window.__liteDownShortcutInstalled) return;
  window.__liteDownShortcutInstalled = true;

  const isMac = /Mac|iPhone|iPad|iPod/.test(navigator.platform || '');
  let enabled = null;

  function readSetting() {
    try {
      chrome.storage.local.get('settings').then(({ settings }) => {
        enabled = !settings || settings.replaceDownloads !== false;
      }).catch(() => { enabled = true; });
    } catch (error) { enabled = true; }
  }

  function matches(event) {
    if (event.isComposing || event.key !== 'j' && event.key !== 'J') return false;
    if (isMac) {
      return (event.ctrlKey && !event.metaKey && !event.altKey) ||
        (event.metaKey && !event.altKey);
    }
    return event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey;
  }

  function onKeyDown(event) {
    if (enabled !== true || !matches(event)) return;
    event.preventDefault();
    event.stopPropagation();
    try {
      chrome.runtime.sendMessage({ type: 'OPEN_POPUP', source: 'shortcut' }).catch(() => {});
    } catch (error) { /* ignore */ }
  }

  window.addEventListener('keydown', onKeyDown, true);

  try {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'local' && changes.settings && changes.settings.newValue) {
        enabled = changes.settings.newValue.replaceDownloads !== false;
      }
    });
    readSetting();
  } catch (error) { /* ignore */ }
})();
