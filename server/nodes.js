import { sendMessage } from './telegram.js';
export const nodeTypes = {
    start: {
      run: (input, params) => params.data,
    },
    message: {
      run: (input, params) => ({ ...input, message: params.text }),
    },
    telegram: {
        run: async (input, params) => {
          const sent = await sendMessage(params.text);
          return { ...input, messageId: sent.message_id };
        },
      },
      approval: {
        pauses: true,
        run: (input) => input,
      },
  };