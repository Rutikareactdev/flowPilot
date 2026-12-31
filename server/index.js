import fs from 'node:fs';
import express from 'express';
import { startRun, decideRun, latestRun } from './runs.js';
import { startReminder } from './reminder.js';

const FLOW_FILE = new URL('./flow.json', import.meta.url);
const app = express();
app.use(express.json());
startReminder();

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
// Webhook: another app calls this to start the saved flow
app.post('/api/webhook', async (req, res) => {
  const secret = process.env.WEBHOOK_SECRET;
  if (!secret || req.get('x-webhook-secret') !== secret) {
    return res.status(401).json({ error: 'Wrong or missing webhook secret' });
  }
  if (!fs.existsSync(FLOW_FILE)) throw new Error('Save a flow first');

  const canvas = JSON.parse(fs.readFileSync(FLOW_FILE, 'utf8'));
  const nodes = canvas.nodes.map(({ id, data }) => ({
    id,
    type: data.type,
    // The incoming data goes into the Start node
    params: data.type === 'start' ? { ...data.params, ...req.body } : data.params,
  }));

  const run = await startRun({ nodes, edges: canvas.edges });
  res.json({ id: run.id, status: run.status });
});

// Any error above ends up here
app.use((err, req, res, next) => res.status(400).json({ error: err.message }));

app.listen(3001, '127.0.0.1', () => console.log('Server ready on http://localhost:3001'));