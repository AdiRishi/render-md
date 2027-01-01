/** Serve the production build with `vite preview`, for the checks that run after `pnpm build`. */
import { spawn } from 'node:child_process'

export async function startPreview() {
  const port = 4173
  // A process group of its own, so stopping it also stops vite and the workerd it starts.
  const server = spawn(
    'pnpm',
    ['exec', 'vite', 'preview', '--port', String(port), '--strictPort'],
    { stdio: ['ignore', 'pipe', 'inherit'], detached: true },
  )
  await new Promise<void>((ready, fail) => {
    server.stdout.on('data', (chunk: Buffer) => {
      if (chunk.toString().includes(`${port}`)) ready()
    })
    server.on('exit', (code) => fail(new Error(`vite preview exited with code ${code}`)))
  })
  return { origin: `http://localhost:${port}`, stop: () => process.kill(-server.pid!) }
}
