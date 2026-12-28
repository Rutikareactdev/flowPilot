import { startRun } from './runs.js';

const flow = {
  nodes: [
    { id: 'n1', type: 'start', params: { data: { name: 'Asha' } } },
    { id: 'n2', type: 'message', params: { text: 'Hi {{name}}!' } },
    { id: 'n3', type: 'approval', params: {} },
    { id: 'n4', type: 'telegram', params: { text: '{{message}}' } },
  ],
  edges: [
    { source: 'n1', target: 'n2' },
    { source: 'n2', target: 'n3' },
    { source: 'n3', target: 'n4' },
  ],
};

const run = await startRun(flow);
console.log(run.results);
console.log(`Run ${run.id} is ${run.status}`);