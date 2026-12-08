const fs = require('node:fs');
const path = require('node:path');

// Static Spaces redirect clean routes to their HTML files. Restore the Expo
// Router URL before hydration so direct visits and page reloads use the route.
const normalizeRoute = `<script id="space-route">(() => {
  const url = new URL(location.href);
  if (!url.pathname.endsWith('.html')) return;
  url.pathname = url.pathname.replace(/\\/index\\.html$/, '/').replace(/\\.html$/, '');
  history.replaceState(history.state, '', url);
})();</script>`;

const output = path.join(__dirname, '../dist-smart-campus');
for (const file of fs.readdirSync(output, { recursive: true })) {
  if (!file.endsWith('.html')) continue;
  const filename = path.join(output, file);
  const html = fs.readFileSync(filename, 'utf8');
  if (!html.includes('id="space-route"')) {
    fs.writeFileSync(filename, html.replace('<head>', `<head>${normalizeRoute}`));
  }
}
