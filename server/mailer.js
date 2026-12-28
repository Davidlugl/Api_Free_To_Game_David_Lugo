// Avisa por correo de los mensajes de Ayuda usando la API de Gmail (OAuth de Google Cloud).
import { TOPICS } from '../src/constants/support.js';

const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const SEND_URL = 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send';
const TIMEOUT = 5_000;

const base64 = (text) => Buffer.from(text, 'utf8').toString('base64');

/** Codifica una cabecera con tildes o emojis en trozos cortos (RFC 2047). */
function encodeHeader(text) {
  const chars = [...text];
  const words = [];
  for (let i = 0; i < chars.length; i += 10) {
    words.push(`=?UTF-8?B?${base64(chars.slice(i, i + 10).join(''))}?=`);
  }
  return words.join('\r\n ');
}

function buildEmail(to, { name, email, topic, message }) {
  const label = TOPICS[topic] ?? topic;
  const text = `Nombre: ${name}\nEmail: ${email}\nMotivo: ${label}\n\n${message}\n`;
  const headers = [
    `To: ${to}`,
    `From: Free To Game <${to}>`,
    `Subject: ${encodeHeader(`Free To Game - ${label}: mensaje de ${name}`)}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
  ];
  // Al pulsar "Responder" en Gmail se contesta a quien escribió.
  if (/^[\w.+-]+@[\w.-]+$/.test(email)) headers.push(`Reply-To: ${email}`);
  const body = base64(text).replace(/.{76}/g, '$&\r\n');
  return `${headers.join('\r\n')}\r\n\r\n${body}`;
}

/** Devuelve la función que envía el aviso, o null si falta alguna variable. */
export function createMailer(env = process.env, request = fetch) {
  const [clientId, clientSecret, refreshToken, to] = [
    'GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'GOOGLE_REFRESH_TOKEN', 'SUPPORT_EMAIL_TO',
  ].map((key) => env[key]?.trim());
  if (!clientId || !clientSecret || !refreshToken || !to) return null;

  async function post(step, url, options) {
    const response = await request(url, {
      method: 'POST',
      signal: AbortSignal.timeout(TIMEOUT),
      ...options,
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const reason = data.error?.message ?? data.error ?? 'sin detalles';
      throw new Error(`${step}: ${response.status} ${reason}`);
    }
    return data;
  }

  return async function sendSupportEmail(message) {
    const { access_token: accessToken } = await post('permiso de Google', TOKEN_URL, {
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
        grant_type: 'refresh_token',
      }),
    });
    await post('envío de Gmail', SEND_URL, {
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ raw: Buffer.from(buildEmail(to, message)).toString('base64url') }),
    });
  };
}
