// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App.jsx';

const item = (storeId, store) => ({
  title: `Hervidor ${store}`, image: '', description: '', price: 10, currency: 'UYU',
  store, storeId, url: `https://${storeId}/1`, promos: [],
});

async function search(data) {
  const user = userEvent.setup();
  render(<App fetchImpl={vi.fn().mockResolvedValue({ ok: true, json: async () => data })} />);
  await user.type(screen.getByLabelText('Producto'), 'hervidor');
  await user.click(screen.getByRole('button', { name: 'Buscar' }));
}

describe('píldoras de tiendas', () => {
  it('solo aparecen las tiendas donde está el producto', async () => {
    await search({
      query: 'hervidor',
      stores: [
        { id: 'a', name: 'TiendaA', ok: true, count: 1 },
        { id: 'b', name: 'TiendaB', ok: true, count: 0 },
        { id: 'c', name: 'TiendaC', ok: true, count: 2 },
      ],
      results: [item('a', 'TiendaA'), item('c', 'TiendaC'), { ...item('c', 'TiendaC'), url: 'https://c/2' }],
    });
    expect(await screen.findByRole('button', { name: 'TiendaA (1)' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'TiendaC (2)' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /TiendaB/ })).not.toBeInTheDocument();
  });

  it('avisa cuando ninguna tienda tiene el producto', async () => {
    await search({
      query: 'hervidor',
      stores: [{ id: 'a', name: 'TiendaA', ok: true, count: 0 }, { id: 'b', name: 'TiendaB', ok: true, count: 0 }],
      results: [],
    });
    expect(await screen.findByText(/Ninguna de las 2 tiendas/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Tienda/ })).not.toBeInTheDocument();
  });
});
