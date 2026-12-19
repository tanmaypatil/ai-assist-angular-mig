// Serves a front-end folder, forwards /api to that app's own API, and falls back to
// index.html so deep links like /employees/E1003 load. Same role nginx plays on Fly.io.
//   node tools/static-server.js --root legacy-app --port 8080 --api http://localhost:3001
const path = require('path');
const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : fallback;
};
const root = path.resolve(arg('root', 'legacy-app'));
const port = Number(arg('port', 8080));
const api = arg('api', 'http://localhost:3001');

const app = express();
app.use('/api', createProxyMiddleware({ target: api, changeOrigin: true }));
app.use(express.static(root, { index: 'index.html' }));
// Only page URLs fall back to index.html. A missing file such as /js/typo.js gets a real 404,
// instead of index.html, which would hide the mistake behind a confusing script error.
app.get('*', (req, res) => {
  if (path.extname(req.path)) { return res.status(404).send('Not found'); }
  res.sendFile(path.join(root, 'index.html'));
});
app.listen(port, () => console.log(`Serving ${root} on :${port}, /api -> ${api}`));
