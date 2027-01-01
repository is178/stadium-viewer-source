import assert from 'node:assert/strict'
import { bare, checkPublicText } from './bare.mjs'

const link = 'https://example.org/seats/'
const shape = { from: [14, 56], below: 0.4, braces: [[1, 2]], signs: { first: 2, gap: 1 } }
const original = {
  ticket_areas: { link, source: '調査元' },
  seat_format: '番号の読み方',
  shell: {
    stands: [{ ...shape, note_bowl: '測定方法', how: '画像の比較', what: '撮影場所', pm: 0.1, z_pm: 0.2 }],
    roof: { lead_note: 'private/sample.py', source_main: '出典', basis_main: 'measured', rear_pm: 1, high: 10 },
    rails: { from: ['写真1', '写真2'], x: 1 },
    chairs: { extra: [{ from: 'premium', note_shell: '椅子の調査' }] }
  }
}
const expected = {
  ticket_areas: { link },
  shell: { stands: [shape], roof: { high: 10 }, rails: { x: 1 }, chairs: { extra: [{ from: 'premium' }] } }
}
assert.deepEqual(bare(original), expected)
assert.equal(original.shell.roof.lead_note, 'private/sample.py')
assert.throws(() => bare({ shell: { roof: { extra: '制作時の覚え書き' } } }))
assert.throws(() => bare({ shell: { roof: { file: 'private/photos/test.jpg' } } }))
assert.throws(() => bare({ shell: { roof: { note: { high: 3 } } } }))
assert.throws(() => bare({ shell: { roof: { file: 'draft.md' } } }))
assert.throws(() => bare({ extra: 'unpublished' }))
assert.throws(() => bare({ names: { shown: '/Users/sample/input' } }))
assert.throws(() => bare({ stands: { extra: '../research/file' } }))
assert.throws(() => bare({ stands: { main: 'work/file.md' } }))
assert.throws(() => bare({ shell: { 'work/plan': 1 } }))
assert.throws(() => bare({ shell: { '作業中のメモ': 1 } }))
assert.throws(() => bare({ shell: { rails: { from: [1, 'photo'] } } }))
assert.throws(() => bare({ ticket_areas: { link: 'https://user@example.org/' } }))
assert.throws(() => bare({ shell: { roof: { notes: { first: 2 } } } }))
assert.deepEqual(bare({ notes: ['memo'], note2: 'draft', staffMemo: 'draft', reference: 'id', references: ['ref'], sourceURL: 'url' }), {})
assert.deepEqual(bare({ notes: { id: 123 } }), {})
checkPublicText('files/TEST.js', 'const stadium=' + JSON.stringify(expected))
checkPublicText('vercel.json', '{"headers":[{"source":"/(.*)"}]}')
for (const text of ['{note_shell:"x"}', '{"lead_note":"x"}', '{staffMemo:"x"}', '{notes:{id:1}}', '{reference:"id"}', '{from:["photo"]}', '{meta:"private/plan"}', '//# sourceMappingURL=file']) {
  assert.throws(() => checkPublicText('files/TEST.js', text))
}

console.log('テスト用のデータから制作メモを除き、リンク、寸法、階段の位置を維持')
