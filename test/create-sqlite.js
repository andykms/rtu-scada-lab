const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const outDir = path.join(__dirname, 'sqlite');
const dbPath = path.join(outDir, 'temps.sqlite');

fs.mkdirSync(outDir, { recursive: true });

if (fs.existsSync(dbPath)) {
  fs.unlinkSync(dbPath);
}

const db = new Database(dbPath);

db.exec(`
  CREATE TABLE temps (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    temperature REAL NOT NULL
  );
`);

db.close();

console.log(`SQLite database created: ${dbPath}`);
