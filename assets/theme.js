// Light is the default, set on <html>. Only a saved choice of dark changes it.
try {
  if (localStorage.getItem('mesh-theme') === 'dark') document.documentElement.dataset.theme = 'dark';
} catch { /* Stay light if storage is disabled. */ }
