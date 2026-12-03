// Paste the public Web Analytics token from Cloudflare's installation snippet here.
// This is a site identifier, not a Cloudflare account API token.
(() => {
  const token = '41ceece50d214ad78bf24efc4596142a';
  // Count only the public dashboard's outer pages. Ignore local previews and the map iframe.
  if (!token || window.self !== window.top || location.hostname !== 'jc3482.github.io'
      || !location.pathname.startsWith('/philly-transit-dashboard/')) return;
  if (document.querySelector('script[data-cf-beacon]')) return;
  const script = document.createElement('script');
  script.type = 'module';
  script.src = 'https://static.cloudflareinsights.com/beacon.min.js';
  script.setAttribute('data-cf-beacon', JSON.stringify({token}));
  document.body.appendChild(script);
})();
