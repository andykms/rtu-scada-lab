const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const dbPath = path.join(__dirname, 'sqlite', 'temps.sqlite');

if (!fs.existsSync(dbPath)) {
  console.error(`SQLite database not found: ${dbPath}`);
  console.error('Run `npm run test:create-sqlite` first.');
  process.exit(1);
}

const db = new Database(dbPath, { readonly: true });
const rows = db.prepare('SELECT id, temperature FROM temps ORDER BY id').all();
db.close();

if (rows.length === 0) {
  console.log('Table "temps" is empty.');
} else {
  console.table(rows);
}

console.log(`Rows: ${rows.length}`);
