// Local development only. The upstream origin stays in the Node process.
const { getDefaultConfig } = require('expo/metro-config');
const { readFileSync } = require('node:fs');
const { homedir } = require('node:os');
const { join } = require('node:path');
const { parseEnv } = require('node:util');

const config = getDefaultConfig(__dirname);
const enhance = config.server.enhanceMiddleware;
const local = join(process.env.LOCALAPPDATA || join(homedir(), '.config'), 'MoneyPlan', '.env.local');
function getOrigin() {
  if (process.env.MONEYPLAN_API_ORIGIN) return process.env.MONEYPLAN_API_ORIGIN;
  try {
    return parseEnv(readFileSync(local, 'utf8')).MONEYPLAN_API_ORIGIN;
  } catch (e) {
    if (e.code !== 'ENOENT') throw e;
  }
}

const endpoints =
  /^\/api\/v1\/months\/\d{4}-(0[1-9]|1[0-2])\/(home|sample|finance|plan(\/preview)?|adjustments|(expenses|incomes|fixed-expenses)(\/\d+)?|events(\/preview|\/\d+(\/settlement(\/preview)?)?)?|goals(\/\d+(\/(primary|history|deposits|tips))?)?|auto-saving(\/execute)?|savings\/(tips|comparison)|records(\?filter=(ALL|INCOME|EXPENSE))?|calendar\/google(\?pageToken=[^&#\s]{1,4096})?)$/;

config.server.enhanceMiddleware = (middleware, server) => {
  const next = enhance ? enhance(middleware, server) : middleware;
  const origin = getOrigin() || 'http://127.0.0.1:8080';
  return async (req, res, done) => {
    if (!endpoints.test(req.url)) return next(req, res, done);
    const peer = req.socket.remoteAddress;
    const host = req.headers.host || '';
    const localHost = /^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/i.test(host);
    const sameOrigin = !req.headers.origin || req.headers.origin === 'http://' + host;
    const allowed = ['GET', 'POST', 'PUT', 'DELETE'].includes(req.method);
    if (
      !['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(peer) ||
      !localHost ||
      !sameOrigin ||
      !allowed ||
      req.headers['x-moneyplan-client'] !== 'dev'
    ) {
      res.writeHead(403).end();
      return;
    }
    try {
      const headers = {};
      for (const key of ['x-plan-version', 'content-type']) {
        if (req.headers[key]) headers[key] = req.headers[key];
      }
      const target = new URL(req.url, origin);
      if (target.pathname.endsWith('/calendar/google')) {
        if (req.method !== 'GET' || !req.headers.authorization?.startsWith('Bearer ')) {
          res.writeHead(401, { 'Content-Type': 'application/json' });
          return res.end(JSON.stringify({ code: 'CALENDAR_AUTH', message: 'Google 인증이 필요해요.' }));
        }
        if (target.protocol !== 'https:' && !['localhost', '127.0.0.1', '[::1]'].includes(target.hostname)) {
          res.writeHead(403, { 'Content-Type': 'application/json' });
          return res.end(JSON.stringify({ code: 'HTTPS_REQUIRED', message: '캘린더 연결에는 HTTPS가 필요해요.' }));
        }
        headers.authorization = req.headers.authorization;
      }
      const response = await fetch(target, {
        method: req.method,
        headers,
        redirect: 'error',
        signal: AbortSignal.timeout(12000),
        ...(['POST', 'PUT'].includes(req.method) && { body: req, duplex: 'half' }),
      });
      if (!response.headers.get('content-type')?.includes('application/json')) throw Error();
      const json = await response.text();
      res.writeHead(response.status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(json);
    } catch {
      res.writeHead(502, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ code: 'NETWORK', message: '서버에 연결할 수 없어요.', field: null }));
    }
  };
};
module.exports = config;
