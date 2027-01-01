// サイトを実際に開き、一覧の全部の会場で、3Dが出て、席を選べて、シェアを開けるかを確かめる。よそへの通信とエラーが無いことも見る。
//   node scripts/check-site.mjs [--dist] [id …]
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { serve } from './serve.mjs'
import { names, stadiums } from '../web/stadiums/index.js'

const args = process.argv.slice(2), dist = args.includes('--dist'), picked = args.filter(a => a !== '--dist'), ids = Object.keys(stadiums), root = fileURLToPath(new URL('../', import.meta.url))
const server = await serve(dist ? root + 'dist' : root), base = server.origin + (dist ? '/' : '/web/')
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] })
const at = (id, block) => dist ? `${base}${id}/${block ? block.slug + '/' : ''}` : `${base}stadium.html?${new URLSearchParams({ stadium: id, ...block && { block: block.code } })}`
try {
  const tab = async options => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...options }), page = await context.newPage(), wrong = []
    page.on('pageerror', e => wrong.push(String(e))); page.on('console', m => { if (m.type() === 'error') wrong.push(m.text().slice(0, 400)) })
    page.on('request', r => { if (!/^(data|blob):/.test(r.url()) && !r.url().startsWith(server.origin)) wrong.push('よそへの通信: ' + r.url()) })
    page.on('response', r => { if (r.status() >= 400) wrong.push(r.status() + ' ' + r.url()) })
    return { page, done: async name => { assert.deepEqual(wrong, [], name); await context.close() } }
  }
  const ready = page => page.waitForFunction(() => window.__seatView && document.body.dataset.scene === 'full', null, { timeout: 90000 })
  {
    const { page, done } = await tab({ reducedMotion: 'reduce' })
    await page.goto(base, { waitUntil: 'networkidle' })
    const gates = await page.locator('nav a').evaluateAll(all => all.map(a => [a.href, a.textContent, a.querySelector('img').src]))
    assert.deepEqual(gates.map(g => g[0]), ids.map(id => at(id))); assert.deepEqual(gates.map(g => g[1]), ids.map(id => names[id]))
    assert.match(await page.locator('#seat span').textContent(), /\S/, '背景の席の札が空')
    await page.locator('nav a').last().click(); await ready(page)
    await done('トップページ')
    console.log('トップページの一覧', gates.length, '会場')
  }
  for (const id of picked.length ? picked : ids) {
    const { page, done } = await tab({ permissions: [] }), stadium = (await stadiums[id]()).default, other = stadium.blocks.find(b => b.code !== stadium.first.block)
    await page.goto(at(id)); await ready(page)
    assert.deepEqual(await page.locator('#stadiumPick option').evaluateAll(all => all.map(o => o.textContent)), Object.values(names), 'スタジアムを選ぶ欄')
    const first = await page.evaluate(() => window.__seatView)
    assert.equal(first.block, stadium.first.block)
    if (dist) {
      await page.locator('#mapOpen').click()
      await page.locator('select.code').first().selectOption(other.code)
      await page.waitForURL(url => url.pathname === new URL(at(id, other)).pathname)
      // ヘッドレスではアイコンを自動で読まないので、移動後のアドレスで確かめる。
      for (const href of await page.locator('link[rel$="icon"]').evaluateAll(links => links.map(link => link.href))) {
        const response = await page.request.get(href)
        assert.equal(response.status(), 200, response.status() + ' ' + href)
      }
    }
    await page.goto(at(id, other)); await ready(page)
    assert.equal((await page.evaluate(() => window.__seatView)).block, other.code)
    await page.locator('#share').click(); await page.locator('#shareBox a[href^="https://x.com/"]').waitFor()
    await page.locator('#shareBox .preview img').waitFor()
    await done(names[id])
    console.log(names[id], '3D、ブロックの移動、シェア')
  }
} finally { await browser.close(); server.close() }
