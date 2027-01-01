// アクセス解析（Vercel の Web Analytics）に送る物を、会場までのアドレスに絞る。部品は公開先が配る。
// 計測を有効にした公開先で、トップ、会場、ブロックのページが読む。除外した人と、設定を読めないブラウザでは、部品を読み込まない。
export const optOutKey = 'analytics-opt-out'

// 送る直前に呼ばれる。ブロック、? と # の後（列・席の位置・日時など）、ページを開いたこと以外の出来事は送らない。
export function venueOnly({ type, url }) {
  if (type !== 'pageview') return null
  const { origin, pathname } = new URL(url), [venue] = pathname.match(/^\/[a-z]+\//) ?? ['/']
  return { type, url: origin + venue }
}

export const counter = `
  (() => {
    try { if (localStorage.getItem('${optOutKey}') === '1') return } catch { return }
    window.va = (...call) => { (window.vaq ??= []).push(call) }
    window.va('beforeSend', ${venueOnly})
    const script = document.createElement('script')
    script.async = true
    script.setAttribute('fetchpriority', 'low')
    script.src = '/_vercel/insights/script.js'
    document.head.append(script)
  })();
`
