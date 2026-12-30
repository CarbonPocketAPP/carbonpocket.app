export const SUPPORT_EMAIL = 'info@carbonpocket.app';

// {code} and {date} are filled in below.
export const REFUND_CONFIRMATION = {
  en: ['We received your refund request', 'We received your withdrawal and refund request for purchase {code} on {date}.', 'If you have the right to a refund, we return the full amount to the payment method you used, within 14 days at the latest. If this purchase is a subscription, we also cancel it.', 'Reply to this email if you have a question.'],
  pt: ['Recebemos seu pedido de reembolso', 'Recebemos seu pedido de desistência e reembolso da compra {code} em {date}.', 'Se você tiver direito ao reembolso, devolvemos o valor integral para a forma de pagamento que você usou, em até 14 dias. Se a compra for uma assinatura, também a cancelamos.', 'Responda a este e-mail se tiver alguma dúvida.'],
  es: ['Hemos recibido tu solicitud de reembolso', 'Recibimos tu solicitud de desistimiento y reembolso de la compra {code} el {date}.', 'Si tienes derecho al reembolso, devolvemos el importe íntegro al método de pago que usaste, en un plazo máximo de 14 días. Si la compra es una suscripción, también la cancelamos.', 'Responde a este correo si tienes alguna pregunta.'],
  fr: ['Nous avons reçu votre demande de remboursement', 'Nous avons reçu votre demande de rétractation et de remboursement pour l’achat {code} le {date}.', 'Si vous avez droit au remboursement, nous reversons la totalité du montant sur le moyen de paiement utilisé, au plus tard sous 14 jours. S’il s’agit d’un abonnement, nous le résilions aussi.', 'Répondez à cet e-mail si vous avez une question.'],
  de: ['Wir haben Ihre Erstattungsanfrage erhalten', 'Wir haben Ihren Widerruf und Ihre Erstattungsanfrage für den Kauf {code} am {date} erhalten.', 'Wenn Sie Anspruch auf eine Erstattung haben, zahlen wir den vollen Betrag spätestens innerhalb von 14 Tagen auf das verwendete Zahlungsmittel zurück. Handelt es sich um ein Abo, kündigen wir es ebenfalls.', 'Antworten Sie auf diese E-Mail, wenn Sie Fragen haben.'],
  it: ['Abbiamo ricevuto la tua richiesta di rimborso', 'Abbiamo ricevuto la tua richiesta di recesso e rimborso per l’acquisto {code} il {date}.', 'Se hai diritto al rimborso, restituiamo l’intero importo sul metodo di pagamento usato, al massimo entro 14 giorni. Se l’acquisto è un abbonamento, lo annulliamo anche.', 'Rispondi a questa email se hai domande.'],
  ja: ['返金のご依頼を受け付けました', '購入 {code} の撤回と返金のご依頼を {date} に受け付けました。', '返金の対象となる場合は、遅くとも14日以内に、ご利用のお支払い方法へ全額を返金します。サブスクリプションの場合は、解約も行います。', 'ご不明な点がありましたら、このメールにご返信ください。'],
  ko: ['환불 요청을 접수했습니다', '구매 {code}에 대한 철회 및 환불 요청을 {date}에 접수했습니다.', '환불 대상인 경우 늦어도 14일 이내에 사용하신 결제 수단으로 전액을 환불해 드립니다. 구독 상품인 경우 구독도 해지합니다.', '궁금한 점이 있으면 이 이메일에 답장해 주세요.'],
  zh: ['我们已收到您的退款申请', '我们已于 {date} 收到您对订单 {code} 的撤销和退款申请。', '如果您有权获得退款，我们最迟会在 14 天内将全部款项退回您使用的付款方式。如果是订阅，我们也会将其取消。', '如有疑问，请直接回复此邮件。'],
  ru: ['Мы получили ваш запрос на возврат', 'Мы получили ваш отказ от покупки {code} и запрос на возврат средств {date}.', 'Если вы имеете право на возврат, мы вернём всю сумму на использованный способ оплаты не позднее чем через 14 дней. Если это подписка, мы также отменим её.', 'Если у вас есть вопросы, ответьте на это письмо.'],
  ar: ['استلمنا طلب استرداد المبلغ', 'استلمنا طلب العدول عن الشراء {code} واسترداد مبلغه في {date}.', 'إذا كان لك حق في الاسترداد، نعيد المبلغ كاملًا إلى وسيلة الدفع التي استخدمتها خلال 14 يومًا كحد أقصى. وإذا كان الشراء اشتراكًا، نلغيه أيضًا.', 'يمكنك الرد على هذه الرسالة إذا كان لديك سؤال.'],
  sv: ['Vi har tagit emot din begäran om återbetalning', 'Vi tog emot din ångerbegäran och begäran om återbetalning för köpet {code} den {date}.', 'Om du har rätt till återbetalning betalar vi tillbaka hela beloppet till det betalningssätt du använde, senast inom 14 dagar. Om köpet är en prenumeration avslutar vi även den.', 'Svara på det här mejlet om du har några frågor.'],
};

const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const utc = (date) => `${date.toISOString().slice(0, 16).replace('T', ' ')} UTC`;

export function customerEmail({ code, lang, requestedAt }) {
  const language = Object.hasOwn(REFUND_CONFIRMATION, lang) ? lang : 'en';
  const [subject, ...lines] = REFUND_CONFIRMATION[language];
  const html = lines
    .map((line) => line.replace('{code}', code).replace('{date}', utc(requestedAt)))
    .map((line) => `<p>${escapeHtml(line)}</p>`)
    .join('');
  return {
    subject: `${subject} (${code})`,
    htmlContent: `<html lang="${language}" dir="${language === 'ar' ? 'rtl' : 'ltr'}"><body style="font-family:sans-serif;line-height:1.6">${html}<p>Carbon Pocket<br>${SUPPORT_EMAIL}</p></body></html>`,
  };
}

// Tells the owner what to press in Stripe. Nothing is refunded automatically.
export function ownerEmail({ code, email, purchase, requestedAt }) {
  const paidAt = new Date(purchase.paidAt * 1000);
  const days = Math.floor((requestedAt - paidAt) / 86400000);
  const dashboard = 'https://dashboard.stripe.com';
  const payment = purchase.paymentId
    ? `${dashboard}/payments/${purchase.paymentId}`
    : `${dashboard}/invoices/${purchase.invoiceId}`;
  const amount = `${((purchase.amount ?? 0) / 100).toFixed(2)} ${String(purchase.currency || '').toUpperCase()}`;
  const deadline = new Date(requestedAt.getTime() + 14 * 86400000);
  const lines = [
    `Purchase: ${code}`,
    `Amount: ${amount}`,
    `Paid: ${utc(paidAt)} (${days} days before this request)`,
    `Customer: ${email}`,
    `Refund by: ${utc(deadline).slice(0, 10)}`,
  ].map((line) => `<li>${escapeHtml(line)}</li>`).join('');
  return {
    subject: `Refund request ${code}: ${amount}`,
    htmlContent: `<html><body style="font-family:sans-serif;line-height:1.6"><p>A customer asked for a refund on the website.</p><ul>${lines}</ul><p>1. <a href="${payment}">Open the payment in Stripe</a> and press Refund.</p>${purchase.subscriptionId ? `<p>2. <a href="${dashboard}/subscriptions/${purchase.subscriptionId}">Open the subscription</a> and cancel it, so it does not renew.</p>` : ''}<p>A full refund is due within 7 days of payment, or 14 days in the European Union, the European Economic Area and the United Kingdom. After that, a refund is due only if the law requires it.</p></body></html>`,
  };
}
