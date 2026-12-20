import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import BecomeDriverPage from '../src/app/devenir-livreur/page';
import HomePage from '../src/app/page';

describe('@boro/site', () => {
  it('renders client landing page with live FCFA price estimator', () => {
    render(<HomePage />);
    expect(screen.getByText(/Envoyez vos colis partout à Abidjan/i)).toBeInTheDocument();
    expect(screen.getByText(/Estimer le prix en FCFA/i)).toBeInTheDocument();
    expect(screen.getByText(/Vendez sur Facebook, TikTok et WhatsApp/i)).toBeInTheDocument();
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
