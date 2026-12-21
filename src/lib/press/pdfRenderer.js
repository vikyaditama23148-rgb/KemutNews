// H. Pure-JS Binary PDF 1.4 Compiler for KEMUT PRESS
// Compiles rendered high-DPI JPEG page images into a standards-compliant multi-page
// PDF document with exact A4/A3 MediaBox dimensions (in points) and document metadata.
// Zero native binaries, zero serverless bundle bloat, 100% browser + Node compatible.

const MM_TO_PT = 72 / 25.4;

function escapePdfString(str) {
  return String(str || "")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)")
    .replace(/[^\x20-\x7E]/g, " ");
}

function concatUint8Arrays(arrays) {
  const totalLen = arrays.reduce((sum, a) => sum + a.length, 0);
  const out = new Uint8Array(totalLen);
  let offset = 0;
  for (const a of arrays) {
    out.set(a, offset);
    offset += a.length;
  }
  return out;
}

function encodeAscii(str) {
  const out = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) {
    out[i] = str.charCodeAt(i) & 0xff;
  }
  return out;
}

/**
 * Compile an array of JPEG page payloads into a downloadable PDF Uint8Array.
 * Each page item: { jpegBytes: Uint8Array, widthPx: number, heightPx: number, ptWidth: number, ptHeight: number }
 */
export function compileJpegPagesToPdf(pages, metadata = {}) {
  if (!Array.isArray(pages) || pages.length === 0) {
    throw new Error("Tidak ada halaman yang dapat dikompilasi ke PDF.");
  }

  const objects = []; // 1-indexed via array index + 1
  const addObject = (chunks) => {
    const num = objects.length + 1;
    objects.push({ num, chunks });
    return num;
  };

  // Reserve Catalog (1), Pages tree (2), Info dictionary (3)
  const catalogNum = addObject([]);
  const pagesTreeNum = addObject([]);
  const infoNum = addObject([
    encodeAscii(
      `<< /Title (${escapePdfString(metadata.title || "KEMUT PRESS")}) ` +
        `/Author (${escapePdfString(metadata.author || "Redaksi KEMUTNEWS")}) ` +
        `/Subject (${escapePdfString(metadata.subject || "Digital Newspaper Publication")}) ` +
        `/Creator (KEMUT PRESS Studio) ` +
        `/Producer (KEMUT PRESS PDF Engine 1.4) >>`
    ),
  ]);

  const pageObjectNums = [];

  for (let i = 0; i < pages.length; i++) {
    const p = pages[i];
    const jpegBytes = p.jpegBytes instanceof Uint8Array ? p.jpegBytes : new Uint8Array(p.jpegBytes);
    const bleedPt = p.bleedMm ? Number(p.bleedMm) * 2 * MM_TO_PT : 0;
    const wPt = Number((Number(p.ptWidth || 595.28) + bleedPt).toFixed(2));
    const hPt = Number((Number(p.ptHeight || 841.89) + bleedPt).toFixed(2));

    const imgName = `/Im${i + 1}`;
    const imageObjNum = addObject([
      encodeAscii(
        `<< /Type /XObject /Subtype /Image /Width ${Math.round(p.widthPx)} /Height ${Math.round(p.heightPx)} ` +
          `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
      ),
      jpegBytes,
      encodeAscii("\nendstream"),
    ]);

    const contentStream = `q\n${wPt} 0 0 ${hPt} 0 0 cm\n${imgName} Do\nQ\n`;
    const contentBytes = encodeAscii(contentStream);
    const contentObjNum = addObject([
      encodeAscii(`<< /Length ${contentBytes.length} >>\nstream\n`),
      contentBytes,
      encodeAscii("\nendstream"),
    ]);

    const pageObjNum = addObject([
      encodeAscii(
        `<< /Type /Page /Parent ${pagesTreeNum} 0 R ` +
          `/MediaBox [0 0 ${wPt} ${hPt}] ` +
          `/Resources << /XObject << ${imgName} ${imageObjNum} 0 R >> >> ` +
          `/Contents ${contentObjNum} 0 R >>`
      ),
    ]);
    pageObjectNums.push(pageObjNum);
  }

  // Fill Catalog & Pages Tree
  objects[catalogNum - 1].chunks = [
    encodeAscii(`<< /Type /Catalog /Pages ${pagesTreeNum} 0 R >>`),
  ];
  objects[pagesTreeNum - 1].chunks = [
    encodeAscii(
      `<< /Type /Pages /Kids [${pageObjectNums.map((n) => `${n} 0 R`).join(" ")}] /Count ${pageObjectNums.length} >>`
    ),
  ];

  // Serialize binary PDF body + xref
  const bodyChunks = [encodeAscii("%PDF-1.4\n%\xFF\xFF\xFF\xFF\n")];
  let byteOffset = bodyChunks[0].length;
  const offsets = [0]; // index 0 = free object 0000000000

  for (const obj of objects) {
    offsets.push(byteOffset);
    const header = encodeAscii(`${obj.num} 0 obj\n`);
    const footer = encodeAscii("\nendobj\n");
    const piece = concatUint8Arrays([header, ...obj.chunks, footer]);
    bodyChunks.push(piece);
    byteOffset += piece.length;
  }

  const xrefOffset = byteOffset;
  const xrefLines = [`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`];
  for (let i = 1; i <= objects.length; i++) {
    xrefLines.push(`${String(offsets[i]).padStart(10, "0")} 00000 n \n`);
  }

  const trailer =
    `trailer\n<< /Size ${objects.length + 1} /Root ${catalogNum} 0 R /Info ${infoNum} 0 R >>\n` +
    `startxref\n${xrefOffset}\n%%EOF\n`;

  bodyChunks.push(encodeAscii(xrefLines.join("") + trailer));
  return concatUint8Arrays(bodyChunks);
}

export function pdfBytesToBlob(pdfBytes) {
  return new Blob([pdfBytes], { type: "application/pdf" });
}
