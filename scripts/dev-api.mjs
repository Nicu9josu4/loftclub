// Local booking API: PHP 8.2 in Docker serving public/ on http://localhost:8081
// (Vite proxies /api there — see vite.config.js). Needs Docker Desktop running, the local
// MariaDB container `loftclub_mariadb` (see docs/BOOKING.md; started here if it is stopped) and
// private/config.php (see docs/BOOKING.md). Started by `npm run api`.
import { spawn, spawnSync } from 'node:child_process'
import { resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const name = 'loftclub_php'

spawnSync('docker', ['build', '-q', '-t', 'loftclub-php', 'docker/php'], { cwd: root, stdio: 'inherit' })
spawnSync('docker', ['start', 'loftclub_mariadb'], { stdio: 'ignore' })
spawnSync('docker', ['rm', '-f', name], { stdio: 'ignore' })

const php = spawn('docker', [
  'run', '--rm', '--name', name,
  '-p', '8081:8080',
  '--add-host=host.docker.internal:host-gateway',
  '-v', `${root}:/app`,
  'loftclub-php',
  'php', '-S', '0.0.0.0:8080', '-t', '/app/public', '/app/docker/php/router.php'
], { stdio: 'inherit' })

const stop = () => spawnSync('docker', ['rm', '-f', name], { stdio: 'ignore' })
process.on('SIGINT', () => { stop(); process.exit(0) })
process.on('SIGTERM', () => { stop(); process.exit(0) })
php.on('exit', (code) => process.exit(code ?? 0))
