#!/usr/bin/env node
import { mkdir, realpath, writeFile } from 'node:fs/promises';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  integrationFrameworks,
  makeHostControllerCode,
  makeWidgetCode,
  splitHostControllerCode,
} from '../apps/web-vite/src/features/admin/views/integration-templates.ts';

const frameworkAliases = new Map([
  ['laravel', 'Laravel'],
  ['codeigniter', 'CodeIgniter 4'],
  ['codeigniter4', 'CodeIgniter 4'],
  ['codeigniter3', 'CodeIgniter 3'],
  ['ci3', 'CodeIgniter 3'],
  ['next', 'Next.js'],
  ['nextjs', 'Next.js'],
  ['nestjs', 'NestJS'],
]);

function help() {
  process.stdout.write(`Instala los archivos de integración en una carpeta aislada de una aplicación existente.

Uso:
  pnpm integration:install -- --framework <laravel|codeigniter|codeigniter3|next|nestjs> --target <carpeta> --api-url <URL> --sdk-url <URL>

Opciones:
  --output <nombre>   Carpeta nueva que se creará dentro de --target (por defecto: satisfaccion-integration)
  --help              Muestra esta ayuda

El instalador no modifica archivos existentes ni instala dependencias. No recibe ni guarda la API key.
`);
}

function parseArgs(args) {
  const options = {};
  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    if (argument === '--help' || argument === '-h') return { help: true };
    if (!argument.startsWith('--')) throw new Error(`Opción no reconocida: ${argument}`);
    const key = argument.slice(2);
    const value = args[index + 1];
    if (!value || value.startsWith('--')) throw new Error(`Falta el valor de --${key}`);
    if (options[key]) throw new Error(`La opción --${key} está repetida`);
    options[key] = value;
    index += 1;
  }
  return options;
}

function normalizeFramework(input) {
  const framework = frameworkAliases.get(input.toLowerCase());
  if (!framework || !integrationFrameworks.includes(framework)) {
    throw new Error('Framework inválido. Usa laravel, codeigniter, codeigniter3, next o nestjs.');
  }
  return framework;
}

function requireHttpsUrl(value, option) {
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(`--${option} debe ser una URL HTTPS válida.`);
  }
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.search || parsed.hash) {
    throw new Error(`--${option} debe ser una URL HTTPS sin credenciales, query ni fragmento.`);
  }
  return parsed.toString().replace(/\/$/, '');
}

function validateOutputName(value) {
  if (isAbsolute(value) || value === '.' || value === '..' || value.includes('/') || value.includes('\\')) {
    throw new Error('--output debe ser un nombre de carpeta simple, sin rutas ni segmentos ..');
  }
  if (!/^[a-zA-Z0-9._-]+$/.test(value)) throw new Error('--output solo admite letras, números, punto, guion y guion bajo.');
  return value;
}

function integrationReadme(framework, targetName, files) {
  const followUp = {
    Laravel: 'Copia la ruta y el controlador a los archivos Laravel indicados. La ruta conserva el middleware `auth`; verifica el guard real de tu aplicación.',
    'CodeIgniter 4': 'Copia la ruta y el controlador a los archivos CodeIgniter indicados. El ejemplo usa CodeIgniter Shield; adapta el filtro al login que ya utiliza tu aplicación.',
    'CodeIgniter 3': 'Copia la ruta, el controlador y la configuración a los archivos CodeIgniter 3 indicados. Adapta la clave de sesión `user_id` al login real, habilita CSRF, agrega las metas csrf-token-name y csrf-token al layout y configura las variables de entorno en PHP-FPM o Apache.',
    'Next.js': 'Copia la ruta en App Router. Ajusta `@/auth` al helper de sesión existente y conserva la validación de origen.',
    NestJS: 'Copia los archivos al módulo Nest. Cambia `ExistingAccountSessionGuard` por el guard de sesión real y registra `SatisfaccionModule` en tu AppModule.',
  }[framework];
  const listedFiles = files.map((file) => `- `${file.path}``).join('\n');

  return `# Integración de satisfacción para ${framework}

Esta carpeta se generó dentro de `${targetName}` sin modificar archivos del proyecto anfitrión.

## Archivos preparados

${listedFiles}
- `.env.satisfaccion.example`
- `widget/widget-init.html`

## Configuración

1. Copia las variables de `.env.satisfaccion.example` al gestor de secretos del servidor anfitrión. Completa allí la API key privada. No la pongas en el navegador, en una variable `NEXT_PUBLIC_*` ni en Git.
2. Copia el controlador y la ruta al proyecto, revisando antes los puntos de autenticación que se indican abajo. La ruta debe obtener el ID desde la sesión del usuario autenticado.
3. Copia `widget/widget-init.html` al layout autenticado. Llama `afterLogin` cuando el login termine; los formularios y salidas comunes se interceptan automaticamente. Usa `beforeLogout` o `beforeFinishTask` para acciones personalizadas que no usen formularios o enlaces comunes.
4. Conserva CSRF y TLS. La instalación no cambia autenticación, archivos de rutas, dependencias ni base de datos.

## Ajuste de autenticación requerido

${followUp}

La carpeta es una preparación aislada, no una migración automática de la aplicación. Revisa cada archivo y combina manualmente solo los bloques necesarios. El instalador no puede inferir el middleware ni la identidad de usuario de un sistema personalizado.

## Reinstalación

El instalador nunca sobrescribe esta carpeta. Para generar otra copia, usa `--output` con un nombre que no exista. Conserva o elimina esta carpeta manualmente cuando hayas revisado su contenido.
`;
}

async function main() {
  const options = parseArgs(process.argv.slice(2).filter((argument) => argument !== '--'));
  if (options.help) return help();

  for (const required of ['framework', 'target', 'api-url', 'sdk-url']) {
    if (!options[required]) throw new Error(`Falta --${required}.`);
  }
  const framework = normalizeFramework(options.framework);
  const apiUrl = requireHttpsUrl(options['api-url'], 'api-url');
  const sdkUrl = requireHttpsUrl(options['sdk-url'], 'sdk-url');
  const outputName = validateOutputName(options.output ?? 'satisfaccion-integration');

  const targetPath = resolve(options.target);
  const targetStatPath = await realpath(targetPath).catch(() => {
    throw new Error('La carpeta --target no existe o no se puede leer. No se creó ningún archivo.');
  });
  const outputDirectory = resolve(targetStatPath, outputName);
  const outputRelative = relative(targetStatPath, outputDirectory);
  if (!outputRelative || outputRelative.startsWith(`..${sep}`) || outputRelative === '..' || isAbsolute(outputRelative)) {
    throw new Error('La carpeta de salida debe estar dentro de --target.');
  }

  let codeFiles;
  try {
    codeFiles = splitHostControllerCode(framework, makeHostControllerCode(framework));
  } catch {
    throw new Error(`No se pudieron generar las plantillas para ${framework}.`);
  }
  if (!codeFiles.length) throw new Error(`No hay plantillas de servidor disponibles para ${framework}.`);

  const files = [
    ...codeFiles,
    {
      path: '.env.satisfaccion.example',
      code: `SATISFACCION_API_URL=${apiUrl}\nSATISFACCION_INTEGRATION_ID=REEMPLAZAR_CON_ID_DE_INTEGRACION\nSATISFACCION_API_KEY=REEMPLAZAR_CON_API_KEY_PRIVADA\n`,
    },
    {
      path: 'widget/widget-init.html',
      code: makeWidgetCode(framework, apiUrl, sdkUrl),
    },
    {
      path: 'README.md',
      code: integrationReadme(framework, basename(targetStatPath), [
        ...codeFiles,
        { path: '.env.satisfaccion.example' },
        { path: 'widget/widget-init.html' },
      ]),
    },
  ];

  await mkdir(outputDirectory, { recursive: false }).catch((error) => {
    if (error?.code === 'EEXIST') throw new Error(`Ya existe ${outputDirectory}. No se sobrescribió ningún archivo.`);
    throw new Error('No se pudo crear la carpeta de salida. No se modificó el sistema anfitrión.');
  });

  const createdFiles = [];
  try {
    for (const file of files) {
      const absoluteFile = resolve(outputDirectory, file.path);
      const relativeFile = relative(outputDirectory, absoluteFile);
      if (!relativeFile || relativeFile.startsWith(`..${sep}`) || relativeFile === '..' || isAbsolute(relativeFile)) {
        throw new Error('Una ruta generada intenta salir de la carpeta aislada.');
      }
      await mkdir(dirname(absoluteFile), { recursive: true });
      await writeFile(absoluteFile, file.code, { encoding: 'utf8', flag: 'wx', mode: 0o600 });
      createdFiles.push(file.path);
    }
  } catch (error) {
    throw new Error(`No se pudo completar la carpeta aislada (${createdFiles.length}/${files.length} archivos escritos). Revisa ${outputDirectory}; no se modificaron archivos externos a ella.`);
  }

  process.stdout.write(`Integración preparada en: ${outputDirectory}\nFramework: ${framework}\nArchivos nuevos: ${createdFiles.length}\n\nNo se tocaron rutas, dependencias, configuración, autenticación ni base de datos existentes. Revisa el README.md generado antes de copiar los bloques.\n`);
}

main().catch((error) => {
  process.stderr.write(`Error: ${error instanceof Error ? error.message : 'No se pudo preparar la integración.'}\n`);
  process.exitCode = 1;
});
