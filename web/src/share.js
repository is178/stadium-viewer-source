import { PITCH } from './field.js'
import { inArea, seatIn } from './steps.js'
import { heading, shared, split, where } from './words.js'

// 絵の色は、画面の配色と分けて、ここで持つ。画面の色を変えても、配った絵と、これから作る絵が食い違わない。
const colors = { navy: '#0b2a66', red: '#d5152b', tier1: '#79ade0', tier2: '#2d5996', tier3: '#173561', tier4: '#0a1c3a' }
const color = name => colors[name] ?? getComputedStyle(document.documentElement).getPropertyValue('--' + name).trim()
const plain = '"Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans JP","Yu Gothic",sans-serif'

export function blockView(stadium, block, category) {
  const code = block ?? stadium.first.block, row = code === stadium.first.block ? stadium.first.row : stadium.openRow(code)
  const area = stadium.areas.find(a => a.name === category)
  // 通常のリンクはブロックの代表位置を開く。その位置と異なる券種は詳細にだけ載せる。
  const seat = seatIn(stadium, { block: code, row, t: 0.5 }), eye = stadium.eye(seat)
  const text = !block ? '会場の代表位置' : inArea(area, seat) ? category : where(stadium, stadium.blocks.find(b => b.code === block))
  return { block, text, eye, fov: 69, aim: { yaw: 0, pitch: 0 } }
}

// 左下は空けておく（X は、そこにページの題を重ねる）。text が無ければ、スタジアムの名前だけを大きく書く。
export function card({ stadium, draw, eye, fov, aim, seat, block = seat?.block, text, look, category }) {
  const { map } = stadium, [now, formal] = split(stadium), last = heading(stadium)[1]
  const [W, H] = [1200, 630], left = 44, big = document.createElement('canvas'), out = Object.assign(document.createElement('canvas'), { width: W, height: H }), pen = out.getContext('2d')
  draw(big, eye, fov, aim, { size: [W * 2, H * 2], look })
  pen.imageSmoothingQuality = 'high'
  pen.drawImage(big, 0, 0, W, H)
  const measure = (text, font) => { pen.font = font; return pen.measureText(text).width }
  if (text && !seat) {
    const title = `${text}からの眺め`, venue = `${stadium.name}　非公式`
    const large = `700 40px ${plain}`, small = `600 26px ${plain}`
    const width = Math.min(W - left * 2 - 48, Math.max(measure(title, large), measure(venue, small)))
    pen.fillStyle = color('navy'); pen.fillRect(left, 0, width + 48, 124)
    pen.fillStyle = '#fff'; pen.font = large; pen.fillText(title, left + 24, 54, width)
    pen.font = small; pen.fillText(venue, left + 24, 101, width)
  } else if (seat) {
    // 番号は大きく、ほかの字（CLUB のような単語も）は小さく。右の端を越えるときは、収まるまで縮める。列まで書くときは「ブロック」の字を省く。
    const row = k => [...text.replace('ブロック ', ' ').matchAll(/(\s?)([\w〜]+|[^\w〜\s]+)/g)].map(([, space, text], i) => { const big = /\w/.test(text) && !/^[A-Za-z]{3,}$/.test(text), font = `700 ${(big ? 150 : 46) * k}px ${big ? color('sign') : plain}`; return { text, font, gap: !i ? 0 : (space ? big ? 34 : 24 : big ? 14 : 8) * k, width: measure(text, font) } })
    const long = parts => parts.reduce((sum, p) => sum + p.gap + p.width, 0), room = W - 2 * left - 56, parts = row(Math.min(1, room / long(row(1))))
    const name = `${now} ${category || last}`, small = `700 25px ${plain}`, tiny = `400 19px ${plain}`, wide = Math.min(measure(name, small), room - 14 - measure('非公式', tiny))
    const width = Math.max(long(parts), wide + 14 + measure('非公式', tiny)) + 56, sub = formal ? 30 : 0
    pen.fillStyle = color('red'); pen.fillRect(left, 0, width, 154)
    pen.fillStyle = color('navy'); pen.fillRect(left, 154, width, 56 + sub)
    pen.fillStyle = '#fff'; pen.font = small; pen.fillText(name, left + 28, 191, wide)
    pen.font = tiny; pen.fillText('非公式', left + 28 + wide + 14, 190); pen.fillText(formal, left + 19, 221)
    let x = left + 28
    for (const p of parts) { x += p.gap; pen.font = p.font; pen.fillText(p.text, x, 134); x += p.width }
  } else {
    // 長い名前は、右の端に収まる大きさまで縮める。
    const font = size => `800 ${size}px ${plain}`, lines = [now, last], sub = formal ? 46 : 0, wide = Math.max(...lines.map(l => measure(l, font(62)))), room = Math.min(wide, W - 2 * left - 88)
    pen.fillStyle = color('navy'); pen.fillRect(left, 0, room + 88, 252 + sub)
    pen.fillStyle = '#fff'; pen.font = font(62 * (room / wide)); lines.forEach((l, i) => pen.fillText(l, left + 40, 100 + (82 + sub) * i))
    pen.font = `600 32px ${plain}`; pen.fillText(formal, left + 24, 150)
    pen.font = `400 24px ${plain}`; pen.fillText('非公式', left + 42, 224 + sub)
  }
  // 座席図
  const [w, h] = map.size, k = 250 / (2 * w), at = ([a, b]) => [W - 44 - 14 - 125 + a * k, H - 44 - 14 - h * k + b * k]
  pen.fillStyle = '#fff'; pen.fillRect(W - 44 - 28 - 250, H - 44 - 28 - 2 * h * k, 278, 2 * h * k + 28)
  pen.lineWidth = 1; pen.strokeStyle = '#fff'
  for (const s of map.shapes) { pen.beginPath(); s.line.forEach((p, i) => pen[i ? 'lineTo' : 'moveTo'](...at(p))); pen.closePath(); pen.fillStyle = s.code === block ? color('red') : color('tier' + s.tier); pen.fill(); pen.stroke() }
  const [ax, ay] = at([-PITCH.length / 2, -PITCH.width / 2]), [bx, by] = at([PITCH.length / 2, PITCH.width / 2])
  pen.fillStyle = '#5fae72'; pen.fillRect(ax, ay, bx - ax, by - ay)
  if (seat) { pen.beginPath(); pen.arc(...at(map.place(seat)), 9, 0, 7); pen.fillStyle = color('red'); pen.lineWidth = 4; pen.fill(); pen.stroke() }
  return out
}

let revision = 0
export function openShare({ stadium, sceneReady, overview, detail }) {
  const box = document.querySelector('#shareBox'), $ = selector => box.querySelector(selector)
  const check = $('input'), hint = $('#shareHint'), preview = $('.preview')
  const post = $('.post'), line = $('.line'), copy = $('.copy'), save = $('.save'), native = $('.native')
  function clearImage() {
    if (save.hasAttribute('href')) URL.revokeObjectURL(save.href)
    save.removeAttribute('href'); save.removeAttribute('download'); save.setAttribute('aria-disabled', 'true')
    native.hidden = true; native.onclick = null
    preview.replaceChildren()
  }
  function reset() {
    revision++
    clearImage()
    post.removeAttribute('href'); line.removeAttribute('href')
    copy.textContent = 'リンクをコピー'; copy.onclick = null
    hint.textContent = ''
  }
  async function update() {
    reset()
    const turn = revision, current = () => turn === revision && box.open
    const view = check.checked ? detail : overview, { url, category } = view
    const text = shared(stadium, category && !view.text.startsWith(category) ? category + ' ' + view.text : view.text)
    $('.place b').textContent = view.seat && (category || !overview.block) ? category : overview.text
    if (view.seat) hint.textContent = [view.text, view.when].filter(Boolean).join('　')
    else hint.textContent = overview.block ? '列・席番号・試合日時は共有しません。' : 'このブロックは1列だけのため、会場の代表位置を共有します。'
    post.href = 'https://x.com/intent/tweet?' + new URLSearchParams({ text, url, hashtags: stadium.tag ?? stadium.name })
    line.href = 'https://social-plugins.line.me/lineit/share?' + new URLSearchParams({ url })
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(url)
        if (current()) copy.textContent = 'コピーしました'
      } catch { if (current()) prompt('リンク', url) }
    }

    const unavailable = () => {
      if (!current()) return
      clearImage()
      preview.classList.add('unavailable')
      preview.textContent = '画像を作れませんでした。リンクは送れます。'
    }
    preview.classList.remove('unavailable')
    preview.textContent = '画像を準備しています…'
    let blob
    try {
      const draw = await sceneReady
      if (!current()) return
      if (!draw) return unavailable()
      blob = await new Promise(done => card({ stadium, draw, ...view }).toBlob(done, 'image/jpeg', 0.9))
      if (!current()) return
      if (!blob) return unavailable()
      const image = new Image()
      image.alt = text; image.onerror = unavailable
      image.src = save.href = URL.createObjectURL(blob)
      preview.replaceChildren(image)
      save.download = stadium.id + '.jpg'; save.removeAttribute('aria-disabled')
    } catch { return unavailable() }

    if (navigator.share && navigator.canShare) {
      const files = [new File([blob], save.download, { type: 'image/jpeg' })]
      if (navigator.canShare({ files })) {
        native.hidden = false
        native.onclick = () => navigator.share({ files, text: text + ' ' + url }).catch(() => {})
      }
    }
  }
  $('.place span').textContent = stadium.name
  $('.close').onclick = () => box.close()
  box.onclick = e => { if (e.target === box) box.close() }
  box.onclose = () => {
    if (box.open) return
    reset()
    check.checked = false; check.onchange = null
  }
  check.checked = false; check.onchange = update
  box.showModal()
  box.scrollTop = 0
  update()
}
