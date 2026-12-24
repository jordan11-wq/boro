import { BigButton, Card } from '@boro/ui';
import { BatteryCharging, MessageCircle, Smartphone } from 'lucide-react';
import Link from 'next/link';

import { DriverWebShell } from '@/components/DriverChrome';

export default function DriverHelpPage() {
  return (
    <DriverWebShell
      active="profil"
      requireAuth={false}
      pageTitle="Aide livreur & réglages Android"
      pageSubtitle="Conseils pour ne manquer aucune proposition de course sur le terrain."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card padding="lg" className="flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-squircle bg-ink-950 text-white">
              <BatteryCharging className="h-6 w-6 text-brand-400" />
            </span>
            <h2 className="text-lg font-extrabold text-ink-950">
              Ne manquez aucune sonnerie (Tecno, Infinix, Xiaomi)
            </h2>
            <p className="text-sm leading-relaxed text-ink-500">
              Désactivez l&apos;économie de batterie pour <strong>Nomax Livreur</strong> et autorisez
              le démarrage en arrière-plan pour continuer à recevoir les courses même écran
              verrouillé.
            </p>
          </div>
          <Link href="/spike" className="block">
            <BigButton variant="dark" leftIcon={<Smartphone className="h-5 w-5" />}>
              Tester le GPS arrière-plan &amp; la sonnerie (Spike 0.7)
            </BigButton>
          </Link>
        </Card>

        <Card padding="lg" className="flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <h2 className="text-lg font-extrabold text-ink-950">Contacter le dispatch Abidjan</h2>
            <p className="text-sm text-ink-500">
              Un souci de code, un destinataire absent ou un problème sur la route ? Notre équipe
              dispatch répond immédiatement.
            </p>
          </div>
          <a
            href="https://wa.me/2250700000001?text=Bonjour%20Dispatch%20B%C3%B4r%C3%B4%20Livreur"
            target="_blank"
            rel="noreferrer"
            className="block"
          >
            <BigButton variant="primary" leftIcon={<MessageCircle className="h-5 w-5" />}>
              Écrire au dispatch sur WhatsApp
            </BigButton>
          </a>
        </Card>
      </div>
    </DriverWebShell>
  );
}
