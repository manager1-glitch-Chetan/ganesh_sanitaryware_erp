const { spawn } = require('node:child_process')
const { existsSync, mkdirSync } = require('node:fs')
const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const path = require('node:path')

const root = path.resolve(__dirname, '..')
const url = 'http://127.0.0.1:5189'
const server = spawn(process.execPath, [path.join(root, 'node_modules/vite/bin/vite.js'), '--host', '127.0.0.1', '--port', '5189', '--strictPort'], { cwd: root, stdio: 'ignore' })
const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const executablePath = process.env.BROWSER_PATH || (existsSync(edge) ? edge : undefined)
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

async function run() {
  let browser
  try {
    for (let i = 0; i < 60; i++) {
      try { if ((await fetch(url)).ok) break } catch {}
      if (i === 59) throw Error('Vite did not start')
      await sleep(500)
    }
    browser = await chromium.launch({ executablePath, headless: true })
    for (const viewport of [{ width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 1440, height: 900 }]) {
      const context = await browser.newContext({ viewport })
      const page = await context.newPage()
      const errors = []
      page.on('pageerror', error => errors.push(error.message))
      await page.goto(url)
      await page.locator('#lf').waitFor()
      const screenshot = async name => {
        if (!process.env.SCREENSHOT_DIR) return
        mkdirSync(process.env.SCREENSHOT_DIR, { recursive: true })
        await page.screenshot({ path: path.join(process.env.SCREENSHOT_DIR, viewport.width + '-' + name + '.png') })
      }
      await screenshot('login')
      assert.equal(await page.locator('.lin > svg.ic').count(), 2, 'Login icons must be SVGs')
      await page.locator('[data-act="demoIn"][data-arg="admin"]').click()
      await page.locator('#main').waitFor()
      await page.locator('#main > *').first().waitFor()
      await screenshot('dashboard')
      await page.locator('[data-act="mn"][data-arg="qm"]').click()
      await page.locator('#qm [data-act="newLead"]').click()
      const form = page.locator('dialog[open] form').last()
      await screenshot('lead-form')
      await form.locator('[name="name"]').fill('Mobile Demo Customer')
      await form.locator('[name="phone"]').fill('9876500001')
      await form.locator('[name="need"]').fill('Two bathroom basins')
      await form.getByRole('button', { name: 'Save lead' }).click()
      await page.locator('dialog[open]').last().waitFor({ state: 'hidden' })
      await page.goto(url + '/#/leads')
      await page.getByText('Mobile Demo Customer', { exact: true }).first().waitFor()
      await screenshot('leads')
      for (const route of ['dashboard', 'leads', 'quotations', 'orders', 'inventory', 'reports', 'attendance']) {
        await page.goto(url + '/#/' + route)
        await page.locator('#main > *').first().waitFor()
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
        assert.equal(overflow, false, route + ' has page overflow at ' + viewport.width)
      }
      assert.deepEqual(errors, [], 'Browser errors at ' + viewport.width)
      console.log('Passed local UI and sample lead at ' + viewport.width + 'px')
      await context.close()
    }
  } finally {
    if (browser) await browser.close()
    server.kill()
  }
}
run().catch(error => { console.error(error); process.exitCode = 1 })
