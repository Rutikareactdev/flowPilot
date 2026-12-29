// These mean we never reached Telegram, so nothing was sent
const NOT_CONNECTED = ['ENOTFOUND', 'EAI_AGAIN', 'ECONNREFUSED', 'ENETUNREACH', 'UND_ERR_CONNECT_TIMEOUT'];

export async function callTelegram(method, body = {}) {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    if (!token) throw new Error('TELEGRAM_BOT_TOKEN is missing in .env');
  
    let res;
    try {
      res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(10000),
      });
    } catch (err) {
      const error = new Error('Could not get an answer from Telegram');
      error.canRetry = NOT_CONNECTED.includes(err.cause?.code);
      throw error;
    }

    const data = await res.json();
    if (!data.ok) {
      const error = new Error(`Telegram: ${data.description}`);
      // 429 = "too many messages, wait a few seconds"
      error.waitSeconds = data.parameters?.retry_after;
      error.canRetry = res.status === 429 && error.waitSeconds <= 10;
      throw error;
    }
    return data.result;
  }
  
  export async function sendMessage(text) {
    const chatId = process.env.TELEGRAM_CHAT_ID;
    if (!chatId) throw new Error('TELEGRAM_CHAT_ID is missing in .env');
    return callTelegram('sendMessage', { chat_id: chatId, text });
  }