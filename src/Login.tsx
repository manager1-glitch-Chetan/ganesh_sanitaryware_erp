import type { CSSProperties } from 'react'
import { Markup } from './Markup'
import { Icon } from './Icon'
import type { LoginProps } from './types'

export function Login({ scene, mark, icons, message, demos, phone }: LoginProps) {
  const letters = (word: string, offset: number) => [...word].map((letter, index) => (
    <i key={index} style={{ '--i': index + offset } as CSSProperties}>{letter}</i>
  ))
  const field = (icon: string, label: string, input: React.ReactNode) => (
    <label className="fl"><span>{label}</span><div className="lin"><Icon path={icons[icon]} />{input}</div></label>
  )
  const roles: Record<string, string> = { Admin: 'store', Manager: 'chart', Sales: 'cart', Purchase: 'box', HR: 'user', Staff: 'clock' }
  return (
    <div id="login">
      <div className="lsc">
        <img src={scene} alt="" />
        <header className="lbd">
          <div className="sign" role="img" aria-label="Ganesh Sanitaryware">
            <span aria-hidden="true">{letters('GANESH', 0)}</span>
            <span className="w2" aria-hidden="true">{letters('SANITARYWARE', 6)}</span>
          </div>
        </header>
      </div>
      <main className="lpn">
        <section className="lc">
          <div className="lic"><Markup html={mark} /></div>
          <h1>Log in to your shop</h1>
          <p className="mut">Sales, stock, staff and payments in one place.</p>
          {message && <div className="note i">{message}</div>}
          <form id="lf" noValidate>
            {field('user', 'Username or email', <input name="u" autoComplete="username" autoCapitalize="none" spellCheck={false} enterKeyHint="next" required />)}
            {field('lock', 'Password', <>
              <input name="p" type="password" autoComplete="current-password" enterKeyHint="go" required />
              <button type="button" className="ib" id="sp" aria-label="Show password"><Icon path={icons.eye} /></button>
            </>)}
            <div className="row sp">
              <label className="row kp"><input type="checkbox" name="keep" />Keep me logged in</label>
              <button type="button" className="lk" data-act="forgot">Forgot password?</button>
            </div>
            <p id="le" className="lerr" role="alert" hidden />
            <button className="btn p lgo">Log in</button>
          </form>
          {demos.some(u => u.username === 'admin') && (
            <div className="demo">
              <span className="sm mut">Sample logins, one tap</span>
              <div className="dmg">{demos.map(u => (
                <button key={u.username} type="button" data-act="demoIn" data-arg={u.username}>
                  <Icon path={icons[roles[u.role] || 'user']} />{u.role}
                </button>
              ))}</div>
            </div>
          )}
          <p className="lft">{phone ? 'Need help? Call ' + phone : 'Need help? Contact your shop admin.'}</p>
        </section>
      </main>
    </div>
  )
}
