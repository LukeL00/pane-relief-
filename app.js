// Only for the installed app: offline storage and the Install button.
{
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  const b = document.getElementById('mi'); let ask;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; b.hidden = false; });
  b.onclick = async () => { if (!ask) return; ask.prompt(); await ask.userChoice; ask = null; b.hidden = true; };
  addEventListener('appinstalled', () => b.hidden = true);
  navigator.storage?.persist?.().catch(() => {});
}
