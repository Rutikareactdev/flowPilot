import fs from 'node:fs';
import express from 'express';
import { startRun, decideRun, latestRun } from './runs.js';

const FLOW_FILE = new URL('./flow.json', import.meta.url);
const app = express();
app.use(express.json());

// The canvas drawing: load and save
app.get('/api/flow', (req, res) => {
  res.json(fs.existsSync(FLOW_FILE) ? JSON.parse(fs.readFileSync(FLOW_FILE, 'utf8')) : null);
});
app.put('/api/flow', (req, res) => {
  fs.writeFileSync(FLOW_FILE, JSON.stringify(req.body, null, 2));
  res.json({ ok: true });
});

// Runs: start, approve or reject, and get the last one
app.get('/api/runs/latest', (req, res) => res.json(latestRun()));
app.post('/api/runs', async (req, res) => res.json(await startRun(req.body)));
app.post('/api/runs/:id/decide', async (req, res) => {
  res.json(await decideRun(req.params.id, req.body.decision));
});

// Any error above ends up here
app.use((err, req, res, next) => res.status(400).json({ error: err.message }));

app.listen(3001, '127.0.0.1', () => console.log('Server ready on http://localhost:3001'));