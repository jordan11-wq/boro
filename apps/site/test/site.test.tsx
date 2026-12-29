import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import BecomeDriverPage from '../src/app/devenir-livreur/page';
import HomePage from '../src/app/page';

describe('@boro/site', () => {
  it('renders FastLivrô connected landing page with 3-part hero, interactive topics, and FCFA estimator', () => {
    render(<HomePage />);
    expect(screen.getByText(/Les expéditeurs cherchent des livreurs\./i)).toBeInTheDocument();
    expect(screen.getByText(/FastLivrô les relie en temps réel\./i)).toBeInTheDocument();
    expect(screen.getByText(/Que voulez-vous savoir \?/i)).toBeInTheDocument();
    expect(screen.getByText(/Estimer le prix en FCFA/i)).toBeInTheDocument();

    // Ouvre le sujet Vendeurs & boutiques
    const vendorsBtn = screen.getByRole('button', { name: /Vendeurs & boutiques/i });
    fireEvent.click(vendorsBtn);
    expect(vendorsBtn).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText(/Vous vendez sur WhatsApp, Facebook ou TikTok/i)).toBeInTheDocument();
    expect(screen.queryByText(/^App Client$/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/^App Livreur$/i)).not.toBeInTheDocument();
  });

  it('validates driver pre-signup phone in +225 format on /devenir-livreur', () => {
    render(<BecomeDriverPage />);
    expect(screen.getByText(/Simulateur de gains nets/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Nom et prénom/i), {
      target: { value: 'Kouassi Yao' },
    });
    fireEvent.change(screen.getByLabelText(/Téléphone/i), {
      target: { value: '07 01 02 03 04' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Valider ma pré-inscription/i }));

    expect(screen.getByText(/Demande prête pour Kouassi Yao/i)).toBeInTheDocument();
    expect(screen.getByText(/\+225 07 01 02 03 04/)).toBeInTheDocument();
  });
});
