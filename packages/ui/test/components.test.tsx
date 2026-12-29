import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import {
  AppShell,
  BigButton,
  BottomSheet,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Countdown,
  EmptyState,
  Logo,
  MapPinPicker,
  MapView,
  OfflineBanner,
  OtpInput,
  PhoneInput,
  PhotoCapture,
  PriceTag,
  RevenueAreaChart,
  Spinner,
  StarRating,
  StatusBadge,
  StatusTimeline,
  VehicleIllustration,
  WeeklyBarChart,
  cn,
} from '../src';
import { boroPreset } from '../tailwind-preset';

describe('@boro/ui', () => {
  describe('BigButton & Button', () => {
    it('renders BigButton with mobile-first minimum height of 56px and triggers click', () => {
      const onClick = vi.fn();
      render(<BigButton onClick={onClick}>Commander</BigButton>);

      const button = screen.getByRole('button', { name: 'Commander' });
      expect(button).toBeInTheDocument();
      expect(button).toHaveClass('min-h-[56px]', 'rounded-pill', 'w-full');

      fireEvent.click(button);
      expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('supports dark variant and loading state', () => {
      const onClick = vi.fn();
      render(
        <BigButton variant="dark" loading fullWidth={false} onClick={onClick}>
          Recherche…
        </BigButton>,
      );

      const button = screen.getByRole('button', { name: 'Recherche…' });
      expect(button).toHaveClass('bg-ink-950', 'w-auto');
      expect(button).toBeDisabled();
      expect(button).toHaveAttribute('aria-busy', 'true');
    });

    it('renders compact Button for secondary and admin actions', () => {
      render(<Button variant="dark">+ Ajouter un livreur</Button>);
      expect(screen.getByRole('button', { name: '+ Ajouter un livreur' })).toBeInTheDocument();
    });
  });

  describe('Card, Logo & AppShell', () => {
    it('renders card structure with French content and custom classes', () => {
      render(
        <Card variant="elevated" padding="lg" data-testid="boro-card">
          <CardHeader>
            <CardTitle>Livraison express</CardTitle>
            <CardDescription>Abidjan en moins de 45 min</CardDescription>
          </CardHeader>
          <CardContent>2 050 FCFA</CardContent>
        </Card>,
      );

      expect(screen.getByTestId('boro-card')).toHaveClass('rounded-card', 'shadow-elevated', 'p-6');
      expect(screen.getByText('Livraison express')).toBeInTheDocument();
    });

    it('renders Logo with wordmark or icon-only and AppShell regions', () => {
      const { rerender } = render(
        <AppShell header={<Logo subtitle="Livreur" />} bottomBar={<span>Pied</span>}>
          <span>Contenu</span>
        </AppShell>,
      );

      expect(screen.getByLabelText('FastLivrô Livreur')).toBeInTheDocument();
      expect(screen.getByText('Contenu')).toBeInTheDocument();
      expect(screen.getByText('Pied')).toBeInTheDocument();

      rerender(<Logo showWordmark={false} />);
      expect(screen.queryByText('FastLivrô')).not.toBeInTheDocument();
    });
  });

  describe('PriceTag, StatusBadge & StatusTimeline', () => {
    it('formats FCFA amounts via @boro/core in PriceTag', () => {
      render(<PriceTag amountFcfa={2050} accent size="lg" />);
      expect(screen.getByText('2 050 FCFA')).toHaveClass('text-brand-500', 'tabular-nums');
    });

    it('renders canonical order statuses in StatusBadge', () => {
      render(
        <div>
          <StatusBadge status="en_route" />
          <StatusBadge status="livre" />
          <StatusBadge label="Validé" tone="success" />
        </div>,
      );

      expect(screen.getByText('En route')).toBeInTheDocument();
      expect(screen.getByText('Livré')).toBeInTheDocument();
      expect(screen.getByText('Validé')).toBeInTheDocument();
    });

    it('renders vertical and horizontal StatusTimeline', () => {
      const steps = [
        { id: '1', label: 'Commande créée', timestamp: '10:30', state: 'done' as const },
        { id: '2', label: 'En route', timestamp: '10:55', state: 'current' as const },
        { id: '3', label: 'Livré', state: 'upcoming' as const },
      ];

      const { rerender } = render(<StatusTimeline steps={steps} orientation="vertical" />);
      expect(screen.getByText('Commande créée')).toBeInTheDocument();
      expect(screen.getByText('10:55')).toBeInTheDocument();

      rerender(<StatusTimeline steps={steps} orientation="horizontal" />);
      expect(screen.getByText('Livré')).toBeInTheDocument();
    });
  });

  describe('PhoneInput, OtpInput, Countdown & StarRating', () => {
    it('renders PhoneInput with +225 prefix and error state', () => {
      render(<PhoneInput error="Numéro invalide" />);
      expect(screen.getByText('+225')).toBeInTheDocument();
      expect(screen.getByRole('alert')).toHaveTextContent('Numéro invalide');
    });

    it('captures digits in OtpInput', () => {
      const onChange = vi.fn();
      render(<OtpInput length={4} onChange={onChange} />);
      const firstBox = screen.getByLabelText('Chiffre 1 sur 4');
      fireEvent.change(firstBox, { target: { value: '4' } });
      expect(onChange).toHaveBeenCalledWith('4');
    });

    it('renders Countdown timer and interactive StarRating', () => {
      const onRate = vi.fn();
      render(
        <div>
          <Countdown seconds={18} totalSeconds={20} />
          <StarRating value={4} onChange={onRate} />
          <StarRating value={4.9} variant="pill" readOnly />
        </div>,
      );

      expect(screen.getByRole('timer')).toHaveTextContent('18s');
      fireEvent.click(screen.getByLabelText('5 étoiles'));
      expect(onRate).toHaveBeenCalledWith(5);
      expect(screen.getByLabelText('Note 4.9 sur 5')).toBeInTheDocument();
    });
  });

  describe('BottomSheet, MapView, OfflineBanner, EmptyState, PhotoCapture & Spinner', () => {
    it('renders mobile utility, Abidjan map modes, vehicle artwork and charts', () => {
      render(
        <div>
          <OfflineBanner />
          <MapView
            mode="route"
            pickupPoint={{ lat: 5.3018, lng: -3.9962 }}
            dropoffPoint={{ lat: 5.3885, lng: -3.9871 }}
            pickupLabel="Marcory"
            dropoffLabel="Cocody"
            routeBadge="10 km · ~26 min"
          />
          <MapView mode="heatmap" trafficBadge="Pont HKB dégagé" />
          <VehicleIllustration type="moto" />
          <RevenueAreaChart
            data={[
              { label: 'Lun', orders: 110, revenueFcfa: 225000 },
              { label: 'Mar', orders: 148, revenueFcfa: 312400 },
            ]}
          />
          <WeeklyBarChart
            data={[
              { label: 'Lun', amountFcfa: 14500 },
              { label: 'Ven', amountFcfa: 28000, highlight: true },
            ]}
          />
          <BottomSheet title="Suivi en direct">Détails</BottomSheet>
          <EmptyState title="Aucune course" description="Commandez votre première livraison." />
          <PhotoCapture label="Photo du colis" required />
          <Spinner />
        </div>,
      );

      expect(screen.getByText(/Hors connexion/i)).toBeInTheDocument();
      expect(screen.getByText(/Départ · Marcory/)).toBeInTheDocument();
      expect(screen.getByText('10 km · ~26 min')).toBeInTheDocument();
      expect(screen.getByText('Pont HKB dégagé')).toBeInTheDocument();
      expect(screen.getByText(/312 400 FCFA/)).toBeInTheDocument();
      expect(screen.getByText('28 000 FCFA')).toBeInTheDocument();
      expect(screen.getByText('Suivi en direct')).toBeInTheDocument();
      expect(screen.getByText('Aucune course')).toBeInTheDocument();
      expect(screen.getByText('Photo du colis')).toBeInTheDocument();
      expect(screen.getByRole('status', { name: 'Chargement…' })).toBeInTheDocument();
    });

    it('renders MapPinPicker with GPS coordinates and locate callback', () => {
      const onChange = vi.fn();
      const onLocateMe = vi.fn();
      render(
        <MapPinPicker
          value={{ lat: 5.3018, lng: -3.9962 }}
          onChange={onChange}
          onLocateMe={onLocateMe}
          zoneLabel="Marcory Zone 4"
        />,
      );
      expect(screen.getByText('GPS : 5.30180, -3.99620')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Ma position GPS' }));
      expect(onLocateMe).toHaveBeenCalledTimes(1);
    });

    it('renders real Abidjan street tiles, intermediate stops and satellite layer toggle', () => {
      const { container } = render(
        <MapView
          mode="route"
          pickupPoint={{ lat: 5.3468, lng: -4.0695 }}
          extraStopPoints={[{ lat: 5.3267, lng: -4.0205 }]}
          dropoffPoint={{ lat: 5.3536, lng: -4.0229 }}
          pickupLabel="Yopougon"
          dropoffLabel="Adjamé"
        />,
      );

      expect(screen.getByText(/Départ · Yopougon/)).toBeInTheDocument();
      expect(screen.getByText(/Arrivée · Adjamé/)).toBeInTheDocument();
      expect(screen.getByText('2')).toBeInTheDocument();
      expect(screen.getByText(/OpenStreetMap · Abidjan/i)).toBeInTheDocument();
      expect(container.querySelectorAll('img').length).toBeGreaterThan(0);

      fireEvent.click(screen.getByRole('button', { name: 'Calques carte' }));
      expect(screen.getByText(/OpenStreetMap · Esri Satellite/i)).toBeInTheDocument();
    });
  });

  describe('cn & tailwind preset', () => {
    it('merges classes and exposes brand orange + ink black tokens', () => {
      expect(cn('px-4 py-2', 'px-6')).toBe('py-2 px-6');
      const colors = boroPreset.theme?.extend?.colors as Record<string, Record<string, string>>;
      expect(colors.brand?.DEFAULT).toBe('#F2541B');
      expect(colors.ink?.DEFAULT).toBe('#0E0E10');
    });
  });
});
