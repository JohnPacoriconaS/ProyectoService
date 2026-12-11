import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcrypt';
import { Client } from 'pg';
import { createInterface } from 'node:readline';
import { PrismaClient } from '../generated/prisma/client.js';
import { hasAdminPanelRole } from '../admin-auth/admin-role.policy.js';
function getProductionTarget() {
    const target = process.env.DATABASE_URL;
    if (process.env.NODE_ENV !== 'production') {
        throw new Error('NODE_ENV debe ser production para crear el administrador inicial.');
    }
    if (!process.argv.includes('--confirm-production-admin')) {
        throw new Error('Falta la confirmación explícita --confirm-production-admin.');
    }
    if (!target)
        throw new Error('DATABASE_URL no está configurada.');
    let parsed;
    try {
        parsed = new URL(target);
    }
    catch {
        throw new Error('DATABASE_URL no es una URL PostgreSQL válida.');
    }
    if (!['postgres:', 'postgresql:'].includes(parsed.protocol)) {
        throw new Error('DATABASE_URL debe apuntar a PostgreSQL.');
    }
    const database = decodeURIComponent(parsed.pathname.slice(1));
    if (!database)
        throw new Error('DATABASE_URL no especifica una base de datos.');
    if (['upea_dev', 'upea_test'].includes(database.toLowerCase())) {
        throw new Error('El inicializador de producción no acepta una base de desarrollo o pruebas.');
    }
    return { url: target, parsed, database };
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
            process.stdin.pause();
            process.stdout.write('\n');
            if (error)
                reject(error);
            else
                resolve(value);
        };
        const onData = (chunk) => {
            for (const character of chunk.toString('utf8')) {
                const code = character.charCodeAt(0);
                if (code === 3)
                    return finish(new Error('Operación cancelada.'));
                if (code === 10 || code === 13)
                    return finish();
                if (code === 8 || code === 127)
                    value = value.slice(0, -1);
                else if (code >= 32)
                    value += character;
            }
        };
        process.stdin.on('data', onData);
    });
}
async function main() {
    const target = getProductionTarget();
    const inspector = new Client({
        connectionString: target.url,
        connectionTimeoutMillis: 8_000,
    });
    let identity;
    try {
        await inspector.connect();
        const result = await inspector.query("SELECT current_database() AS database, current_user AS role, " +
            "inet_server_addr()::text AS server_address, " +
            "EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'Role') AS role_table_exists, " +
            "EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'AdminUser') AS admin_table_exists");
        identity = result.rows[0];
    }
    finally {
        await inspector.end().catch(() => { });
    }
    if (!identity || identity.database !== target.database) {
        throw new Error('La base conectada no coincide con la base indicada en DATABASE_URL.');
    }
    if (target.parsed.username && decodeURIComponent(target.parsed.username) !== identity.role) {
        throw new Error('El usuario conectado no coincide con el usuario indicado en DATABASE_URL.');
    }
    if (!identity.role_table_exists || !identity.admin_table_exists) {
        throw new Error('Faltan las tablas Role o AdminUser. Aplica primero las migraciones de producción.');
    }
    const host = target.parsed.hostname;
    const port = target.parsed.port || '5432';
    const confirmation = 'CREAR ADMIN ' + identity.database + '@' + host;
    process.stdout.write('Destino: base ' + identity.database + ', servidor ' + host + ':' + port);
    if (identity.server_address)
        process.stdout.write(' (' + identity.server_address + ')');
    process.stdout.write('\n');
    process.stdout.write('No se mostrarán la URL completa, el usuario ni la contraseña.\n');
    const prisma = new PrismaClient({
        adapter: new PrismaPg({ connectionString: target.url, max: 1 }),
    });
    try {
        await prisma.$connect();
        if (await prisma.adminUser.count() > 0) {
            throw new Error('Ya hay administradores en esta base; no se creó ninguna cuenta.');
        }
        const typedConfirmation = await ask('Para continuar, escribe exactamente "' + confirmation + '": ');
        if (typedConfirmation !== confirmation) {
            throw new Error('La confirmación del destino no coincide; no se modificó la base.');
        }
        const configuredAdmin = [
            process.env.PRODUCTION_ADMIN_FULL_NAME,
            process.env.PRODUCTION_ADMIN_EMAIL,
            process.env.PRODUCTION_ADMIN_PASSWORD,
            process.env.PRODUCTION_ADMIN_PASSWORD_CONFIRMATION,
        ];
        const hasConfiguredAdmin = configuredAdmin.some((value) => value !== undefined);
        if (hasConfiguredAdmin && configuredAdmin.some((value) => !value)) {
            throw new Error('Configura las cuatro variables PRODUCTION_ADMIN_* o ninguna.');
        }
        const fullName = (process.env.PRODUCTION_ADMIN_FULL_NAME ?? await ask('Nombre completo del administrador: ')).trim();
        const email = (process.env.PRODUCTION_ADMIN_EMAIL ?? await ask('Correo del administrador: ')).trim().toLowerCase();
        if (fullName.length < 2 || fullName.length > 120 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            throw new Error('El nombre o el formato del correo no es válido.');
        }
        const password = process.env.PRODUCTION_ADMIN_PASSWORD ?? await askHidden('Nueva contraseña (16-128 caracteres): ');
        const passwordConfirmation = process.env.PRODUCTION_ADMIN_PASSWORD_CONFIRMATION
            ?? await askHidden('Repita la contraseña: ');
        if (password.length < 16 || password.length > 128 ||
            password !== passwordConfirmation) {
            throw new Error('La contraseña no cumple la longitud requerida o no coincide.');
        }
        const passwordHash = await bcrypt.hash(password, 12);
        await prisma.$transaction(async (transaction) => {
            await transaction.$queryRawUnsafe("SELECT pg_advisory_xact_lock(hashtext('proyectoservice-production-admin-bootstrap')::bigint)");
            if (await transaction.adminUser.count() > 0) {
                throw new Error('Ya hay administradores en esta base; no se creó ninguna cuenta.');
            }
            const role = await transaction.role.findUnique({
                where: { name: 'admin' },
                select: { id: true, name: true },
            }) ?? await transaction.role.create({
                data: { name: 'admin', description: 'Administrative panel access.' },
                select: { id: true, name: true },
            });
            if (!hasAdminPanelRole(role.name)) {
                throw new Error('El rol administrativo no está permitido.');
            }
            if (await transaction.adminUser.findUnique({ where: { email }, select: { id: true } })) {
                throw new Error('Ya existe una cuenta con ese correo; no se modificó ninguna cuenta.');
            }
            await transaction.adminUser.create({
                data: {
                    fullName,
                    email,
                    passwordHash,
                    role: { connect: { id: role.id } },
                    active: true,
                },
                select: { id: true },
            });
        });
        console.log('Administrador inicial de producción creado. No se mostraron las credenciales.');
    }
    finally {
        await prisma.$disconnect();
    }
}
main().catch((error) => {
    const message = error instanceof Error ? error.message : '';
    const safeMessages = new Set([
        'NODE_ENV debe ser production para crear el administrador inicial.',
        'Falta la confirmación explícita --confirm-production-admin.',
        'DATABASE_URL no está configurada.',
        'DATABASE_URL no es una URL PostgreSQL válida.',
        'DATABASE_URL debe apuntar a PostgreSQL.',
        'DATABASE_URL no especifica una base de datos.',
        'El inicializador de producción no acepta una base de desarrollo o pruebas.',
        'La base conectada no coincide con la base indicada en DATABASE_URL.',
        'El usuario conectado no coincide con el usuario indicado en DATABASE_URL.',
        'Faltan las tablas Role o AdminUser. Aplica primero las migraciones de producción.',
        'Ya hay administradores en esta base; no se creó ninguna cuenta.',
        'La confirmación del destino no coincide; no se modificó la base.',
        'Configura las cuatro variables PRODUCTION_ADMIN_* o ninguna.',
        'El nombre o el formato del correo no es válido.',
        'La contraseña no cumple la longitud requerida o no coincide.',
        'El rol administrativo no está permitido.',
        'Ya existe una cuenta con ese correo; no se modificó ninguna cuenta.',
        'Para ingresar la contraseña se necesita una terminal interactiva.',
        'Operación cancelada.',
    ]);
    if (safeMessages.has(message)) {
        console.error('No se pudo crear el administrador: ' + message);
    }
    else {
        const code = error?.code;
        if (typeof code === 'string' && /^P\d{4}$/.test(code)) {
            console.error('No se pudo crear el administrador por un error de base de datos (' + code + ').');
        }
        else {
            console.error('No se pudo conectar o crear el administrador. Se ocultaron los detalles sensibles del error.');
        }
    }
    process.exitCode = 1;
});
//# sourceMappingURL=create-admin-production.js.map