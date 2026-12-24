import { DEFAULT_PRICING, formatFcfa } from '@boro/core';
import { BigButton, Card } from '@boro/ui';
import { MessageCircle, Phone } from 'lucide-react';

import { ClientWebShell } from '@/components/ClientChrome';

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
        <Card padding="lg" className="space-y-3 h-fit">
          <h2 className="text-lg font-extrabold text-ink-950">Une question sur votre colis ?</h2>
          <p className="text-sm text-ink-500">
            Contactez directement un agent Nomax sur WhatsApp ou par téléphone.
          </p>
          <BigButton variant="primary" leftIcon={<MessageCircle className="h-5 w-5" />}>
            Écrire sur WhatsApp support
          </BigButton>
          <BigButton variant="secondary" leftIcon={<Phone className="h-5 w-5" />}>
            Appeler le support Nomax
          </BigButton>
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
