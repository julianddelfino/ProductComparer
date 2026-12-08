// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App.jsx';
import { sortByPrice, USD_TO_UYU } from '../format.js';

const item = (title, price, currency) => ({ title, image: '', description: '', price, currency, store: 'A', storeId: 'a', url: `https://a/${title}`, promos: [] });
// Orden de llegada: medio, caro (en USD), barato
const results = [item('Medio', 5000, 'UYU'), item('Caro', 500, 'USD'), item('Barato', 100, 'USD')];
const titles = () => screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent);

describe('orden por precio', () => {
  it('sortByPrice compara monedas distintas y no modifica el original', () => {
    expect(100 * USD_TO_UYU).toBeLessThan(5000);
    expect(sortByPrice(results, 'asc').map((p) => p.title)).toEqual(['Barato', 'Medio', 'Caro']);
    expect(sortByPrice(results, 'desc').map((p) => p.title)).toEqual(['Caro', 'Medio', 'Barato']);
    expect(sortByPrice(results, 'relevance')).toBe(results);
    expect(results.map((p) => p.title)).toEqual(['Medio', 'Caro', 'Barato']);
  });

  it('el selector reordena las tarjetas y vuelve a relevancia', async () => {
    const user = userEvent.setup();
    const data = { query: 'tv', stores: [{ id: 'a', name: 'A', ok: true, count: 3 }], results };
    render(<App fetchImpl={vi.fn().mockResolvedValue({ ok: true, json: async () => data })} />);
    await user.type(screen.getByLabelText('Producto'), 'tv');
    await user.click(screen.getByRole('button', { name: 'Buscar' }));
    await screen.findByText('Medio');
    expect(titles()).toEqual(['Medio', 'Caro', 'Barato']);
    await user.selectOptions(screen.getByLabelText('Ordenar por'), 'asc');
    expect(titles()).toEqual(['Barato', 'Medio', 'Caro']);
    await user.selectOptions(screen.getByLabelText('Ordenar por'), 'desc');
    expect(titles()).toEqual(['Caro', 'Medio', 'Barato']);
    await user.selectOptions(screen.getByLabelText('Ordenar por'), 'relevance');
    expect(titles()).toEqual(['Medio', 'Caro', 'Barato']);
  });
});
