import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcrypt';
import { createInterface } from 'node:readline';
import { PrismaClient } from '../generated/prisma/client.js';
import { hasAdminPanelRole } from '../admin-auth/admin-role.policy.js';
function getLocalDevelopmentDatabaseUrl() {
    const target = process.env.DATABASE_URL;
    if (process.env.NODE_ENV === 'production' ||
        !process.argv.includes('--confirm-local-admin') ||
        !target) {
        throw new Error('Se requiere confirmar una ejecución local fuera de producción.');
    }
    let parsed;
    try {
        parsed = new URL(target);
    }
    catch {
        throw new Error('DATABASE_URL no es válida.');
    }
    if (!['postgres:', 'postgresql:'].includes(parsed.protocol) ||
        !['localhost', '127.0.0.1', '::1'].includes(parsed.hostname.toLowerCase()) ||
        parsed.port !== '55432' ||
        decodeURIComponent(parsed.pathname.replace(/^\//, '')) !== 'upea_dev' ||
        decodeURIComponent(parsed.username) !== 'upea_dev') {
        throw new Error('El destino debe ser PostgreSQL local upea_dev con el usuario upea_dev.');
    }
    return target;
}
async function ask(question) {
    const terminal = createInterface({ input: process.stdin, output: process.stdout });
    try {
        return (await new Promise((resolve) => terminal.question(question, resolve))).trim();
    }
    finally {
        terminal.close();
    }
}
async function askHidden(question) {
    const configured = process.env.LOCAL_ADMIN_PASSWORD;
    if (configured)
        return configured;
    if (!process.stdin.isTTY || typeof process.stdin.setRawMode !== 'function') {
        throw new Error('Para ingresar la contraseña se necesita una terminal interactiva.');
    }
    process.stdout.write(question);
    process.stdin.setRawMode(true);
    process.stdin.resume();
    return new Promise((resolve, reject) => {
        let value = '';
        const finish = (error) => {
            process.stdin.off('data', onData);
            process.stdin.setRawMode(false);
            process.stdout.write('\n');
            if (error)
                reject(error);
            else
                resolve(value);
        };
        const onData = (chunk) => {
            for (const character of chunk.toString('utf8')) {
                if (character === '\u0003')
                    return finish(new Error('Operación cancelada.'));
                if (character === '\r' || character === '\n')
                    return finish();
                if (character === '\u007f' || character === '\b')
                    value = value.slice(0, -1);
                else if (character >= ' ' && character !== '\u007f')
                    value += character;
            }
        };
        process.stdin.on('data', onData);
    });
}
async function main() {
    const prisma = new PrismaClient({
        adapter: new PrismaPg({ connectionString: getLocalDevelopmentDatabaseUrl() }),
    });
    try {
        await prisma.$connect();
        const [identity] = await prisma.$queryRaw `
      SELECT current_database() AS database, current_user AS role
    `;
        if (identity?.database !== 'upea_dev' || identity.role !== 'upea_dev') {
            throw new Error('La base de datos conectada no coincide con el destino local.');
        }
        const fullName = (process.env.LOCAL_ADMIN_FULL_NAME ?? await ask('Nombre completo del administrador: ')).trim();
        const email = (process.env.LOCAL_ADMIN_EMAIL ?? await ask('Correo del administrador: ')).trim().toLowerCase();
        if (fullName.length < 2 || fullName.length > 120 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            throw new Error('El nombre o el formato del correo no es válido.');
        }
        const role = await prisma.role.findUnique({
            where: { name: 'admin' },
            select: { id: true, name: true },
        }) ?? await prisma.role.create({
            data: { name: 'admin', description: 'Administrative panel access.' },
            select: { id: true, name: true },
        });
        if (!hasAdminPanelRole(role.name))
            throw new Error('El rol administrativo no está permitido.');
        if (await prisma.adminUser.findUnique({ where: { email }, select: { id: true } })) {
            throw new Error('Ya existe una cuenta con ese correo. No se modificaron cuentas existentes.');
        }
        const password = await askHidden('Nueva contraseña (16-128 caracteres): ');
        const confirmation = await askHidden('Repita la contraseña: ');
        if (password.length < 16 || password.length > 128 || password !== confirmation) {
            throw new Error('La contraseña no cumple la longitud requerida o no coincide con la confirmación.');
        }
        await prisma.adminUser.create({
            data: {
                fullName,
                email,
                passwordHash: await bcrypt.hash(password, 12),
                role: { connect: { id: role.id } },
                active: true,
            },
            select: { id: true },
        });
        console.log('Administrador local creado. No se mostraron las credenciales.');
    }
    finally {
        await prisma.$disconnect();
    }
}
main().catch((error) => {
    const message = error instanceof Error ? error.message : '';
    const safeMessages = new Set([
        'Se requiere confirmar una ejecución local fuera de producción.',
        'DATABASE_URL no es válida.',
        'El destino debe ser PostgreSQL local upea_dev con el usuario upea_dev.',
        'La base de datos conectada no coincide con el destino local.',
        'El nombre o el formato del correo no es válido.',
        'El rol administrativo no está permitido.',
        'Ya existe una cuenta con ese correo. No se modificaron cuentas existentes.',
        'Para ingresar la contraseña se necesita una terminal interactiva.',
        'La contraseña no cumple la longitud requerida o no coincide con la confirmación.',
        'Operación cancelada.',
    ]);
    if (safeMessages.has(message)) {
        console.error(`No se pudo crear el administrador: ${message}`);
    }
    else {
        const code = error?.code;
        if (typeof code === 'string' && /^P\d{4}$/.test(code)) {
            console.error(`No se pudo crear el administrador por un error de base de datos (${code}).`);
        }
        else {
            console.error('No se pudo conectar o crear el administrador. Se ocultaron los detalles sensibles del error.');
        }
    }
    process.exitCode = 1;
});
//# sourceMappingURL=create-admin.js.map