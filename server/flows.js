import fs from 'node:fs';

const FILE = new URL('./flows.json', import.meta.url);
const OLD_FILE = new URL('./flow.json', import.meta.url);

const box = (id, x, type, params) => ({ id, type: 'flowNode', position: { x, y: 150 }, data: { type, params } });

// The first time only: keep your feedback flow, and add the reminder flow
function firstFlows() {
  const feedback = fs.existsSync(OLD_FILE)
    ? JSON.parse(fs.readFileSync(OLD_FILE, 'utf8'))
    : { nodes: [], edges: [] };

  const reminder = {
    nodes: [
      box('n1', 40, 'schedule', { time: '09:00', tasks: '- Drink water\n- Work on mini-conduit\n- Reply to emails' }),
      box('n2', 260, 'ai', {
        prompt:
          'Write one short, cheerful good morning message to go above this to-do list. ' +
          'Do not repeat the list. Reply with only that message.\n\n{{tasks}}',
      }),
      box('n3', 480, 'telegram', { text: '{{message}}\n\n{{tasks}}' }),
    ],
    edges: [
      { id: 'e1', source: 'n1', target: 'n2' },
      { id: 'e2', source: 'n2', target: 'n3' },
    ],
  };

  return {
    feedback: { name: 'Customer feedback', ...feedback },
    reminder: { name: 'Daily reminder', ...reminder },
  };
}

export function loadFlows() {
  if (!fs.existsSync(FILE)) fs.writeFileSync(FILE, JSON.stringify(firstFlows(), null, 2));
  return JSON.parse(fs.readFileSync(FILE, 'utf8'));
}

export function saveFlow(id, flow) {
  const flows = loadFlows();
  flows[id] = flow;
  fs.writeFileSync(FILE, JSON.stringify(flows, null, 2));
}

// Turn a saved canvas into what the engine needs. Webhook data goes into Start
export function getEngineFlow(id, data = {}) {
  const flow = loadFlows()[id];
  if (!flow) throw new Error(`Flow "${id}" was not found`);
  const nodes = flow.nodes.map((n) => ({
    id: n.id,
    type: n.data.type,
    params: n.data.type === 'start' ? { ...n.data.params, ...data } : n.data.params,
  }));
  return { nodes, edges: flow.edges };
}
