import { Markup } from './Markup'
import { Icon } from './Icon'
import { useDraggableAssistant } from './useDraggableAssistant'
import type { ShellProps } from './types'

export function AppShell({ q, ai, employee, name, role, mark, icons, footer, ask, initials, view }: ShellProps & { view: string }) {
  useDraggableAssistant()
  const icon = (key: string) => <Icon path={icons[key] || icons.doc} />
  return (
    <div id="app">
      <a className="skip-link" href="#main">Skip to main content</a>
      <aside className="side">
        <button className="lock" data-act="go" data-arg="dashboard" aria-label="Ganesh Sanitaryware, go to dashboard">
          <Markup html={mark} />
          <span><b>GANESH</b><i>SANITARYWARE</i></span>
        </button>
        <nav className="nav" aria-label="Main" />
      </aside>
      <div className="scrim" data-act="nvt" />
      <div className="min-w-0">
        <header className="top">
          <button className="ib burger" data-act="nvt" aria-label="Menu">{icon('menu')}</button>
          {ai ? (
            <form className="ask" onSubmit={event => {
              event.preventDefault()
              const input = event.currentTarget.elements.namedItem('q') as HTMLInputElement
              ask(input.value)
              input.value = ''
            }}>
              {icon('spark')}
              <input name="q" aria-label="Ask AI about your business" placeholder="Ask: aaj ki sale kitni hui?" autoComplete="off" />
              <button className="ib" style={{ height: '2.1rem', width: '2.1rem' }} aria-label="Ask">{icon('send')}</button>
            </form>
          ) : <span className="grow" />}
          <span className="grow hm" />
          {employee && <span id="ck" />}
          {q.length > 0 && (
            <div className="relative">
              <button className="btn p" data-act="mn" data-arg="qm" aria-haspopup="true">{icon('plus')}<span className="hm">New</span></button>
              <div className="menu" id="qm" hidden>
                {q.map(([key, action, label, glyph]) => <button key={key} data-act={action}>{icon(glyph)}{label}</button>)}
              </div>
            </div>
          )}
          <div className="relative">
            <button className="me" data-act="mn" data-arg="um" aria-haspopup="true">
              <span className="av">{initials}</span>
              <span className="nm"><b className="b">{name}</b><br /><span className="sm mut">{role}</span></span>
            </button>
            <div className="menu" id="um" hidden>
              <button data-act="prof">{icon('user')}My profile</button>
              <button data-act="myPw">{icon('lock')}Change password</button>
              <button data-act="logout">{icon('out')}Log out</button>
            </div>
          </div>
        </header>
        <main id="main" tabIndex={-1} dangerouslySetInnerHTML={{ __html: view }} />
      </div>
      <nav className="bot" aria-label="Quick links" />
      <Markup html={footer} />
    </div>
  )
}
