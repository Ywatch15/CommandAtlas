// eslint-disable-next-line no-control-regex
const CONTROL_CHARS_RE = /[\u0000-\u001f\u007f]/;

export function csrfProtection(req, res, next) {
  // Safe HTTP methods do not require CSRF token
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }

  const token = req.headers['x-csrf-token'];
  // Reject mutating request if CSRF token header is missing or malformed
  if (
    typeof token !== 'string' ||
    token.trim().length < 8 ||
    token.length > 256 ||
    CONTROL_CHARS_RE.test(token)
  ) {
    return res.status(403).json({ error: 'CSRF token missing or invalid' });
  }

  next();
}
