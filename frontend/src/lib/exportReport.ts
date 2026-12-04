import { csv, date, number } from './metrics';
import type { ReportData, Value } from './reportData';
const money = (value: number) =>
  new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(value);
const display = (v: Value, type?: string) =>
  v instanceof Date
    ? date(v.toISOString().slice(0, 10))
    : typeof v === 'number'
      ? type === 'money'
        ? money(v)
        : type === 'percent'
          ? number(v * 100, 1) + ' %'
          : number(v, 2)
      : v;
function download(data: BlobPart, type: string, name: string) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
async function logoPng() {
  const svg = await fetch('/symbol.svg').then((r) => r.text());
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = 160;
    canvas.height = 160;
    canvas.getContext('2d')!.drawImage(img, 0, 0, 160, 160);
    return canvas.toDataURL('image/png');
  } finally {
    URL.revokeObjectURL(url);
  }
}
export async function exportReport(data: ReportData, format: 'csv' | 'pdf' | 'xlsx') {
  const filename =
    'projectops-' +
    data.title
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
  if (format === 'csv') {
    const s = data.sections[0];
    csv(filename, [
      s.columns.map((c) => c.name),
      ...s.rows.map((r) =>
        r.map((v, i) =>
          v instanceof Date
            ? v.toISOString().slice(0, 10)
            : s.columns[i].type === 'percent'
              ? Number(v) * 100
              : v,
        ),
      ),
    ]);
    return;
  }
  if (format === 'pdf') {
    const [{ jsPDF }, { autoTable }] = await Promise.all([
      import('jspdf'),
      import('jspdf-autotable'),
    ]);
    const wide = data.sections.some((s) => s.columns.length > 6),
      doc = new jsPDF({ orientation: wide ? 'landscape' : 'portrait', format: 'a4' }),
      logo = await logoPng();
    const width = doc.internal.pageSize.getWidth(),
      height = doc.internal.pageSize.getHeight();
    doc.setProperties({
      title: 'ProjectOps · ' + data.title,
      subject: 'Informe de gestión de proyectos',
      creator: 'ProjectOps',
    });
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.setTextColor('#18181b');
    doc.text(data.title, 18, 44);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor('#62626d');
    const scope = doc.splitTextToSize(data.scope, width - 36);
    doc.text(scope, 18, 53);
    let y = 60 + scope.length * 4;
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor('#18181b');
    doc.text('Resumen ejecutivo', 18, y);
    y += 8;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    const summary = `${data.projects} ${data.projects === 1 ? 'proyecto' : 'proyectos'} en el ámbito seleccionado. Presupuesto aprobado: ${money(data.budget)}. Ejecutado: ${money(data.spent)}. Saldo disponible: ${money(data.budget - data.spent)}.`;
    const lines = doc.splitTextToSize(summary, width - 36);
    doc.text(lines, 18, y);
    y += lines.length * 5 + 10;
    for (const [sectionIndex, section] of data.sections.entries()) {
      if (sectionIndex > 0) {
        doc.addPage();
        y = 36;
      }
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.text(section.name, 18, y);
      y += 6;
      autoTable(doc, {
        startY: y,
        margin: { left: 18, right: 18, top: 32, bottom: 22 },
        head: [section.columns.map((c) => c.name)],
        body: section.rows.map((r) => r.map((v, i) => display(v, section.columns[i].type))),
        styles: {
          font: 'helvetica',
          fontSize: 8.5,
          cellPadding: 3,
          overflow: 'linebreak',
          textColor: '#28282f',
          lineColor: '#e5e5ea',
          lineWidth: 0.1,
        },
        headStyles: { fillColor: '#29282f', textColor: '#ffffff', fontStyle: 'bold' },
        alternateRowStyles: { fillColor: '#f5f5f7' },
        columnStyles: Object.fromEntries(
          section.columns.map((c, i) => [
            i,
            { halign: ['money', 'percent', 'number'].includes(c.type || '') ? 'right' : 'left' },
          ]),
        ),
        rowPageBreak: 'avoid',
        showHead: 'everyPage',
      });
      if (!section.rows.length) {
        doc.setFontSize(10);
        doc.text('No hay registros para los filtros seleccionados.', 18, y + 20);
      }
    }
    const count = doc.getNumberOfPages();
    for (let i = 1; i <= count; i++) {
      doc.setPage(i);
      doc.addImage(logo, 'PNG', 18, 10, 12, 12);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor('#18181b');
      doc.text('ProjectOps', 33, 18);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor('#62626d');
      doc.text('Gestión de proyectos y portafolios', 33, 23);
      doc.setDrawColor('#e5e5ea');
      doc.line(18, height - 17, width - 18, height - 17);
      doc.text('Emisión: ' + data.issued + ' · Europe/Madrid', 18, height - 11);
      doc.text(`${i} / ${count}`, width - 18, height - 11, { align: 'right' });
    }
    doc.save(filename + '.pdf');
    return;
  }
  const { default: ExcelJS } = await import('exceljs');
  const book = new ExcelJS.Workbook();
  book.creator = 'ProjectOps';
  book.created = new Date();
  book.calcProperties.fullCalcOnLoad = true;
  const summary = book.addWorksheet('Resumen ejecutivo');
  summary.columns = [{ width: 3 }, { width: 34 }, { width: 58 }];
  summary.getCell('B2').value = data.title;
  summary.mergeCells('B2:C2');
  summary.getCell('B3').value = 'ProjectOps · Resumen ejecutivo';
  summary.getRow(2).height = 26;
  summary.getCell('B2').border = { bottom: { style: 'thin', color: { argb: 'FFE5E5EA' } } };
  summary.getCell('B2').font = { name: 'Arial', size: 14, bold: true };
  const summaryRows = [
    ['Ámbito', data.scope],
    ['Emisión', data.issued + ' · Europe/Madrid'],
    ['Proyectos', data.projects],
    ['Aprobado EUR', data.budget],
    ['Ejecutado EUR', data.spent],
    ['Saldo EUR', data.budget - data.spent],
  ];
  summaryRows.forEach((row, i) => {
    summary.getCell(i + 4, 2).value = row[0];
    summary.getCell(i + 4, 3).value = row[1];
    summary.getRow(i + 4).height = i === 0 ? 44 : 22;
    summary.getCell(i + 4, 3).alignment = { wrapText: true, vertical: 'middle' };
    if (i >= 3) summary.getCell(i + 4, 3).numFmt = '#,##0.00 "€"';
  });
  for (const [index, s] of data.sections.entries()) {
    const sheet = book.addWorksheet(s.name);
    sheet.columns = [{ width: 3 }, ...s.columns.map((c) => ({ width: c.width || 18 }))];
    sheet.views = [{ state: 'frozen', ySplit: 6, xSplit: 1 }];
    sheet.getCell('B2').value = s.name;
    sheet.getCell('B2').font = { name: 'Arial', size: 14, bold: true };
    sheet.mergeCells(3, 2, 3, s.columns.length + 1);
    sheet.getCell('B3').value = 'ProjectOps · ' + data.issued;
    sheet.getRow(3).height = 22;
    for (let i = 2; i <= s.columns.length + 1; i++)
      sheet.getCell(2, i).border = { bottom: { style: 'thin', color: { argb: 'FFE5E5EA' } } };
    sheet.getRow(2).height = 24;
    if (s.rows.length) {
      sheet.addTable({
        name: 'ProjectOps' + index,
        ref: 'B6',
        headerRow: true,
        totalsRow: false,
        style: { theme: 'TableStyleMedium2', showRowStripes: true },
        columns: s.columns.map((c) => ({ name: c.name, filterButton: true })),
        rows: s.rows,
      });
    } else s.columns.forEach((c, i) => (sheet.getCell(6, i + 2).value = c.name));
    s.columns.forEach((c, i) => {
      const column = sheet.getColumn(i + 2);
      column.numFmt =
        c.type === 'money'
          ? '#,##0.00 "€"'
          : c.type === 'percent'
            ? '0.0%'
            : c.type === 'date'
              ? 'dd/mm/yyyy'
              : c.type === 'number'
                ? '0.00'
                : 'General';
      column.alignment = {
        vertical: 'middle',
        horizontal: ['money', 'number', 'percent'].includes(c.type || '') ? 'right' : 'left',
        wrapText: !c.type,
      };
      if (c.type === 'money' && s.rows.length) {
        const cell = sheet.getCell(s.rows.length + 8, i + 2);
        cell.value = {
          formula: `SUM(${column.letter}7:${column.letter}${s.rows.length + 6})`,
          result: s.rows.reduce((sum, r) => sum + Number(r[i]), 0),
        };
        cell.font = { name: 'Arial', size: 10, bold: true };
      }
      if (c.type === 'percent' && s.rows.length)
        sheet.addConditionalFormatting({
          ref: `${column.letter}7:${column.letter}${s.rows.length + 6}`,
          rules: [
            {
              type: 'colorScale',
              cfvo: [
                { type: 'num', value: 0 },
                { type: 'num', value: 1 },
              ],
              color: [{ argb: 'FFFFFFFF' }, { argb: 'FFC5D8F5' }],
              priority: 1,
            },
          ],
        });
      if (c.name === 'Estado' && s.rows.length)
        sheet.addConditionalFormatting({
          ref: `${column.letter}7:${column.letter}${s.rows.length + 6}`,
          rules: [
            {
              type: 'containsText',
              operator: 'containsText',
              text: 'riesgo',
              priority: 2,
              style: { fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3C8C5' } } },
            },
          ],
        });
    });
    sheet.eachRow((row, n) => {
      if (n >= 7) row.height = 34;
      row.eachCell((cell) => {
        if (n !== 2) cell.font = { name: 'Arial', size: 10 };
      });
    });
    if (s.rows.length && s.columns.some((c) => c.type === 'money')) {
      sheet.getCell(s.rows.length + 8, 2).value = 'Total';
      sheet.getRow(s.rows.length + 8).eachCell((c) => {
        c.font = { name: 'Arial', size: 10, bold: true };
        c.border = { top: { style: 'thin', color: { argb: 'FFE5E5EA' } } };
      });
    }
    const header = sheet.getRow(6);
    header.height = 30;
    header.eachCell((cell) => {
      cell.font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF29282F' } };
    });
    sheet.pageSetup = {
      paperSize: 9,
      orientation: 'landscape',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      printTitlesRow: '6:6',
    };
  }
  const portfolio = data.sections.find((s) => s.name === 'Portafolio' || s.name === 'Presupuestos');
  if (portfolio && portfolio.rows.length) {
    const source = book.getWorksheet(portfolio.name)!;
    for (const [cell, label, result] of [
      ['C7', 'Aprobado', data.budget],
      ['C8', 'Ejecutado', data.spent],
      ['C9', 'Saldo', data.budget - data.spent],
    ] as const) {
      const index = portfolio.columns.findIndex((c) => c.name === label);
      if (index >= 0)
        summary.getCell(cell).value = {
          formula: `'${portfolio.name}'!${source.getColumn(index + 2).letter}${portfolio.rows.length + 8}`,
          result,
        };
    }
  }
  summary.eachRow((row, n) =>
    row.eachCell((cell) => {
      if (n !== 2) cell.font = { name: 'Arial', size: 10 };
    }),
  );
  summary.pageSetup = {
    paperSize: 9,
    orientation: 'portrait',
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 1,
  };
  const buffer = await book.xlsx.writeBuffer();
  download(
    new Uint8Array(buffer),
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    filename + '.xlsx',
  );
}
