import { decideRun } from './runs.js';

const [id, decision] = process.argv.slice(2);

try {
  const run = await decideRun(id, decision);
  console.log(run.results);
  console.log(`Run ${run.id} is ${run.status}`);
} catch (err) {
  console.log(err.message);
}