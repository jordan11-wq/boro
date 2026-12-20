#!/usr/bin/env node
/**
 * Audit de sécurité automatisé Bôrô (Phase 7.1 & 7.3) :
 * 1. Vérifie que chaque table créée dans backend/supabase/migrations active RLS.
 * 2. Vérifie que chaque fonction SECURITY DEFINER fixe search_path.
 * 3. Vérifie qu'aucune vue n'omet security_invoker = true.
 * 4. Vérifie qu'aucune politique RLS n'utilise auth.role() ou user_metadata.
 * 5. Vérifie qu'aucun secret serveur ne fuite dans les artefacts statiques (apps/<app>/out).
 */
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const ROOT = process.cwd();
const errors = [];

// 1. Audit SQL migrations
const migDir = path.join(ROOT, 'backend', 'supabase', 'migrations');
const migFiles = fs
  .readdirSync(migDir)
  .filter((f) => f.endsWith('.sql'))
  .sort();

const allSql = migFiles
  .map((f) => `-- FILE: ${f}\n${fs.readFileSync(path.join(migDir, f), 'utf8')}`)
  .join('\n');

const tables = [
  ...new Set(
    [...allSql.matchAll(/create\s+table(?:\s+if\s+not\s+exists)?\s+(?:public\.)?([a-z0-9_]+)/gi)].map(
      (m) => m[1].toLowerCase(),
    ),
  ),
];
const rlsTables = new Set(
  [
    ...allSql.matchAll(
      /alter\s+table\s+(?:public\.)?([a-z0-9_]+)\s+enable\s+row\s+level\s+security/gi,
    ),
  ].map((m) => m[1].toLowerCase()),
);
const missingRls = tables.filter((t) => !rlsTables.has(t));
if (missingRls.length > 0) {
  errors.push(`Tables sans RLS activée : ${missingRls.join(', ')}`);
}

const secDefMatches = [
  ...allSql.matchAll(
    /create\s+(?:or\s+replace\s+)?function\s+([a-z0-9_.]+)[\s\S]*?(?=create\s+(?:or\s+replace\s+)?function|create\s+policy|alter\s+table|--\s*FILE:|$)/gi,
  ),
].filter((m) => /security\s+definer/i.test(m[0]));

const missingSearchPath = secDefMatches
  .filter((m) => !/set\s+search_path/i.test(m[0]))
  .map((m) => m[1]);
if (missingSearchPath.length > 0) {
  errors.push(`Fonctions SECURITY DEFINER sans SET search_path : ${missingSearchPath.join(', ')}`);
}

const unsafeViews = [
  ...allSql.matchAll(/create\s+(?:or\s+replace\s+)?view\s+([a-z0-9_.]+)[\s\S]*?;/gi),
]
  .filter((m) => !/security_invoker\s*=\s*true/i.test(m[0]))
  .map((m) => m[1]);
if (unsafeViews.length > 0) {
  errors.push(`Vues sans security_invoker = true : ${unsafeViews.join(', ')}`);
}

if (/auth\.role\s*\(\s*\)/i.test(allSql)) {
  errors.push('Usage déprécié de auth.role() détecté dans les migrations SQL.');
}
if (/user_metadata/i.test(allSql)) {
  errors.push('Usage dangereux de user_metadata détecté dans les migrations SQL.');
}

// 2. Scan des bundles exportés pour fuite de secrets
const SECRET_PATTERNS = [
  { name: 'SUPABASE_SERVICE_ROLE_KEY', re: /SUPABASE_SERVICE_ROLE_KEY/ },
  { name: 'CINETPAY_API_KEY', re: /CINETPAY_API_KEY/ },
  { name: 'CINETPAY_WEBHOOK_SECRET', re: /CINETPAY_WEBHOOK_SECRET/ },
  { name: 'TWILIO_AUTH_TOKEN', re: /TWILIO_AUTH_TOKEN/ },
  { name: 'FCM_SERVICE_ACCOUNT', re: /FCM_SERVICE_ACCOUNT/ },
  { name: 'NOTIFY_INTERNAL_SECRET', re: /NOTIFY_INTERNAL_SECRET/ },
  { name: 'GOOGLE_ROUTES_API_KEY', re: /GOOGLE_ROUTES_API_KEY/ },
  { name: 'HARDCODED_JWT', re: /eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9\.[A-Za-z0-9_-]{20,}/ },
];

function scanDirForSecrets(dir) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      scanDirForSecrets(fullPath);
    } else if (/\.(js|mjs|html|json|txt|css)$/.test(entry.name)) {
      const content = fs.readFileSync(fullPath, 'utf8');
      for (const pattern of SECRET_PATTERNS) {
        if (pattern.re.test(content)) {
          errors.push(`Fuite potentielle (${pattern.name}) dans ${path.relative(ROOT, fullPath)}`);
        }
      }
    }
  }
}

for (const appName of ['client', 'livreur', 'site']) {
  scanDirForSecrets(path.join(ROOT, 'apps', appName, 'out'));
}

if (errors.length > 0) {
  console.error('❌ Audit de sécurité Bôrô échoué :');
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log(
  `✅ Audit de sécurité Bôrô OK (${migFiles.length} migrations, ${tables.length} tables avec RLS, ${secDefMatches.length} fonctions SECURITY DEFINER sécurisées, 0 fuite dans out/).`,
);
