// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App.jsx';

const response = (title) => ({
  ok: true,
  json: async () => ({
    query: 'mesa',
    stores: [{ id: 'a', name: 'A', ok: true, count: 1 }],
    results: [{ title, image: '', description: '', price: 10, currency: 'UYU', store: 'A', storeId: 'a', url: `https://a/${title}`, promos: [] }],
  }),
});

describe('secciones', () => {
  it('busca en tecnología por defecto y repite la búsqueda al pasar a muebles', async () => {
    const user = userEvent.setup();
    const f = vi.fn((url) => Promise.resolve(response(url.includes('cat=muebles') ? 'Mesa de comedor' : 'Mesa para notebook')));
    render(<App fetchImpl={f} />);
    expect(screen.getByRole('button', { name: /Tecnología/ })).toHaveAttribute('aria-pressed', 'true');
    await user.type(screen.getByLabelText('Producto'), 'mesa');
    await user.click(screen.getByRole('button', { name: 'Buscar' }));
    expect(await screen.findByText('Mesa para notebook')).toBeInTheDocument();
    expect(f.mock.calls[0][0]).toContain('cat=tecnologia');

    await user.click(screen.getByRole('button', { name: /Muebles/ }));
    expect(await screen.findByText('Mesa de comedor')).toBeInTheDocument();
    expect(f.mock.calls[1][0]).toContain('cat=muebles');
    expect(screen.getByRole('button', { name: /Muebles/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByLabelText('Producto')).toHaveAttribute('placeholder', expect.stringContaining('sofá'));
  });

  it('cambiar de sección sin haber buscado no consulta nada', async () => {
    const user = userEvent.setup();
    const f = vi.fn();
    render(<App fetchImpl={f} />);
    await user.click(screen.getByRole('button', { name: /Muebles/ }));
    expect(f).not.toHaveBeenCalled();
  });
});
