import { nodeInfo } from './FlowNode.jsx';

export default function Panel({ node, run, error, busy, onChange, onDecide }) {
  const results = Object.values(run?.results ?? {});
  const waiting = results.find((r) => r.status === 'waiting');
  const errors = results.filter((r) => r.status === 'error');

  return (
    <aside>
      <h3>Settings</h3>
      {!node && <p>Click a node to edit it.</p>}
      {node && <p><b>{nodeInfo[node.data.type].title}</b></p>}
      {node && Object.entries(node.data.params).map(([key, value]) => (
        <label key={key}>
          {key}
          {key === 'time'
            ? <input type="time" value={value} onChange={(e) => onChange(node.id, key, e.target.value)} />
            : <textarea rows="3" value={value} onChange={(e) => onChange(node.id, key, e.target.value)} />}
        </label>
      ))}

      <h3>Last run</h3>
      <p>{run ? run.status : 'Not run yet'}</p>
      {waiting && (
        <div className="approval">
                    {waiting.output.email && <p><b>To:</b> {waiting.output.email}</p>}
          <p>Approve this?</p>
          <pre>{waiting.output.message ?? JSON.stringify(waiting.output, null, 2)}</pre>
          <button disabled={busy} onClick={() => onDecide('approve')}>Approve</button>
          <button disabled={busy} onClick={() => onDecide('reject')}>Reject</button>
        </div>
      )}
      {errors.map((r, i) => <p key={i} className="error">{r.error}</p>)}
      {error && <p className="error">{error}</p>}
    </aside>
  );
}