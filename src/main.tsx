import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { AppShell } from './AppShell'
import { Login } from './Login'
import './styles.css'
import type { ShellProps } from './types'

const host = document.getElementById('root')
if (!host) throw new Error('Missing application root')
const root = createRoot(host)
let shell: ShellProps | undefined
let revision = 0

window.ganeshUI = {
  shell: props => {
    shell = props
    flushSync(() => root.render(<AppShell {...props} view="" />))
  },
  login: props => {
    shell = undefined
    flushSync(() => root.render(<Login {...props} />))
  },
  view: html => {
    if (!shell) return
    // Each render replaces the view so the original page initialization hooks
    // can attach to fresh elements, including when the markup is unchanged.
    const view = html + '<!-- view ' + (++revision) + ' -->'
    flushSync(() => root.render(<AppShell {...shell!} view={view} />))
  }
}

const base = new URL(import.meta.env.BASE_URL, document.baseURI)
const asset = (file: string) => new URL('legacy/' + file, base).href

async function loadOriginalAssets() {
  // Keep the bundled report, spreadsheet and attendance assets available to the
  // original business modules. They are loaded locally with the application.
  const dataFiles = ['tcc-src', 'fa-lib', 'fa-det', 'fa-det-m', 'fa-lm', 'fa-lm-m', 'fa-rec', 'fa-rec-m']
  await Promise.all(dataFiles.map(async id => {
    const response = await fetch(asset(id + '.txt'))
    if (!response.ok) throw new Error('Could not load ' + id)
    const element = document.createElement('script')
    element.type = 'text/plain'
    element.id = id
    element.textContent = await response.text()
    document.body.appendChild(element)
  }))
  for (const file of ['jspdf.js', 'autotable.js', 'xlsx.js', 'app.js']) {
    await new Promise<void>((resolve, reject) => {
      const script = document.createElement('script')
      script.src = asset(file)
      script.onload = () => resolve()
      script.onerror = () => reject(new Error('Could not load ' + file))
      document.body.appendChild(script)
    })
  }
}

loadOriginalAssets().catch(error => {
  console.error(error)
  flushSync(() => root.render(
    <div className="min-h-screen grid place-items-center bg-slate-50 p-6 text-ink">
      <p className="rounded-lg bg-white p-6 shadow">The app could not load its local files. Please reload the page.</p>
    </div>
  ))
})

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(new URL('sw.js', base)).catch(console.warn)
  })
}
