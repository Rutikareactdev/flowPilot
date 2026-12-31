import express from 'express';
import { loadFlows, saveFlow } from './flows.js';
import { startRun, decideRun, latestRun } from './runs.js';
import { startSchedule } from './schedule.js';

const app = express();
app.use(express.json());

// Flows: get them all, or save one
app.get('/api/flows', (req, res) => res.json(loadFlows()));
app.put('/api/flows/:id', (req, res) => {
  saveFlow(req.params.id, req.body);
  res.json({ ok: true });
});

// Runs: start, approve or reject, and get the last one
app.get('/api/flows/:id/runs/latest', (req, res) => res.json(latestRun(req.params.id)));
app.post('/api/flows/:id/runs', async (req, res) => res.json(await startRun(req.params.id)));
app.post('/api/runs/:id/decide', async (req, res) => {
  res.json(await decideRun(req.params.id, req.body.decision));
});

// Webhook: another app calls this to start one flow
app.post('/api/webhook/:id', async (req, res) => {
  const secret = process.env.WEBHOOK_SECRET;
  if (!secret || req.get('x-webhook-secret') !== secret) {
    return res.status(401).json({ error: 'Wrong or missing webhook secret' });
  }
  const run = await startRun(req.params.id, req.body);
  res.json({ id: run.id, status: run.status });
});

// Any error above ends up here
app.use((err, req, res, next) => res.status(400).json({ error: err.message }));

app.listen(3001, '127.0.0.1', () => console.log('Server ready on http://localhost:3001'));
startSchedule();
