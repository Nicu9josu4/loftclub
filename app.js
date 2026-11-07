// Placeholder for Plesk's "Application Startup File" setting.
//
// The Loft Club site is static: `npm run build` creates dist/, which the web
// server serves directly (document root: httpdocs/dist). Node.js is only needed
// to run install/build in Plesk — disable Node.js afterwards so this file never runs.
//
// If Node.js is accidentally left enabled, visitors get a short "updating"
// page instead of a server error.
import http from 'node:http'

http
  .createServer((req, res) => {
    res.writeHead(503, { 'Content-Type': 'text/html; charset=utf-8', 'Retry-After': '60' })
    res.end('<!doctype html><meta charset="utf-8"><title>Loft Club</title>' +
      '<p style="font-family:sans-serif;text-align:center;margin-top:20vh">' +
      'Loft Club — site-ul se actualizează. Revino în câteva minute. / The site is updating, please check back in a minute.</p>')
  })
  .listen(process.env.PORT || 3000)
