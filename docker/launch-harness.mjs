import http from 'node:http';
import { spawn } from 'node:child_process';

const [host, ...args] = process.argv.slice(2);
const servers = [];
let child;
let stopping = false;

// The subscription plugin listens on loopback; nginx can only reach the private IP.
for (const port of [1455, 1457]) {
  const server = http.createServer((request, response) => {
    if (request.url.split('?', 1)[0] !== '/auth/callback') {
      response.writeHead(404).end();
      return;
    }
    if (request.method !== 'GET') {
      response.writeHead(405, { Allow: 'GET' }).end();
      return;
    }
    const upstream = http.request({
      hostname: '127.0.0.1', port, path: request.url, method: 'GET', agent: false,
      headers: { Host: `localhost:${port}` },
    }, (reply) => {
      response.writeHead(reply.statusCode, reply.headers);
      reply.pipe(response);
      reply.on('error', () => response.destroy());
    });
    upstream.setTimeout(15000, () => upstream.destroy());
    upstream.on('error', () => {
      if (!response.headersSent) response.writeHead(502).end();
      else response.destroy();
    });
    response.on('close', () => upstream.destroy());
    upstream.end();
  });
  server.maxConnections = 32;
  server.requestTimeout = 10000;
  server.headersTimeout = 10000;
  servers.push(server);
}

function closeRelays() {
  for (const server of servers) {
    server.close();
    server.closeAllConnections();
  }
}

function stop(signal) {
  if (stopping) return;
  stopping = true;
  closeRelays();
  if (child) {
    child.kill(signal);
    setTimeout(() => child.kill('SIGKILL'), 8000).unref();
  }
}

process.on('SIGTERM', () => stop('SIGTERM'));
process.on('SIGINT', () => stop('SIGINT'));

try {
  await Promise.all(servers.map((server, index) => new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen([11455, 11457][index], host, resolve);
  })));
  if (!stopping) {
    child = spawn('/opt/dsh/node_modules/.bin/dsh', [...args, '--host', host], {
      stdio: 'inherit',
    });
    child.on('error', () => {
      console.error('Harness could not start');
      closeRelays();
      process.exitCode = 1;
    });
    child.on('exit', (code, signal) => {
      closeRelays();
      process.exitCode = code ?? (signal === 'SIGINT' ? 130 : 143);
    });
  }
} catch {
  // Never log request URLs or upstream errors: they can contain OAuth credentials.
  console.error('OAuth callback relay could not start');
  closeRelays();
  process.exitCode = 1;
}
