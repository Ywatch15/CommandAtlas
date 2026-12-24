/**
 * mail.js — Pluggable email provider adapter (console | resend | smtp).
 * Defaults to "console" in development so local flows work without external credentials.
 */

const VALID_PROVIDERS = new Set(['console', 'resend', 'smtp']);

export function resolveEmailProvider(raw = process.env.EMAIL_PROVIDER) {
  const value = (raw || 'console').trim().toLowerCase();
  if (!VALID_PROVIDERS.has(value)) {
    throw new Error(`Invalid EMAIL_PROVIDER "${raw}". Expected one of: console, resend, smtp.`);
  }
  return value;
}

/**
 * Sends a transactional email via the configured EMAIL_PROVIDER.
 * Never throws secrets into logs in production.
 * @param {{ to: string, subject: string, text: string, html?: string }} message
 */
export async function sendMail({ to, subject, text, html }) {
  const provider = resolveEmailProvider();
  const from = process.env.EMAIL_FROM || 'no-reply@commandatlas.local';

  if (provider === 'console') {
    if (process.env.NODE_ENV !== 'test') {
      console.log(`[MAIL:console] to=${to} from=${from} subject="${subject}"\n${text}`);
    }
    return { ok: true, provider: 'console' };
  }

  if (provider === 'resend') {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      throw new Error('RESEND_API_KEY is required when EMAIL_PROVIDER=resend');
    }
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from, to, subject, text, html: html || undefined }),
    });
    if (!res.ok) {
      throw new Error(`Resend API error: ${res.status}`);
    }
    return { ok: true, provider: 'resend' };
  }

  // smtp provider hook (expects SMTP_HOST / SMTP_PORT / SMTP_USER / SMTP_PASS or external relay)
  if (provider === 'smtp') {
    const host = process.env.SMTP_HOST;
    if (!host) {
      throw new Error('SMTP_HOST is required when EMAIL_PROVIDER=smtp');
    }
    throw new Error(
      'SMTP transport requires configuring nodemailer or using EMAIL_PROVIDER=resend.'
    );
  }

  return { ok: false, provider };
}
