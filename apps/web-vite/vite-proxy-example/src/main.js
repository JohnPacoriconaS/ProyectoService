import { createAdminSessionClient } from './admin-session-client.mjs';

const form = document.querySelector('#login-form');
const sessionButton = document.querySelector('#session-button');
const writeButton = document.querySelector('#write-button');
const refreshButton = document.querySelector('#refresh-button');
const logoutButton = document.querySelector('#logout-button');
const result = document.querySelector('#result');
const csrfVisibility = document.querySelector('#csrf-visibility');
const sessionClient = createAdminSessionClient();

function showResult(status, body) {
  result.textContent = `${status}\n${JSON.stringify(body, null, 2)}`;
  csrfVisibility.textContent = sessionClient.hasCsrfToken()
    ? 'Token CSRF guardado solo en memoria JavaScript.'
    : 'No hay token CSRF en memoria.';
}

async function run(action) {
  try {
    const resultValue = await action();
    showResult('Solicitud completada', resultValue);
  } catch (error) {
    result.textContent = error instanceof Error ? error.message : 'Falló la solicitud.';
    csrfVisibility.textContent = sessionClient.hasCsrfToken()
      ? 'Token CSRF guardado solo en memoria JavaScript.'
      : 'No hay token CSRF en memoria.';
  }
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const data = new FormData(form);
  void run(() => sessionClient.login(data.get('email'), data.get('password')));
});

sessionButton.addEventListener('click', () => {
  void run(() => sessionClient.loadSessionAndCsrf());
});

writeButton.addEventListener('click', () => {
  void run(async () => {
    const outcome = await sessionClient.writeProbe();
    return outcome.status === 400
      ? { ...outcome, note: 'CSRF aceptado; el cuerpo vacío fue rechazado por validación y no creó datos.' }
      : outcome;
  });
});

refreshButton.addEventListener('click', () => {
  void run(() => sessionClient.refresh());
});

logoutButton.addEventListener('click', () => {
  void run(() => sessionClient.logout());
});
