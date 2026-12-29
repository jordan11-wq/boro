import { createMockDataClient } from '@boro/core/data';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const pushMock = vi.fn();
const routerMock = { push: pushMock, replace: vi.fn(), back: vi.fn() };
const searchParamsMock = new URLSearchParams();

vi.mock('next/navigation', () => ({
  useRouter: () => routerMock,
  useSearchParams: () => searchParamsMock,
}));

import DriverEarningsPage from '../src/app/gains/page';
import DriverHomePage from '../src/app/page';
import DriverAndroidSpikePage from '../src/app/spike/page';
import { DriverProviders } from '../src/providers/DriverProviders';
import { useDriverStore } from '../src/stores/useDriverStore';

async function signInTestDriver() {
  const client = createMockDataClient({ latencyRangeMs: [0, 0] });
  const session = await client.auth.verifyOtp('+2250779341208', '123456', 'livreur');
  useDriverStore.getState().setActiveDriverId(session.user.id);
}

describe('apps/livreur Web-first cockpit & authenticated flow', () => {
  beforeEach(() => {
    pushMock.mockReset();
    localStorage.clear();
    useDriverStore.getState().setActiveDriverId('');
  });

  it('blocks unauthenticated access to cockpit via fail-closed DriverAuthGate', async () => {
    render(
      <DriverProviders>
        <DriverHomePage />
      </DriverProviders>,
    );

    await waitFor(() => {
      expect(screen.getByText('Connexion livreur requise')).toBeInTheDocument();
    });
  });

  it('loads pending Abidjan offers once signed in and accepts an offer into /course', async () => {
    await signInTestDriver();

    render(
      <DriverProviders>
        <DriverHomePage />
      </DriverProviders>,
    );

    await waitFor(() => {
      expect(screen.getAllByLabelText('FastLivrô Livreur').length).toBeGreaterThanOrEqual(1);
    });
    expect(screen.getByText('Revenus hebdomadaires')).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText(/Nouvelle course disponible #BR-/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Accepter la course/i }));
    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith(expect.stringMatching(/^\/course\?id=BR-/));
    });
  });

  it('renders live driver wallet and processes a payout mutation', async () => {
    await signInTestDriver();

    render(
      <DriverProviders>
        <DriverEarningsPage />
      </DriverProviders>,
    );

    await waitFor(() => {
      expect(screen.getByText('Mes gains & retraits')).toBeInTheDocument();
    });
    await waitFor(() => {
      expect(screen.getAllByText('34 200 FCFA').length).toBeGreaterThanOrEqual(1);
    });

    fireEvent.click(screen.getByRole('button', { name: /Retirer 10 000 FCFA/i }));
    await waitFor(() => {
      expect(screen.getAllByText('24 200 FCFA').length).toBeGreaterThanOrEqual(1);
    });
  });

  it('renders Phase 0.7 Android Spike console with GPS watcher and full-screen ringtone test', async () => {
    render(
      <DriverProviders>
        <DriverAndroidSpikePage />
      </DriverProviders>,
    );

    expect(screen.getByText('ci.boro.livreur')).toBeInTheDocument();
    expect(screen.getByText('boro_urgent_offers')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Démarrer le test GPS arrière-plan/i }));
    await waitFor(() => {
      expect(screen.getByText(/Derniers points GPS \(1\)/)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Arrêter le suivi GPS/i }));
  });
});
