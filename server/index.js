import express from 'express';
import cookieParser from 'cookie-parser';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initDb, exec } from './db.js';
import { seedIfEmpty, resetSeed } from './seed.js';
import { scrubDb } from './scrub.js';
import { api } from './routes.js';
import { sendMatchEmails, startMatchEmailJob } from './email.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3001;

await initDb();
await exec(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));
if (process.argv.includes('--reset-seed')) await resetSeed();
else await seedIfEmpty();
await scrubDb();
if (process.argv.includes('--send-monthly')) console.log('[email]', await sendMatchEmails());
if (process.argv.includes('--exit')) process.exit(0);

const app = express();
app.set('trust proxy', 1); // Replit and most hosts sit behind a proxy (for secure cookies and the LinkedIn redirect)
app.use(express.json({ limit: '200kb' }));
app.use(cookieParser());
app.get('/healthz', (req, res) => res.send('ok'));
app.use('/api', api);

const dist = path.join(__dirname, '..', 'dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.listen(PORT, '0.0.0.0', () => console.log(`[server] Work for Good on http://localhost:${PORT}`));
startMatchEmailJob();
