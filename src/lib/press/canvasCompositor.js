"use client";

// H & I. Canvas Page Compositor & Social Media Graphic Renderer for KEMUT PRESS
// Uses loaded document webfonts (Merriweather & Public Sans) with zero external dependencies
// to render Print PDF (high DPI + optional bleed & crop marks), Digital PDF (compact),
// Individual Page PNGs, and purpose-built Social Media editorial graphics.

import { EDITORIAL_PALETTE, SOCIAL_EXPORT_PRESETS } from "./templateRegistry.js";
import { wrapTextToLines } from "./paginationEngine.js";
import { compileJpegPagesToPdf, pdfBytesToBlob } from "./pdfRenderer.js";
import { resolveFramedBoxMetrics } from "./photoFraming.js";

function resolveFontFamilies() {
  if (typeof window === "undefined") {
    return {
      serif: "Merriweather, Georgia, serif",
      sans: "'Public Sans', system-ui, sans-serif",
    };
  }
  try {
    const bodyStyle = getComputedStyle(document.body);
    const serifVar = bodyStyle.getPropertyValue("--font-merriweather").trim();
    const sansVar = bodyStyle.getPropertyValue("--font-public-sans").trim();
    return {
      serif: serifVar ? `${serifVar}, Georgia, serif` : "Merriweather, Georgia, serif",
      sans: sansVar ? `${sansVar}, system-ui, sans-serif` : "'Public Sans', system-ui, sans-serif",
    };
  } catch {
    return {
      serif: "Merriweather, Georgia, serif",
      sans: "'Public Sans', system-ui, sans-serif",
    };
  }
}

async function ensureFontsReady(fonts) {
  if (typeof document === "undefined" || !document.fonts) return;
  try {
    await Promise.allSettled([
      document.fonts.load(`400 14px ${fonts.serif}`),
      document.fonts.load(`700 24px ${fonts.serif}`),
      document.fonts.load(`900 36px ${fonts.serif}`),
      document.fonts.load(`400 12px ${fonts.sans}`),
      document.fonts.load(`700 12px ${fonts.sans}`),
    ]);
    await document.fonts.ready;
  } catch {
    // fallback gracefully
  }
}

function loadSingleImage(src, useProxy = false) {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    const timer = window.setTimeout(() => resolve(null), 9000);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = useProxy
      ? `/api/admin/press/image-proxy?url=${encodeURIComponent(src)}`
      : src;
  });
}

async function loadImageSafely(url, cache) {
  if (!url) return null;
  if (cache.has(url)) return cache.get(url);

  let loaded = await loadSingleImage(url, false);
  if (!loaded && /^https?:\/\//i.test(url)) {
    loaded = await loadSingleImage(url, true);
  }
  cache.set(url, loaded);
  return loaded;
}

function formatEditorialDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function drawCoverImage(ctx, img, x, y, w, h, frame = {}) {
  if (!img) {
    ctx.save();
    ctx.fillStyle = "#e8e3d9";
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = "#cbc3b4";
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = "#64748b";
    ctx.font = "600 10px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Dokumentasi Visual", x + w / 2, y + h / 2 + 3);
    ctx.restore();
    return;
  }

  const iw = img.naturalWidth || img.width || 16;
  const ih = img.naturalHeight || img.height || 10;
  const fitMode = frame.fitMode || "cover";
  const focalX = Math.max(0, Math.min(100, Number(frame.focalX ?? 50))) / 100;
  const focalY = Math.max(0, Math.min(100, Number(frame.focalY ?? 50))) / 100;
  const zoom = Math.max(1, Math.min(2.5, Number(frame.zoom ?? 1)));
  const isContain = fitMode === "contain-paper" || fitMode === "contain-blur";

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  if (fitMode === "contain-blur") {
    ctx.save();
    const bgScale = Math.max(w / iw, h / ih) * 1.12;
    const bgW = iw * bgScale;
    const bgH = ih * bgScale;
    if ("filter" in ctx) {
      ctx.filter = "blur(18px) brightness(0.76)";
    }
    ctx.drawImage(img, x + (w - bgW) / 2, y + (h - bgH) / 2, bgW, bgH);
    ctx.restore();
  } else if (fitMode === "contain-paper") {
    ctx.fillStyle = EDITORIAL_PALETTE.paperTint;
    ctx.fillRect(x, y, w, h);
  }

  const baseScale = isContain ? Math.min(w / iw, h / ih) : Math.max(w / iw, h / ih);
  const scale = baseScale * zoom;
  const drawnW = iw * scale;
  const drawnH = ih * scale;

  const dx = x + (w - drawnW) * focalX;
  const dy = y + (h - drawnH) * focalY;

  ctx.drawImage(img, dx, dy, drawnW, drawnH);

  if (fitMode === "contain-paper") {
    ctx.strokeStyle = EDITORIAL_PALETTE.ruleLight;
    ctx.lineWidth = 0.8;
    ctx.strokeRect(x + 0.4, y + 0.4, w - 0.8, h - 0.8);
  }

  ctx.restore();
}

function drawWrappedText(ctx, text, x, y, maxW, lineHeight, fontSpec, color, options = {}) {
  const lines = wrapTextToLines(text, maxW, options.sizePx || 12, {
    bold: Boolean(options.bold),
    serif: options.serif !== false,
  });
  ctx.save();
  ctx.font = fontSpec;
  ctx.fillStyle = color;
  ctx.textBaseline = "top";
  if (options.align) ctx.textAlign = options.align;

  let curY = y;
  const maxLines = options.maxLines || lines.length;
  for (let i = 0; i < Math.min(lines.length, maxLines); i++) {
    let line = lines[i];
    if (i === maxLines - 1 && lines.length > maxLines) {
      line = `${line.slice(0, Math.max(0, line.length - 3))}...`;
    }
    ctx.fillText(line, x, curY, maxW);
    curY += lineHeight;
  }
  ctx.restore();
  return Math.min(lines.length, maxLines) * lineHeight;
}

function drawCropMarks(ctx, bleedPx, pageW, pageH) {
  const len = Math.max(10, Math.round(bleedPx * 0.72));
  ctx.save();
  ctx.strokeStyle = "#111111";
  ctx.lineWidth = 0.75;

  const corners = [
    [bleedPx, bleedPx, -1, -1],
    [bleedPx + pageW, bleedPx, 1, -1],
    [bleedPx, bleedPx + pageH, -1, 1],
    [bleedPx + pageW, bleedPx + pageH, 1, 1],
  ];

  for (const [cx, cy, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx + dx * 3, cy);
    ctx.lineTo(cx + dx * (3 + len), cy);
    ctx.moveTo(cx, cy + dy * 3);
    ctx.lineTo(cx, cy + dy * (3 + len));
    ctx.stroke();
  }
  ctx.restore();
}

export async function renderNewspaperPageToCanvas(
  page,
  { scale = 2.5, includeBleedMarks = false } = {},
  imageCache = new Map()
) {
  const fonts = resolveFontFamilies();
  await ensureFontsReady(fonts);

  const bleedMm = includeBleedMarks ? 3 : 0;
  const bleedPx = includeBleedMarks ? Math.round((3 * 96) / 25.4) : 0;

  const virtualW = page.paper.px.width;
  const virtualH = page.paper.px.height;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round((virtualW + bleedPx * 2) * scale);
  canvas.height = Math.round((virtualH + bleedPx * 2) * scale);

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context tidak tersedia di browser.");

  // Paper base fill (clean RGB so JPEG has zero alpha artifacts)
  ctx.fillStyle = EDITORIAL_PALETTE.paperBg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  ctx.scale(scale, scale);

  if (includeBleedMarks && bleedPx > 0) {
    drawCropMarks(ctx, bleedPx, virtualW, virtualH);
    ctx.translate(bleedPx, bleedPx);
  }

  const m = page.marginPx;
  const cw = page.contentWidth;
  const fScale = Number(page.fontScale) || 1;
  let cursorY = m;

  // 1. Masthead (Page 1) or Running Editorial Header (Page 2+)
  if (page.isFirstPage) {
    ctx.fillStyle = EDITORIAL_PALETTE.ink;
    ctx.fillRect(m, cursorY, cw, 3);
    cursorY += 10;

    ctx.fillStyle = EDITORIAL_PALETTE.accentCrimson;
    ctx.font = `900 32px ${fonts.serif}`;
    ctx.textBaseline = "top";
    ctx.fillText(page.masthead?.title || "KEMUT PRESS", m, cursorY);

    ctx.fillStyle = EDITORIAL_PALETTE.inkMuted;
    ctx.font = `700 9px ${fonts.sans}`;
    ctx.textAlign = "right";
    ctx.fillText(
      String(page.masthead?.editionNumber || "EDISI KHUSUS").toUpperCase(),
      m + cw,
      cursorY + 6
    );
    ctx.fillText(
      formatEditorialDate(page.masthead?.publicationDate).toUpperCase(),
      m + cw,
      cursorY + 20
    );
    ctx.textAlign = "left";

    cursorY += 40;
    ctx.fillStyle = EDITORIAL_PALETTE.inkMuted;
    ctx.font = `600 9px ${fonts.sans}`;
    ctx.fillText(
      `${page.masthead?.tagline || "Surat Kabar Digital & Cetak KEMUTNEWS"}  ·  ${page.masthead?.city || ""}`,
      m,
      cursorY
    );
    cursorY += 16;

    ctx.fillStyle = EDITORIAL_PALETTE.ink;
    ctx.fillRect(m, cursorY, cw, 1.5);
    ctx.fillRect(m, cursorY + 3, cw, 0.6);
    cursorY += 14;
  } else {
    ctx.fillStyle = EDITORIAL_PALETTE.ink;
    ctx.font = `800 10px ${fonts.serif}`;
    ctx.textBaseline = "top";
    ctx.fillText(
      `${page.masthead?.title || "KEMUT PRESS"} — ${page.masthead?.editionTitle || "SURAT KABAR"}`,
      m,
      cursorY
    );
    ctx.textAlign = "right";
    ctx.font = `700 9px ${fonts.sans}`;
    ctx.fillStyle = EDITORIAL_PALETTE.inkMuted;
    ctx.fillText(`HALAMAN ${page.pageNumber} / ${page.totalPages}`, m + cw, cursorY + 1);
    ctx.textAlign = "left";
    cursorY += 18;
    ctx.fillStyle = EDITORIAL_PALETTE.ruleDark;
    ctx.fillRect(m, cursorY, cw, 1);
    cursorY += 12;
  }

  // 2. Story Header
  if (page.storyHeader) {
    const sh = page.storyHeader;
    const isSideImage = sh.imagePosition === "side" && Boolean(sh.image?.url);
    ctx.fillStyle = EDITORIAL_PALETTE.accentCrimson;
    ctx.font = `800 9.5px ${fonts.sans}`;
    ctx.textBaseline = "top";
    ctx.fillText(String(sh.sectionLabel || sh.categoryName || "BERITA").toUpperCase(), m, cursorY);
    cursorY += 15;

    const sideTextW = isSideImage ? Math.round((cw - 16) * 0.56) : cw;
    const sideImgW = isSideImage ? cw - 16 - sideTextW : cw;
    const headerStartY = cursorY;

    const hlSize = sh.headlineFontSize || 28;
    const hlHeight = drawWrappedText(
      ctx,
      sh.headline,
      m,
      cursorY,
      sideTextW,
      Math.round(hlSize * 1.14),
      `900 ${hlSize}px ${fonts.serif}`,
      EDITORIAL_PALETTE.ink,
      { sizePx: hlSize, bold: true, serif: true }
    );
    cursorY += hlHeight + 6;

    if (sh.subheadline) {
      const subSz = Math.round(12 * fScale);
      const subH = drawWrappedText(
        ctx,
        sh.subheadline,
        m,
        cursorY,
        sideTextW,
        Math.round(subSz * 1.38),
        `600 ${subSz}px ${fonts.sans}`,
        EDITORIAL_PALETTE.inkMuted,
        { sizePx: subSz, bold: false, serif: false, maxLines: 3 }
      );
      cursorY += subH + 6;
    }

    // Byline
    const byline = `Oleh ${sh.author?.name || "Redaksi KEMUTNEWS"}${
      sh.author?.role ? ` (${sh.author.role})` : ""
    }${
      Array.isArray(sh.collaborators) && sh.collaborators.length > 0
        ? ` · Kolaborasi: ${sh.collaborators.map((c) => c.name).join(", ")}`
        : ""
    } · ${formatEditorialDate(sh.publishedAt)}`;

    ctx.fillStyle = EDITORIAL_PALETTE.inkSubtle;
    ctx.font = `700 9px ${fonts.sans}`;
    ctx.fillText(byline, m, cursorY, sideTextW);
    cursorY += 16;

    // Header Featured Image (Side or Top)
    if (sh.image?.url) {
      const imgObj = await loadImageSafely(sh.image.url, imageCache);
      const maxImgH = isSideImage ? 190 : Math.round(virtualH * 0.27);
      const { boxW, boxH, offsetX } = resolveFramedBoxMetrics(sideImgW, maxImgH, sh.image);
      const imgDrawX = (isSideImage ? m + sideTextW + 16 : m) + offsetX;
      const imgDrawY = isSideImage ? headerStartY : cursorY;
      drawCoverImage(ctx, imgObj, imgDrawX, imgDrawY, boxW, boxH, sh.image);

      let imgBottomY = imgDrawY + boxH + 5;
      const capText = [sh.image.caption, sh.image.credit ? `Foto: ${sh.image.credit}` : ""]
        .filter(Boolean)
        .join(" — ");
      if (capText) {
        const capX = isSideImage ? m + sideTextW + 16 : m;
        const capH = drawWrappedText(
          ctx,
          capText,
          capX,
          imgBottomY,
          sideImgW,
          12,
          `500 9px ${fonts.sans}`,
          EDITORIAL_PALETTE.inkSubtle,
          { sizePx: 9, serif: false, maxLines: 2 }
        );
        imgBottomY += capH + 4;
      }
      cursorY = isSideImage ? Math.max(cursorY, imgBottomY + 4) : imgBottomY + 4;
    }

    ctx.fillStyle = EDITORIAL_PALETTE.ruleLight;
    ctx.fillRect(m, cursorY, cw, 1);
    cursorY += 10;
  } else if (page.continuationLabel) {
    ctx.fillStyle = EDITORIAL_PALETTE.accentCrimson;
    ctx.font = `800 9px ${fonts.sans}`;
    ctx.textBaseline = "top";
    ctx.fillText(`SAMBUNGAN: ${page.continuationLabel.toUpperCase()}`, m, cursorY, cw);
    cursorY += 18;
  }

  // 3. Flowing Multi-Column Blocks
  const bottomLimit =
    virtualH -
    m -
    page.footerHeight -
    (page.supportingTeasers?.length > 0 ? 132 : 0);

  for (let c = 0; c < page.columns; c++) {
    const colX = m + c * (page.colWidth + page.colGap);
    let colY = cursorY;

    if (c > 0) {
      ctx.fillStyle = EDITORIAL_PALETTE.ruleLight;
      ctx.fillRect(colX - Math.round(page.colGap / 2), cursorY, 0.8, Math.max(40, bottomLimit - cursorY));
    }

    const blocks = page.columnSlots[c] || [];
    for (const block of blocks) {
      if (colY > bottomLimit - 18) break;

      if (block.type === "heading") {
        const fs = Math.round(14 * fScale);
        colY += 6;
        const h = drawWrappedText(
          ctx,
          block.text,
          colX,
          colY,
          page.colWidth,
          Math.round(fs * 1.28),
          `800 ${fs}px ${fonts.serif}`,
          EDITORIAL_PALETTE.ink,
          { sizePx: fs, bold: true, serif: true }
        );
        colY += h + 4;
      } else if (block.type === "subheading") {
        const fs = Math.round(12 * fScale);
        colY += 4;
        const h = drawWrappedText(
          ctx,
          block.text,
          colX,
          colY,
          page.colWidth,
          Math.round(fs * 1.3),
          `700 ${fs}px ${fonts.sans}`,
          EDITORIAL_PALETTE.accentCrimson,
          { sizePx: fs, bold: true, serif: false }
        );
        colY += h + 3;
      } else if (block.type === "paragraph" || block.type === "list_item") {
        const fs = Math.round(11.6 * fScale * 10) / 10;
        const text = block.type === "list_item" ? `${block.bullet} ${block.text}` : block.text;
        const h = drawWrappedText(
          ctx,
          text,
          colX,
          colY,
          page.colWidth,
          Math.round(fs * 1.54),
          `400 ${fs}px ${fonts.serif}`,
          EDITORIAL_PALETTE.ink,
          { sizePx: fs, serif: true }
        );
        colY += h + 8;
      } else if (block.type === "pull_quote") {
        const fs = Math.round(13 * fScale);
        ctx.fillStyle = EDITORIAL_PALETTE.accentCrimson;
        ctx.fillRect(colX, colY + 4, 2.5, 42);
        const h = drawWrappedText(
          ctx,
          `“${block.quote}”`,
          colX + 10,
          colY + 4,
          page.colWidth - 12,
          Math.round(fs * 1.4),
          `italic 700 ${fs}px ${fonts.serif}`,
          EDITORIAL_PALETTE.ink,
          { sizePx: fs, bold: true, serif: true }
        );
        colY += h + 8;
        if (block.attribution) {
          ctx.fillStyle = EDITORIAL_PALETTE.inkSubtle;
          ctx.font = `700 8.5px ${fonts.sans}`;
          ctx.fillText(`— ${block.attribution}`, colX + 10, colY, page.colWidth - 12);
          colY += 14;
        }
        colY += 6;
      } else if (block.type === "callout") {
        const fs = Math.round(10.5 * fScale);
        const lines = wrapTextToLines(block.text, page.colWidth - 16, fs, { serif: false });
        const boxH = 26 + lines.length * Math.round(fs * 1.38) + 8;
        ctx.fillStyle = EDITORIAL_PALETTE.paperTint;
        ctx.fillRect(colX, colY, page.colWidth, boxH);
        ctx.fillStyle = EDITORIAL_PALETTE.accentCrimson;
        ctx.fillRect(colX, colY, 3, boxH);
        ctx.font = `800 9.5px ${fonts.sans}`;
        ctx.fillText(String(block.title || "CATATAN").toUpperCase(), colX + 8, colY + 8, page.colWidth - 14);
        drawWrappedText(
          ctx,
          block.text,
          colX + 8,
          colY + 23,
          page.colWidth - 16,
          Math.round(fs * 1.38),
          `400 ${fs}px ${fonts.sans}`,
          EDITORIAL_PALETTE.ink,
          { sizePx: fs, serif: false }
        );
        colY += boxH + 10;
      } else if (block.type === "inline_image" && block.image?.url) {
        const imgObj = await loadImageSafely(block.image.url, imageCache);
        const { boxW, boxH, offsetX } = resolveFramedBoxMetrics(page.colWidth, 195, block.image);
        drawCoverImage(ctx, imgObj, colX + offsetX, colY, boxW, boxH, block.image);
        colY += boxH + 4;
        const cap = [block.image.caption, block.image.credit ? `Foto: ${block.image.credit}` : ""]
          .filter(Boolean)
          .join(" · ");
        if (cap) {
          const capH = drawWrappedText(
            ctx,
            cap,
            colX,
            colY,
            page.colWidth,
            11.5,
            `500 8.5px ${fonts.sans}`,
            EDITORIAL_PALETTE.inkSubtle,
            { sizePx: 8.5, serif: false, maxLines: 2 }
          );
          colY += capH + 4;
        }
        colY += 6;
      } else if (block.type === "photo_grid" && Array.isArray(block.images) && block.images.length > 0) {
        const gridGap = 8;
        const cellW = Math.max(50, Math.floor((page.colWidth - gridGap) / 2));
        const gridImgs = block.images.slice(0, 4);
        for (let i = 0; i < gridImgs.length; i += 2) {
          const rowImgs = gridImgs.slice(i, i + 2);
          let maxRowH = 0;
          for (let j = 0; j < rowImgs.length; j++) {
            const gImg = rowImgs[j];
            const imgObj = await loadImageSafely(gImg.url, imageCache);
            const cellX = colX + j * (cellW + gridGap);
            const gridFrame = {
              ...gImg,
              aspectRatio: gImg.aspectPreset && gImg.aspectPreset !== "auto" ? gImg.aspectRatio : 4 / 3,
            };
            const { boxW, boxH, offsetX } = resolveFramedBoxMetrics(
              cellW,
              Math.round(cellW * 1.1),
              gridFrame
            );
            drawCoverImage(ctx, imgObj, cellX + offsetX, colY, boxW, boxH, gridFrame);
            let itemH = boxH + 3;
            if (gImg.caption) {
              const capH = drawWrappedText(
                ctx,
                gImg.caption,
                cellX,
                colY + itemH,
                cellW,
                10.5,
                `500 8px ${fonts.sans}`,
                EDITORIAL_PALETTE.inkSubtle,
                { sizePx: 8, serif: false, maxLines: 2 }
              );
              itemH += capH;
            }
            if (itemH > maxRowH) maxRowH = itemH;
          }
          colY += maxRowH + 8;
        }
      }
    }
  }

  // 4. Edition Supporting Teasers Footer Box on Page 1
  if (page.isFirstPage && page.supportingTeasers?.length > 0) {
    const stripY = virtualH - m - page.footerHeight - 122;
    ctx.fillStyle = EDITORIAL_PALETTE.paperTint;
    ctx.fillRect(m, stripY, cw, 112);
    ctx.fillStyle = EDITORIAL_PALETTE.ink;
    ctx.fillRect(m, stripY, cw, 1.5);
    ctx.font = `800 8.5px ${fonts.sans}`;
    ctx.fillStyle = EDITORIAL_PALETTE.accentCrimson;
    ctx.fillText("DALAM EDISI INI", m + 10, stripY + 8);

    const cardCount = Math.min(3, page.supportingTeasers.length);
    const cardW = Math.floor((cw - 20 - (cardCount - 1) * 14) / cardCount);
    for (let i = 0; i < cardCount; i++) {
      const t = page.supportingTeasers[i];
      const cx = m + 10 + i * (cardW + 14);
      ctx.font = `800 8px ${fonts.sans}`;
      ctx.fillStyle = EDITORIAL_PALETTE.accentCrimson;
      ctx.fillText(String(t.sectionLabel || t.categoryName || "LIPUTAN").toUpperCase(), cx, stripY + 26, cardW);
      drawWrappedText(
        ctx,
        t.headline,
        cx,
        stripY + 39,
        cardW,
        14,
        `800 11px ${fonts.serif}`,
        EDITORIAL_PALETTE.ink,
        { sizePx: 11, bold: true, serif: true, maxLines: 3 }
      );
    }
  }

  // 5. Editorial Page Footer
  const footY = virtualH - m - 16;
  ctx.fillStyle = EDITORIAL_PALETTE.ruleDark;
  ctx.fillRect(m, footY - 6, cw, 0.8);
  ctx.fillStyle = EDITORIAL_PALETTE.inkMuted;
  ctx.font = `600 8.5px ${fonts.sans}`;
  ctx.textBaseline = "top";
  ctx.fillText(
    `${page.masthead?.title || "KEMUT PRESS"} · ${page.masthead?.websiteUrl || "kemut-news.vercel.app"}`,
    m,
    footY
  );
  ctx.textAlign = "right";
  ctx.font = `800 8.5px ${fonts.sans}`;
  ctx.fillStyle = EDITORIAL_PALETTE.ink;
  ctx.fillText(`Halaman ${page.pageNumber} dari ${page.totalPages}`, m + cw, footY);
  ctx.textAlign = "left";

  ctx.restore();
  return canvas;
}

function canvasToJpegBytes(canvas, quality = 0.9) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      async (blob) => {
        if (!blob) {
          reject(new Error("Gagal mengonversi halaman ke JPEG."));
          return;
        }
        const buf = await blob.arrayBuffer();
        resolve(new Uint8Array(buf));
      },
      "image/jpeg",
      quality
    );
  });
}

function canvasToPngBlob(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Gagal membuat PNG."));
    }, "image/png");
  });
}

export async function exportPublicationPdfBlob({
  pages,
  variant = "print_pdf", // print_pdf | digital_pdf
  metadata = {},
  includeBleedMarks = false,
  onProgress,
}) {
  const isPrint = variant === "print_pdf";
  const scale = isPrint ? 2.6 : 1.65;
  const quality = isPrint ? 0.93 : 0.78;
  const applyBleed = isPrint && Boolean(includeBleedMarks);
  const imageCache = new Map();
  const compiledPages = [];

  for (let i = 0; i < pages.length; i++) {
    onProgress?.({ current: i + 1, total: pages.length, stage: "Rendering halaman..." });
    const page = pages[i];
    const canvas = await renderNewspaperPageToCanvas(
      page,
      { scale, includeBleedMarks: applyBleed },
      imageCache
    );
    const jpegBytes = await canvasToJpegBytes(canvas, quality);
    compiledPages.push({
      jpegBytes,
      widthPx: canvas.width,
      heightPx: canvas.height,
      ptWidth: page.paper.pt.width,
      ptHeight: page.paper.pt.height,
      bleedMm: applyBleed ? 3 : 0,
    });
  }

  onProgress?.({ current: pages.length, total: pages.length, stage: "Menyusun berkas PDF..." });
  const pdfBytes = compileJpegPagesToPdf(compiledPages, metadata);
  return pdfBytesToBlob(pdfBytes);
}

export async function exportIndividualPagePngBlob(page) {
  const canvas = await renderNewspaperPageToCanvas(page, {
    scale: 2.0,
    includeBleedMarks: false,
  });
  return canvasToPngBlob(canvas);
}

/**
 * Renders purpose-built Social Media editorial posters (NOT cropped PDFs)
 * specifically balanced for IG Feed, IG Square, IG Story/WhatsApp Status, & Facebook.
 */
export async function exportSocialGraphicBlob({ composition, presetId = "ig_feed" }) {
  const preset =
    SOCIAL_EXPORT_PRESETS.find((p) => p.id === presetId) || SOCIAL_EXPORT_PRESETS[0];
  const fonts = resolveFontFamilies();
  await ensureFontsReady(fonts);

  const W = preset.width;
  const H = preset.height;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context tidak tersedia.");

  const lead = composition.leadStory;
  const imageCache = new Map();
  const heroImg = lead?.image?.url ? await loadImageSafely(lead.image.url, imageCache) : null;

  const isLandscape = W > H;
  const isStory = H / W > 1.5;

  // Editorial rich paper background
  ctx.fillStyle = "#141b2b";
  ctx.fillRect(0, 0, W, H);

  if (isLandscape) {
    // Facebook Landscape 1200x630: Left editorial typographic panel + Right framed photo
    const leftW = Math.round(W * 0.56);
    const pad = 48;

    ctx.fillStyle = EDITORIAL_PALETTE.accentCrimson;
    ctx.fillRect(0, 0, W, 10);

    ctx.fillStyle = "#ffffff";
    ctx.font = `900 22px ${fonts.serif}`;
    ctx.textBaseline = "top";
    ctx.fillText(composition.masthead?.title || "KEMUT PRESS", pad, 36);

    ctx.fillStyle = "#fca5a5";
    ctx.font = `800 14px ${fonts.sans}`;
    ctx.fillText(
      String(lead?.categoryName || "EDISI SURAT KABAR").toUpperCase(),
      pad,
      86
    );

    const hlH = drawWrappedText(
      ctx,
      lead?.headline || composition.masthead?.editionTitle || "KEMUTNEWS",
      pad,
      118,
      leftW - pad * 1.5,
      46,
      `900 38px ${fonts.serif}`,
      "#ffffff",
      { sizePx: 38, bold: true, serif: true, maxLines: 5 }
    );

    if (lead?.subheadline) {
      drawWrappedText(
        ctx,
        lead.subheadline,
        pad,
        134 + hlH,
        leftW - pad * 1.5,
        28,
        `400 18px ${fonts.sans}`,
        "#cbd5e1",
        { sizePx: 18, serif: false, maxLines: 3 }
      );
    }

    ctx.fillStyle = "#94a3b8";
    ctx.font = `700 14px ${fonts.sans}`;
    ctx.fillText(
      `Oleh ${lead?.author?.name || "Redaksi KEMUTNEWS"} · ${composition.masthead?.websiteUrl || "kemut-news.vercel.app"}`,
      pad,
      H - 52,
      leftW - pad
    );

    drawCoverImage(ctx, heroImg, leftW, 10, W - leftW, H - 10, lead?.image || {});
  } else {
    // Portrait / Square (IG Feed 1080x1350, IG Square 1080x1080, IG Story 1080x1920)
    const pad = isStory ? 64 : 54;
    const topBandH = isStory ? 180 : 128;
    const imgRatioH = isStory ? 0.42 : H === W ? 0.42 : 0.44;
    const imgH = Math.round(H * imgRatioH);

    // Top crimson masthead accent
    ctx.fillStyle = EDITORIAL_PALETTE.accentCrimson;
    ctx.fillRect(0, 0, W, 14);

    // Masthead
    ctx.fillStyle = "#ffffff";
    ctx.font = `900 ${isStory ? 44 : 36}px ${fonts.serif}`;
    ctx.textBaseline = "top";
    ctx.fillText(composition.masthead?.title || "KEMUT PRESS", pad, isStory ? 54 : 38);

    ctx.fillStyle = "#fca5a5";
    ctx.font = `700 16px ${fonts.sans}`;
    ctx.fillText(
      `${composition.masthead?.editionNumber || "EDISI KHUSUS"}  ·  ${formatEditorialDate(
        composition.masthead?.publicationDate
      ).toUpperCase()}`,
      pad,
      isStory ? 114 : 88
    );

    // Framed Cover Photo
    const imgY = topBandH;
    drawCoverImage(ctx, heroImg, pad, imgY, W - pad * 2, imgH, lead?.image || {});

    // Bottom Paper Card
    const cardY = imgY + imgH - 28;
    const cardH = H - cardY - pad;
    ctx.fillStyle = EDITORIAL_PALETTE.paperBg;
    ctx.fillRect(pad, cardY, W - pad * 2, cardH);
    ctx.fillStyle = EDITORIAL_PALETTE.accentCrimson;
    ctx.fillRect(pad, cardY, W - pad * 2, 6);

    const innerPad = 40;
    let textY = cardY + 34;

    ctx.fillStyle = EDITORIAL_PALETTE.accentCrimson;
    ctx.font = `800 18px ${fonts.sans}`;
    ctx.fillText(
      String(lead?.categoryName || "LIPUTAN UTAMA").toUpperCase(),
      pad + innerPad,
      textY
    );
    textY += 34;

    const hlSize = (lead?.headline || "").length > 65 ? 38 : 46;
    const hlH = drawWrappedText(
      ctx,
      lead?.headline || "KEMUTNEWS",
      pad + innerPad,
      textY,
      W - pad * 2 - innerPad * 2,
      Math.round(hlSize * 1.18),
      `900 ${hlSize}px ${fonts.serif}`,
      EDITORIAL_PALETTE.ink,
      { sizePx: hlSize, bold: true, serif: true, maxLines: isStory ? 5 : 4 }
    );
    textY += hlH + 22;

    if (lead?.subheadline && textY < H - pad - 110) {
      const subH = drawWrappedText(
        ctx,
        lead.subheadline,
        pad + innerPad,
        textY,
        W - pad * 2 - innerPad * 2,
        34,
        `500 22px ${fonts.sans}`,
        EDITORIAL_PALETTE.inkMuted,
        { sizePx: 22, serif: false, maxLines: isStory ? 5 : 2 }
      );
      textY += subH + 16;
    }

    // Bottom author & domain strip inside paper card
    const footLineY = cardY + cardH - 56;
    ctx.fillStyle = EDITORIAL_PALETTE.ruleLight;
    ctx.fillRect(pad + innerPad, footLineY - 14, W - pad * 2 - innerPad * 2, 1.5);
    ctx.fillStyle = EDITORIAL_PALETTE.ink;
    ctx.font = `700 17px ${fonts.sans}`;
    ctx.fillText(
      `Oleh ${lead?.author?.name || "Redaksi KEMUTNEWS"}`,
      pad + innerPad,
      footLineY
    );
    ctx.textAlign = "right";
    ctx.fillStyle = EDITORIAL_PALETTE.accentCrimson;
    ctx.font = `800 16px ${fonts.sans}`;
    ctx.fillText(
      composition.masthead?.websiteUrl || "kemut-news.vercel.app",
      W - pad - innerPad,
      footLineY
    );
    ctx.textAlign = "left";
  }

  return canvasToPngBlob(canvas);
}
