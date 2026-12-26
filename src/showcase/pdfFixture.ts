// Small, original local PDFs. ASCII offsets equal string lengths; no external
// document, fonts or download is required for the showcase.
export function makeDemoPdf(count = 1): string {
  const pageIds = Array.from({ length: count }, (_, i) => 4 + i * 2)
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Kids [${pageIds.map(id => id + ' 0 R').join(' ')}] /Count ${count} >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ]
  for (const [i, id] of pageIds.entries()) {
    const stream = `0.95 0.95 0.95 rg 0 0 300 420 re f\n0.1 0.${i % 5 + 2} 0.7 rg 24 328 252 54 re f\n1 1 1 rg BT /F1 23 Tf 38 346 Td (MEGABYTE) Tj ET\n0.12 0.12 0.12 rg BT /F1 14 Tf 24 299 Td (DESIGN SYSTEM / PDF) Tj ET\n0.75 0.75 0.75 rg 24 276 252 4 re f 24 260 200 4 re f 24 244 230 4 re f\n0.12 0.12 0.12 rg BT /F1 14 Tf 24 32 Td (PAGE ${i + 1} / ${count}) Tj ET\n`
    objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 420] /Resources << /Font << /F1 3 0 R >> >> /Contents ${id + 1} 0 R >>`,
      `<< /Length ${stream.length} >>\nstream\n${stream}endstream`)
  }
  let pdf = '%PDF-1.4\n'
  const offsets = [0]
  for (const [index, object] of objects.entries()) {
    offsets.push(pdf.length)
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`
  }
  const xref = pdf.length
  pdf += `xref\n0 ${offsets.length}\n0000000000 65535 f \n`
  for (const offset of offsets.slice(1)) pdf += `${String(offset).padStart(10,'0')} 00000 n \n`
  pdf += `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`
  return URL.createObjectURL(new Blob([pdf], { type: 'application/pdf' }))
}
