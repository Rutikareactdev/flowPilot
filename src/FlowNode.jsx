import { Handle, Position } from '@xyflow/react';

// What each node type looks like, and which settings it has
export const nodeInfo = {
  start: { title: 'Start', params: { name: 'Asha' } },
  message: { title: 'Write message', params: { text: 'Hi {{name}}!' } },
  approval: { title: 'Approval', params: {} },
  telegram: { title: 'Send to Telegram', params: { text: '{{message}}' } },
};

export default function FlowNode({ data, selected }) {
  const status = data.result?.status ?? 'idle';
  return (
    <div className={`node ${status} ${selected ? 'selected' : ''}`}>
      {data.type !== 'start' && <Handle type="target" position={Position.Left} />}
      <strong>{nodeInfo[data.type].title}</strong>
      <small>{status}</small>
      {data.type !== 'telegram' && <Handle type="source" position={Position.Right} />}
    </div>
  );
}