import { BookingWorkspace } from '@/components/BookingWorkspace';
import { ClientAuthGate } from '@/components/ClientAuthGate';
import { ClientWebShell } from '@/components/ClientChrome';

export default function ClientAccueilPage() {
  return (
    <ClientAuthGate requireAuth redirectTo="/inscription?next=/accueil">
      <ClientWebShell active="accueil" fullBleed>
        <BookingWorkspace />
      </ClientWebShell>
    </ClientAuthGate>
  );
}
