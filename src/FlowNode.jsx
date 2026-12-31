import { Handle, Position } from '@xyflow/react';

// What each node type looks like, and which settings it has
export const nodeInfo = {
  start: { title: 'Start', params: { name: 'Asha' } },
  schedule: { title: 'Every day', params: { time: '09:00', tasks: '- Drink water' } },
  message: { title: 'Write message', params: { text: 'Hi {{name}}!' } },
  approval: { title: 'Approval', params: {} },
  telegram: { title: 'Send to Telegram', params: { text: '{{message}}' } },
  ai: {
    title: 'AI message',
    params: { prompt: 'Write one friendly sentence to greet {{name}}. Reply with only that sentence.' },
  },
  email: {
    title: 'Send email',
    params: { to: '{{email}}', subject: 'Thank you for your review, {{name}}', text: '{{message}}' },
  },
  addSignature:{
    title: 'Add Signature',
    params: { sign: '- From Rutikas bot'}
  },
};

export default function FlowNode({ data, selected }) {
  const status = data.result?.status ?? 'idle';
  return (
    <div className={`node ${status} ${selected ? 'selected' : ''}`}>
      {!['start', 'schedule'].includes(data.type)  && <Handle type="target" position={Position.Left} />}
      <strong>{nodeInfo[data.type].title}</strong>
      <small>{status}{data.result?.tries > 1 && ` · ${data.result.tries} tries`}</small>
      {data.type !== 'telegram' && <Handle type="source" position={Position.Right} />}
    </div>
  );
}