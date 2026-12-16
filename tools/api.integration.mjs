import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';
import { URI } from 'otpauth';

export const integrationTestName = 'IAM, isolation des projets REST et GraphQL et cycle des identifiants';

export async function testApiIntegration({ onTestFinished, signal }) {
  const mailbox = await startTestSmtp(onTestFinished);
  const server = spawn(process.execPath, ['dist/apps/backend/nest-app/main.js'], {
    env: {
      ...process.env, API_PORT: '0', NO_COLOR: '1', NODE_ENV: 'test',
      IAM_SMTP_URL: mailbox.url, IAM_MAIL_FROM: 'no-reply@example.test',
      IAM_TOTP_KEY: randomBytes(32).toString('hex'),
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  onTestFinished(async () => {
    if (server.pid && server.exitCode === null && server.signalCode === null) {
      const exit = once(server, 'exit');
      server.kill();
      await exit;
    }
  });

  const base = await new Promise((resolve, reject) => {
    let log = '';
    const capture = (chunk) => {
      log += chunk;
      const match = log.match(/API disponible sur (http:\/\/127\.0\.0\.1:\d+)/);
      if (match) resolve(match[1]);
    };
    server.stdout.on('data', capture);
    server.stderr.on('data', capture);
    server.once('error', reject);
    server.once('exit', (code) => reject(new Error('Nest a quitté (' + code + ')\n' + log)));
    signal.addEventListener('abort', () => reject(signal.reason), { once: true });
  });

  async function request(path, payload, token, { method, key } = {}) {
    const response = await fetch(base + path, {
      method: method ?? (payload === undefined ? 'GET' : 'POST'),
      headers: {
        ...(payload !== undefined && { 'content-type': 'application/json' }),
        ...(token && { authorization: 'Bearer ' + token }),
        ...(key && { 'x-api-key': key }),
      },
      body: payload === undefined ? undefined : JSON.stringify(payload),
      signal,
    });
    const content = await response.text();
    return { status: response.status, body: content ? JSON.parse(content) : undefined };
  }

  const credentials = {
    email: randomUUID() + '@example.test',
    password: 'test-local-' + randomUUID(),
  };
  assert.equal((await request('/api/auth/register', { ...credentials, email: 'invalide' })).status, 400);
  const registered = await request('/api/auth/register', credentials);
  assert.equal(registered.status, 201, JSON.stringify(registered.body));
  assert.equal((await request('/api/auth/register', credentials)).status, 409);
  assert.equal((await request('/api/auth/login', { ...credentials, password: 'incorrect-12345' })).status, 401);
  const login = await request('/api/auth/login', { ...credentials, email: credentials.email.toUpperCase() });
  assert.equal(login.status, 200);
  const token = login.body.accessToken;
  const refreshToken = login.body.refreshToken;
  const themePath = '/api/me/theme-color';
  const put = { method: 'PUT' };
  assert.equal((await request(themePath, { themeColor: 'purple' }, undefined, put)).status, 401);
  assert.equal((await request(themePath, { themeColor: 'invalid' }, token, put)).status, 400);
  assert.equal((await request(themePath, { themeColor: 'purple' }, token, put)).status, 204);
  assert.equal((await request('/api/projects', undefined, refreshToken)).status, 401);
  const rotations = await Promise.all([
    request('/api/auth/refresh-tokens', { refreshToken }),
    request('/api/auth/refresh-tokens', { refreshToken }),
  ]);
  assert.deepEqual(rotations.map(({ status }) => status).sort(), [200, 401]);
  assert.equal((await request('/api/projects')).status, 401);
  assert.equal((await request('/graphql', { query: '{ projects { id } }' })).body.errors[0].extensions.code, 'UNAUTHENTICATED');

  const created = await request('/graphql', {
    query: 'mutation { createProject(name: "  Démo  ") { id name owner { email } } }',
  }, token);
  assert.equal(created.status, 200);
  assert.equal(created.body.errors, undefined, JSON.stringify(created.body));
  const project = created.body.data.createProject;
  assert.equal(project.name, 'Démo');
  assert.equal(project.owner.email, credentials.email);
  assert.deepEqual((await request('/api/projects', undefined, token)).body, [{ id: project.id, name: 'Démo' }]);

  const second = await request('/api/auth/register', { ...credentials, email: 'other-' + credentials.email });
  assert.equal(second.status, 201);
  const otherLogin = await request('/api/auth/login', { ...credentials, email: 'other-' + credentials.email });
  assert.equal(otherLogin.status, 200);
  assert.equal(otherLogin.body.themeColor, undefined);
  assert.deepEqual((await request('/api/projects', undefined, second.body.accessToken)).body, []);
  const list = await request('/graphql', { query: '{ projects { id name owner { email } } }' }, token);
  assert.deepEqual(list.body.data.projects, [project]);
  assert.equal((await request('/api/health')).body.status, 'ok');
  assert.equal((await request('/docs-json')).body.openapi.startsWith('3.'), true);

  assert.equal((await request('/api/auth/api-keys', {}, token)).status, 403);
  assert.equal((await request('/api/auth/account-validation/request', {}, token)).status, 202);
  const validation = await mailbox.nextToken(signal);
  assert.equal((await request('/api/auth/reset-password', {
    token: validation, password: 'wrong-token-purpose',
  })).status, 400);
  assert.equal((await request('/api/auth/account-validation/confirm', { token: validation })).status, 204);
  assert.equal((await request('/api/auth/account-validation/confirm', { token: validation })).status, 400);

  const firstKey = await request('/api/auth/api-keys', {}, token);
  assert.equal(firstKey.status, 201);
  const { key, id } = firstKey.body;
  assert.equal((await request('/api/projects', undefined, undefined, { key })).status, 200);
  assert.equal((await request('/api/users', undefined, undefined, { key })).status, 401);
  assert.equal((await request('/api/auth/api-keys', {}, undefined, { key })).status, 401);
  const keys = await request('/api/auth/api-keys', undefined, token);
  assert.equal(keys.body[0].uuid, id);
  assert.equal('key' in keys.body[0], false);
  assert.equal((await request('/api/auth/api-keys/' + id, undefined, second.body.accessToken, { method: 'DELETE' })).status, 404);
  assert.equal((await request('/api/auth/api-keys/' + id, undefined, token, { method: 'DELETE' })).status, 204);
  assert.equal((await request('/api/projects', undefined, undefined, { key })).status, 401);

  const enrollment = await request('/api/auth/2fa/start', { password: credentials.password }, token);
  assert.equal(enrollment.status, 200);
  const totp = URI.parse(enrollment.body.uri);
  const previous = totp.generate({ timestamp: Date.now() - 30_000 });
  const confirmation = { enrollment: enrollment.body.enrollment, code: previous };
  assert.equal((await request('/api/auth/2fa/confirm', confirmation, token)).status, 204);
  assert.equal((await request('/api/projects', undefined, token)).status, 401);
  assert.equal((await request('/api/auth/login', credentials)).status, 401);
  const code = totp.generate();
  const mfa = await request('/api/auth/login', { ...credentials, code });
  assert.equal(mfa.status, 200);
  assert.equal(mfa.body.themeColor, 'purple');
  assert.equal((await request('/api/auth/login', { ...credentials, code })).status, 401);

  const keyBeforeReset = await request('/api/auth/api-keys', {}, mfa.body.accessToken);
  assert.equal(keyBeforeReset.status, 201);
  assert.equal((await request('/api/auth/forgot-password', { email: credentials.email })).status, 202);
  const reset = await mailbox.nextToken(signal);
  const replacement = { token: reset, password: 'reset-local-' + randomUUID() };
  const resets = await Promise.all([1, 2].map(() => request('/api/auth/reset-password', replacement)));
  assert.deepEqual(resets.map(({ status }) => status).sort(), [204, 400]);
  assert.equal((await request('/api/projects', undefined, mfa.body.accessToken)).status, 401);
  assert.equal((await request('/api/auth/refresh-tokens', { refreshToken: mfa.body.refreshToken })).status, 401);
  assert.equal((await request('/api/projects', undefined, undefined, { key: keyBeforeReset.body.key })).status, 401);
  const nextCode = totp.generate({ timestamp: Date.now() + 30_000 });
  assert.equal((await request('/api/auth/login', { ...credentials, code: nextCode })).status, 401);
  assert.equal((await request('/api/auth/login', {
    email: credentials.email, password: replacement.password, code: nextCode,
  })).status, 200);
}

async function startTestSmtp(onTestFinished) {
  const messages = [];
  const clients = new Set();
  const server = createServer((socket) => {
    clients.add(socket);
    socket.on('close', () => clients.delete(socket));
    socket.setEncoding('utf8');
    socket.write('220 test SMTP\r\n');
    let partial = '';
    let message = null;
    socket.on('data', (chunk) => {
      partial += chunk;
      let end;
      while ((end = partial.indexOf('\r\n')) >= 0) {
        const line = partial.slice(0, end);
        partial = partial.slice(end + 2);
        if (message !== null) {
          if (line === '.') {
            messages.push(message);
            message = null;
            socket.write('250 queued\r\n');
          } else {
            message += line + '\r\n';
          }
        } else if (line.startsWith('DATA')) {
          message = '';
          socket.write('354 write message\r\n');
        } else if (line.startsWith('QUIT')) {
          socket.end('221 bye\r\n');
        } else {
          socket.write('250 test SMTP\r\n');
        }
      }
    });
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  onTestFinished(async () => {
    for (const client of clients) client.destroy();
    await new Promise((resolve) => server.close(resolve));
  });
  return {
    url: 'smtp://127.0.0.1:' + server.address().port,
    async nextToken(signal) {
      for (let attempt = 0; attempt < 50; attempt++) {
        const message = messages.shift();
        if (message) {
          const token = message.replace(/=\r\n/g, '').match(/\b[a-f0-9]{64}\b/)?.[0];
          assert.ok(token, 'Le courriel doit contenir un jeton.');
          return token;
        }
        await delay(50, undefined, { signal });
      }
      assert.fail('Le SMTP de test n’a reçu aucun courriel.');
    },
  };
}
