import test from 'node:test'
import assert from 'node:assert/strict'
import {videoRange} from './video.mjs'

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
