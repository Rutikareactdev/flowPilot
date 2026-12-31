import { loadFlows } from './flows.js';
import { startRun } from './runs.js';

const ZONE = 'Asia/Kolkata';
const lastStarted = {}; // remembers when each flow last started

async function checkClock() {
  const now = new Date();
  const time = now.toLocaleTimeString('en-GB', { timeZone: ZONE, hour: '2-digit', minute: '2-digit' });
  const today = now.toLocaleDateString('en-GB', { timeZone: ZONE });

  for (const [id, flow] of Object.entries(loadFlows())) {
    const isTime = flow.nodes.some((n) => n.data.type === 'schedule' && n.data.params.time === time);
    if (!isTime || lastStarted[id] === `${today} ${time}`) continue;

    lastStarted[id] = `${today} ${time}`; // remember first, so it can't start twice
    try {
      const run = await startRun(id);
      console.log(`${time} ${flow.name}: ${run.status}`);
    } catch (err) {
      console.log(`${time} ${flow.name} failed: ${err.message}`);
    }
  }
}

export function startSchedule() {
  setInterval(checkClock, 20000); // look at the clock every 20 seconds
}
