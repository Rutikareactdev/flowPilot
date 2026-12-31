import { runFlow } from './engine.js';

const TIME = process.env.REMINDER_TIME ?? '09:00'; // 24-hour clock
const ZONE = 'Asia/Kolkata';

// Change this list to your own reminders
const TASKS = ['Drink water', 'Work on mini-conduit', 'Reply to emails'];

const flow = {
  nodes: [
    { id: 'n1', type: 'start', params: { tasks: TASKS.map((task) => `- ${task}`).join('\n') } },
    {
      id: 'n2',
      type: 'ai',
      params: {
        prompt:
          'Write one short, cheerful good morning message to go above this to-do list. ' +
          'Do not repeat the list. Reply with only that message.\n\n{{tasks}}',
      },
    },
    { id: 'n3', type: 'telegram', params: { text: '{{message}}\n\n{{tasks}}' } },
  ],
  edges: [
    { source: 'n1', target: 'n2' },
    { source: 'n2', target: 'n3' },
  ],
};

let lastSent = '';

async function checkClock() {
  const now = new Date();
  const time = now.toLocaleTimeString('en-GB', { timeZone: ZONE, hour: '2-digit', minute: '2-digit' });
  const today = now.toLocaleDateString('en-GB', { timeZone: ZONE });
  if (time !== TIME || lastSent === today) return;

  lastSent = today; // remember first, so it can't be sent twice
  const results = await runFlow(flow);
  const failed = Object.values(results).find((r) => r.status === 'error');
  console.log(failed ? `Reminder failed: ${failed.error}` : `Reminder sent at ${time}`);
}

export function startReminder() {
  setInterval(checkClock, 20000); // look at the clock every 20 seconds
  console.log(`Daily reminder set for ${TIME}`);
}