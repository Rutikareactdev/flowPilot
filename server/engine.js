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
        const output = await type.run(input, fillParams(node.params, input));
        results[node.id] = { status: type.pauses ? 'waiting' : 'done', output }; // NEW
      } catch (err) {
        results[node.id] = { status: 'error', error: err.message };
      }
    }
    return results;
  }