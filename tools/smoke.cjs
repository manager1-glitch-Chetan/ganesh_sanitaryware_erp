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
    for (const viewport of [{ width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 1440, height: 900 }].filter(v => !process.env.TEST_WIDTH || v.width === +process.env.TEST_WIDTH)) {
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
      await page.goto(url + '/#/tally/overview')
      const tally = page.frameLocator('#tcc')
      await tally.locator('#view').waitFor({ state: 'visible' })
      await tally.locator('#view').getByText(/./).first().waitFor()
      await screenshot('tally')
      await page.goto(url + '/#/tally/receivables')
      await page.frameLocator('#tcc').locator('#view').getByText(/./).first().waitFor()
      if (viewport.width === 1440) {
        await page.frameLocator('#tcc').locator('#pdfBtn').click()
        await page.locator('dialog[open].pdv').waitFor()
        await page.locator('dialog[open] [data-act="close"]').last().click()
        const fab = page.locator('#fab')
        const box = await fab.boundingBox()
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
        await page.mouse.down()
        await page.mouse.move(box.x - 120, box.y - 100, { steps: 8 })
        await page.mouse.up()
        const moved = await fab.boundingBox()
        assert.ok(moved.x < box.x - 50, 'Assistant should move when dragged')
        await page.goto(url + '/#/inventory')
        const image = page.locator('img[src*="/products/"]').first()
        await image.waitFor()
        await image.scrollIntoViewIfNeeded()
        assert.ok(await image.evaluate(async img => { await img.decode(); return img.naturalWidth >= 1000 }), 'Product image should be HD')
        await page.goto(url + '/#/masters')
        for (const [kind, name] of [['customers', 'Demo Master Customer'], ['vendors', 'Demo Master Vendor']]) {
          await page.locator('[data-act="mGo"][data-arg="' + kind + '"]').click()
          await page.getByRole('button', { name: kind === 'customers' ? 'Add customer' : 'Add vendor' }).click()
          const master = page.locator('dialog[open] form').last()
          await master.locator('[name="name"]').fill(name)
          await master.locator('[name="phone"]').fill(kind === 'customers' ? '9876500002' : '9876500003')
          await master.locator('[name="email"]').fill('demo@example.com')
          await master.locator('[name="address"]').fill('Demo billing address')
          await master.getByRole('button', { name: 'Save', exact: true }).click()
          await page.locator('dialog[open]').last().waitFor({ state: 'hidden' })
          const search = page.locator('#main input[type="search"]').first()
          if (await search.count()) await search.fill(name)
          await page.getByRole('button', { name, exact: true }).click()
          await page.getByText('demo@example.com', { exact: true }).last().waitFor()
          await page.locator('dialog[open] [data-act="close"]').last().click()
        }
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
