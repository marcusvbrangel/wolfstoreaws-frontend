// Compartilhado pelo Vite e pelos testes de contrato do proxy.
export function createCatalogProxy(rawUrl: string) {
  const endpoint = new URL(rawUrl || 'http://127.0.0.1:3000/catalog');
  const catalogPath = endpoint.pathname.replace(/\/+$/, '');
  if (!['http:', 'https:'].includes(endpoint.protocol) || endpoint.username || endpoint.password ||
      endpoint.search || endpoint.hash || !catalogPath.endsWith('/catalog')) {
    throw new Error('WOLFSTORE_CATALOG_API_URL deve ser uma URL HTTP(S) terminada em /catalog, sem credenciais, query ou fragmento.');
  }
  if (endpoint.protocol === 'http:' && !['127.0.0.1', 'localhost', '[::1]'].includes(endpoint.hostname)) {
    throw new Error('HTTP sem TLS é permitido apenas para o backend local.');
  }
  return {
    endpoint: endpoint.href,
    proxy: {
      '^/api/catalog(?:/|\\?|$)': {
        target: endpoint.origin,
        changeOrigin: true,
        secure: true,
        timeout: 45_000,
        proxyTimeout: 45_000,
        rewrite: (path: string) => path.replace(/^\/api\/catalog/, catalogPath),
      },
    },
  };
}
