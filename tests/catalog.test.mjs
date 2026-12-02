import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchCatalog, fetchProduct, CatalogApiError } from '../.test-build/src/services/catalogService.js';
import { createCatalogProxy } from '../.test-build/config/catalogProxy.js';

const product = {
  id: 'N001', name: 'Notebook Wolf Air 14', description: 'Notebook de demonstração',
  category: 'Notebooks', price: 3299, stock: 12, imageUrl: '/assets/products/n001.svg', tag: 'Novidade',
};
function response(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
}
function mockFetch(t, fn) {
  const original = globalThis.fetch;
  globalThis.fetch = fn;
  t.after(() => { globalThis.fetch = original; });
}

test('listagem utiliza GET no caminho relativo e preserva contrato', async t => {
  mockFetch(t, async (url, options) => {
    assert.equal(url, '/api/catalog');
    assert.equal(options.method, 'GET');
    assert.equal(options.headers.Accept, 'application/json');
    return response({ products: [product], count: 1 });
  });
  assert.deepEqual(await fetchCatalog(), { products: [product], count: 1 });
});
test('catálogo vazio é válido', async t => {
  mockFetch(t, async () => response({ products: [], count: 0 }));
  assert.deepEqual(await fetchCatalog(), { products: [], count: 0 });
});
test('detalhes normalizam ID e incluem ficha técnica', async t => {
  const detail = { ...product, specifications: [{ name: 'Tela', value: '14 polegadas' }] };
  mockFetch(t, async url => { assert.equal(url, '/api/catalog/N001'); return response(detail); });
  assert.deepEqual(await fetchProduct(' n001 '), detail);
});
test('HTTP 404 é diferenciado de indisponibilidade', async t => {
  mockFetch(t, async () => response({ message: 'Product not found: N999' }, 404));
  await assert.rejects(fetchProduct('N999'), e => e instanceof CatalogApiError && e.status === 404);
});
test('HTTP 500 é comunicado sem usar fallback estático', async t => {
  mockFetch(t, async () => response({ message: 'Internal error' }, 500));
  await assert.rejects(fetchCatalog(), e => e instanceof CatalogApiError && e.status === 500);
});
test('ID inválido não dispara requisição', async t => {
  mockFetch(t, async () => assert.fail('não deveria consultar API'));
  await assert.rejects(fetchProduct('X001'), e => e instanceof CatalogApiError && e.status === 400);
});
test('rejeita quantidade de produtos incompatível', async t => {
  mockFetch(t, async () => response({ products: [product], count: 60 }));
  await assert.rejects(fetchCatalog(), /contrato REST/);
});
test('rejeita IDs duplicados', async t => {
  mockFetch(t, async () => response({ products: [product, product], count: 2 }));
  await assert.rejects(fetchCatalog(), /contrato REST/);
});
test('rejeita tipos incompatíveis com preço e estoque', async t => {
  mockFetch(t, async () => response({ products: [{ ...product, price: '3299' }], count: 1 }));
  await assert.rejects(fetchCatalog(), /contrato REST/);
});
test('rejeita detalhes sem especificações ou com ID diferente', async t => {
  mockFetch(t, async () => response(product));
  await assert.rejects(fetchProduct('N001'), /contrato REST/);
  await assert.rejects(fetchProduct('N002'), /contrato REST/);
});
test('erro de rede tem mensagem de conexão', async t => {
  mockFetch(t, async () => { throw new TypeError('network failure'); });
  await assert.rejects(fetchCatalog(), /conectar ao backend/);
});
test('resposta HTML em vez de JSON é rejeitada', async t => {
  mockFetch(t, async () => new Response('<html>erro</html>'));
  await assert.rejects(fetchCatalog(), /JSON válido/);
});
test('cancelamento é propagado ao fetch', async t => {
  const controller = new AbortController();
  mockFetch(t, async (_url, options) => {
    assert.equal(options.signal.aborted, true);
    throw new DOMException('aborted', 'AbortError');
  });
  controller.abort();
  await assert.rejects(fetchProduct('N001', controller.signal), { name: 'AbortError' });
});
function rule(url) { return Object.values(createCatalogProxy(url).proxy)[0]; }
test('proxy local retira apenas o prefixo /api', () => {
  const proxy = rule('http://127.0.0.1:3000/catalog');
  assert.equal(proxy.target, 'http://127.0.0.1:3000');
  assert.equal(proxy.rewrite('/api/catalog'), '/catalog');
  assert.equal(proxy.rewrite('/api/catalog/N001'), '/catalog/N001');
});
test('proxy remoto preserva stage /Prod e query string', () => {
  const proxy = rule('https://example.execute-api.us-east-1.amazonaws.com/Prod/catalog/');
  assert.equal(proxy.target, 'https://example.execute-api.us-east-1.amazonaws.com');
  assert.equal(proxy.rewrite('/api/catalog/N001?x=1'), '/Prod/catalog/N001?x=1');
  assert.equal(proxy.changeOrigin, true);
  assert.equal(proxy.secure, true);
});
test('proxy reconhece somente catálogo e subrotas', () => {
  const pattern = new RegExp(Object.keys(createCatalogProxy('').proxy)[0]);
  assert.ok(pattern.test('/api/catalog'));
  assert.ok(pattern.test('/api/catalog/N001'));
  assert.ok(!pattern.test('/api/catalogue'));
  assert.ok(!pattern.test('/api/orders'));
});
test('proxy rejeita URL com segredo, sem TLS remoto ou endpoint incorreto', () => {
  for (const url of ['https://user:password@example.com/catalog', 'http://example.com/catalog',
    'https://example.com/Prod', 'https://example.com/catalog?token=abc', 'ftp://example.com/catalog']) {
    assert.throws(() => createCatalogProxy(url));
  }
});
