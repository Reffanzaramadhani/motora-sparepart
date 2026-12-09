export async function dispatch(request, env, handleApi, readAsset) {
  const path = new URL(request.url).pathname;
  if (path.startsWith('/api/')) return handleApi(request, env);
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('', { status: 405, headers: { Allow: 'GET, HEAD' } });
  }
  // Halaman utama = storefront e-commerce; /pembayaran ke checkout & invoice; dashboard admin di /index.html (/admin).
  const assetPath = path === '/' ? '/storefront.html'
    : path === '/admin' ? '/index.html'
    : path === '/pembayaran' ? '/pembayaran.html'
    : path;
  const asset = await readAsset(assetPath);
  if (!asset) return new Response('Halaman tidak ditemukan.', { status: 404 });
  const isImmutableMedia = assetPath.startsWith('/fonts/') || assetPath.startsWith('/media/');
  const cacheControl = isImmutableMedia
    ? 'public, max-age=604800, stale-while-revalidate=86400'
    : 'no-cache';
  return new Response(request.method === 'HEAD' ? null : asset.body, {
    headers: {
      'Content-Type': asset.type,
      'Cache-Control': cacheControl,
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'strict-origin-when-cross-origin'
    }
  });
}
