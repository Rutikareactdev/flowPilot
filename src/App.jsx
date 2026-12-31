import { useEffect, useState } from 'react';
import { ReactFlow, Background, Controls, addEdge, useNodesState, useEdgesState } from '@xyflow/react';
import FlowNode, { nodeInfo } from './FlowNode.jsx';
import Panel from './Panel.jsx';

const nodeTypes = { flowNode: FlowNode };

async function api(method, path, body) {
  const res = await fetch(`/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({ error: 'The server is not running' }));
  if (!res.ok) throw new Error(data.error);
  return data;
}

export default function App() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [flows, setFlows] = useState({});
  const [flowId, setFlowId] = useState('');
  const [run, setRun] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Do one server action, and show the error if it fails
  async function doAction(action) {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  }

  // Show one flow: its boxes, its lines and its last run
  async function openFlow(id) {
    const all = await api('GET', '/flows');
    const lastRun = await api('GET', `/flows/${id}/runs/latest`);
    setFlows(all);
    setFlowId(id);
    setNodes(all[id].nodes);
    setEdges(all[id].edges);
    setRun(lastRun);
  }

  // When the page opens, show the feedback flow
  useEffect(() => {
    doAction(() => openFlow('feedback'));
  }, []);

  // Save this flow first, then show the other one
  async function switchFlow(id) {
    await save();
    await openFlow(id);
  }

  // "Lead saver" gets the id "lead-saver", which is also used in its webhook address
  async function newFlow() {
    const name = window.prompt('Name of the new flow (letters and numbers)')?.trim();
    if (!name) return;
    const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    if (!id) throw new Error('Use letters or numbers in the name');
    if (flows[id]) throw new Error('You already have a flow with this name');
    await save();
    await api('PUT', `/flows/${id}`, { name, nodes: [], edges: [] });
    await openFlow(id);
  }

  function addNode(type) {
    const position = { x: 40 + nodes.length * 220, y: 150 };
    const data = { type, params: { ...nodeInfo[type].params } };
    setNodes([...nodes, { id: crypto.randomUUID(), type: 'flowNode', position, data }]);
  }

  function changeParam(id, key, value) {
    setNodes(nodes.map((n) =>
      n.id === id ? { ...n, data: { ...n.data, params: { ...n.data.params, [key]: value } } } : n
    ));
  }

  const save = () => api('PUT', `/flows/${flowId}`, { name: flows[flowId].name, nodes, edges });

  async function saveAndRun() {
    await save();
    setRun(await api('POST', `/flows/${flowId}/runs`));
  }

  const decide = (decision) =>
    doAction(async () => setRun(await api('POST', `/runs/${run.id}/decide`, { decision })));

  // Give each node its result, so it can show its colour
  const shownNodes = nodes.map((n) => ({ ...n, data: { ...n.data, result: run?.results[n.id] } }));

  return (
    <div className="app">
      <header>
        <select disabled={busy} value={flowId} onChange={(e) => doAction(() => switchFlow(e.target.value))}>
          {Object.entries(flows).map(([id, flow]) => <option key={id} value={id}>{flow.name}</option>)}
        </select>
        <button disabled={busy || !flowId} onClick={() => doAction(newFlow)}>+ New flow</button>
        {Object.entries(nodeInfo).map(([type, info]) => (
          <button key={type} onClick={() => addNode(type)}>+ {info.title}</button>
        ))}
        <span />
        <button disabled={busy || !flowId} onClick={() => doAction(save)}>Save</button>
        <button disabled={busy || nodes.length === 0} className="run" onClick={() => doAction(saveAndRun)}>{busy ? 'Working…' : 'Run'}</button>
      </header>
      <main>
        <ReactFlow
          nodes={shownNodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={(connection) => setEdges((old) => addEdge(connection, old))}
        >
          <Background />
          <Controls />
        </ReactFlow>
      </main>
      <Panel
        node={nodes.find((n) => n.selected)}
        run={run}
        error={error}
        busy={busy}
        onChange={changeParam}
        onDecide={decide}
      />
    </div>
  );
}