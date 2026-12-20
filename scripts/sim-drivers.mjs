#!/usr/bin/env node
/**
 * Simulateur de livreurs à Abidjan (T2.6) :
 * Simule 3 livreurs moto en ligne qui déplacent leur position GPS toutes les 5 s
 * pour tester les vagues de dispatch, les rayons (3 km / 6 km / 10 km) et les expirations.
 *
 * Usage :
 *   pnpm sim:drivers -- --dry-run
 *   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... pnpm sim:drivers -- --ticks 12
 */
import process from 'node:process';

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const ticksIndex = args.indexOf('--ticks');
const maxTicks = ticksIndex >= 0 ? Math.max(1, Number(args[ticksIndex + 1] ?? 6)) : 6;
const intervalMs = 5000;

const SIMULATED_DRIVERS = [
  {
    name: 'Moussa (Marcory Zone 4)',
    phone: '+2250701000001',
    lat: 5.2912,
    lng: -3.9912,
    dLat: 0.0004,
    dLng: 0.0003,
  },
  {
    name: 'Awa (Plateau Centre)',
    phone: '+2250701000002',
    lat: 5.3248,
    lng: -4.0211,
    dLat: -0.0003,
    dLng: 0.0004,
  },
  {
    name: 'Ibrahim (Cocody Riviera 2)',
    phone: '+2250701000003',
    lat: 5.3519,
    lng: -3.9721,
    dLat: -0.0004,
    dLng: -0.0002,
  },
];

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!dryRun && (!supabaseUrl || !serviceKey)) {
  console.log(
    'ℹ️  Variables SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY absentes — exécution en mode --dry-run.',
  );
}

const isLive = !dryRun && Boolean(supabaseUrl && serviceKey);

async function pushDriverPosition(driver) {
  const res = await fetch(`${supabaseUrl}/rest/v1/rpc/update_location`, {
    method: 'POST',
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      p_lat: Number(driver.lat.toFixed(6)),
      p_lng: Number(driver.lng.toFixed(6)),
      p_heading: 90,
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`HTTP ${res.status}: ${text}`);
  }
}

async function run() {
  console.log(
    `🛵 Simulation Bôrô démarrée (${isLive ? 'LIVE Supabase' : 'DRY-RUN'}, ${maxTicks} ticks, 3 livreurs sur Abidjan)`,
  );

  for (let tick = 1; tick <= maxTicks; tick += 1) {
    for (const driver of SIMULATED_DRIVERS) {
      driver.lat += driver.dLat;
      driver.lng += driver.dLng;
      const coords = `${driver.lat.toFixed(5)}, ${driver.lng.toFixed(5)}`;
      if (isLive) {
        try {
          await pushDriverPosition(driver);
          console.log(`[tick ${tick}/${maxTicks}] ✅ ${driver.name} → ${coords}`);
        } catch (err) {
          console.error(`[tick ${tick}/${maxTicks}] ⚠️ ${driver.name} : ${err.message}`);
        }
      } else {
        console.log(`[tick ${tick}/${maxTicks}] 📍 ${driver.name} → ${coords}`);
      }
    }
    if (tick < maxTicks && isLive) {
      await new Promise((resolve) => setTimeout(resolve, intervalMs));
    }
  }

  console.log('✅ Simulation terminée.');
}

run().catch((err) => {
  console.error('❌ Erreur simulation :', err);
  process.exit(1);
});
