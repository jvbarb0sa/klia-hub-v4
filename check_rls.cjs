const fs = require('fs');
const path = require('path');

const migrationsDir = path.join(__dirname, 'supabase/migrations');
const files = fs.readdirSync(migrationsDir).filter(f => f.endsWith('.sql'));

const tables = new Set();
const rlsEnabled = new Set();

for (const file of files) {
  const content = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
  
  // Find all CREATE TABLE statements
  const createTableRegex = /CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?(?:public\.)?([a-zA-Z0-9_]+)/gi;
  let match;
  while ((match = createTableRegex.exec(content)) !== null) {
    tables.add(match[1].toLowerCase());
  }

  // Find all ENABLE ROW LEVEL SECURITY statements
  const rlsRegex = /ALTER\s+TABLE\s+(?:public\.)?([a-zA-Z0-9_]+)\s+ENABLE\s+ROW\s+LEVEL\s+SECURITY/gi;
  while ((match = rlsRegex.exec(content)) !== null) {
    rlsEnabled.add(match[1].toLowerCase());
  }
}

const missingRls = [...tables].filter(t => !rlsEnabled.has(t));
console.log('Tables without RLS enabled:', missingRls);
