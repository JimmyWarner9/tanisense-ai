import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {Writable} from 'node:stream'
import {videoRange, serveVideo} from './video.mjs'

test('seeking, suffixes and oversized ends', () => {
  for (const header of ['bytes=7-9', 'bytes=7-', 'bytes=-3', 'bytes=7-50']) {
    assert.deepEqual(videoRange(header, 10), {status:206, start:7, end:9})
  }
})

test('unsatisfiable ranges', () => {
  for (const header of ['bytes=10-', 'bytes=-0', 'bytes=7-4']) {
    assert.equal(videoRange(header, 10).status, 416)
  }
  assert.equal(videoRange('bytes=0-', 0).status, 416)
})

test('ordinary GET and unsupported ranges use the full file', () => {
  for (const header of [undefined, 'bytes=-', 'items=0-3', 'bytes=0-1,3-4']) {
    assert.equal(videoRange(header, 10), null)
  }
})

async function transfer(method, headers) {
  const chunks = []
  const response = new Writable({
    write(chunk, encoding, done) {
      chunks.push(chunk)
      done()
    }
  })
  response.writeHead = (status, values) => {
    response.status = status
    response.headers = values
  }
  await serveVideo({method, headers}, response, new URL(import.meta.url))
  assert.ok(response.writableEnded)
  return {status: response.status, headers: response.headers, body: Buffer.concat(chunks)}
}

test('transfer exactly the advertised bytes for a seek', async () => {
  const data = await readFile(new URL(import.meta.url))
  const result = await transfer('GET', {range: 'bytes=2-8'})
  assert.equal(result.status, 206)
  assert.equal(result.headers['Accept-Ranges'], 'bytes')
  assert.equal(result.headers['Content-Length'], 7)
  assert.equal(result.headers['Content-Range'], 'bytes 2-8/' + data.length)
  assert.deepEqual(result.body, data.subarray(2, 9))
})

test('HEAD and out-of-bounds ranges have empty bodies', async () => {
  const {length} = await readFile(new URL(import.meta.url))
  const head = await transfer('HEAD', {range: 'bytes=0-1'})
  assert.equal(head.status, 200)
  assert.equal(head.headers['Content-Length'], length)
  assert.equal(head.body.length, 0)
  const invalid = await transfer('GET', {range: 'bytes=' + length + '-'})
  assert.equal(invalid.status, 416)
  assert.equal(invalid.headers['Content-Range'], 'bytes */' + length)
  assert.equal(invalid.body.length, 0)
})

test('unverified If-Range requests receive the entire representation', async () => {
  const result = await transfer('GET', {range: 'bytes=2-', 'if-range': '"old"'})
  assert.equal(result.status, 200)
  assert.deepEqual(result.body, await readFile(new URL(import.meta.url)))
})
