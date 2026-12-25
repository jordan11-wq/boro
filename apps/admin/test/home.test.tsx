import { createMockDataClient } from '@boro/core/data';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const pushMock = vi.fn();
const routerMock = { push: pushMock, replace: vi.fn(), back: vi.fn() };
const searchParamsMock = new URLSearchParams();
let routeParamsMock: Record<string, string> = {};

vi.mock('next/navigation', () => ({
  useRouter: () => routerMock,
  useSearchParams: () => searchParamsMock,
  useParams: () => routeParamsMock,
}));

import AdminOrderDetailPage from '../src/app/commandes/[id]/page';
import AdminOrdersPage from '../src/app/commandes/page';
import AdminDriverDetailPage from '../src/app/livreurs/[id]/page';
import AdminDriversPage from '../src/app/livreurs/page';
import AdminDashboardPage from '../src/app/page';
import AdminPricingPage from '../src/app/tarifs/page';
import { sanitizeCsvCell } from '../src/lib/csv';
import { AdminProviders } from '../src/providers/AdminProviders';

async function signInTestAdmin() {
  const client = createMockDataClient({ latencyRangeMs: [0, 0] });
  await client.auth.verifyOtp('+2250700112233', '123456', 'admin');
}

describe('apps/admin Web-first command center & Phase 2 interactive operations', () => {
  beforeEach(() => {
    pushMock.mockReset();
    routeParamsMock = {};
    localStorage.clear();
  });

  it(
    'renders live command center KPIs, alert banner, chart, map and interactive filter tabs',
    async () => {
      await signInTestAdmin();

      render(
        <AdminProviders>
          <AdminDashboardPage />
        </AdminProviders>,
      );

      await waitFor(() => {
        expect(
          screen.getByRole('heading', { name: 'Centre de pilotage · Abidjan' }),
        ).toBeInTheDocument();
      });
      expect(screen.getByText('Volume de courses & Revenus — 7 derniers jours')).toBeInTheDocument();
      expect(screen.getByText('Carte de dispatch en temps réel — Abidjan')).toBeInTheDocument();

      await waitFor(() => {
        expect(screen.getByText('20 courses')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByRole('button', { name: 'En attente' }));
      await waitFor(() => {
        expect(screen.getAllByText('#BR-240802').length).toBeGreaterThanOrEqual(1);
      });
    },
    10_000,
  );

  it(
    'supports manual driver assignment on /commandes/[id] and driver KYC validation on /livreurs/[id]',
    async () => {
      await signInTestAdmin();

      const { rerender } = render(
        <AdminProviders>
          <AdminOrdersPage />
        </AdminProviders>,
      );
      await waitFor(() => {
        expect(screen.getByRole('heading', { name: 'Commandes' })).toBeInTheDocument();
      });
      await waitFor(() => {
        expect(screen.getByText('#BR-240801')).toBeInTheDocument();
      });

      routeParamsMock = { id: 'BR-240802' };
      rerender(
        <AdminProviders>
          <AdminOrderDetailPage />
        </AdminProviders>,
      );
      await waitFor(() => {
        expect(screen.getByText('Chronologie de suivi')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Attribuer manuellement' })).toBeInTheDocument();
      });

      fireEvent.click(screen.getByRole('button', { name: 'Attribuer manuellement' }));
      await waitFor(() => {
        expect(screen.getByText(/Commande #BR-240802 attribuée/i)).toBeInTheDocument();
      });

      rerender(
        <AdminProviders>
          <AdminDriversPage />
        </AdminProviders>,
      );
      await waitFor(() => {
        expect(screen.getByText('Kouassi Konan')).toBeInTheDocument();
      });

      routeParamsMock = { id: 'DRV-003' };
      rerender(
        <AdminProviders>
          <AdminDriverDetailPage />
        </AdminProviders>,
      );
      await waitFor(() => {
        expect(screen.getByRole('button', { name: 'Valider ce livreur' })).toBeInTheDocument();
      });
      fireEvent.click(screen.getByRole('button', { name: 'Valider ce livreur' }));
      await waitFor(() => {
        expect(screen.getByText(/Livreur validé/i)).toBeInTheDocument();
      });

      rerender(
        <AdminProviders>
          <AdminPricingPage />
        </AdminProviders>,
      );
      await waitFor(() => {
        expect(screen.getByText('Grille tarifaire')).toBeInTheDocument();
      });
      expect(screen.getByLabelText('Forfait Moto')).toHaveValue(1000);
      fireEvent.click(screen.getByRole('button', { name: /Enregistrer les tarifs/i }));
      await waitFor(() => {
        expect(screen.getByText(/Grille tarifaire enregistrée/i)).toBeInTheDocument();
      });
    },
    15_000,
  );

  it('blocks unauthenticated access via fail-closed AdminAuthGate and neutralizes CSV formula injection', async () => {
    // 1. CWE-1236 : neutralisation des formules tableur
    expect(sanitizeCsvCell('=CMD|\' /C calc\'!A0')).toBe("'=CMD|' /C calc'!A0");
    expect(sanitizeCsvCell('+SUM(A1:A5)')).toBe("'+SUM(A1:A5)");
    expect(sanitizeCsvCell('-1+1')).toBe("'-1+1");
    expect(sanitizeCsvCell('@HYPERLINK("http://evil")')).toBe('"\'@HYPERLINK(""http://evil"")"');
    expect(sanitizeCsvCell('Marcory; Zone 4')).toBe('"Marcory; Zone 4"');
    expect(sanitizeCsvCell(2050)).toBe('2050');

    // 2. Garde fail-closed lorsque la session admin est absente
    const client = createMockDataClient({ latencyRangeMs: [0, 0] });
    await client.auth.signOut('admin');

    render(
      <AdminProviders>
        <AdminDashboardPage />
      </AdminProviders>,
    );

    await waitFor(() => {
      expect(screen.getByText("Accès réservé à l'équipe Nomax")).toBeInTheDocument();
    });
    expect(screen.queryByText('Centre de pilotage · Abidjan')).not.toBeInTheDocument();
  });
});
