import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { createHash } from 'node:crypto'

export default defineConfig({
  base: './',
  plugins: [
    react(),
    {
      name: 'ganesh-offline-build',
      apply: 'build',
      closeBundle() {
        const directory = resolve('dist')
        const files: string[] = []
        const collect = (dir: string) => {
          for (const entry of readdirSync(dir, { withFileTypes: true })) {
            const path = join(dir, entry.name)
            if (entry.isDirectory()) collect(path)
            else if (entry.name !== 'sw.js') files.push(path)
          }
        }
        collect(directory)
        const hash = createHash('sha256')
        files.forEach(file => hash.update(readFileSync(file)))
        const version = hash.digest('hex').slice(0, 12)
        const urls = files.map(file => './' + relative(directory, file).replaceAll('\\', '/'))
        writeFileSync(join(directory, 'sw.js'), `
const CACHE = 'ganesh-${version}';
const FILES = ${JSON.stringify(urls)};
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('ganesh-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(caches.open(CACHE).then(async cache => {
    if (event.request.mode === 'navigate') return (await cache.match('./index.html')) || fetch(event.request);
    return (await cache.match(event.request)) || fetch(event.request);
  }));
});
`)
      }
    }
  ]
})
