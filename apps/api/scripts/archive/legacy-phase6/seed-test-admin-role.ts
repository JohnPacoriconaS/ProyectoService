import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';

const EXPECTED_DATABASE = 'upea_test';
const EXPECTED_ROLE = 'upea_test';

function getIsolatedTestDatabaseUrl(): string {
  const target = process.env.ADMIN_BOOTSTRAP_DATABASE_URL;
  if (process.env.NODE_ENV !== 'test' || !process.argv.includes('--confirm-test-db') || !target) {
    throw new Error(
      'Se requiere NODE_ENV=test, ADMIN_BOOTSTRAP_DATABASE_URL y --confirm-test-db.',
    );
  }

  let parsed: URL;
  try {
    parsed = new URL(target);
  } catch {
    throw new Error('ADMIN_BOOTSTRAP_DATABASE_URL no es una URL válida.');
  }

  const databaseName = decodeURIComponent(parsed.pathname.replace(/^\//, ''));
  const databaseUser = decodeURIComponent(parsed.username);
  if (
    !['postgres:', 'postgresql:'].includes(parsed.protocol) ||
    !['localhost', '127.0.0.1', '::1'].includes(parsed.hostname.toLowerCase()) ||
    databaseName !== EXPECTED_DATABASE ||
    databaseUser !== EXPECTED_ROLE ||
    target === process.env.DATABASE_URL
  ) {
    throw new Error('El destino debe ser la base local upea_test con el rol restringido upea_test.');
  }

  return target;
}

async function main(): Promise<void> {
  const databaseUrl = getIsolatedTestDatabaseUrl();
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: databaseUrl }),
  });

  try {
    await prisma.$connect();
    const [identity] = await prisma.$queryRaw<Array<{ database: string; role: string }>>`
      SELECT current_database() AS database, current_user AS role
    `;
    if (identity?.database !== EXPECTED_DATABASE || identity.role !== EXPECTED_ROLE) {
      throw new Error('La conexión no corresponde a la base y el rol de pruebas esperados.');
    }

    const existing = await prisma.role.findUnique({
      where: { name: 'admin' },
      select: { id: true },
    });
    if (existing) {
      console.log('El rol administrativo de prueba ya existe; no se modificó.');
      return;
    }

    try {
      await prisma.role.create({
        data: {
          name: 'admin',
          description: 'Acceso al panel administrativo en la base aislada de pruebas.',
        },
        select: { id: true },
      });
      console.log('Se creó el rol administrativo en la base aislada de pruebas.');
    } catch (error) {
      const racedInsert = await prisma.role.findUnique({
        where: { name: 'admin' },
        select: { id: true },
      });
      if (!racedInsert) throw error;
      console.log('El rol administrativo de prueba ya existía; no se modificó.');
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch(() => {
  console.error('No se preparó el rol de prueba; no se muestran datos de conexión.');
  process.exitCode = 1;
});
