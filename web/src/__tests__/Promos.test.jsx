// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App.jsx';

const base = { image: 'https://x/a.jpg', description: 'd', currency: 'USD' };
const data = {
  query: 'tv',
  stores: [{ id: 'a', name: 'A', ok: true, count: 2 }],
  results: [
    { ...base, title: 'TV con promo', price: 100, store: 'A', storeId: 'a', url: 'https://a/1',
      promos: [{ label: '15% OFF con BBVA crédito', bank: 'BBVA', price: 85, currency: 'USD' }] },
    { ...base, title: 'TV sin promo', price: 90, store: 'A', storeId: 'a', url: 'https://a/2', promos: [] },
  ],
};

describe('promos bancarias', () => {
  it('muestra la promo con su precio y filtra por banco', async () => {
    const user = userEvent.setup();
    render(<App fetchImpl={vi.fn().mockResolvedValue({ ok: true, json: async () => data })} />);
    await user.type(screen.getByLabelText('Producto'), 'tv');
    await user.click(screen.getByRole('button', { name: 'Buscar' }));
    const card = (await screen.findByText('TV con promo')).closest('article');
    const list = within(card).getByLabelText('Promociones');
    expect(list).toHaveTextContent('15% OFF con BBVA crédito');
    expect(list).toHaveTextContent(/U\$S\s*85/);
    expect(screen.getByText('TV sin promo')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'BBVA' }));
    expect(screen.queryByText('TV sin promo')).not.toBeInTheDocument();
    expect(screen.getByText('TV con promo')).toBeInTheDocument();
  });
});
