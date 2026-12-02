/* Small site-wide helpers. */
(function () {
  // Builds the email links in the browser, so the address is not written in the page source.
  // Without JavaScript these links simply open LinkedIn instead.
  function setupMail() {
    var links = document.querySelectorAll('a[data-m]');
    for (var i = 0; i < links.length; i++) {
      var a = links[i], addr;
      try { addr = atob(a.getAttribute('data-m')); } catch (e) { continue; }
      a.href = 'mailto:' + addr;
      if (a.hasAttribute('data-m-text')) a.textContent = addr;
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setupMail); else setupMail();
})();
