import products from './product-redirect-data.js';

const paths = new Map(products.map(product => [
  `${product.category}-${String(product.sku).toLowerCase()}`,
  `/products/${product.slug}/`
]));

// Four exact historical UIDs emitted by the derived catalogue under the
// wrong category. Resolve only if the canonical SKU exists.
for (const sku of ['apc','gle','udo','ldc']) {
  const canonical = paths.get('uniforms-' + sku);
  if (canonical) paths.set('safety-vests-' + sku, canonical);
}

export default function handler(request, response) {
  const value = request.query.p || request.query.uid;
  const productId = Array.isArray(value) ? value[0] : value;
  const destination = paths.get(String(productId || '').toLowerCase());
  if (productId && !destination) {
    response.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return response.status(404).end('Product not found');
  }
  response.setHeader('Location', destination || '/');
  return response.status(308).end();
}

