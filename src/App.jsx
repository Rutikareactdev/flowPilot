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

  // When the page opens, load the saved canvas and the last run
  useEffect(() => {
    doAction(async () => {
      const flow = await api('GET', '/flow');
      if (flow) {
        setNodes(flow.nodes);
        setEdges(flow.edges);
      }
      setRun(await api('GET', '/runs/latest'));
    });
  }, []);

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

  const save = () => api('PUT', '/flow', { nodes, edges });

  async function saveAndRun() {
    await save();
    // The engine needs only id, type and params, not positions
    setRun(await api('POST', '/runs', {
      nodes: nodes.map((n) => ({ id: n.id, type: n.data.type, params: n.data.params })),
      edges: edges.map((e) => ({ source: e.source, target: e.target })),
    }));
  }

  const decide = (decision) =>
    doAction(async () => setRun(await api('POST', `/runs/${run.id}/decide`, { decision })));

  // Give each node its result, so it can show its colour
  const shownNodes = nodes.map((n) => ({ ...n, data: { ...n.data, result: run?.results[n.id] } }));

  return (
    <div className="app">
      <header>
        {Object.entries(nodeInfo).map(([type, info]) => (
          <button key={type} onClick={() => addNode(type)}>+ {info.title}</button>
        ))}
        <span />
        <button disabled={busy} onClick={() => doAction(save)}>Save</button>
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