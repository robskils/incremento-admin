// Server half of the bot check (the page half is public/assets/js/form-check.js). Same file on all of Robin's sites.
// Needs the TURNSTILE_SECRET secret. Each answer works once, for one action, on this site's own address.
// Returns 'ok', 'bot' (missing, wrong or reused answer) or 'down' (Cloudflare could not be reached, or no secret set).
const URL_VERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

export async function checkForm(env, { token, action, hosts, ip }) {
  if (typeof token !== 'string' || !token || token.length > 2048) return 'bot';
  const secret = env.TURNSTILE_SECRET;
  if (!secret) { console.error('form check: TURNSTILE_SECRET is not set'); return 'down'; }
  let j;
  try {
    const body = new URLSearchParams({ secret, response: token });
    if (ip) body.set('remoteip', ip);
    const r = await fetch(URL_VERIFY, { method: 'POST', body, signal: AbortSignal.timeout(8000) });
    j = await r.json();
  } catch (e) { console.error('form check', e.message); return 'down'; }
  if (!j.success) {
    const codes = j['error-codes'] || [];
    if (codes.some((c) => /secret|internal-error/.test(c))) { console.error('form check', codes.join()); return 'down'; }
    return 'bot';
  }
  if (secret.startsWith('1x000')) return 'ok'; // Cloudflare's public test key, used only on this Mac
  return j.action === action && hosts.includes(j.hostname) ? 'ok' : 'bot';
}
