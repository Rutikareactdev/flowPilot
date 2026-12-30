const MODEL = process.env.AI_MODEL ?? 'gemini-3.8-flash';

export async function askAI(prompt) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY is missing');

  let res;
  try {
    res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
      signal: AbortSignal.timeout(60000),
    });
  } catch(err) {
    throw new Error(`Could not get an answer from the AI (${err.cause?.code ?? err.name})`);
  }

  const data = await res.json();
  if (!res.ok) {
    const error = new Error(`AI: ${data.error?.message}`);
    // Busy or too many requests. Asking an AI again is safe: nothing was sent to anyone
    error.canRetry = res.status === 429 || res.status === 503;
    throw error;
  }

  const parts = data.candidates?.[0]?.content?.parts ?? [];
  const text = parts.map((part) => part.text ?? '').join('').trim();
  if (!text) throw new Error('The AI returned an empty message');
  return text;
}