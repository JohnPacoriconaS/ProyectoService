import { Client } from 'pg';

const configuredUrl = process.env.DATABASE_URL;
if (!configuredUrl) throw new Error('DATABASE_URL is required.');

let target;
try {
  target = new URL(configuredUrl);
} catch {
  throw new Error('DATABASE_URL is invalid.');
}

if (
  !['postgres:', 'postgresql:'].includes(target.protocol) ||
  !['127.0.0.1', 'localhost', '::1'].includes(target.hostname) ||
  target.port !== '55432' ||
  decodeURIComponent(target.pathname.slice(1)) !== 'upea_test' ||
  decodeURIComponent(target.username) !== 'upea_test'
) {
  throw new Error('Refusing to start the local app unless DATABASE_URL targets loopback upea_test with role upea_test.');
}

const client = new Client({ connectionString: configuredUrl, connectionTimeoutMillis: 3000 });
try {
  await client.connect();
  const { rows } = await client.query('SELECT current_database() AS database, current_user AS role, inet_server_port() AS port');
  const identity = rows[0];
  if (identity?.database !== 'upea_test' || identity.role !== 'upea_test' || identity.port !== 5432) {
    throw new Error('Connected PostgreSQL identity does not match isolated upea_test.');
  }
  process.stdout.write('PostgreSQL target verified: local upea_test.\n');
} finally {
  await client.end().catch(() => undefined);
}
