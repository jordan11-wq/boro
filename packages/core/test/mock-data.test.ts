import { describe, expect, it } from 'vitest';

import { createMockDataClient } from '../src/data';

describe('@boro/core mock data layer (Phase 2.1)', () => {
  it('seeds 20 Abidjan orders, 10 drivers and 5 clients with consistent @boro/core pricing', async () => {
    const api = createMockDataClient({ latencyRangeMs: [0, 0], storageKey: 'test_seed_1' });

    const [orders, drivers, clients] = await Promise.all([
      api.orders.listOrders(),
      api.drivers.listDrivers(),
      api.admin.listClients(),
    ]);

    expect(orders).toHaveLength(20);
    expect(drivers).toHaveLength(10);
    expect(clients).toHaveLength(5);

    const refOrder = orders.find((o) => o.publicRef === 'BR-240801');
    expect(refOrder?.priceFcfa).toBe(1500);
    expect(refOrder?.commissionFcfa).toBe(187);
    expect(refOrder?.driverEarningFcfa).toBe(1063);
    expect(refOrder?.codFeeFcfa).toBe(250);
  });

  it('supports full order lifecycle: create → accept offer → pickup → verify delivery', async () => {
    const api = createMockDataClient({ latencyRangeMs: [0, 0], storageKey: 'test_flow_2' });

    const created = await api.orders.createOrder({
      clientId: 'CLI-101',
      vehicleType: 'moto',
      distanceMeters: 10000,
      durationSeconds: 1500,
      pickup: {
        commune: 'Marcory',
        landmarkText: 'Zone 4, face pharmacie des Lagunes',
        contactName: 'Aminata Touré',
        contactPhone: '07 08 45 21 90',
        point: { lat: 5.3018, lng: -3.9962 },
      },
      dropoff: {
        commune: 'Cocody',
        landmarkText: 'Angré 8e Tranche, portail bleu',
        contactName: 'Yao Serge',
        contactPhone: '05 44 12 89 33',
        point: { lat: 5.3885, lng: -3.9871 },
      },
      paymentMethod: 'wave',
      payer: 'expediteur',
    });

    expect(created.status).toBe('en_attente');
    expect(created.priceFcfa).toBeGreaterThanOrEqual(1250);
    expect(created.deliveryCode).toMatch(/^\d{4}$/);

    // Le livreur validé DRV-001 voit l'offre et l'accepte
    const offers = await api.drivers.listPendingOffers('DRV-001');
    const matchingOffer = offers.find((o) => o.orderId === created.id);
    expect(matchingOffer).toBeDefined();

    const accepted = await api.drivers.respondOffer(matchingOffer!.id, 'accept');
    expect(accepted.state).toBe('accepted');
    expect(accepted.order.status).toBe('livreur_trouve');

    // Transitions strictes + photo obligatoire au ramassage
    await api.orders.transitionOrder(created.id, 'arrive_ramassage', 'livreur');
    await expect(
      api.orders.transitionOrder(created.id, 'colis_recupere', 'livreur', { hasPhoto: false }),
    ).rejects.toThrow(/photo/i);

    await api.orders.transitionOrder(created.id, 'colis_recupere', 'livreur', { hasPhoto: true });
    await api.orders.transitionOrder(created.id, 'en_route', 'livreur');

    // Mauvais code refusé, bon code + photo valide et crédite le livreur
    await expect(
      api.orders.verifyDelivery(created.id, { code: '0000', hasPhoto: true }),
    ).rejects.toThrow(/incorrect/i);

    const delivered = await api.orders.verifyDelivery(created.id, {
      code: created.deliveryCode,
      hasPhoto: true,
    });
    expect(delivered.status).toBe('livre');
  });

  it('enforces driver validation before going online and supports admin assignment', async () => {
    const api = createMockDataClient({ latencyRangeMs: [0, 0], storageKey: 'test_admin_3' });

    // DRV-003 est en_attente : ne peut pas passer en ligne avant validation admin
    await expect(api.drivers.setOnline('DRV-003', true)).rejects.toThrow(/validé/i);

    const validated = await api.admin.validateDriver('DRV-003');
    expect(validated.status).toBe('valide');

    const online = await api.drivers.setOnline('DRV-003', true);
    expect(online.isOnline).toBe(true);

    // Attribution manuelle admin de la commande en alerte #BR-240802
    const assigned = await api.admin.assignDriver('BR-240802', 'DRV-003');
    expect(assigned.status).toBe('livreur_trouve');
    expect(assigned.driverId).toBe('DRV-003');
    expect(assigned.needsManual).toBe(false);
  });

  it('supports wallet top-up, driver payout, COD settlement, saved addresses and support resolution', async () => {
    const api = createMockDataClient({ latencyRangeMs: [0, 0], storageKey: 'test_money_4' });

    // Recharge portefeuille client
    const beforeClientWallet = await api.wallet.getWallet('CLI-101');
    const afterTopUp = await api.wallet.topUpWallet('CLI-101', 5000, 'Wave');
    expect(afterTopUp.balanceFcfa).toBe(beforeClientWallet.balanceFcfa + 5000);

    // Retrait + reversement COD livreur
    const beforeDriverWallet = await api.wallet.getWallet('DRV-001');
    const afterPayout = await api.wallet.requestPayout('DRV-001', 5000);
    expect(afterPayout.balanceFcfa).toBe(beforeDriverWallet.balanceFcfa - 5000);

    const afterCod = await api.wallet.settleCodDebt('DRV-001', beforeDriverWallet.codDebtFcfa);
    expect(afterCod.codDebtFcfa).toBe(0);

    // Adresses favorites
    const added = await api.orders.addSavedAddress({
      ownerId: 'CLI-101',
      label: 'Entrepôt Treichville',
      commune: 'Treichville',
      landmarkText: 'Rue 12, face gare',
      contactName: 'Aminata Touré',
      contactPhone: '07 08 45 21 90',
      point: { lat: 5.298, lng: -4.006 },
    });
    const listAfterAdd = await api.orders.listSavedAddresses('CLI-101');
    expect(listAfterAdd.some((a) => a.id === added.id)).toBe(true);
    await api.orders.deleteSavedAddress(added.id);
    const listAfterDel = await api.orders.listSavedAddresses('CLI-101');
    expect(listAfterDel.some((a) => a.id === added.id)).toBe(false);

    // Signalement + résolution support avec remboursement
    const createdReport = await api.orders.createReport({
      orderId: 'BR-240801',
      reporterId: 'CLI-101',
      category: 'Retard important',
      description: 'Livraison arrivée après le créneau prévu',
    });
    const resolved = await api.admin.resolveReport(createdReport.id, 'Geste commercial', 1000);
    expect(resolved.status).toBe('resolu');
    expect(resolved.refundFcfa).toBe(1000);
  });

  it('supports live driver chat messages and driver reassignment before pickup', async () => {
    const api = createMockDataClient({ latencyRangeMs: [0, 0], storageKey: 'test_chat_reassign_5' });

    const initialMessages = await api.orders.listMessages('BR-240801');
    expect(initialMessages.length).toBeGreaterThanOrEqual(2);

    const sent = await api.orders.sendMessage('BR-240801', {
      senderRole: 'client',
      senderName: 'Aminata Touré',
      text: 'Je suis devant le portail bleu',
    });
    expect(sent.senderRole).toBe('client');
    expect(sent.text).toContain('portail bleu');

    const updatedMessages = await api.orders.listMessages('BR-240801');
    expect(updatedMessages.some((m) => m.id === sent.id)).toBe(true);

    // Changement de livreur autorisé sur BR-240810 (statut livreur_trouve)
    const before = await api.orders.getOrder('BR-240810');
    expect(before?.status).toBe('livreur_trouve');
    const previousDriverId = before?.driverId;

    const reassigned = await api.orders.reassignDriver('BR-240810');
    expect(reassigned.status).toBe('en_attente');
    expect(reassigned.driverId).toBeNull();

    // Un nouvel appariement privilégie un autre livreur que celui remplacé
    const rematched = await api.orders.simulateDriverMatch('BR-240810');
    expect(rematched.status).toBe('livreur_trouve');
    expect(rematched.driverId).not.toBe(previousDriverId);

    // Interdit une fois la course en route (BR-240801)
    await expect(api.orders.reassignDriver('BR-240801')).rejects.toThrow(/avant l’arrivée/i);
  });
});
