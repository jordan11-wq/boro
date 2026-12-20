import { Button } from '@boro/ui';
import { Plus } from 'lucide-react';
import Link from 'next/link';

import { AdminDashboardClient } from '@/components/AdminDashboardClient';
import { AdminShell } from '@/components/AdminShell';

export default function AdminDashboardPage() {
  return (
    <AdminShell
      active="dashboard"
      title="Centre de pilotage · Abidjan"
      breadcrumb="Dispatch en temps réel"
      headerAction={
        <Link href="/commandes/nouvelle">
          <Button variant="dark" leftIcon={<Plus className="h-4 w-4" />}>
            + Nouvelle commande
          </Button>
        </Link>
      }
    >
      <AdminDashboardClient />
    </AdminShell>
  );
}
