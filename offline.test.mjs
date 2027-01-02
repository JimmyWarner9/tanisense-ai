import {readFile} from 'node:fs/promises'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
import test from 'node:test'

const source = await readFile(new URL('./sw.js', import.meta.url), 'utf8')
const origin = 'https://example.org'

function worker(open) {
  const handlers = {}
  runInNewContext(source, {
    self: {addEventListener: (name, handler) => { handlers[name] = handler }},
    location: {origin}, URL, caches: {open}, fetch: request => request.url
  })
  return (url, method = 'GET') => {
    let response
    handlers.fetch({request: {url, method}, respondWith(value) { response = value }})
    return response
  }
}

test('serve the active shell even with a query string', async () => {
  const get = worker(name => {
    assert.match(name, /^tani-offline-v/)
    return {match: path => 'cached:' + path}
  })
  assert.equal(await get(origin + '/farm.js?v=1'), 'cached:/farm.js')
})

test('cache failures and misses keep the original request', async () => {
  const url = origin + '/?lang=ms'
  for (const open of [
    () => { throw Error('blocked') },
    () => ({match: async () => { throw Error('read failed') }}),
    () => ({match: () => undefined})
  ]) assert.equal(await worker(open)(url), url)
})

test('leave private API calls, writes and other origins alone', () => {
  const get = worker(() => assert.fail('unexpected lookup'))
  assert.equal(get(origin + '/api/account'), undefined)
  assert.equal(get(origin + '/', 'POST'), undefined)
  assert.equal(get('https://elsewhere.example/farm.js'), undefined)
})

function activate(caches, claim = async () => {}) {
  let handler
  runInNewContext(source, {
    self: {
      clients: {claim},
      addEventListener(name, fn) { if (name === 'activate') handler = fn }
    },
    caches
  })
  let pending
  handler({waitUntil(task) { pending = task }})
  assert.ok(pending)
  return pending
}

test('cleanup failures do not reject activation or delete unrelated caches', async () => {
  let claims = 0
  const claim = async () => { claims++ }
  await activate({keys: async () => { throw Error('storage unavailable') }}, claim)
  const active = source.match(/cacheName='([^']+)'/)[1]
  const deleted = []
  await activate({
    keys: async () => [active, 'other-app', 'tani-offline-old', 'tani-offline-older'],
    async delete(name) {
      deleted.push(name)
      if (name === 'tani-offline-old') throw Error('busy')
      return true
    }
  }, claim)
  assert.equal(claims, 2)
  assert.deepEqual(deleted, ['tani-offline-old', 'tani-offline-older'])
})

test('client claim failures still reject activation', async () => {
  await assert.rejects(activate({keys: async () => []}, async () => {
    throw Error('claim failed')
  }), /claim failed/)
})

test('an offline launch can use either cached homepage alias', async () => {
  for (const [requested, available] of [['/', '/index.html'], ['/index.html', '/']]) {
    const get = worker(() => ({
      match: path => path === available ? 'offline homepage' : undefined
    }))
    assert.equal(await get(origin + requested + '?lang=ms'), 'offline homepage')
    assert.equal(await get(origin + '/style.css'), origin + '/style.css')
  }
})
