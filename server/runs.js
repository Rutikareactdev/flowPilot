import fs from 'node:fs';
import { runFlow } from './engine.js';
import { getEngineFlow } from './flows.js';

const FILE = new URL('./runs.json', import.meta.url);

function loadRuns() {
  return fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : {};
}

function saveRun(run) {
  const runs = loadRuns();
  runs[run.id] = run;
  fs.writeFileSync(FILE, JSON.stringify(runs, null, 2));
}

function getStatus(results) {
  const all = Object.values(results).map((r) => r.status);
  if (all.includes('error')) return 'error';
  if (all.includes('waiting')) return 'waiting';
  if (all.includes('rejected')) return 'rejected';
  return 'done';
}

export async function startRun(flowId, data) {
  const flow = getEngineFlow(flowId, data);
  const results = await runFlow(flow);
  const run = { id: String(Date.now()), flowId, status: getStatus(results), flow, results };
  saveRun(run);
  return run;
}

export async function decideRun(id, decision) {
  if (!['approve', 'reject'].includes(decision)) throw new Error('Use approve or reject');

  const run = loadRuns()[id];
  if (!run) throw new Error(`Run ${id} was not found`);
  if (run.status !== 'waiting') throw new Error(`Run ${id} is not waiting (status: ${run.status})`);

  // Save the decision BEFORE continuing, so a second approve can't send again
  const nodeId = Object.keys(run.results).find((key) => run.results[key].status === 'waiting');
  run.results[nodeId].status = decision === 'approve' ? 'done' : 'rejected';
  run.status = 'running';
  saveRun(run);

  run.results = await runFlow(run.flow, run.results);
  run.status = getStatus(run.results);
  saveRun(run);
  return run;
}

export function latestRun(flowId) {
  return Object.values(loadRuns()).filter((run) => run.flowId === flowId).at(-1) ?? null;
}