// Light is the default, set on <html>. Only a saved choice of dark changes it.
try {
  if (localStorage.getItem('mesh-theme') === 'dark') document.documentElement.dataset.theme = 'dark';
} catch { /* Stay light if storage is disabled. */ }
// Posts with an Arabic version open in Arabic if that was the last choice.
try {
  if (document.documentElement.dataset.languages && localStorage.getItem('mesh-lang') === 'ar') {
    document.documentElement.lang = 'ar';
    document.documentElement.dir = 'rtl';
  }
} catch { /* Stay English if storage is disabled. */ }
