import Stripe from 'stripe';
import { sanitizeName } from './name.js';
import { creditType } from '../lib/stripe-metadata.js';

const priceIds = {
  unico: process.env.STRIPE_PRICE_UNICO,
  // 'avulso' e 'unico' usam o mesmo Price, mas representam intenções diferentes: créditos independentes ou compensação das próprias emissões. Separar permite agregações distintas.
  avulso: process.env.STRIPE_PRICE_UNICO,
  mensal: process.env.STRIPE_PRICE_MENSAL,
  anual: process.env.STRIPE_PRICE_ANUAL,
};

// Créditos ARR: preparados, ainda fora de venda. Só são aceitos com ARR_SALES=true
// e com Prices próprios, para que a Stripe nunca cobre ARR com o nome de REDD+.
// Veja ops/arr-credits.md.
const arrPriceIds = {
  unico: process.env.STRIPE_PRICE_ARR_UNICO,
  avulso: process.env.STRIPE_PRICE_ARR_UNICO,
  mensal: process.env.STRIPE_PRICE_ARR_MENSAL,
  anual: process.env.STRIPE_PRICE_ARR_ANUAL,
};

// Converte o valor informado pelo Stripe sem mascarar valores decimais ou nulos.
function valorEfetivoCentavos(price) {
  if (price.unit_amount !== null && price.unit_amount !== undefined) {
    return price.unit_amount;
  }
  if (price.unit_amount_decimal) {
    return Number(price.unit_amount_decimal);
  }
  return null;
}

// Formata os centavos cobrados em reais no padrão brasileiro.
function formatarBRL(centavos) {
  if (centavos === null || centavos === undefined) return null;
  return 'R$ ' + (centavos / 100).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default async function handler(req, res) {
  const base = String(process.env.SITE_URL || '').replace(/\/$/, '');

  res.setHeader('Access-Control-Allow-Origin', base);
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ erro: 'Method not allowed' });
  }

  // Contadores em memória não são compartilhados entre instâncias serverless e não limitam o volume de forma confiável.
  const origin = req.headers.origin;
  if (origin && origin !== 'https://carbonpocket.app') {
    return res.status(403).json({ erro: 'Forbidden' });
  }

  const contentType = req.headers['content-type'] || '';
  if (!/^application\/json(?:\s*;|$)/i.test(contentType)) {
    return res.status(415).json({ erro: 'Content-Type must be application/json' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      console.error('BODY_INVALIDO_TEXTO', body.slice(0, 100));
      return res.status(400).json({ erro: 'Invalid request' });
    }
  }
  if (
    !body ||
    typeof body !== 'object' ||
    Array.isArray(body) ||
    Object.keys(body).length === 0
  ) {
    console.error('BODY_AUSENTE', typeof req.body);
    return res.status(400).json({ erro: 'Invalid request' });
  }

  const categoriasValidas = ['unico', 'avulso', 'mensal', 'anual'];
  const categoria = categoriasValidas.includes(body.categoria)
    ? body.categoria
    : 'mensal';
  if (
    categoria === 'avulso' &&
    (
      typeof body.emissaoKg !== 'number' ||
      !Number.isInteger(body.emissaoKg) ||
      body.emissaoKg < 25 ||
      body.emissaoKg > 10000
    )
  ) {
    return res.status(400).json({ erro: 'Invalid credit amount.' });
  }

  const credito = creditType(body);
  if (credito === 'arr' && process.env.ARR_SALES !== 'true') {
    return res.status(400).json({ erro: 'Credit type not available' });
  }

  try {
    const requiredVariables = {
      STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
      STRIPE_PRICE_UNICO: process.env.STRIPE_PRICE_UNICO,
      STRIPE_PRICE_MENSAL: process.env.STRIPE_PRICE_MENSAL,
      STRIPE_PRICE_ANUAL: process.env.STRIPE_PRICE_ANUAL,
      SITE_URL: process.env.SITE_URL,
      ...(credito === 'arr'
        ? {
            STRIPE_PRICE_ARR_UNICO: arrPriceIds.unico,
            STRIPE_PRICE_ARR_MENSAL: arrPriceIds.mensal,
            STRIPE_PRICE_ARR_ANUAL: arrPriceIds.anual,
          }
        : {}),
    };
    const missingVariables = Object.entries(requiredVariables)
      .filter(([, value]) => !value)
      .map(([key]) => key);

    if (missingVariables.length > 0) {
      console.error(`Variaveis obrigatorias ausentes: ${missingVariables.join(', ')}`);
      return res.status(500).json({
        erro: 'Unable to start payment',
      });
    }
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
    const quantidade = categoria === 'avulso'
      ? body.emissaoKg
      : Math.min(
        100000,
        Math.max(25, Math.round(Number(body.emissaoKg) || 0)),
      );
    const nome = sanitizeName(body.nome);
    const publicNameConsent = body.exibirNome === true;
    const optOut = !publicNameConsent;
    const email = String(body.email || '');
    const origensValidas = ['site', 'app'];
    const origem = origensValidas.includes(body.origem) ? body.origem : 'site';
    const paisInformado = String(body.pais ?? '').trim().toUpperCase();
    const pais = /^[A-Z]{2}$/.test(paisInformado) ? paisInformado : 'nao_informado';
    const mode = ['unico', 'avulso'].includes(categoria) ? 'payment' : 'subscription';

    const metadata = {
      nome,
      emissao_kg: String(quantidade),
      categoria,
      credito,
      opt_out: String(optOut),
      exibir_nome: String(publicNameConsent),
      // Registra a origem da compra; o app deve enviar origem = 'app'.
      origem,
      pais,
    };
    const session = await stripe.checkout.sessions.create({
      mode,
      line_items: [
        {
          price: (credito === 'arr' ? arrPriceIds : priceIds)[categoria],
          quantity: quantidade,
        },
      ],
      ...(email ? { customer_email: email } : {}),
      metadata,
      ...(!['unico', 'avulso'].includes(categoria)
        ? { subscription_data: { metadata } }
        : {}),
      success_url: `${base}/carbonpocket-calculator/sucesso.html?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${base}/carbonpocket-calculator/`,
    });
    const sessionCompleta = await stripe.checkout.sessions.retrieve(session.id, {
      expand: ['line_items'],
    });

    return res.status(200).json({
      url: session.url,
      amount_total: sessionCompleta.amount_total,
      amount_total_display: formatarBRL(sessionCompleta.amount_total),
      currency: sessionCompleta.currency,
      quantity: sessionCompleta.line_items?.data?.[0]?.quantity ?? null,
      mode: sessionCompleta.mode,
    });
  } catch (error) {
    console.error('ERRO_STRIPE_CHECKOUT', error.type, error.code, error.param);
    return res.status(500).json({
      erro: 'Unable to start payment',
    });
  }
}
