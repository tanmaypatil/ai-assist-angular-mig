// Mock REST API for the leave app. One process per app, each with its own data file.
//   node api/server.js --port 3001 --db api/data/legacy.json [--seed api/seed.demo.json] [--fresh]
// Data in the --db file is kept between restarts; --fresh or POST /reset puts the seed back.
// Routes (json-server): /employees, /leaves, /leaveTypes, /actions, with _page/_limit/_sort/_order and filters.
// Extra: POST /reset copies the seed over this instance's data file. GET /meta tells which "today" the data is built around.
const fs = require('fs');
const path = require('path');
const jsonServer = require('json-server');

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : fallback;
};
const port = Number(arg('port', process.env.PORT || 3000));
const dbFile = path.resolve(arg('db', process.env.DB_FILE || path.join(__dirname, 'data', 'db.json')));
const seedFile = path.resolve(arg('seed', process.env.SEED_FILE || path.join(__dirname, 'seed.json')));

const seed = () => JSON.parse(fs.readFileSync(seedFile, 'utf8'));

// Keep the data from the last run, so a restart does not lose requests made in the app.
// Start from the seed only when there is no data file yet, or when --fresh is given.
// Tests do not depend on this: they call POST /reset before every test.
// Data kept from an older version of the app (meta.version) is replaced too: it lacks fields the app needs.
function dataVersionIn(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8')).meta.version;
  } catch (e) {
    return null;   // no file yet, or not readable
  }
}
const keptDataIsUsable = dataVersionIn(dbFile) !== null && dataVersionIn(dbFile) === dataVersionIn(seedFile);
const fresh = process.argv.includes('--fresh') || !keptDataIsUsable;
fs.mkdirSync(path.dirname(dbFile), { recursive: true });
if (fresh) { fs.writeFileSync(dbFile, JSON.stringify(seed(), null, 2)); }

const server = jsonServer.create();
const router = jsonServer.router(dbFile);
server.use(jsonServer.defaults({ logger: process.env.QUIET ? false : true, noCors: false }));

server.post('/reset', (req, res) => {
  const data = seed();
  router.db.setState(data).write();
  res.json({ reset: true, employees: data.employees.length, leaves: data.leaves.length });
});

// New leave requests get the next readable ID (L051, L052, ...) instead of a random one.
server.use(jsonServer.bodyParser);
server.post('/leaves', (req, res, next) => {
  if (!req.body.id) {
    const nums = router.db.get('leaves').map('id').value().map((id) => parseInt(String(id).slice(1), 10) || 0);
    req.body.id = 'L' + String(Math.max(0, ...nums) + 1).padStart(3, '0');
  }
  next();
});

server.use(router);
server.listen(port, '0.0.0.0', () => {
  const today = (router.db.get('meta').value() || {}).today;
  console.log(`API on :${port}, data ${path.relative(process.cwd(), dbFile)} ` +
    `(${fresh ? 'fresh from ' + path.basename(seedFile) : 'kept from last run'}, built around ${today})`);
});
