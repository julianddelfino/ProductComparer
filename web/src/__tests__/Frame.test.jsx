// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import ProductCard from '../ProductCard.jsx';
import { bankTheme, frameBackground, promoBanks } from '../bankTheme.js';

const product = (promos) => ({
  title: 'TV', image: 'https://x/a.jpg', description: 'd', price: 100, currency: 'USD',
  store: 'A', storeId: 'a', url: 'https://a/1', promos,
});

describe('marco según la promo', () => {
  it('sin promos no hay marco', () => {
    render(<ProductCard product={product([])} />);
    const card = screen.getByRole('article');
    expect(card).not.toHaveClass('framed');
    expect(card.style.getPropertyValue('--frame')).toBe('');
  });

  it('con un banco el marco usa el color de ese banco', () => {
    render(<ProductCard product={product([{ label: '15% con BBVA', bank: 'BBVA', price: 85 }])} />);
    const card = screen.getByRole('article');
    expect(card).toHaveClass('framed');
    expect(card).toHaveAttribute('data-promo-banks', 'BBVA');
    expect(card.style.getPropertyValue('--frame')).toContain(bankTheme('BBVA').color);
  });

  it('con varios bancos el marco es un degradado, mejor precio primero', () => {
    const promos = [
      { label: 'Prex', bank: 'Prex', price: 90 },
      { label: 'Transferencia', bank: 'Transferencia', price: 80 },
    ];
    expect(promoBanks(promos)).toEqual(['Transferencia', 'Prex']);
    const bg = frameBackground(promos);
    expect(bg).toMatch(/^linear-gradient\(135deg/);
    expect(bg.indexOf(bankTheme('Transferencia').color)).toBeLessThan(bg.indexOf(bankTheme('Prex').color));
  });

  it('una promo sin banco conocido usa el color genérico', () => {
    render(<ProductCard product={product([{ label: '10% off', price: 90 }])} />);
    expect(screen.getByRole('article')).toHaveClass('framed');
    expect(frameBackground([{ label: 'x' }])).toContain(bankTheme(undefined).color);
  });
});
