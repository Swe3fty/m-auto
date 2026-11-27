// Génère le hash du mot de passe admin (et un secret de session) à mettre en secrets Cloudflare.
// Usage : node scripts/hash-mdp.mjs
// Le mot de passe n'est jamais écrit sur le disque ni envoyé nulle part.
import { createInterface } from 'node:readline/promises';
import { webcrypto as crypto } from 'node:crypto';

// 50 000 : tient dans les 10 ms de calcul du plan gratuit Workers (100 000 maximum accepté par Workers).
const ITERATIONS = 50_000;
const LONGUEUR_MIN = 12;

const rl = createInterface({ input: process.stdin, output: process.stdout });
const mdp = await rl.question(`Mot de passe admin (${LONGUEUR_MIN} caractères minimum) : `);
rl.close();
if (mdp.length < LONGUEUR_MIN) {
  console.error(`Trop court : ${LONGUEUR_MIN} caractères minimum.`);
  process.exit(1);
}

const sel = crypto.getRandomValues(new Uint8Array(16));
const cle = await crypto.subtle.importKey('raw', new TextEncoder().encode(mdp), 'PBKDF2', false, ['deriveBits']);
const hash = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: sel, iterations: ITERATIONS }, cle, 256);
const b64 = (b) => Buffer.from(b).toString('base64');

console.log('\nADMIN_PASSWORD_HASH =');
console.log(`pbkdf2$${ITERATIONS}$${b64(sel)}$${b64(hash)}`);
console.log('\nSESSION_SECRET =');
console.log(b64(crypto.getRandomValues(new Uint8Array(32))));
console.log('\nEn ligne : npx wrangler secret put ADMIN_PASSWORD_HASH  (puis SESSION_SECRET, ADMIN_EMAIL) et coller la valeur.');
