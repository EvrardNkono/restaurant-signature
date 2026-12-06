// api/checkout.ts
// ⛔ DÉSACTIVÉ pour raison de sécurité.
// Cet endpoint créait une session Stripe à partir des prix envoyés par le navigateur,
// ce qui permettait de payer n'importe quel montant. Il n'est utilisé par aucune page.
// Les paiements passent uniquement par le backend : POST /api/payments/create-checkout-session
// (qui recalcule tous les prix depuis la base de données).
export default function handler(_req: any, res: any) {
  res.status(410).json({ message: 'Endpoint désactivé' });
}
