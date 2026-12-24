// Dark is the default, set on <html>. Only a saved choice of light changes it.
try {
  if (localStorage.getItem('mesh-theme') === 'light') document.documentElement.dataset.theme = 'light';
} catch { /* Stay dark if storage is disabled. */ }
