// Receipt → real PDF (selectable text) with pdfmake. Loaded only when the client presses
// "Download PDF". Roboto (bundled with pdfmake) covers Romanian ș/ț and Cyrillic.
import pdfMake from 'pdfmake/build/pdfmake'
import vfs from 'pdfmake/build/vfs_fonts'

pdfMake.addVirtualFileSystem(vfs)

const GOLD = '#846539'
const MUTED = '#6e6257'
const LINE = '#e6dccb'

const label = (text) => ({ text: text.toUpperCase(), fontSize: 8, characterSpacing: 1.5, color: GOLD, bold: true, margin: [0, 14, 0, 6] })
const rule = () => ({ canvas: [{ type: 'line', x1: 0, y1: 0, x2: 515, y2: 0, lineWidth: 0.6, lineColor: LINE }], margin: [0, 10, 0, 0] })

function pairs(rows) {
  return {
    table: { widths: [110, '*'], body: rows.map(([k, v]) => [{ text: k, color: MUTED }, { text: v }]) },
    layout: { hLineWidth: () => 0, vLineWidth: () => 0, paddingLeft: () => 0, paddingTop: () => 2, paddingBottom: () => 2 }
  }
}

function money(rows, opts = {}) {
  return {
    table: { widths: ['*', 'auto'], body: rows.map(([k, v]) => [{ text: k, ...opts }, { text: v, alignment: 'right', ...opts }]) },
    layout: { hLineWidth: () => 0, vLineWidth: () => 0, paddingLeft: () => 0, paddingRight: () => 0, paddingTop: () => 2, paddingBottom: () => 2 }
  }
}

export async function makePdf(m, { code, t }) {
  const statusColor = m.status === 'approved' ? '#2f7a46' : m.status === 'pending' ? GOLD : '#a85f4b'
  const content = [
    {
      columns: [
        [{ text: 'Loft Club', fontSize: 26 }, { text: t('title').toUpperCase(), fontSize: 8, characterSpacing: 2, color: GOLD, margin: [0, 4, 0, 0] }],
        { width: 'auto', stack: [{ text: t('code').toUpperCase(), fontSize: 8, color: MUTED, alignment: 'right', characterSpacing: 1.5 }, { text: code, fontSize: 18, alignment: 'right', characterSpacing: 1 }] }
      ]
    },
    { canvas: [{ type: 'line', x1: 0, y1: 0, x2: 515, y2: 0, lineWidth: 1, lineColor: '#c4a77d' }], margin: [0, 12, 0, 12] },
    { text: m.statusText, bold: true, color: statusColor },

    label(t('event')), pairs(m.event), rule(),
    label(t('client')), ...m.client.map((r) => ({ text: r[1] })), rule(),

    label(t('payment')),
    money(m.price),
    { canvas: [{ type: 'line', x1: 0, y1: 0, x2: 515, y2: 0, lineWidth: 0.6, lineColor: LINE }], margin: [0, 4, 0, 4] },
    money([[t('total'), m.total]], { bold: true, fontSize: 13 }),
    money([m.advance, [t('rest'), m.rest]]),
    m.catering ? { text: t('catering'), color: MUTED, fontSize: 9, margin: [0, 6, 0, 0] } : null
  ].filter(Boolean)

  if (m.pay.length || m.note) {
    content.push(rule(), label(t('payTo')))
    if (m.pay.length) content.push(pairs(m.pay))
    if (m.note) content.push({ text: m.note, color: MUTED, fontSize: 9, margin: [0, 6, 0, 0] })
  }

  const doc = {
    pageSize: 'A4',
    pageMargins: [40, 40, 40, 60],
    info: { title: `Loft Club ${code}`, author: 'Loft Club' },
    defaultStyle: { font: 'Roboto', fontSize: 10.5, color: '#171717', lineHeight: 1.25 },
    content,
    footer: () => ({
      text: [...m.contact, `${t('issued')}: ${m.issued}`].join('   ·   '),
      fontSize: 8, color: MUTED, alignment: 'center', margin: [40, 20, 40, 0]
    })
  }
  await pdfMake.createPdf(doc).download(`LoftClub-${code}.pdf`)
}
