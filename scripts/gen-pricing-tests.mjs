#!/usr/bin/env node
/**
 * Génère automatiquement les tests pgTAP de parité TS ↔ SQL depuis packages/core :
 * - backend/supabase/tests/pricing_cases.sql (depuis packages/core/test/fixtures/pricing_cases.json)
 * - backend/supabase/tests/transitions_parity.sql (depuis packages/core/src/domain/status.ts)
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const fixturesPath = resolve(rootDir, 'packages/core/test/fixtures/pricing_cases.json');
const statusSourcePath = resolve(rootDir, 'packages/core/src/domain/status.ts');
const testsDir = resolve(rootDir, 'backend/supabase/tests');

mkdirSync(testsDir, { recursive: true });

function sqlEscape(str) {
  return String(str).replace(/'/g, "''");
}

// 1. Génération de backend/supabase/tests/pricing_cases.sql
const pricingCases = JSON.parse(readFileSync(fixturesPath, 'utf8'));
const totalAssertions = pricingCases.length * 6;

const pricingLines = [
  '-- FICHIER GÉNÉRÉ AUTOMATIQUEMENT PAR `pnpm gen:pricing-tests` — NE PAS ÉDITER À LA MAIN.',
  '-- Source unique : packages/core/test/fixtures/pricing_cases.json',
  'begin;',
  `select plan(${totalAssertions});`,
  '',
];

for (const item of pricingCases) {
  const optionsJson = sqlEscape(JSON.stringify(item.options ?? {}));
  const atExpr = item.at ? `'${sqlEscape(item.at)}'::timestamptz` : 'null::timestamptz';
  const callExpr = `public.compute_price('${sqlEscape(item.vehicleType)}'::public.vehicle_type, ${item.distanceMeters}, '${optionsJson}'::jsonb, ${atExpr})`;
  const label = sqlEscape(item.name);

  pricingLines.push(`-- ${item.name}`);
  pricingLines.push(
    `select is((${callExpr}->>'billedKm')::integer, ${item.expected.billedKm}, '${label} — billedKm');`,
  );
  pricingLines.push(
    `select is((${callExpr}->>'extraKm')::integer, ${item.expected.extraKm}, '${label} — extraKm');`,
  );
  pricingLines.push(
    `select is((${callExpr}->>'totalFcfa')::bigint, ${item.expected.totalFcfa}::bigint, '${label} — totalFcfa');`,
  );
  pricingLines.push(
    `select is((${callExpr}->>'commissionFcfa')::bigint, ${item.expected.commissionFcfa}::bigint, '${label} — commissionFcfa');`,
  );
  pricingLines.push(
    `select is((${callExpr}->>'driverEarningFcfa')::bigint, ${item.expected.driverEarningFcfa}::bigint, '${label} — driverEarningFcfa');`,
  );
  pricingLines.push(
    `select is((${callExpr}->>'codFeeFcfa')::bigint, ${item.expected.codFeeFcfa}::bigint, '${label} — codFeeFcfa');`,
  );
  pricingLines.push('');
}

pricingLines.push('select * from finish();');
pricingLines.push('rollback;');

writeFileSync(resolve(testsDir, 'pricing_cases.sql'), `${pricingLines.join('\n')}\n`, 'utf8');

// 2. Génération de backend/supabase/tests/transitions_parity.sql
const statusSource = readFileSync(statusSourcePath, 'utf8');
const transitionsBlockMatch = statusSource.match(
  /export const ORDER_TRANSITIONS[\s\S]*?=\s*\{([\s\S]*?)\};/,
);
if (!transitionsBlockMatch) {
  throw new Error('Impossible d’extraire ORDER_TRANSITIONS depuis packages/core/src/domain/status.ts');
}

const pairs = [];
const lineRegex = /^\s*([a-z_]+)\s*:\s*\[([^\]]*)\]/gm;
let match;
while ((match = lineRegex.exec(transitionsBlockMatch[1])) !== null) {
  const fromStatus = match[1];
  const targets = match[2]
    .split(',')
    .map((s) => s.trim().replace(/^['"]|['"]$/g, ''))
    .filter(Boolean);
  for (const toStatus of targets) {
    pairs.push([fromStatus, toStatus]);
  }
}

const valuesSql = pairs
  .map(([from, to]) => `  ('${sqlEscape(from)}'::public.order_status, '${sqlEscape(to)}'::public.order_status)`)
  .join(',\n');

const transitionsSql = `-- FICHIER GÉNÉRÉ AUTOMATIQUEMENT PAR \`pnpm gen:pricing-tests\` — NE PAS ÉDITER À LA MAIN.
-- Source unique : packages/core/src/domain/status.ts
begin;
select plan(2);

select is(
  (select count(*)::integer from public.order_transitions),
  ${pairs.length},
  'Le nombre de transitions SQL correspond exactement à ORDER_TRANSITIONS (@boro/core)'
);

select set_eq(
  'select from_status, to_status from public.order_transitions',
  $$values
${valuesSql}
  $$,
  'La table SQL order_transitions est strictement identique à ORDER_TRANSITIONS (@boro/core)'
);

select * from finish();
rollback;
`;

writeFileSync(resolve(testsDir, 'transitions_parity.sql'), transitionsSql, 'utf8');
console.log(
  `Generated pricing_cases.sql (${pricingCases.length} cases / ${totalAssertions} assertions) and transitions_parity.sql (${pairs.length} transitions).`,
);
