import React from 'react';
import { formatPrice } from './format.js';

export default function ProductCard({ product }) {
  const { title, image, description, price, currency, store, url } = product;
  return (
    <article className="card">
      <div className="card-img">
        {image ? <img src={image} alt={title} loading="lazy" referrerPolicy="no-referrer" /> : <span>Sin imagen</span>}
      </div>
      <div className="card-body">
        <span className="store">{store}</span>
        <h3>{title}</h3>
        <p className="desc">{description || 'Sin descripción disponible'}</p>
        <div className="price">{formatPrice(price, currency)}</div>
        {product.promos?.length > 0 && (
          <ul className="promos" aria-label="Promociones">
            {product.promos.map((p, i) => (
              <li key={i}>
                {p.label}
                {p.price ? <strong> · {formatPrice(p.price, p.currency || currency)}</strong> : null}
              </li>
            ))}
          </ul>
        )}
        <a className="btn" href={url} target="_blank" rel="noopener noreferrer">
          Ver en {store}
        </a>
      </div>
    </article>
  );
}
