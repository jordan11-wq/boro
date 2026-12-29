import { DEFAULT_PRICING, formatFcfa } from '@boro/core';
import { BigButton, Card } from '@boro/ui';
import { MessageCircle, Phone } from 'lucide-react';

import { ClientWebShell } from '@/components/ClientChrome';

const SUPPORT_PHONE_E164 = '+2250779528330';
const SUPPORT_WHATSAPP_URL =
  'https://wa.me/2250779528330?text=Bonjour%20Support%20FastLivr%C3%B4%2C%20j%27ai%20besoin%20d%27aide%20pour%20une%20livraison.';

const FAQ = [
  {
    q: 'Comment est calculé le prix ?',
    a: `Forfait ${formatFcfa(DEFAULT_PRICING.moto.baseFcfa)} en moto (${DEFAULT_PRICING.moto.includedKm} km inclus, ex. dans la même commune) puis ${formatFcfa(DEFAULT_PRICING.moto.perKmFcfa)} par km supplémentaire arrondi à la centaine supérieure. Vous pouvez aussi ajouter +100 à +300 FCFA reversés à 100 % au livreur.`,
  },
  {
    q: 'Comment fonctionne le code de livraison ?',
    a: 'Le destinataire reçoit un code à 4 chiffres par SMS et le donne au livreur uniquement à la remise du colis.',
  },
  {
    q: 'Puis-je annuler une commande ?',
    a: 'Gratuitement tant qu’aucun livreur n’a accepté ou dans les 2 premières minutes, puis 500 FCFA versés au livreur.',
  },
];

export default function ClientHelpPage() {
  return (
    <ClientWebShell
      active="profil"
      pageTitle="Aide & support Abidjan"
      pageSubtitle="Notre équipe répond 7 j/7 de 7 h à 22 h."
      backHref="/profil"
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[380px_1fr]">
        <Card padding="lg" className="h-fit space-y-3">
          <h2 className="text-lg font-extrabold text-ink-950">Une question sur votre colis ?</h2>
          <p className="text-sm text-ink-500">
            Contactez directement un agent FastLivrô sur WhatsApp ou par téléphone.
          </p>
          <a href={SUPPORT_WHATSAPP_URL} target="_blank" rel="noreferrer" className="block">
            <BigButton variant="primary" leftIcon={<MessageCircle className="h-5 w-5" />}>
              Écrire sur WhatsApp support
            </BigButton>
          </a>
          <a href={`tel:${SUPPORT_PHONE_E164}`} className="block">
            <BigButton variant="secondary" leftIcon={<Phone className="h-5 w-5" />}>
              Appeler le support FastLivrô
            </BigButton>
          </a>
        </Card>

        <div className="space-y-3">
          {FAQ.map((item) => (
            <Card key={item.q} padding="lg">
              <p className="text-base font-extrabold text-ink-950">{item.q}</p>
              <p className="mt-1.5 text-sm text-ink-500">{item.a}</p>
            </Card>
          ))}
        </div>
      </div>
    </ClientWebShell>
  );
}
