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

const texts = new Map<string, Promise<string>>()
const scripts = new Map<string, Promise<void>>()
function loadText(file: string) {
  if (!texts.has(file)) {
    texts.set(file, fetch(asset(file)).then(response => {
      if (!response.ok) throw new Error('Could not load ' + file)
      return response.text()
    }).catch(error => { texts.delete(file); throw error }))
  }
  return texts.get(file)!
}
function loadScript(file: string) {
  if (!scripts.has(file)) {
    scripts.set(file, new Promise<void>((resolve, reject) => {
      const script = document.createElement('script')
      script.src = asset(file)
      script.onload = () => resolve()
      script.onerror = () => reject(new Error('Could not load ' + file))
      document.body.appendChild(script)
    }).catch(error => { scripts.delete(file); throw error }))
  }
  return scripts.get(file)!
}
window.ganeshAssets = {
  text: loadText,
  reports: async () => {
    await Promise.all([
      loadScript('jspdf.js').then(() => loadScript('autotable.js')),
      loadScript('xlsx.js')
    ])
  },
  attendance: async () => {
    await Promise.all(['fa-lib', 'fa-det', 'fa-det-m', 'fa-lm', 'fa-lm-m', 'fa-rec', 'fa-rec-m'].map(async id => {
      if (document.getElementById(id)) return
      const content = await loadText(id + '.txt')
      const element = document.createElement('script')
      element.type = 'text/plain'
      element.id = id
      element.textContent = content
      document.body.appendChild(element)
    }))
  }
}

loadScript('app.js').catch(error => {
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
