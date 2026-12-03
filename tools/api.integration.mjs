import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';

export const integrationTestName = 'authentification, relation GraphQL et lecture REST isolée par compte';

export async function testApiIntegration({ onTestFinished, signal }) {
  const server = spawn(process.execPath, ['dist/apps/backend/nest-app/main.js'], {
    env: { ...process.env, API_PORT: '0', NO_COLOR: '1' },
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

  async function request(path, payload, token) {
    const response = await fetch(base + path, {
      method: payload === undefined ? 'GET' : 'POST',
      headers: {
        ...(payload !== undefined && { 'content-type': 'application/json' }),
        ...(token && { authorization: 'Bearer ' + token }),
      },
      body: payload === undefined ? undefined : JSON.stringify(payload),
      signal,
    });
    return { status: response.status, body: await response.json() };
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
  assert.deepEqual((await request('/api/projects', undefined, second.body.accessToken)).body, []);
  const list = await request('/graphql', { query: '{ projects { id name owner { email } } }' }, token);
  assert.deepEqual(list.body.data.projects, [project]);
  assert.equal((await request('/api/health')).body.status, 'ok');
  assert.equal((await request('/docs-json')).body.openapi.startsWith('3.'), true);
}
