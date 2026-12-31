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
