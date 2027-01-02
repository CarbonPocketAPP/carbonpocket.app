import Stripe from 'stripe';
import { APP_DB_NAME, collectRound, saveRound } from '../lib/round-records.js';
import { createUnpooledDatabase } from './db-unpooled.js';

const [cycle, option] = process.argv.slice(2);
const previewOnly = option === '--preview';

function projectDetailsFromEnvironment() {
  const details = {
    projectName: process.env.COMPENSATION_PROJECT_NAME,
    projectId: process.env.COMPENSATION_PROJECT_ID,
    methodologyId: process.env.COMPENSATION_METHODOLOGY_ID,
    vintageRange: process.env.COMPENSATION_VINTAGE_RANGE,
  };
  const missing = Object.entries(details)
    .filter(([, value]) => !value?.trim())
    .map(([key]) => key);

  if (missing.length > 0) {
    throw new Error(
      `Informe dados verificados do projeto em COMPENSATION_PROJECT_NAME, COMPENSATION_PROJECT_ID, COMPENSATION_METHODOLOGY_ID e COMPENSATION_VINTAGE_RANGE antes de criar uma rodada: ${missing.join(', ')}`,
    );
  }

  return details;
}

async function main() {
  if (!/^\d{4}-\d{2}$/.test(cycle || '') || (option && !previewOnly)) {
    console.error('Uso: node scripts/close-round.js AAAA-MM [--preview]');
    process.exitCode = 1;
    return;
  }

  const { db, pool } = createUnpooledDatabase();
  const { db: appDb, pool: appPool } = createUnpooledDatabase(APP_DB_NAME);
  try {
    if (!process.env.STRIPE_SECRET_KEY) {
      throw new Error('STRIPE_SECRET_KEY é obrigatória para conferir os reembolsos.');
    }
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
    const round = await collectRound({ db, appDb, stripe });
    const sumKg = (sales) => sales.reduce((total, sale) => total + sale.kg, 0);
    console.log('RESUMO_RODADA', {
      cycle,
      site: { vendas: round.pending.length, kg: sumKg(round.pending) },
      siteSemRegistro: { vendas: round.missing.length, kg: sumKg(round.missing) },
      app: { vendas: round.app.length, kg: sumKg(round.app) },
      arrForaDaSoma: { vendas: round.arr.length, kg: sumKg(round.arr) },
      reembolsadasForaDaSoma: { vendas: round.refunded.length, kg: sumKg(round.refunded) },
      totalKg: round.totalKg,
      totalTonnes: round.totalTonnes,
      roundingDelta: round.totalTonnes * 1000 - round.totalKg,
    });
    for (const sale of round.review) {
      console.warn('CONFERIR_NA_STRIPE', { pagamento: sale.reference, kg: sale.kg, motivo: sale.reason });
    }

    if (round.totalKg === 0) {
      console.log('Nenhuma contribuição pendente para fechar.');
      return;
    }
    if (previewOnly) {
      console.log('Prévia: nada foi gravado.');
      return;
    }

    const saved = await saveRound(db, {
      cycle,
      round,
      projectDetails: projectDetailsFromEnvironment,
    });
    console.log('RODADA_FECHADA', { cycle, ...saved });
  } finally {
    await pool.end();
    await appPool.end();
  }
}

await main();
