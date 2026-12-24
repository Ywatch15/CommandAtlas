/**
 * rateLimit.js — Lightweight in-memory sliding-window rate limiter keyed by IP and/or account.
 * Zero extra dependencies. Exported store factory enables deterministic unit tests.
 */

import crypto from 'node:crypto';
import { getTrustedClientIp } from '@commandatlas/shared/security.js';

function hashKey(raw) {
  return crypto.createHash('sha256').update(String(raw)).digest('hex').slice(0, 24);
}

export function createRateLimiter({
  windowMs = 15 * 60 * 1000,
  maxIp = 30,
  maxAccount = 10,
  nowFn = () => Date.now(),
} = {}) {
  const buckets = new Map();

  function prune(list, cutoff) {
    let idx = 0;
    while (idx < list.length && list[idx] <= cutoff) idx += 1;
    return idx > 0 ? list.slice(idx) : list;
  }

  function checkAndRecord(key, limit, now) {
    const cutoff = now - windowMs;
    const prev = buckets.get(key) || [];
    const active = prune(prev, cutoff);
    if (active.length >= limit) {
      buckets.set(key, active);
      const retryAfterSec = Math.max(1, Math.ceil((active[0] + windowMs - now) / 1000));
      return { allowed: false, remaining: 0, retryAfterSec };
    }
    active.push(now);
    buckets.set(key, active);
    return { allowed: true, remaining: Math.max(0, limit - active.length), retryAfterSec: 0 };
  }

  function evaluate({ ip, account } = {}) {
    const now = nowFn();
    if (ip) {
      const ipRes = checkAndRecord(`ip:${hashKey(ip)}`, maxIp, now);
      if (!ipRes.allowed) return ipRes;
    }
    if (account) {
      const acctRes = checkAndRecord(
        `acct:${hashKey(String(account).trim().toLowerCase())}`,
        maxAccount,
        now
      );
      if (!acctRes.allowed) return acctRes;
    }
    return { allowed: true, remaining: maxIp, retryAfterSec: 0 };
  }

  function middleware(req, res, next) {
    const ip = getTrustedClientIp(req.headers, req.socket?.remoteAddress, {
      trustProxy: process.env.TRUST_PROXY === 'true',
    });
    const rawEmail = req.body && typeof req.body.email === 'string' ? req.body.email : undefined;
    const result = evaluate({ ip, account: rawEmail });
    if (!result.allowed) {
      res.setHeader('Retry-After', String(result.retryAfterSec));
      return res.status(429).json({
        error: 'Too many requests. Please wait a moment and try again.',
      });
    }
    return next();
  }

  return { evaluate, middleware, _buckets: buckets };
}
