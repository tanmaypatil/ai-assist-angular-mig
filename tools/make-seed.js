// Generates the sample data deterministically.
//   node tools/make-seed.js                                   -> api/seed.json around 2026-03-02 (used by tests)
//   node tools/make-seed.js --today today --out api/seed.demo.json      -> around the real current date
//   node tools/make-seed.js --today 2027-01-11 --out api/seed.demo.json -> around any date you choose
// The data covers 4 weeks before the week of "today" and 9 weeks from it. The chosen date is saved
// in the data as meta.today (GET /api/meta), so tests and tools know which "today" it was built for.
const fs = require('fs');
const path = require('path');

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : fallback;
};
const localToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const todayArg = arg('today', '2026-03-02');
const todayIso = todayArg === 'today' ? localToday() : todayArg;
if (!/^\d{4}-\d{2}-\d{2}$/.test(todayIso) || isNaN(Date.parse(todayIso))) {
  console.error(`--today must be a date like 2026-03-02, or the word today (got "${todayArg}")`);
  process.exit(1);
}
const outFile = path.resolve(arg('out', path.join(__dirname, '..', 'api', 'seed.json')));

// Raise this when the shape of the data changes (new fields or collections). The API then
// replaces a data file kept from an older version instead of running with missing data.
const DATA_VERSION = 2;

const departmentOfTeam = {
  Platform: 'Technology', Data: 'Technology',
  Payments: 'Banking', Cards: 'Banking', Lending: 'Banking',
  Risk: 'Control',
};

const employees = [
  ['E1001', 'Anita Rao', 'Platform', null, 'supervisor'],
  ['E1002', 'Vikram Mehta', 'Payments', null, 'supervisor'],
  ['E1003', 'Priya Sharma', 'Platform', 'E1001'],
  ['E1004', 'Rahul Verma', 'Platform', 'E1001'],
  ['E1005', 'Sneha Iyer', 'Platform', 'E1001'],
  ['E1006', 'Arjun Nair', 'Platform', 'E1001'],
  ['E1007', 'Kavya Reddy', 'Platform', 'E1001'],
  ['E1008', 'Rohan Gupta', 'Platform', 'E1001'],
  ['E1009', 'Meera Pillai', 'Platform', 'E1001'],
  ['E1010', 'Aditya Joshi', 'Payments', 'E1002'],
  ['E1011', 'Divya Menon', 'Payments', 'E1002'],
  ['E1012', 'Karan Malhotra', 'Payments', 'E1002'],
  ['E1013', 'Pooja Desai', 'Payments', 'E1002'],
  ['E1014', 'Nikhil Bose', 'Payments', 'E1002'],
  ['E1015', 'Ananya Kulkarni', 'Payments', 'E1002'],
  ['E1016', 'Siddharth Rao', 'Payments', 'E1002'],
  // Four more teams, without leave requests: they make the employee grid long enough to scroll
  // and give the organisation tree several departments.
  ['E1017', 'Lakshmi Menon', 'Cards', null, 'supervisor'],
  ['E1018', 'Farhan Shaikh', 'Cards', 'E1017'],
  ['E1019', 'Ishita Ghosh', 'Cards', 'E1017'],
  ['E1020', 'Manoj Patil', 'Cards', 'E1017'],
  ['E1021', 'Neha Saxena', 'Cards', 'E1017'],
  ['E1022', 'Omkar Jadhav', 'Cards', 'E1017'],
  ['E1023', 'Parul Bhatia', 'Cards', 'E1017'],
  ['E1024', 'Ravi Shankar', 'Cards', 'E1017'],
  ['E1025', 'Suresh Pillai', 'Lending', null, 'supervisor'],
  ['E1026', 'Tanvi Shah', 'Lending', 'E1025'],
  ['E1027', 'Uday Kiran', 'Lending', 'E1025'],
  ['E1028', 'Varsha Naik', 'Lending', 'E1025'],
  ['E1029', 'Yash Thakur', 'Lending', 'E1025'],
  ['E1030', 'Zoya Khan', 'Lending', 'E1025'],
  ['E1031', 'Amit Chavan', 'Lending', 'E1025'],
  ['E1032', 'Bhavna Kapoor', 'Lending', 'E1025'],
  ['E1033', 'Chitra Raman', 'Risk', null, 'supervisor'],
  ['E1034', 'Deepak Sinha', 'Risk', 'E1033'],
  ['E1035', 'Esha Agarwal', 'Risk', 'E1033'],
  ['E1036', 'Gaurav Mishra', 'Risk', 'E1033'],
  ['E1037', 'Harini Suresh', 'Risk', 'E1033'],
  ['E1038', 'Imran Qureshi', 'Risk', 'E1033'],
  ['E1039', 'Jaya Prakash', 'Risk', 'E1033'],
  ['E1040', 'Kunal Mathur', 'Risk', 'E1033'],
  ['E1041', 'Leela Krishnan', 'Data', null, 'supervisor'],
  ['E1042', 'Mohit Arora', 'Data', 'E1041'],
  ['E1043', 'Nandini Das', 'Data', 'E1041'],
  ['E1044', 'Pranav Hegde', 'Data', 'E1041'],
  ['E1045', 'Ritu Chawla', 'Data', 'E1041'],
  ['E1046', 'Sameer Kulkarni', 'Data', 'E1041'],
  ['E1047', 'Trisha Dutta', 'Data', 'E1041'],
  ['E1048', 'Vivek Anand', 'Data', 'E1041'],
].map(([id, name, team, supervisorId, role], i) => ({
  id, name, team, department: departmentOfTeam[team], supervisorId, role: role || 'employee',
  balance: { annual: 18 - (i % 4), sick: 8 - (i % 3), casual: 6 - (i % 2) },
}));

// Small deterministic pseudo-random generator.
let state = 42;
const rand = () => (state = (state * 1103515245 + 12345) % 2147483648) / 2147483648;
const pick = (arr) => arr[Math.floor(rand() * arr.length)];

const DAY = 864e5;
const iso = (t) => new Date(t).toISOString().slice(0, 10);
const today = Date.parse(todayIso);                                  // UTC midnight of "today"
const mondayOfToday = today - ((new Date(today).getUTCDay() + 6) % 7) * DAY;
const firstMonday = mondayOfToday - 28 * DAY;                         // data starts 4 weeks earlier

const types = ['Annual', 'Sick', 'Casual'];
const reasons = [
  'Family function in hometown', 'Medical appointment and rest',
  'Personal work at the bank', 'Short trip with family',
  'Child school annual day', 'House shifting',
];

// How many requests each employee gets: Priya (E1003) gets 12 so "My requests" has 3 pages.
const counts = { E1003: 12, E1004: 3, E1005: 3, E1006: 2, E1007: 2, E1008: 2, E1009: 2,
  E1010: 4, E1011: 4, E1012: 4, E1013: 3, E1014: 3, E1015: 3, E1016: 3 };

const raw = [];
for (const emp of employees.filter((e) => counts[e.id])) {
  // Distinct weeks per employee, so one person's requests never overlap.
  const weeks = [...Array(13).keys()].sort(() => rand() - 0.5).slice(0, counts[emp.id]);
  for (const w of weeks) {
    const startOffset = Math.floor(rand() * 3);       // Mon, Tue or Wed
    const len = 1 + Math.floor(rand() * 3);           // 1 to 3 working days
    const from = firstMonday + (w * 7 + startOffset) * DAY;
    const to = from + (len - 1) * DAY;
    const future = from >= today;
    const status = future
      ? (rand() < 0.75 ? 'Pending' : 'Approved')
      : pick(['Approved', 'Approved', 'Approved', 'Rejected', 'Cancelled']);
    raw.push({
      // empName is stored on the request so the server can sort and filter by it.
      empId: emp.id, empName: emp.name, supervisorId: emp.supervisorId, type: pick(types),
      from: iso(from), to: iso(to), days: len, reason: pick(reasons), status,
      comment: status === 'Rejected' ? 'Team release that week' : '',
      createdAt: iso(Math.min(from, today) - (3 + Math.floor(rand() * 10)) * DAY) + 'T09:00:00Z',
    });
  }
}
raw.sort((a, b) => (a.createdAt + a.empId).localeCompare(b.createdAt + b.empId));
const leaves = raw.map((l, i) => ({ id: 'L' + String(i + 1).padStart(3, '0'), ...l }));

// Maintained on the Admin > Leave types screen.
const leaveTypes = [
  { id: 'annual', name: 'Annual', daysPerYear: 18, carryForward: 5, noticeDays: 7, description: 'Planned holidays' },
  { id: 'sick', name: 'Sick', daysPerYear: 8, carryForward: 0, noticeDays: 0, description: 'Illness or medical appointments' },
  { id: 'casual', name: 'Casual', daysPerYear: 6, carryForward: 0, noticeDays: 1, description: 'Short personal needs' },
];

const seed = { meta: { today: todayIso, version: DATA_VERSION }, employees, leaves, leaveTypes, actions: [] };
fs.writeFileSync(outFile, JSON.stringify(seed, null, 2) + '\n');

const pending = (sup) => leaves.filter((l) => l.supervisorId === sup && l.status === 'Pending').length;
console.log(`Wrote ${path.relative(process.cwd(), outFile)} around ${todayIso} ` +
  `(${iso(firstMonday)} to ${iso(firstMonday + 13 * 7 * DAY - DAY)})`);
console.log(`employees ${employees.length}, leaves ${leaves.length}, ` +
  `pending E1001 ${pending('E1001')}, pending E1002 ${pending('E1002')}, ` +
  `E1003 requests ${leaves.filter((l) => l.empId === 'E1003').length}`);
