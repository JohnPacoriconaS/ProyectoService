import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcrypt';
import { PrismaClient } from '../generated/prisma/client.js';
const databaseUrl = process.env['DATABASE_URL'];
if (!databaseUrl) {
    throw new Error('DATABASE_URL no está configurada');
}
const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: databaseUrl }),
});
async function main() {
    const email = 'admin@upea.edu.bo';
    const existingAdmin = await prisma.adminUser.findUnique({
        where: { email },
    });
    if (existingAdmin) {
        console.log(`El administrador ${email} ya existe. No se modificó.`);
        return;
    }
    const passwordHash = await bcrypt.hash('12345678', 12);
    const admin = await prisma.$transaction(async (tx) => {
        const role = await tx.role.upsert({
            where: { name: 'ADMINISTRACIÓN' },
            update: {},
            create: {
                name: 'ADMINISTRACIÓN',
                description: 'Administración general del sistema',
            },
        });
        return tx.adminUser.create({
            data: {
                fullName: 'Administrador de Prueba',
                email,
                passwordHash,
                active: true,
                roleId: role.id,
            },
            select: {
                id: true,
                fullName: true,
                email: true,
                active: true,
                role: {
                    select: { name: true },
                },
            },
        });
    });
    console.log('Administrador creado correctamente:');
    console.log(admin);
}
main()
    .catch((error) => {
    console.error('Error al crear el administrador:', error);
    process.exitCode = 1;
})
    .finally(async () => {
    await prisma.$disconnect();
});
