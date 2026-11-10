import React from 'react';
import { formatPrice } from './format.js';
import { bankTheme, frameBackground, promoBanks } from './bankTheme.js';

export default function ProductCard({ product }) {
  const { title, image, description, price, currency, store, url } = product;
  const promos = product.promos || [];
  const frame = frameBackground(promos);
  const banks = promoBanks(promos).filter(Boolean);
  return (
    <article
      className={`card ${frame ? 'framed' : ''}`}
      style={frame ? { '--frame': frame } : undefined}
      data-promo-banks={banks.join(',') || undefined}
    >
      <div className="card-img">
        {image ? <img src={image} alt={title} loading="lazy" referrerPolicy="no-referrer" /> : <span>🖼️ Sin imagen</span>}
        {promos.length > 0 && <span className="ribbon">🎁 {promos.length === 1 ? 'Promo' : `${promos.length} promos`}</span>}
      </div>
      <div className="card-body">
        <span className="store"><span aria-hidden="true">🏪</span> {store}</span>
        <h3>{title}</h3>
        <p className="desc">{description || 'Sin descripción disponible'}</p>
        <div className="price">{formatPrice(price, currency)}</div>
        {promos.length > 0 && (
          <ul className="promos" aria-label="Promociones">
            {promos.map((p, i) => {
              const t = bankTheme(p.bank);
              return (
                <li key={i} style={{ '--bank': t.color }}>
                  <span className="promo-icon" aria-hidden="true">{t.icon}</span>
                  <span className="promo-label">{p.label}</span>
                  {p.price ? <strong> · {formatPrice(p.price, p.currency || currency)}</strong> : null}
                </li>
              );
            })}
          </ul>
        )}
        <a className="btn" href={url} target="_blank" rel="noopener noreferrer">
          Ver en {store} →
        </a>
      </div>
    </article>
  );
}
