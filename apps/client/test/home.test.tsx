import { createMockDataClient } from '@boro/core/data';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const pushMock = vi.fn();
const replaceMock = vi.fn();
const routerMock = { push: pushMock, replace: replaceMock, back: vi.fn() };
const searchParamsMock = new URLSearchParams();

vi.mock('next/navigation', () => ({
  useRouter: () => routerMock,
  useSearchParams: () => searchParamsMock,
}));

import ClientAccueilPage from '../src/app/accueil/page';
import ClientLiveOrderPage from '../src/app/course/page';
import ClientHistoryPage from '../src/app/historique/page';
import ClientRegisterPage from '../src/app/inscription/page';
import ClientHomePage from '../src/app/page';
import ClientSummaryPage from '../src/app/recapitulatif/page';
import ClientVehiclePage from '../src/app/vehicule/page';
import { ClientProviders } from '../src/providers/ClientProviders';
import { useOrderDraftStore } from '../src/stores/useOrderDraftStore';

async function signInDemoClient() {
  const client = createMockDataClient({ latencyRangeMs: [0, 0] });
  await client.auth.verifyOtp('+2250708452190', '123456', 'client');
}

describe('apps/client Lalamove flow, mandatory signup gate & Abidjan pricing', () => {
  beforeEach(() => {
    pushMock.mockReset();
    replaceMock.mockReset();
    localStorage.clear();
    useOrderDraftStore.getState().resetDraft();
  });

  it(
    'renders orange Hero on /, routes unauthenticated "Commander maintenant" to /inscription and updates live price',
    () => {
    render(
      <ClientProviders>
        <ClientHomePage />
      </ClientProviders>,
    );

    expect(screen.getByText(/Livraison rapide et/i)).toBeInTheDocument();
    expect(screen.getByText('+200')).toBeInTheDocument();
    expect(screen.getByText('+1 000')).toBeInTheDocument();
    expect(screen.getAllByText('1 000 FCFA').length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText(/TikTok/i)).not.toBeInTheDocument();
    expect(screen.queryByText('Espace Pro')).not.toBeInTheDocument();

    // Non connecté : "Commander maintenant" mène vers /inscription avant d'accéder à la commande
    const ctaLink = screen.getByRole('link', { name: /Commander maintenant/i });
    expect(ctaLink).toHaveAttribute('href', '/inscription?next=/accueil');

    // Frais de priorité +500 FCFA sur 4 km Moto (1 000 + 500 = 1 500 FCFA)
    fireEvent.click(screen.getByRole('button', { name: '+500 FCFA' }));
    expect(screen.getAllByText('1 500 FCFA').length).toBeGreaterThanOrEqual(1);

    // Trajet Yopougon -> Adjamé (8 km) Moto = 1 150 FCFA (1 000 + 3 × 50)
    fireEvent.click(screen.getByRole('button', { name: 'Standard' }));
    fireEvent.click(screen.getByRole('button', { name: /Yopougon → Adjamé/i }));
    expect(screen.getAllByText('1 150 FCFA').length).toBeGreaterThanOrEqual(1);

    // Tricycle 8 km = 2 300 FCFA (2 000 + 3 × 100)
    fireEvent.click(screen.getByRole('button', { name: /Tricycle/i }));
    expect(screen.getAllByText('2 300 FCFA').length).toBeGreaterThanOrEqual(1);
    },
    15_000,
  );

  it('requires registration before entering /accueil and supports signup via Lalamove card', async () => {
    const { rerender } = render(
      <ClientProviders>
        <ClientAccueilPage />
      </ClientProviders>,
    );

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith('/inscription?next=/accueil');
    });

    rerender(
      <ClientProviders>
        <ClientRegisterPage />
      </ClientProviders>,
    );

    expect(screen.getByText('Créer un compte gratuitement')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Numéro de téléphone/i), {
      target: { value: '07 11 22 33 44' },
    });
    fireEvent.change(screen.getByLabelText(/Nom complet/i), {
      target: { value: 'Kouadio Serge' },
    });
    fireEvent.click(screen.getByRole('button', { name: /S'inscrire gratuitement/i }));

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith(expect.stringMatching(/^\/connexion\/code\?/));
    });
  });

  it(
    'supports Lalamove multi-stops, schedule, vehicle details drawer and full checkout once signed in',
    async () => {
    await signInDemoClient();

    const { rerender } = render(
      <ClientProviders>
        <ClientAccueilPage />
      </ClientProviders>,
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Envoyer un colis' })).toBeInTheDocument();
    });
    expect(useOrderDraftStore.getState().pickupConfigured).toBe(false);
    expect(useOrderDraftStore.getState().dropoffConfigured).toBe(false);
    expect(screen.getAllByText('1 000 FCFA').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('Abidjan')).toBeInTheDocument();

    // Saisie dynamique d'un vrai itinéraire (Marcory → Cocody)
    useOrderDraftStore.getState().updateStop('pickup', {
      commune: 'Marcory',
      landmarkText: 'Zone 4, Pharmacie des Lagunes',
      point: { lat: 5.3018, lng: -3.9962 },
    });
    useOrderDraftStore.getState().updateStop('dropoff', {
      commune: 'Cocody',
      landmarkText: 'Angré 8e Tranche',
      point: { lat: 5.3885, lng: -3.9871 },
    });
    expect(useOrderDraftStore.getState().pickupConfigured).toBe(true);
    expect(useOrderDraftStore.getState().dropoffConfigured).toBe(true);
    expect(useOrderDraftStore.getState().distanceMeters).toBeGreaterThan(0);

    // Multi-arrêts : + Ajouter un arrêt
    fireEvent.click(screen.getByRole('button', { name: /Ajouter un arrêt/i }));
    expect(useOrderDraftStore.getState().extraStops).toHaveLength(1);

    // Heure de ramassage : Plus tard (programmer)
    fireEvent.click(screen.getByRole('button', { name: /Plus tard/i }));
    expect(useOrderDraftStore.getState().scheduleMode).toBe('later');

    // Ouverture du panneau Détails & dimensions véhicules
    fireEvent.click(screen.getByRole('button', { name: /Détails & dimensions/i }));
    expect(screen.getByText('Véhicules & dimensions')).toBeInTheDocument();

    // Frais de priorité +500 F
    fireEvent.click(screen.getByRole('button', { name: '+500 F' }));
    expect(useOrderDraftStore.getState().driverBoostFcfa).toBe(500);

    // Catalogue véhicules
    rerender(
      <ClientProviders>
        <ClientVehiclePage />
      </ClientProviders>,
    );
    expect(screen.getByRole('heading', { name: 'Véhicules & dimensions' })).toBeInTheDocument();

    // Récapitulatif avec MTN MoMo / Moov / Wave / Espèces
    rerender(
      <ClientProviders>
        <ClientSummaryPage />
      </ClientProviders>,
    );
    await waitFor(() => {
      expect(screen.getByText('Récapitulatif de la commande')).toBeInTheDocument();
    });
    expect(screen.getByText('MTN MoMo')).toBeInTheDocument();
    expect(screen.getByText('Moov Money')).toBeInTheDocument();
    expect(screen.getByText(/5 km inclus/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Nom du destinataire'), {
      target: { value: 'Yao Serge' },
    });
    fireEvent.change(screen.getByLabelText('Téléphone du destinataire'), {
      target: { value: '05 44 12 89 33' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Confirmer et trouver un livreur ·/i }));
    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith(expect.stringMatching(/^\/recherche\?id=BR-/));
    });

    rerender(
      <ClientProviders>
        <ClientHistoryPage />
      </ClientProviders>,
    );
    await waitFor(() => {
      expect(screen.getByText('#BR-240801')).toBeInTheDocument();
    });

    // Recommander en 1 clic depuis l'historique pré-remplit le brouillon et redirige vers /accueil
    const reorderButtons = screen.getAllByRole('button', { name: /Recommander/i });
    expect(reorderButtons.length).toBeGreaterThanOrEqual(1);
    fireEvent.click(reorderButtons[0]!);
    expect(pushMock).toHaveBeenCalledWith('/accueil');
    },
    15_000,
  );

  it(
    'supports live driver chat drawer and reassign driver action on /course',
    async () => {
    await signInDemoClient();
    searchParamsMock.set('id', 'BR-240810');

    render(
      <ClientProviders>
        <ClientLiveOrderPage />
      </ClientProviders>,
    );

    await waitFor(
      () => {
        expect(screen.getByText('#BR-240810')).toBeInTheDocument();
      },
      { timeout: 5_000 },
    );

    // Ouverture du chat intégré avec le livreur
    fireEvent.click(screen.getByRole('button', { name: /Ouvrir le chat avec le livreur/i }));
    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Je suis devant le portail' }));
    await waitFor(() => {
      expect(screen.getByText('Je suis devant le portail')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Fermer le chat' }));

    // Changer de livreur (avant ramassage)
    fireEvent.click(screen.getByRole('button', { name: /Changer de livreur/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Oui, changer' }));

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith('/recherche?id=BR-240810');
    });

    searchParamsMock.delete('id');
    },
    15_000,
  );
});
