(function () {
  try {
    var stored = localStorage.getItem('dockerlearn-theme');
    var theme = stored === 'light' || stored === 'dark' ? stored : 'light';
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  } catch (e) {
    // Ignore restricted storage contexts
  }
})();
