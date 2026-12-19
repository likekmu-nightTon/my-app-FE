// Metro의 실제 개발용 중계 경로를 거친다. Google 쪽은 가짜 응답만 사용한다.
const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { once } = require('node:events');

async function serve(handler, test) {
  const server = createServer(handler);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    await test('http://127.0.0.1:' + server.address().port);
  } finally {
    server.close();
    server.closeAllConnections();
  }
}

module.exports = async function proxy(createApi, port, month, check) {
  const upstream = 'http://127.0.0.1:' + port;
  process.env.MONEYPLAN_API_ORIGIN = upstream;
  const { enhanceMiddleware } = require('../metro.config.js').server;
  const fallback = (_req, res) => res.writeHead(404).end();
  const viaMetro = (origin, test) => {
    process.env.MONEYPLAN_API_ORIGIN = origin;
    return serve(enhanceMiddleware(fallback, {}), (url) => test(createApi(url, month, true), url));
  };
  const cursor = 'next+a/b=&c';
  const requests = [];
  await serve((req, res) => {
    const url = new URL(req.url, upstream);
    requests.push([url.pathname, url.searchParams.get('pageToken'), req.headers.authorization]);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ version: 0, items: [], nextPageToken: url.search ? null : cursor }));
  }, (mock) => viaMetro(mock, async (api, url) => {
    const first = await api.calendar('test-only');
    const last = await api.calendar('test-only', first.nextPageToken);
    assert.equal(last.nextPageToken, null);
    const path = '/api/v1/months/' + month;
    const auth = { Authorization: 'Bearer test-only' };
    const blocked = await fetch(url + path + '/calendar/google', { headers: auth });
    assert.equal(blocked.status, 403);
    await fetch(url + path + '/finance', { headers: { ...auth, 'X-MoneyPlan-Client': 'dev' } });
    assert.deepEqual(requests, [
      [path + '/calendar/google', null, auth.Authorization],
      [path + '/calendar/google', cursor, auth.Authorization],
      [path + '/finance', null, undefined],
    ]);
  }));
  await viaMetro('http://example.invalid', async (api) => {
    await assert.rejects(api.calendar('test-only'), { code: 'HTTPS_REQUIRED' });
  });
  console.log('개발 프록시 · 캘린더 페이지와 인증 헤더 검증 통과');
  await viaMetro(upstream, check);
};
