import { jsPDF } from 'jspdf';
import { autoTable } from 'jspdf-autotable';
import { calculate, description, formatMoney, labels, tr } from './calculator.js';

const navy = '#0B3064', blue = '#115AC4', pale = '#EAF3FF';
const ink = '#132E50', muted = '#486383', white = '#FFFFFF';
const plain = value => String(value ?? '-').replace(/[\u00a0\u202f]/g, ' ')
  .replace(/→/g, ' > ').replace(/[—–]/g, '-');
const margin = { top: 39, bottom: 22, left: 14, right: 14 };

export function renderPDF(draft, lang, pricing) {
  const doc = new jsPDF();
  const result = calculate(draft);
  const t = (id, en) => tr(lang, id, en);
  const date = new Intl.DateTimeFormat(t('id-ID', 'en-GB'), { dateStyle: 'medium' });
  const issued = date.format(new Date());
  const arrival = draft.arrival ? date.format(new Date(draft.arrival + 'T00:00:00')) : '-';
  const idr = value => plain(formatMoney(value, 'IDR', lang));
  const sell = value => result.pricingInvalid ? '-' : plain(formatMoney(value, draft.currency, lang));
  let y = margin.top;

  function text(value, x, baseline, size, color, bold = false, align = 'left') {
    doc.setFont('helvetica', bold ? 'bold' : 'normal').setFontSize(size).setTextColor(color);
    doc.text(plain(value), x, baseline, { align });
  }

  function nextPage() {
    doc.addPage();
    y = margin.top;
  }

  function reserve(height) {
    if (y + height > 297 - margin.bottom) nextPage();
  }

  function table(options) {
    autoTable(doc, {
      margin, startY: y, rowPageBreak: 'avoid',
      styles: { fontSize: 9, cellPadding: 3, textColor: ink, valign: 'middle' },
      headStyles: { fillColor: blue, textColor: white },
      alternateRowStyles: { fillColor: '#F3F8FF' },
      ...options,
    });
    y = doc.lastAutoTable.finalY;
  }

  function details() {
    const field = (label, value) => plain(label + '\n' + (value || '-'));
    table({
      theme: 'plain',
      body: [
        [{ content: plain(draft.title || t('Paket perjalanan', 'Travel package')),
          colSpan: 3, styles: { fillColor: white, fontSize: 16, fontStyle: 'bold', textColor: navy, cellPadding: { bottom: 4 } } }],
        [field(t('Klien', 'Client'), draft.client), field(t('Asal klien', 'Client origin'), draft.origin),
          field(t('Disusun oleh', 'Prepared by'), draft.preparedBy)],
        [field(t('Kedatangan', 'Arrival'), arrival), field(t('Durasi', 'Duration'), draft.days ? draft.days + t(' hari', ' days') : '-'),
          field(t('Peserta', 'Travellers'), draft.pax ? draft.pax + ' pax' : '-')],
      ],
      bodyStyles: { fillColor: pale },
      alternateRowStyles: { fillColor: '#F4F8FF' },
      columnStyles: { 0: { cellWidth: 68 }, 1: { cellWidth: 57 }, 2: { cellWidth: 57 } },
    });
    y += 6;
    if (result.incomplete) {
      reserve(12);
      text(t('DRAF  /  Data belum lengkap. Harga masih sementara.', 'DRAFT  /  Incomplete information. Prices are provisional.'), 14, y + 3, 10, blue, true);
      y += 9;
    }
  }

  function items(internal) {
    const columns = [
      [t('Layanan', 'Service'), internal ? 61 : 78, 'left'],
      [internal ? 'HPP / unit' : t('Harga satuan', 'Unit price'), internal ? 32 : 40, 'right'],
      [t('Jumlah', 'Qty'), 21, 'center'],
      ...(internal ? [['Total HPP', 33, 'right']] : []),
      [internal ? t('Harga jual', 'Selling price') : 'Subtotal', internal ? 35 : 43, 'right'],
    ];
    reserve(30);
    table({
      head: [columns.map(([content, , halign]) => ({ content, styles: { halign } }))],
      columnStyles: columns.map(([, cellWidth, halign]) => ({ cellWidth, halign })),
      body: result.rows.map((row, i) => {
        const lines = [`${i + 1}. ${labels[lang][row.type]}`, description(row, lang)];
        if (internal && !result.pricingInvalid) {
          const method = draft.pricingMethod === 'grossUp' ? 'Gross up' : 'Markup';
          lines.push(`${method} ${row.appliedPercent}% · ${t('Laba', 'Profit')} ${idr(row.profit)}`);
        }
        if (row.priceMissing) lines.push(t('Harga belum lengkap', 'Price incomplete'));
        if (row.quantityMissing) lines.push(t('Jumlah belum lengkap', 'Quantity incomplete'));
        return [
          plain(lines.join('\n')),
          internal ? idr(row.unit) : sell(row.quantity ? row.selling / row.quantity : null),
          row.factors.join(' x '),
          ...(internal ? [idr(row.cost)] : []),
          sell(row.selling),
        ];
      }),
    });
    y += 5;
  }

  function totals(internal) {
    reserve(internal ? 53 : 34);
    if (internal) {
      const rate = draft.currency === 'IDR' || result.pricingInvalid ? '' : '   /   1 ' + draft.currency + ' = ' + idr(result.rate);
      text(pricing + rate, 14, y + 4, 9, muted);
      if (result.actualMargin != null) {
        text(t('Margin aktual', 'Actual margin') + ' ' + result.actualMargin.toFixed(2) + '%', 196, y + 4, 9, muted, true, 'right');
      }
      text('Total HPP', 14, y + 12, 10, ink);
      text(idr(result.cost), 102, y + 12, 10, navy, true, 'right');
      text(t('Laba', 'Profit'), 111, y + 12, 10, ink);
      text(idr(result.profit), 196, y + 12, 10, navy, true, 'right');
      y += 17;
    }
    const total = result.incomplete ? t('ESTIMASI TOTAL', 'ESTIMATED TOTAL') : t('TOTAL PAKET', 'PACKAGE TOTAL');
    for (const [x, color, label, amount] of [
      [14, navy, total, result.total],
      [105, blue, t('HARGA PER ORANG', 'PRICE PER PERSON'), result.perPax],
    ]) {
      doc.setFillColor(color).rect(x, y, 91, 23, 'F');
      text(label + '  /  ' + draft.currency, x + 5, y + 7, 8, white, true);
      const value = sell(amount);
      doc.setFontSize(15);
      text(value, x + 5, y + 17, Math.min(15, 15 * 81 / doc.getTextWidth(value)), white, true);
    }
    y += 23;
    if (!internal) text(t('Harga satuan dibulatkan. Subtotal tiap layanan menjadi acuan.', 'Unit prices are rounded. Service subtotals take precedence.'), 14, y + 6, 8, muted);
    y += 12;
  }

  function paragraph(title, value) {
    if (!value?.trim()) return;
    doc.setFont('helvetica', 'normal').setFontSize(10);
    const lines = doc.splitTextToSize(plain(value), 181);
    for (let i = 0; i < lines.length;) {
      reserve(19);
      text(title, 14, y + 4, 11, blue, true);
      y += 11;
      while (i < lines.length && y <= 275) {
        text(lines[i++], 14, y, 10, ink);
        y += 5;
      }
      y += 3;
    }
  }

  details();
  items(true);
  totals(true);
  nextPage();
  const quoteStart = doc.getNumberOfPages();
  details();
  items(false);
  totals(false);
  paragraph(t('Rencana perjalanan', 'Itinerary'), draft.itinerary);
  paragraph(t('Catatan', 'Notes'), draft.notes);

  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page++) {
    doc.setPage(page);
    const internal = page < quoteStart;
    doc.setFillColor(navy).rect(0, 0, 210, 30, 'F');
    doc.setFillColor(blue).rect(0, 30, 210, 2, 'F');
    text('TRAVEL DEV', 14, 12, 10, '#99CEFF', true);
    text(internal ? t('Rincian biaya', 'Cost breakdown') : t('Penawaran perjalanan', 'Travel quotation'), 14, 23, 21, white, true);
    text(internal ? 'INTERNAL  /  HPP' : t('PENAWARAN', 'QUOTATION'), 196, 12, 9, white, true, 'right');
    text(issued, 196, 22, 10, white, false, 'right');
    doc.setDrawColor('#B6D4F8').line(14, 281, 196, 281);
    text(internal ? t('Khusus internal · Jangan dibagikan kepada klien', 'Internal only · Do not share with clients') : 'Travel Dev', 14, 288, 8, muted);
    text(t('Halaman ', 'Page ') + page + ' / ' + pages, 196, 288, 8, blue, true, 'right');
  }
  return doc;
}
