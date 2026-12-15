#!/usr/bin/env bun
/**
 * Crea (o promueve) un usuario administrador con rol `manager`.
 *
 * Uso:
 *   bun run create:manager
 *   bun run create:manager -- --email admin@uci.cu --password "secreto-123"
 *   bun run create:manager -- --email admin@uci.cu --password "secreto-123" \
 *     --name "Admin UCI" --lapel "ADMIN-01"
 *
 * Si faltan datos, el comando los pide de forma interactiva.
 */
import 'dotenv/config';
import { stdin, stdout } from 'node:process';
import { createInterface } from 'node:readline/promises';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { hashPassword } from '../src/auth/password.js';

const HELP = `
Crea o promueve un usuario administrador (rol "manager").

Opciones:
  --email <correo>       Correo del administrador (obligatorio).
  --password <clave>     Contraseña (mínimo 8 caracteres). Si se omite, se pide.
  --name <nombre>        Nombre visible. Por defecto, la parte local del correo.
  --lapel <solapa>       Número de solapa. Por defecto, "ADMIN-<parte local>".
  -h, --help             Muestra esta ayuda.

Ejemplos:
  bun run create:manager
  bun run create:manager -- --email admin@uci.cu --password "secreto-123"
`;

type Flags = {
  email?: string;
  password?: string;
  name?: string;
  lapel?: string;
  help?: boolean;
};

function parseArgs(argv: string[]): Flags {
  const flags: Flags = {};

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];

    if (arg === '-h' || arg === '--help') {
      flags.help = true;
      continue;
    }

    if (!arg.startsWith('--')) {
      throw new Error(`Argumento no reconocido: ${arg}`);
    }

    const [rawKey, inlineValue] = arg.slice(2).split('=', 2);
    const value = inlineValue ?? argv[(i += 1)];

    if (!value) {
      throw new Error(`Falta el valor de --${rawKey}`);
    }

    if (rawKey === 'email' || rawKey === 'password' || rawKey === 'name' || rawKey === 'lapel') {
      flags[rawKey] = value;
    } else {
      throw new Error(`Opción no reconocida: --${rawKey}`);
    }
  }

  return flags;
}

function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

async function main() {
  const flags = parseArgs(process.argv.slice(2));

  if (flags.help) {
    console.log(HELP.trim());
    return;
  }

  if (!process.env.DATABASE_URL) {
    throw new Error(
      'DATABASE_URL no está definida. Configúrala en el .env o en el entorno.',
    );
  }

  const prisma = new PrismaClient({
    adapter: new PrismaPg(process.env.DATABASE_URL),
  });
  const rl = createInterface({ input: stdin, output: stdout });

  try {
    const email =
      flags.email?.trim() ??
      (await rl.question('Correo del administrador: ')).trim();

    if (!isValidEmail(email)) {
      throw new Error('El correo no es válido');
    }

    const password =
      flags.password ??
      (await rl.question(
        'Contraseña (mínimo 8 caracteres, se mostrará al escribir): ',
      ));

    if (password.length < 8) {
      throw new Error('La contraseña debe tener al menos 8 caracteres');
    }

    const localPart = email.split('@')[0];
    const name = flags.name?.trim() || localPart;
    const lapel = flags.lapel?.trim() || `ADMIN-${localPart}`;
    const passwordHash = await hashPassword(password);

    const user = await prisma.user.upsert({
      where: { email },
      update: {
        role: 'manager',
        password: passwordHash,
        suspended: false,
        reason_suspension: null,
        ...(flags.name ? { name } : {}),
        ...(flags.lapel ? { lapel } : {}),
      },
      create: {
        name,
        email,
        lapel,
        password: passwordHash,
        role: 'manager',
      },
      select: {
        id: true,
        name: true,
        email: true,
        lapel: true,
        role: true,
      },
    });

    console.log('\nAdministrador listo:');
    console.log(`  id:     ${user.id}`);
    console.log(`  nombre: ${user.name}`);
    console.log(`  correo: ${user.email}`);
    console.log(`  solapa: ${user.lapel}`);
    console.log(`  rol:    ${user.role}`);
    console.log('\nYa puede iniciar sesión con POST /auth/login.');
  } finally {
    rl.close();
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(`\nError: ${error instanceof Error ? error.message : error}`);
  process.exitCode = 1;
});
