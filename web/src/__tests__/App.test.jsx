// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App.jsx';

const data = {
  query: 'tv',
  stores: [
    { id: 'loi', name: 'LOi', ok: true, count: 1 },
    { id: 'tiendamia', name: 'Tiendamia', ok: true, count: 1 },
    { id: 'zona', name: 'ZonaTecno', ok: false, count: 0, error: 'timeout' },
  ],
  results: [
    { title: 'Smart TV Samsung 55', image: 'https://x/a.jpg', description: 'Pantalla 4K', price: 25990, currency: 'UYU', store: 'LOi', storeId: 'loi', url: 'https://loi.com.uy/ficha/tv' },
    { title: 'Monitor LG 27', image: 'https://x/b.jpg', description: 'Marca: LG', price: 198.88, currency: 'USD', store: 'Tiendamia', storeId: 'tiendamia', url: 'https://tiendamia.com.uy/p/1' },
  ],
};
const okFetch = () => vi.fn().mockResolvedValue({ ok: true, json: async () => data });

describe('App', () => {
  it('muestra imagen, descripción, precio con moneda, tienda y link', async () => {
    const user = userEvent.setup();
    render(<App fetchImpl={okFetch()} />);
    await user.type(screen.getByLabelText('Producto'), 'tv');
    await user.click(screen.getByRole('button', { name: 'Buscar' }));
    const card = (await screen.findByText('Smart TV Samsung 55')).closest('article');
    expect(within(card).getByRole('img')).toHaveAttribute('src', 'https://x/a.jpg');
    expect(within(card).getByText('Pantalla 4K')).toBeInTheDocument();
    expect(within(card).getByText(/\$\s*25\.990/)).toBeInTheDocument();
    expect(within(card).getByText('LOi', { selector: '.store' })).toBeInTheDocument();
    expect(within(card).getByRole('link')).toHaveAttribute('href', 'https://loi.com.uy/ficha/tv');
    const usd = screen.getByText('Monitor LG 27').closest('article');
    expect(within(usd).getByText(/U\$S\s*198,88/)).toBeInTheDocument();
  });

  it('filtra por tienda y por texto, y marca tiendas caídas', async () => {
    const user = userEvent.setup();
    render(<App fetchImpl={okFetch()} />);
    await user.type(screen.getByLabelText('Producto'), 'tv');
    await user.click(screen.getByRole('button', { name: 'Buscar' }));
    await screen.findByText('Smart TV Samsung 55');
    // Las tiendas caídas ya no son píldoras: se avisan aparte.
    expect(screen.queryByRole('button', { name: /ZonaTecno/ })).not.toBeInTheDocument();
    expect(screen.getByTestId('store-failures')).toHaveTextContent('No respondieron: ZonaTecno');
    await user.click(screen.getByRole('button', { name: /^Tiendamia/ }));
    expect(screen.queryByText('Smart TV Samsung 55')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^Tiendamia/ }));
    await user.type(screen.getByLabelText('Filtrar resultados'), 'samsung');
    expect(screen.queryByText('Monitor LG 27')).not.toBeInTheDocument();
    expect(screen.getByText('Smart TV Samsung 55')).toBeInTheDocument();
  });

  it('muestra error si la API falla', async () => {
    const user = userEvent.setup();
    const f = vi.fn().mockResolvedValue({ ok: false, status: 500, json: async () => ({ error: 'boom' }) });
    render(<App fetchImpl={f} />);
    await user.type(screen.getByLabelText('Producto'), 'tv');
    await user.click(screen.getByRole('button', { name: 'Buscar' }));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('boom'));
  });

  it('no busca con menos de 2 caracteres', async () => {
    const user = userEvent.setup();
    const f = okFetch();
    render(<App fetchImpl={f} />);
    await user.type(screen.getByLabelText('Producto'), 'a');
    await user.click(screen.getByRole('button', { name: 'Buscar' }));
    expect(f).not.toHaveBeenCalled();
  });
});
