import { nodeTypes } from './nodes.js';

export function sortNodes(nodes, edges) {
  const sorted = [];
  const waiting = [...nodes];

  while (waiting.length > 0) {
    const index = waiting.findIndex((node) =>
      edges
        .filter((e) => e.target === node.id)
        .every((e) => sorted.some((done) => done.id === e.source))
    );
    if (index === -1) throw new Error('Nodes are connected in a loop');
    sorted.push(waiting.splice(index, 1)[0]);
  }
  return sorted;
}

export function fillTemplate(text, data) {
    return text.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, key) => {
      if (data[key] === undefined) throw new Error(`"${key}" was not found in the data`);
      return data[key];
    });
  }
  
  function fillParams(params, data) {
    const filled = {};
    for (const [key, value] of Object.entries(params)) {
      filled[key] = typeof value === 'string' ? fillTemplate(value, data) : value;
    }
    return filled;
  }

  const wait = (seconds) => new Promise((resolve) => setTimeout(resolve, seconds * 1000));

  // Try up to 3 times, but only when the error says it is safe
  async function runWithRetry(work) {
    for (let tries = 1; ; tries++) {
      try {
        return { output: await work(), tries };
      } catch (err) {
        err.tries = tries;
        if (!err.canRetry || tries === 3) throw err;
        await wait(err.waitSeconds ?? tries); // 1 second, then 2 seconds
      }
    }
  }

  export async function runFlow({ nodes, edges }, savedResults = {}) { // NEW
    const results = { ...savedResults }; // NEW
  
    for (const node of sortNodes(nodes, edges)) {
      if (results[node.id]) continue; // NEW: already ran before the pause
  
      const parents = edges.filter((e) => e.target === node.id).map((e) => results[e.source]);
      if (parents.some((p) => !p || p.status === 'waiting')) continue; // NEW: not its turn yet
  
      if (parents.some((p) => p.status !== 'done')) {
        results[node.id] = { status: 'skipped' };
        continue;
      }
  
      const input = Object.assign({}, ...parents.map((p) => p.output));
      try {
        const type = nodeTypes[node.type];
        if (!type) throw new Error(`Unknown node type: ${node.type}`);
        const params = fillParams(node.params, input);
        const { output, tries } = await runWithRetry(() => type.run(input, params));
        results[node.id] = { status: type.pauses ? 'waiting' : 'done', output, tries }; // NEW
      } catch (err) {
        results[node.id] = { status: 'error', error: err.message, tries: err.tries };
      }
    }
    return results;
  }