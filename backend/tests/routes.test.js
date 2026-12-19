const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { app } = require('../server');

const requestJson = (port, path, { method = 'GET', body = null, headers = {} } = {}) =>
  new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path,
        method,
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, body: JSON.parse(data) });
          } catch {
            resolve({ status: res.statusCode, body: data });
          }
        });
      }
    );
    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });

test('Express API - health, auth guard, validation, and 404 handling', async () => {
  const srv = app.listen(0);
  const { port } = srv.address();

  try {
    const health = await requestJson(port, '/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.body.success, true);
    assert.equal(health.body.status, 'OK');

    const unauthAdmin = await requestJson(port, '/api/admin/dashboard');
    assert.equal(unauthAdmin.status, 401);
    assert.equal(unauthAdmin.body.success, false);

    const unauthDonor = await requestJson(port, '/api/donors/me/dashboard');
    assert.equal(unauthDonor.status, 401);

    const unauthInventory = await requestJson(port, '/api/inventory');
    assert.equal(unauthInventory.status, 401);

    const invalidLogin = await requestJson(port, '/api/auth/login', {
      method: 'POST',
      body: { email: 'not-an-email', password: '' },
    });
    assert.equal(invalidLogin.status, 400);
    assert.equal(invalidLogin.body.success, false);

    const missingRoute = await requestJson(port, '/api/nonexistent-endpoint');
    assert.equal(missingRoute.status, 404);
    assert.equal(missingRoute.body.success, false);
  } finally {
    await new Promise((resolve) => srv.close(resolve));
  }
});
