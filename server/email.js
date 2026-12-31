export async function sendEmail({ to, subject, text }) {
    const key = process.env.RESEND_API_KEY;
    if (!key) throw new Error('RESEND_API_KEY is missing in .env');
  
    let res;
    try {
      res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM ?? 'Customer Care <onboarding@resend.dev>',
          to,
          subject,
          text,
        }),
        signal: AbortSignal.timeout(10000),
      });
    } catch (err) {
      throw new Error(`Could not reach the email service (${err.cause?.code ?? err.name})`);
    }
  
    const data = await res.json();
    if (!res.ok) throw new Error(`Email: ${data.message}`);
    return data.id;
  }