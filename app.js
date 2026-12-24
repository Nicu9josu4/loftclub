// Plesk "Application Startup File".
//
// Node.js must stay enabled in Plesk: its Deployment page runs install + build on every push.
// The web server sends real files from dist/ (and PHP) directly; only addresses that are NOT
// a file reach this app. It does what public/.htaccess does on a plain Apache host:
//   /bon/CODE  -> the receipt page (it reads the code from the address)
//   /ru, /en   -> /ru/, /en/
//   the rest   -> a real 404 page
import http from 'node:http'
import { readFile } from 'node:fs/promises'

const page = (path) => readFile(new URL(`./dist/${path}`, import.meta.url))

const UPDATING = '<!doctype html><meta charset="utf-8"><title>Loft Club</title>' +
  '<p style="font-family:sans-serif;text-align:center;margin-top:20vh">' +
  'Loft Club — site-ul se actualizează. Revino în câteva minute. / The site is updating, please check back in a minute.</p>'

http
  .createServer(async (req, res) => {
    const [path, query] = req.url.split('?')
    const send = (status, body, headers = {}) => {
      res.writeHead(status, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-cache',
        'X-Content-Type-Options': 'nosniff',
        ...headers
      })
      res.end(req.method === 'HEAD' ? undefined : body)
    }

    const lang = path.match(/^\/(ru|en)$/)
    if (lang) return send(301, '', { Location: `/${lang[1]}/${query ? `?${query}` : ''}` })

    try {
      if (/^\/bon\/[A-Za-z0-9-]+\/?$/.test(path)) {
        send(200, await page('bon/index.html'), {
          'X-Robots-Tag': 'noindex, nofollow',
          'Referrer-Policy': 'no-referrer'
        })
      } else {
        send(404, await page('404.html'))
      }
    } catch {
      // dist/ is missing for a moment while a new version is being built
      send(503, UPDATING, { 'Retry-After': '60' })
    }
  })
  .listen(process.env.PORT || 3000)
