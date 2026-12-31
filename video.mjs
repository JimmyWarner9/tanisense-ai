import {open} from 'node:fs/promises'
import {pipeline} from 'node:stream/promises'

// Ignore unknown units and multipart requests. Serve one continuous range.
export function videoRange(header, size) {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(header || '')
  if (!match || !(match[1] || match[2])) return null
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]))
  const end = match[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1
  if (start > end) return {status: 416}
  return {status: 206, start, end}
}

export async function serveVideo(req, res, file) {
  const handle = await open(file, 'r')
  try {
    const {size} = await handle.stat()
    const range = req.method === 'GET' && !req.headers['if-range']
      ? videoRange(req.headers.range, size) : null
    const headers = {'Accept-Ranges': 'bytes', 'Content-Type': 'video/mp4'}
    if (range?.status === 416) {
      res.writeHead(416, {...headers, 'Content-Range': 'bytes */' + size})
      return res.end()
    }
    if (range) headers['Content-Range'] = 'bytes ' + range.start + '-' + range.end + '/' + size
    headers['Content-Length'] = range ? range.end - range.start + 1 : size
    res.writeHead(range ? 206 : 200, headers)
    if (req.method === 'HEAD' || !size) return res.end()
    const bounds = range ? {start: range.start, end: range.end} : {}
    await pipeline(handle.createReadStream(bounds), res)
  } catch (error) {
    if (!res.headersSent) throw error
    res.destroy()
  } finally {
    await handle.close()
  }
}
