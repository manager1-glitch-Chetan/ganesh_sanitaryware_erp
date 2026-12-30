export type QuickAction = [string, string, string, string]

export interface ShellProps {
  q: QuickAction[]
  ai: boolean
  employee: boolean
  name: string
  role: string
  mark: string
  icons: Record<string, string>
  footer: string
  ask: (value: string) => void
  initials: string
}

export interface LoginProps {
  scene: string
  mark: string
  icons: Record<string, string>
  message: string
  demos: { username: string; role: string }[]
  phone: string
}

declare global {
  interface Window {
    ganeshAssets: {
      text: (file: string) => Promise<string>
      reports: () => Promise<void>
      attendance: () => Promise<void>
    }
    ganeshUI: {
      shell: (props: ShellProps) => void
      login: (props: LoginProps) => void
      view: (html: string) => void
    }
  }
}
