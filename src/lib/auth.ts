import { env } from 'cloudflare:workers';

/**
 * Authentification de l'unique administrateur.
 *
 * - Identifiants : secrets Cloudflare ADMIN_EMAIL et ADMIN_PASSWORD_HASH (jamais en base ni dans Git).
 *   Le hash a la forme « pbkdf2$<itérations>$<sel base64>$<hash base64> » (voir scripts/hash-mdp.mjs).
 * - Session : cookie « <expiration>.<signature HMAC> » signé avec le secret SESSION_SECRET.
 *   Changer SESSION_SECRET déconnecte immédiatement toutes les sessions.
 * - Si un secret manque, personne ne peut se connecter (fermé par défaut).
 */

export const COOKIE = '__Host-mauto_session';
export const DUREE_SESSION = 7 * 24 * 3600; // 7 jours, en secondes

const enc = new TextEncoder();
const versB64 = (buf: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const depuisB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

// Comparaison en temps constant : ne révèle pas combien d'octets correspondent.
function egalTempsConstant(a: Uint8Array, b: Uint8Array) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

export async function verifierIdentifiants(email: string, mdp: string): Promise<boolean> {
  const { ADMIN_EMAIL, ADMIN_PASSWORD_HASH } = env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD_HASH || !mdp) return false;

  const [algo, iterTxt, selB64, hashB64] = ADMIN_PASSWORD_HASH.split('$');
  const iterations = Number(iterTxt);
  if (algo !== 'pbkdf2' || !Number.isInteger(iterations) || iterations < 10_000 || iterations > 100_000) return false;

  let attendu: Uint8Array, sel: Uint8Array;
  try { attendu = depuisB64(hashB64); sel = depuisB64(selB64); } catch { return false; }

  const cle = await crypto.subtle.importKey('raw', enc.encode(mdp), 'PBKDF2', false, ['deriveBits']);
  const calcule = new Uint8Array(
    await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: sel, iterations }, cle, attendu.length * 8),
  );
  // Le hash est toujours calculé, même si l'e-mail est faux : même durée de réponse dans tous les cas.
  const mdpOk = egalTempsConstant(calcule, attendu);
  const emailOk = email.trim().toLowerCase() === ADMIN_EMAIL.trim().toLowerCase();
  return mdpOk && emailOk;
}

async function cleHmac() {
  return crypto.subtle.importKey('raw', enc.encode(env.SESSION_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

export async function creerSession(): Promise<string> {
  if (!env.SESSION_SECRET) throw new Error('SESSION_SECRET manquant');
  const exp = String(Math.floor(Date.now() / 1000) + DUREE_SESSION);
  const sig = await crypto.subtle.sign('HMAC', await cleHmac(), enc.encode(exp));
  return `${exp}.${versB64(sig)}`;
}

export async function sessionValide(valeur: string | undefined): Promise<boolean> {
  if (!valeur || !env.SESSION_SECRET) return false;
  const [exp, sigB64] = valeur.split('.');
  if (!/^\d+$/.test(exp ?? '') || !sigB64) return false;
  let sig: Uint8Array;
  try { sig = depuisB64(sigB64); } catch { return false; }
  // crypto.subtle.verify compare la signature en temps constant.
  const ok = await crypto.subtle.verify('HMAC', await cleHmac(), sig, enc.encode(exp));
  return ok && Number(exp) > Date.now() / 1000;
}

export const optionsCookie = {
  httpOnly: true,       // illisible par JavaScript (protège contre le vol par XSS)
  secure: true,         // HTTPS uniquement (localhost toléré par les navigateurs)
  sameSite: 'strict',   // jamais envoyé depuis un autre site (protège contre le CSRF)
  path: '/',
  maxAge: DUREE_SESSION,
} as const;
