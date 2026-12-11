import { memo, useState } from 'react'
import { Heart, Plus } from 'lucide-react'

const peso = n => `₱${Number(n).toLocaleString('en-PH')}`

const tones = ['#cfd6c5', '#e3c9b4', '#e6dcc8', '#c3d3cd', '#ecd9a8']
const toneFor = text => tones[[...(text || '')].reduce((n, ch) => n + ch.charCodeAt(0), 0) % tones.length]

export function SafeImage({ src, alt, eager = false }) {
  const [failed, setFailed] = useState(false)
  if (!src || failed) {
    const initials = (alt || 'P').split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase()
    return <div className="img-fallback" role="img" aria-label={alt} style={{ background: toneFor(alt) }}>{initials}</div>
  }
  return <img src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => setFailed(true)} />
}

function ProductCard({ product: p, index = 0, wished, onOpen, onToggleWish }) {
  const soldOut = p.inStock === false
  const onSale = p.oldPrice && p.oldPrice > p.price
  const discount = onSale ? Math.round((1 - p.price / p.oldPrice) * 100) : 0
  return (
    <article className={`product-card ${soldOut ? 'is-sold-out' : ''}`} style={{ '--i': Math.min(index, 11) }} aria-label={`${p.name}, ${p.color}, ${p.category}`}>
      <div className="product-image-wrap">
        <button type="button" className="product-open" onClick={() => onOpen(p)} aria-label={`View ${p.name}`}>
          <SafeImage src={p.image} alt={p.name} eager={index < 2} />
        </button>
        {soldOut ? <span className="product-tag tag-soldout">SOLD OUT</span>
          : (onSale || p.tag) && <span className={`product-tag ${onSale ? 'tag-sale' : ''}`}>{onSale ? `-${discount}%` : p.tag}</span>}
        <button type="button" className={`wish-button ${wished ? 'wish-active' : ''}`} onClick={() => onToggleWish(p.id)} aria-pressed={wished} aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'}>
          <Heart size={17} fill={wished ? 'currentColor' : 'none'} />
        </button>
        {!soldOut && <button type="button" className="quick-add" onClick={() => onOpen(p)}>QUICK ADD <Plus size={13} /></button>}
      </div>
      <div className="product-info">
        <div>
          <h3>{p.name}</h3>
          <p>{p.color} · {p.category}</p>
        </div>
        <div className="price-block">
          <span className={`price-now ${onSale ? 'is-sale' : ''}`}>{peso(p.price)}</span>
          {onSale && <span className="price-was">{peso(p.oldPrice)}</span>}
        </div>
      </div>
      {p.sizes?.length > 0 && p.sizes[0] !== 'One size' && <p className="product-sizes">{p.sizes.join(' · ')}</p>}
    </article>
  )
}

export function ProductSkeletons({ count = 8 }) {
  return (
    <div className="product-grid" aria-busy="true" aria-label="Loading products">
      {Array.from({ length: count }, (_, i) => (
        <div className="product-card" key={i}><div className="skeleton sk-image" /><div className="skeleton sk-line" /><div className="skeleton sk-line short" /></div>
      ))}
    </div>
  )
}

export default memo(ProductCard)
