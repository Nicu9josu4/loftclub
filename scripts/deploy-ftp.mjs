// Uploads dist/ to an FTP/FTPS host (cPanel shared hosting in Moldova: hoster.md, host.md, etc.)
// Usage: copy .env.example to .env, fill in FTP_* values, then `npm run deploy`.
import { Client } from 'basic-ftp'
import { existsSync } from 'node:fs'

const {
  FTP_HOST,
  FTP_USER,
  FTP_PASSWORD,
  FTP_PORT = '21',
  FTP_SECURE = 'true',
  FTP_REMOTE_DIR = '/public_html',
  FTP_CLEAN = 'false'
} = process.env

if (!FTP_HOST || !FTP_USER || !FTP_PASSWORD) {
  console.error('Missing FTP_HOST / FTP_USER / FTP_PASSWORD. Copy .env.example to .env and fill them in.')
  process.exit(1)
}
if (!existsSync('dist/index.html')) {
  console.error('dist/ not found. Run `npm run build` first.')
  process.exit(1)
}

const client = new Client(30_000)
client.ftp.verbose = false

try {
  await client.access({
    host: FTP_HOST,
    port: Number(FTP_PORT),
    user: FTP_USER,
    password: FTP_PASSWORD,
    secure: FTP_SECURE === 'true',
    secureOptions: { rejectUnauthorized: false } // many shared hosts use self-signed FTP certs
  })
  console.log(`Connected to ${FTP_HOST}. Uploading dist/ -> ${FTP_REMOTE_DIR}`)
  await client.ensureDir(FTP_REMOTE_DIR)
  if (FTP_CLEAN === 'true') {
    // Removes old hashed assets only; never touches other folders on the host
    await client.removeDir(`${FTP_REMOTE_DIR}/assets`).catch(() => {})
    await client.ensureDir(FTP_REMOTE_DIR)
  }
  client.trackProgress((info) => process.stdout.write(`\r  ${info.name.padEnd(48).slice(0, 48)} ${(info.bytesOverall / 1024).toFixed(0)} KB`))
  await client.uploadFromDir('dist', FTP_REMOTE_DIR)
  client.trackProgress()
  console.log('\nDone ✔')
} catch (err) {
  console.error('\nDeploy failed:', err.message)
  process.exitCode = 1
} finally {
  client.close()
}
