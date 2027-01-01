"use client";

// H & I. Canvas Page Compositor & Social Media Graphic Renderer for KEMUT PRESS
// Uses loaded document webfonts (Merriweather & Public Sans) with zero external dependencies
// to render Print PDF (high DPI + optional bleed & crop marks), Digital PDF (compact),
// Individual Page PNGs, and purpose-built Social Media editorial graphics.

import { EDITORIAL_PALETTE, SOCIAL_EXPORT_PRESETS, getPressTheme } from "./templateRegistry.js";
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

  const palette = getPressTheme(page.pressTheme).palette;

  // Paper base fill (clean RGB so JPEG has zero alpha artifacts)
  ctx.fillStyle = palette.paperBg;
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

  // 1. Modern Broadsheet Masthead (Page 1) or Running Editorial Header (Page 2+)
  if (page.isFirstPage) {
    // Top utility strip
    ctx.save();
    ctx.fillStyle = palette.ink;
    ctx.fillRect(m, cursorY, 76, 12);
    ctx.fillStyle = "#ffffff";
    ctx.font = `900 7.2px ${fonts.sans}`;
    ctx.textBaseline = "middle";
    ctx.fillText("KORAN DIGITAL", m + 5, cursorY + 6.5);

    ctx.fillStyle = palette.inkSubtle;
    ctx.font = `700 8px ${fonts.sans}`;
    ctx.fillText(String(page.masthead?.city || "Indonesia").toUpperCase(), m + 82, cursorY + 6.5);
    ctx.textAlign = "right";
    ctx.fillText(
      String(page.masthead?.websiteUrl || "kemut-news.vercel.app").toUpperCase(),
      m + cw,
      cursorY + 6.5
    );
    ctx.textAlign = "left";
    ctx.restore();

    cursorY += 15;
    ctx.fillStyle = palette.ruleLight;
    ctx.fillRect(m, cursorY, cw, 0.8);
    cursorY += 6;

    // Edition badge box on right
    const badgeW = Math.min(205, Math.round(cw * 0.34));
    const badgeH = 36;
    ctx.fillStyle = palette.paperTint;
    ctx.fillRect(m + cw - badgeW, cursorY, badgeW, badgeH);
    ctx.strokeStyle = palette.ruleLight;
    ctx.lineWidth = 0.8;
    ctx.strokeRect(m + cw - badgeW, cursorY, badgeW, badgeH);

    ctx.fillStyle = palette.ink;
    ctx.font = `900 8.5px ${fonts.sans}`;
    ctx.textAlign = "right";
    ctx.textBaseline = "top";
    ctx.fillText(
      `${String(page.masthead?.editionNumber || "EDISI KHUSUS").toUpperCase()} · ${page.totalPages} HAL`,
      m + cw - 8,
      cursorY + 6
    );
    ctx.fillStyle = palette.inkMuted;
    ctx.font = `600 8px ${fonts.sans}`;
    ctx.fillText(
      formatEditorialDate(page.masthead?.publicationDate),
      m + cw - 8,
      cursorY + 20
    );
    ctx.textAlign = "left";

    // Masthead Title + Tagline
    ctx.fillStyle = palette.accentCrimson;
    ctx.font = `900 32px ${fonts.serif}`;
    ctx.textBaseline = "top";
    ctx.fillText(page.masthead?.title || "KEMUT PRESS", m, cursorY);

    ctx.fillStyle = palette.inkMuted;
    ctx.font = `600 8.8px ${fonts.sans}`;
    ctx.fillText(
      page.masthead?.tagline || "Surat Kabar Digital & Cetak KEMUTNEWS",
      m,
      cursorY + 34,
      cw - badgeW - 12
    );
    cursorY += 48;

    // Signature double editorial rule
    ctx.fillStyle = palette.ruleDark;
    ctx.fillRect(m, cursorY, cw, 2);
    ctx.fillStyle = palette.accentCrimson;
    ctx.fillRect(m, cursorY + 3.2, cw, 0.8);
    cursorY += 12;
  } else {
    ctx.fillStyle = palette.ink;
    ctx.font = `800 10px ${fonts.serif}`;
    ctx.textBaseline = "top";
    ctx.fillText(
      `${page.masthead?.title || "KEMUT PRESS"} — ${page.masthead?.editionTitle || "SURAT KABAR"}`,
      m,
      cursorY
    );
    const pillText = `HAL ${page.pageNumber} / ${page.totalPages}`;
    ctx.font = `800 8px ${fonts.sans}`;
    const pillW = Math.max(54, Math.ceil(ctx.measureText(pillText).width) + 14);
    ctx.fillStyle = palette.ink;
    ctx.fillRect(m + cw - pillW, cursorY - 1, pillW, 14);
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.fillText(pillText, m + cw - pillW / 2, cursorY + 2);
    ctx.textAlign = "left";
    cursorY += 18;
    ctx.fillStyle = palette.ruleDark;
    ctx.fillRect(m, cursorY, cw, 1.2);
    cursorY += 12;
  }

  // 2. Modern Story Header
  if (page.storyHeader) {
    const sh = page.storyHeader;
    const isSideImage = sh.imagePosition === "side" && Boolean(sh.image?.url);

    // Kicker pill + extending hairline
    const kickerLabel = String(sh.sectionLabel || sh.categoryName || "BERITA").toUpperCase();
    ctx.font = `900 8.5px ${fonts.sans}`;
    const kickerW = Math.min(cw * 0.5, Math.ceil(ctx.measureText(kickerLabel).width) + 14);
    ctx.fillStyle = palette.accentCrimson;
    ctx.fillRect(m, cursorY, kickerW, 14);
    ctx.fillStyle = "#ffffff";
    ctx.textBaseline = "middle";
    ctx.fillText(kickerLabel, m + 7, cursorY + 7.2);
    ctx.fillStyle = palette.ruleLight;
    ctx.fillRect(m + kickerW + 8, cursorY + 6.5, Math.max(0, cw - kickerW - 8), 0.9);
    ctx.textBaseline = "top";
    cursorY += 19;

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
      Math.round(hlSize * 1.13),
      `900 ${hlSize}px ${fonts.serif}`,
      palette.ink,
      { sizePx: hlSize, bold: true, serif: true }
    );
    cursorY += hlHeight + 6;

    if (sh.subheadline) {
      const subSz = Math.round(12 * fScale);
      const subH = drawWrappedText(
        ctx,
        sh.subheadline,
        m + 9,
        cursorY,
        sideTextW - 9,
        Math.round(subSz * 1.38),
        `600 ${subSz}px ${fonts.sans}`,
        palette.inkMuted,
        { sizePx: subSz, bold: false, serif: false, maxLines: 3 }
      );
      ctx.fillStyle = palette.accentCrimson;
      ctx.fillRect(m, cursorY + 2, 2.2, Math.max(12, subH - 4));
      cursorY += subH + 6;
    }

    // Byline
    const byline = `OLEH ${String(sh.author?.name || "Redaksi KEMUTNEWS").toUpperCase()}${
      sh.author?.role ? ` (${sh.author.role.toUpperCase()})` : ""
    }${
      Array.isArray(sh.collaborators) && sh.collaborators.length > 0
        ? ` · BERSAMA ${sh.collaborators.map((c) => c.name.toUpperCase()).join(", ")}`
        : ""
    } · ${formatEditorialDate(sh.publishedAt).toUpperCase()}${
      sh.readingTimeMinutes ? ` · ${sh.readingTimeMinutes} MNT BACA` : ""
    }`;

    ctx.fillStyle = palette.inkSubtle;
    ctx.font = `700 8.5px ${fonts.sans}`;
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
          palette.inkSubtle,
          { sizePx: 9, serif: false, maxLines: 2 }
        );
        imgBottomY += capH + 4;
      }
      cursorY = isSideImage ? Math.max(cursorY, imgBottomY + 4) : imgBottomY + 4;
    }

    ctx.fillStyle = palette.ruleLight;
    ctx.fillRect(m, cursorY, cw, 1);
    cursorY += 10;
  } else if (page.continuationLabel) {
    ctx.fillStyle = palette.accentCrimson;
    ctx.fillRect(m, cursorY + 2, 7, 7);
    ctx.font = `800 9px ${fonts.sans}`;
    ctx.textBaseline = "top";
    ctx.fillText(`SAMBUNGAN: ${page.continuationLabel.toUpperCase()}`, m + 12, cursorY, cw - 12);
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
    ctx.fillStyle = palette.paperTint;
    ctx.fillRect(m, stripY, cw, 112);
    ctx.fillStyle = palette.ruleDark;
    ctx.fillRect(m, stripY, cw, 1.8);
    ctx.font = `900 8.5px ${fonts.sans}`;
    ctx.fillStyle = palette.accentCrimson;
    ctx.fillText("SOROTAN DALAM EDISI INI", m + 10, stripY + 8);

    const cardCount = Math.min(3, page.supportingTeasers.length);
    const cardW = Math.floor((cw - 20 - (cardCount - 1) * 14) / cardCount);
    for (let i = 0; i < cardCount; i++) {
      const t = page.supportingTeasers[i];
      const cx = m + 10 + i * (cardW + 14);
      ctx.font = `800 8px ${fonts.sans}`;
      ctx.fillStyle = palette.inkSubtle;
      ctx.fillText(String(i + 1).padStart(2, "0"), cx, stripY + 26);
      ctx.fillStyle = palette.accentCrimson;
      ctx.fillText(
        String(t.sectionLabel || t.categoryName || "LIPUTAN").toUpperCase(),
        cx + 15,
        stripY + 26,
        cardW - 15
      );
      drawWrappedText(
        ctx,
        t.headline,
        cx,
        stripY + 39,
        cardW,
        14,
        `800 11px ${fonts.serif}`,
        palette.ink,
        { sizePx: 11, bold: true, serif: true, maxLines: 3 }
      );
    }
  }

  // 5. Editorial Page Footer
  const footY = virtualH - m - 16;
  ctx.fillStyle = palette.ruleDark;
  ctx.fillRect(m, footY - 6, cw, 0.9);
  ctx.fillStyle = palette.inkMuted;
  ctx.font = `600 8.5px ${fonts.sans}`;
  ctx.textBaseline = "top";
  ctx.fillText(
    `${page.masthead?.title || "KEMUT PRESS"} · ${page.masthead?.websiteUrl || "kemut-news.vercel.app"}`,
    m,
    footY
  );
  ctx.textAlign = "right";
  ctx.font = `800 8.5px ${fonts.sans}`;
  ctx.fillStyle = palette.ink;
  ctx.fillText(`HALAMAN ${page.pageNumber} DARI ${page.totalPages}`, m + cw, footY);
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

function roundRectPath(ctx, x, y, w, h, r) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawRoundedCoverImage(ctx, img, x, y, w, h, radius = 0, frame = {}) {
  ctx.save();
  roundRectPath(ctx, x, y, w, h, radius);
  ctx.clip();
  drawCoverImage(ctx, img, x, y, w, h, frame);
  ctx.restore();
}

function wrapMeasuredTextLines(ctx, text, maxW, fontSpec, maxLines = 6) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (!clean) return [];
  ctx.save();
  ctx.font = fontSpec;
  const words = clean.split(" ");
  const lines = [];
  let cur = "";

  for (const word of words) {
    const test = cur ? `${cur} ${word}` : word;
    if (!cur || ctx.measureText(test).width <= maxW) {
      cur = test;
    } else {
      lines.push(cur);
      cur = word;
      if (lines.length >= maxLines) break;
    }
  }
  if (cur && lines.length < maxLines) {
    lines.push(cur);
  }
  if (lines.length === maxLines) {
    const joined = lines.join(" ");
    if (joined.length < clean.length) {
      let last = lines[maxLines - 1];
      while (last.length > 4 && ctx.measureText(`${last}...`).width > maxW) {
        last = last.slice(0, -1).trimEnd();
      }
      lines[maxLines - 1] = `${last}...`;
    }
  }
  ctx.restore();
  return lines;
}

function drawMeasuredParagraph(
  ctx,
  text,
  x,
  y,
  maxW,
  lineHeight,
  fontSpec,
  color,
  { maxLines = 6, shadow = false } = {}
) {
  const lines = wrapMeasuredTextLines(ctx, text, maxW, fontSpec, maxLines);
  ctx.save();
  ctx.font = fontSpec;
  ctx.fillStyle = color;
  ctx.textBaseline = "top";
  if (shadow) {
    ctx.shadowColor = "rgba(0, 0, 0, 0.52)";
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 3;
  }
  lines.forEach((ln, idx) => {
    ctx.fillText(ln, x, y + idx * lineHeight);
  });
  ctx.restore();
  return lines.length * lineHeight;
}

function drawPill(
  ctx,
  text,
  x,
  y,
  {
    font = "800 16px sans-serif",
    bg = "#dc2626",
    fg = "#ffffff",
    border = null,
    padX = 18,
    height = 38,
    radius = 19,
  } = {}
) {
  ctx.save();
  ctx.font = font;
  const textW = Math.ceil(ctx.measureText(text).width);
  const w = textW + padX * 2;
  roundRectPath(ctx, x, y, w, height, radius);
  ctx.fillStyle = bg;
  ctx.fill();
  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.fillStyle = fg;
  ctx.textBaseline = "middle";
  ctx.fillText(text, x + padX, y + height / 2 + 1);
  ctx.restore();
  return { w, h: height };
}

function drawDotGrid(ctx, x, y, w, h, step = 28, radius = 1.5, color = "rgba(255,255,255,0.08)") {
  ctx.save();
  ctx.fillStyle = color;
  for (let gx = x; gx < x + w; gx += step) {
    for (let gy = y; gy < y + h; gy += step) {
      ctx.beginPath();
      ctx.arc(gx, gy, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function getInitials(name) {
  return (
    String(name || "KN")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join("") || "KN"
  );
}

/**
 * Renders contemporary, multi-style editorial Social Media posters onto an existing canvas.
 * Shared between Live Studio Preview in NewspaperEditorClient and high-res PNG export.
 */
export async function renderSocialGraphicToCanvas(
  canvas,
  {
    composition,
    presetId = "ig_feed",
    styleId = "editorial_glass",
    options = {},
    imageCache = new Map(),
  } = {}
) {
  if (!canvas || !composition) return canvas;

  const preset =
    SOCIAL_EXPORT_PRESETS.find((p) => p.id === presetId) || SOCIAL_EXPORT_PRESETS[0];
  const fonts = resolveFontFamilies();
  await ensureFontsReady(fonts);

  const W = preset.width;
  const H = preset.height;
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context tidak tersedia.");

  const lead = composition.leadStory;
  const heroImg = lead?.image?.url ? await loadImageSafely(lead.image.url, imageCache) : null;

  const isLandscape = W > H;
  const isStory = H / W > 1.5;

  const showDeck = options.showDeck !== false;
  const showAuthor = options.showAuthor !== false;
  const showReadBadge = options.showReadBadge !== false;
  const customKicker = String(options.customBadge || "").trim();

  const brandName = composition.masthead?.title || "KEMUT PRESS";
  const webHost = composition.masthead?.websiteUrl || "kemut-news.vercel.app";
  const categoryText = (
    customKicker ||
    lead?.sectionLabel ||
    lead?.categoryName ||
    "LIPUTAN UTAMA"
  ).toUpperCase();
  const headlineText = lead?.headline || composition.masthead?.editionTitle || "KEMUTNEWS";
  const deckText = lead?.subheadline || "";
  const authorName = lead?.author?.name || "Redaksi KEMUTNEWS";
  const readTime = Number(lead?.readingTimeMinutes) || 3;
  const dateLabel = formatEditorialDate(
    lead?.publishedAt || composition.masthead?.publicationDate
  );

  // =========================================================================
  // STYLE 1: HEADLINE IMMERSIVE (Full-bleed editorial gradient + frosted pills)
  // =========================================================================
  if (styleId === "editorial_glass") {
    ctx.fillStyle = "#070b14";
    ctx.fillRect(0, 0, W, H);

    if (isLandscape) {
      const pad = 48;
      const leftW = Math.round(W * 0.52);

      // Subtle atmospheric glow + dot matrix backdrop
      const glow = ctx.createRadialGradient(140, 120, 20, 180, 160, 520);
      glow.addColorStop(0, "rgba(185, 28, 28, 0.28)");
      glow.addColorStop(1, "rgba(7, 11, 20, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);
      drawDotGrid(ctx, 24, 24, leftW, H - 48, 24, 1.2, "rgba(255,255,255,0.06)");

      // Right rounded editorial image card with highlight rim
      const imgX = leftW + 18;
      const imgY = 34;
      const imgW = W - imgX - pad;
      const imgH = H - 68;
      drawRoundedCoverImage(ctx, heroImg, imgX, imgY, imgW, imgH, 22, lead?.image || {});
      ctx.save();
      roundRectPath(ctx, imgX, imgY, imgW, imgH, 22);
      ctx.strokeStyle = "rgba(255,255,255,0.18)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      if (lead?.image?.credit) {
        drawPill(ctx, `Foto: ${lead.image.credit}`, imgX + 16, imgY + imgH - 44, {
          font: `600 12px ${fonts.sans}`,
          bg: "rgba(7,11,20,0.72)",
          fg: "#e2e8f0",
          padX: 12,
          height: 28,
          radius: 14,
        });
      }

      // Top brand + category pills
      const brandPill = drawPill(ctx, brandName.toUpperCase(), pad, 40, {
        font: `900 14px ${fonts.sans}`,
        bg: "#dc2626",
        fg: "#ffffff",
        padX: 14,
        height: 32,
        radius: 16,
      });
      drawPill(ctx, categoryText, pad + brandPill.w + 10, 40, {
        font: `800 13px ${fonts.sans}`,
        bg: "rgba(255,255,255,0.1)",
        fg: "#f1f5f9",
        border: "rgba(255,255,255,0.18)",
        padX: 14,
        height: 32,
        radius: 16,
      });

      const hlSize = headlineText.length > 68 ? 33 : 38;
      const hlH = drawMeasuredParagraph(
        ctx,
        headlineText,
        pad,
        96,
        leftW - pad - 10,
        Math.round(hlSize * 1.18),
        `900 ${hlSize}px ${fonts.serif}`,
        "#ffffff",
        { maxLines: 5, shadow: true }
      );

      if (showDeck && deckText) {
        const deckY = 114 + hlH;
        const maxDeckH = H - 94 - deckY;
        if (maxDeckH >= 36) {
          const deckH = drawMeasuredParagraph(
            ctx,
            deckText,
            pad + 14,
            deckY,
            leftW - pad - 24,
            26,
            `500 17px ${fonts.sans}`,
            "#cbd5e1",
            { maxLines: 3 }
          );
          ctx.fillStyle = "#ef4444";
          ctx.fillRect(pad, deckY + 2, 4, Math.max(20, deckH - 4));
        }
      }

      // Bottom bar
      ctx.fillStyle = "rgba(255,255,255,0.12)";
      ctx.fillRect(pad, H - 72, leftW - pad - 8, 1);
      if (showAuthor) {
        ctx.fillStyle = "#cbd5e1";
        ctx.font = `700 14px ${fonts.sans}`;
        ctx.textBaseline = "middle";
        ctx.fillText(`Oleh ${authorName}`, pad, H - 42);
      }
      ctx.fillStyle = "#f87171";
      ctx.font = `800 14px ${fonts.sans}`;
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(webHost, leftW - 8, H - 42);
      ctx.textAlign = "left";
      return canvas;
    }

    // Portrait / Square / Story
    const pad = isStory ? 68 : 58;
    const photoH = isStory ? Math.round(H * 0.72) : H === W ? Math.round(H * 0.68) : Math.round(H * 0.7);
    drawCoverImage(ctx, heroImg, 0, 0, W, photoH, lead?.image || {});

    // Rich top scrim + bottom cinematic gradient fade into #070b14
    const topScrim = ctx.createLinearGradient(0, 0, 0, 260);
    topScrim.addColorStop(0, "rgba(7,11,20,0.72)");
    topScrim.addColorStop(1, "rgba(7,11,20,0)");
    ctx.fillStyle = topScrim;
    ctx.fillRect(0, 0, W, 260);

    const botFadeStart = Math.round(photoH * 0.34);
    const botFade = ctx.createLinearGradient(0, botFadeStart, 0, photoH + 24);
    botFade.addColorStop(0, "rgba(7,11,20,0)");
    botFade.addColorStop(0.55, "rgba(7,11,20,0.76)");
    botFade.addColorStop(0.88, "rgba(7,11,20,0.98)");
    botFade.addColorStop(1, "#070b14");
    ctx.fillStyle = botFade;
    ctx.fillRect(0, botFadeStart, W, H - botFadeStart);

    // Subtle accent mesh glow at bottom edge
    const bottomGlow = ctx.createRadialGradient(W * 0.15, H, 30, W * 0.15, H, 520);
    bottomGlow.addColorStop(0, "rgba(220, 38, 38, 0.24)");
    bottomGlow.addColorStop(1, "rgba(7, 11, 20, 0)");
    ctx.fillStyle = bottomGlow;
    ctx.fillRect(0, H - 520, W, 520);

    // Top Frosted Header Pill Row
    const topY = isStory ? 84 : 52;
    const brandChip = drawPill(ctx, brandName.toUpperCase(), pad, topY, {
      font: `900 ${isStory ? 18 : 16}px ${fonts.sans}`,
      bg: "#dc2626",
      fg: "#ffffff",
      padX: 20,
      height: 44,
      radius: 22,
    });
    drawPill(ctx, "EDISI DIGITAL", pad + brandChip.w + 10, topY, {
      font: `700 14px ${fonts.sans}`,
      bg: "rgba(15, 23, 42, 0.65)",
      fg: "#e2e8f0",
      border: "rgba(255,255,255,0.22)",
      padX: 16,
      height: 44,
      radius: 22,
    });
    if (dateLabel) {
      ctx.fillStyle = "rgba(248,250,252,0.88)";
      ctx.font = `700 14px ${fonts.sans}`;
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(dateLabel.toUpperCase(), W - pad, topY + 22);
      ctx.textAlign = "left";
    }

    // Measure headline & deck to anchor cleanly above bottom footer bar
    const contentW = W - pad * 2;
    const hlSize = isStory
      ? headlineText.length > 75
        ? 48
        : 56
      : H === W
        ? headlineText.length > 70
          ? 38
          : 44
        : headlineText.length > 70
          ? 42
          : 50;
    const hlLeading = Math.round(hlSize * 1.16);
    const hlFont = `900 ${hlSize}px ${fonts.serif}`;
    const hlLines = wrapMeasuredTextLines(ctx, headlineText, contentW, hlFont, isStory ? 5 : 4);
    const hlBlockH = hlLines.length * hlLeading;

    const deckFont = `500 ${isStory ? 24 : 21}px ${fonts.sans}`;
    const deckLeading = isStory ? 34 : 30;
    const deckLines =
      showDeck && deckText
        ? wrapMeasuredTextLines(ctx, deckText, contentW - 22, deckFont, isStory ? 4 : 2)
        : [];
    const deckBlockH = deckLines.length > 0 ? deckLines.length * deckLeading + 22 : 0;

    const footerH = isStory ? 116 : 96;
    const contentBottomY = H - pad - footerH;
    const headlineY = contentBottomY - deckBlockH - hlBlockH;

    // Category Kicker Pill above Headline
    drawPill(ctx, `●  ${categoryText}`, pad, headlineY - 58, {
      font: `800 15px ${fonts.sans}`,
      bg: "rgba(220, 38, 38, 0.22)",
      fg: "#fca5a5",
      border: "rgba(248, 113, 113, 0.45)",
      padX: 16,
      height: 36,
      radius: 18,
    });

    // Draw Headline
    ctx.save();
    ctx.font = hlFont;
    ctx.fillStyle = "#ffffff";
    ctx.textBaseline = "top";
    ctx.shadowColor = "rgba(0,0,0,0.65)";
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 4;
    hlLines.forEach((ln, i) => ctx.fillText(ln, pad, headlineY + i * hlLeading));
    ctx.restore();

    // Draw Deck with Crimson Accent Rule
    if (deckLines.length > 0) {
      const deckY = headlineY + hlBlockH + 20;
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(pad, deckY + 2, 5, deckLines.length * deckLeading - 4);
      ctx.save();
      ctx.font = deckFont;
      ctx.fillStyle = "#cbd5e1";
      ctx.textBaseline = "top";
      deckLines.forEach((ln, i) => ctx.fillText(ln, pad + 20, deckY + i * deckLeading));
      ctx.restore();
    }

    // Bottom Bar: Author Chip + Read CTA Pill
    const footTop = H - pad - 68;
    ctx.fillStyle = "rgba(255,255,255,0.14)";
    ctx.fillRect(pad, footTop, contentW, 1.5);

    const rowY = footTop + 18;
    if (showAuthor) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(pad + 22, rowY + 22, 22, 0, Math.PI * 2);
      ctx.fillStyle = "#dc2626";
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = `900 15px ${fonts.sans}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(getInitials(authorName), pad + 22, rowY + 23);
      ctx.restore();

      ctx.fillStyle = "#ffffff";
      ctx.font = `700 17px ${fonts.sans}`;
      ctx.textBaseline = "top";
      ctx.fillText(authorName, pad + 56, rowY + 2);
      ctx.fillStyle = "#94a3b8";
      ctx.font = `600 14px ${fonts.sans}`;
      ctx.fillText(`${readTime} menit baca · ${webHost}`, pad + 56, rowY + 25);
    } else {
      ctx.fillStyle = "#94a3b8";
      ctx.font = `700 16px ${fonts.sans}`;
      ctx.textBaseline = "middle";
      ctx.fillText(webHost, pad, rowY + 22);
    }

    if (showReadBadge) {
      const ctaText = "BACA SELENGKAPNYA ↗";
      ctx.save();
      ctx.font = `800 14px ${fonts.sans}`;
      const ctaW = Math.ceil(ctx.measureText(ctaText).width) + 34;
      ctx.restore();
      drawPill(ctx, ctaText, W - pad - ctaW, rowY + 2, {
        font: `800 14px ${fonts.sans}`,
        bg: "#ffffff",
        fg: "#0f172a",
        padX: 17,
        height: 40,
        radius: 20,
      });
    }

    return canvas;
  }

  // =========================================================================
  // STYLE 2: KORAN MODERN SWISS (Warm Broadsheet Paper + Hairlines + Grid)
  // =========================================================================
  if (styleId === "broadsheet_zine") {
    const paperBg = "#faf7f0";
    const tintBg = "#f1ece1";
    const ink = "#111827";
    const muted = "#475569";
    const crimson = "#93000b";
    const rule = "#d6cfc0";

    ctx.fillStyle = paperBg;
    ctx.fillRect(0, 0, W, H);

    if (isLandscape) {
      const pad = 42;
      const leftW = Math.round(W * 0.54);

      ctx.fillStyle = ink;
      ctx.fillRect(pad, 26, W - pad * 2, 3.5);
      ctx.fillStyle = crimson;
      ctx.font = `900 22px ${fonts.serif}`;
      ctx.textBaseline = "top";
      ctx.fillText(brandName, pad, 38);
      ctx.fillStyle = muted;
      ctx.font = `700 12px ${fonts.sans}`;
      ctx.textAlign = "right";
      ctx.fillText(dateLabel.toUpperCase(), W - pad, 44);
      ctx.textAlign = "left";
      ctx.fillStyle = ink;
      ctx.fillRect(pad, 72, W - pad * 2, 1.5);

      drawPill(ctx, categoryText, pad, 92, {
        font: `900 12px ${fonts.sans}`,
        bg: crimson,
        fg: "#ffffff",
        padX: 12,
        height: 28,
        radius: 4,
      });

      const hlSize = headlineText.length > 65 ? 32 : 37;
      const hlH = drawMeasuredParagraph(
        ctx,
        headlineText,
        pad,
        134,
        leftW - pad - 14,
        Math.round(hlSize * 1.15),
        `900 ${hlSize}px ${fonts.serif}`,
        ink,
        { maxLines: 5 }
      );

      if (showDeck && deckText && 150 + hlH < H - 80) {
        drawMeasuredParagraph(
          ctx,
          deckText,
          pad + 12,
          150 + hlH,
          leftW - pad - 26,
          25,
          `500 16px ${fonts.sans}`,
          muted,
          { maxLines: 3 }
        );
        ctx.fillStyle = crimson;
        ctx.fillRect(pad, 152 + hlH, 3, 52);
      }

      drawRoundedCoverImage(ctx, heroImg, leftW + 14, 92, W - leftW - pad - 14, H - 156, 4, lead?.image || {});
      ctx.strokeStyle = rule;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(leftW + 14, 92, W - leftW - pad - 14, H - 156);

      ctx.fillStyle = ink;
      ctx.fillRect(pad, H - 48, W - pad * 2, 1);
      ctx.fillStyle = muted;
      ctx.font = `700 13px ${fonts.sans}`;
      ctx.textBaseline = "top";
      ctx.fillText(showAuthor ? `Oleh ${authorName}` : brandName, pad, H - 36);
      ctx.textAlign = "right";
      ctx.fillStyle = crimson;
      ctx.fillText(webHost.toUpperCase(), W - pad, H - 36);
      ctx.textAlign = "left";
      return canvas;
    }

    const pad = isStory ? 62 : 52;
    const cw = W - pad * 2;

    // Top Swiss masthead
    ctx.fillStyle = ink;
    ctx.fillRect(pad, pad - 16, cw, 4);

    ctx.fillStyle = crimson;
    ctx.font = `900 ${isStory ? 44 : 38}px ${fonts.serif}`;
    ctx.textBaseline = "top";
    ctx.fillText(brandName, pad, pad);

    ctx.fillStyle = muted;
    ctx.font = `700 14px ${fonts.sans}`;
    ctx.textAlign = "right";
    ctx.fillText(
      String(composition.masthead?.editionNumber || "EDISI SURAT KABAR").toUpperCase(),
      W - pad,
      pad + 6
    );
    ctx.fillText(dateLabel.toUpperCase(), W - pad, pad + 26);
    ctx.textAlign = "left";

    const ruleY = pad + (isStory ? 54 : 48);
    ctx.fillStyle = ink;
    ctx.fillRect(pad, ruleY, cw, 2);
    ctx.fillStyle = crimson;
    ctx.fillRect(pad, ruleY + 4, cw, 1);

    // Category pill + extending line
    const kickY = ruleY + 20;
    const kp = drawPill(ctx, categoryText, pad, kickY, {
      font: `900 14px ${fonts.sans}`,
      bg: crimson,
      fg: "#ffffff",
      padX: 14,
      height: 30,
      radius: 4,
    });
    ctx.fillStyle = rule;
    ctx.fillRect(pad + kp.w + 14, kickY + 14, cw - kp.w - 14, 1.5);

    // Headline at top (true broadsheet lead look)
    const hlY = kickY + 46;
    const hlSize = isStory ? 50 : headlineText.length > 68 ? 40 : 46;
    const hlH = drawMeasuredParagraph(
      ctx,
      headlineText,
      pad,
      hlY,
      cw,
      Math.round(hlSize * 1.15),
      `900 ${hlSize}px ${fonts.serif}`,
      ink,
      { maxLines: isStory ? 4 : 3 }
    );

    // Framed Photo in Middle
    const photoY = hlY + hlH + 22;
    const bottomReserved = showDeck && deckText ? (isStory ? 230 : 185) : 100;
    const photoH = Math.max(240, H - pad - bottomReserved - photoY);

    drawRoundedCoverImage(ctx, heroImg, pad, photoY, cw, photoH, 4, lead?.image || {});
    ctx.strokeStyle = rule;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(pad, photoY, cw, photoH);

    if (lead?.image?.credit) {
      ctx.save();
      ctx.font = `700 13px ${fonts.sans}`;
      const crTxt = `FOTO: ${lead.image.credit.toUpperCase()}`;
      const crW = Math.ceil(ctx.measureText(crTxt).width) + 24;
      ctx.restore();
      drawPill(ctx, crTxt, W - pad - crW - 12, photoY + photoH - 42, {
        font: `700 13px ${fonts.sans}`,
        bg: "rgba(17,24,39,0.82)",
        fg: "#faf7f0",
        padX: 12,
        height: 30,
        radius: 4,
      });
    }

    // Subheadline Deck Box underneath photo
    let deckEndY = photoY + photoH + 20;
    if (showDeck && deckText) {
      ctx.fillStyle = tintBg;
      const deckW = cw;
      const deckLines = wrapMeasuredTextLines(ctx, deckText, deckW - 44, `500 20px ${fonts.sans}`, isStory ? 3 : 2);
      const boxH = Math.max(66, deckLines.length * 30 + 28);
      ctx.fillRect(pad, deckEndY, deckW, boxH);
      ctx.fillStyle = crimson;
      ctx.fillRect(pad, deckEndY, 5, boxH);
      ctx.font = `500 20px ${fonts.sans}`;
      ctx.fillStyle = ink;
      ctx.textBaseline = "top";
      deckLines.forEach((ln, idx) => ctx.fillText(ln, pad + 22, deckEndY + 14 + idx * 30));
    }

    // Footer strip
    const footY = H - pad - 42;
    ctx.fillStyle = ink;
    ctx.fillRect(pad, footY, cw, 2);
    ctx.fillStyle = ink;
    ctx.font = `800 15px ${fonts.sans}`;
    ctx.textBaseline = "top";
    ctx.fillText(
      showAuthor ? `OLEH ${authorName.toUpperCase()}  ·  ${readTime} MNT BACA` : brandName,
      pad,
      footY + 14
    );
    ctx.textAlign = "right";
    ctx.fillStyle = crimson;
    ctx.fillText(webHost.toUpperCase(), W - pad, footY + 14);
    ctx.textAlign = "left";
    return canvas;
  }

  // =========================================================================
  // STYLE 3: BREAKING STATEMENT (Dark Night + Crimson Radial Glow + Crisp Frame)
  // =========================================================================
  if (styleId === "crimson_bold") {
    ctx.fillStyle = "#0b1120";
    ctx.fillRect(0, 0, W, H);

    const mesh = ctx.createRadialGradient(W * 0.8, H * 0.12, 40, W * 0.75, H * 0.2, W * 0.75);
    mesh.addColorStop(0, "rgba(220, 38, 38, 0.34)");
    mesh.addColorStop(1, "rgba(11, 17, 32, 0)");
    ctx.fillStyle = mesh;
    ctx.fillRect(0, 0, W, H);
    drawDotGrid(ctx, 20, 20, W - 40, H - 40, 28, 1.4, "rgba(255,255,255,0.06)");

    // Top crimson gradient bar
    const topGrad = ctx.createLinearGradient(0, 0, W, 0);
    topGrad.addColorStop(0, "#93000b");
    topGrad.addColorStop(0.5, "#ef4444");
    topGrad.addColorStop(1, "#93000b");
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, W, 12);

    if (isLandscape) {
      const pad = 44;
      const leftW = Math.round(W * 0.54);
      drawPill(ctx, `LIVE · ${categoryText}`, pad, 36, {
        font: `900 13px ${fonts.sans}`,
        bg: "#dc2626",
        fg: "#ffffff",
        padX: 14,
        height: 30,
        radius: 6,
      });
      const hlSize = headlineText.length > 65 ? 34 : 40;
      const hlH = drawMeasuredParagraph(
        ctx,
        headlineText,
        pad,
        84,
        leftW - pad - 14,
        Math.round(hlSize * 1.15),
        `900 ${hlSize}px ${fonts.serif}`,
        "#ffffff",
        { maxLines: 5 }
      );
      if (showDeck && deckText) {
        drawMeasuredParagraph(
          ctx,
          deckText,
          pad,
          102 + hlH,
          leftW - pad - 14,
          25,
          `500 16px ${fonts.sans}`,
          "#cbd5e1",
          { maxLines: 2 }
        );
      }
      drawRoundedCoverImage(ctx, heroImg, leftW + 12, 36, W - leftW - pad - 12, H - 94, 16, lead?.image || {});
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(pad, H - 50, leftW - pad - 12, 2);
      ctx.fillStyle = "#f8fafc";
      ctx.font = `800 14px ${fonts.sans}`;
      ctx.textBaseline = "top";
      ctx.fillText(`${brandName}  ·  ${showAuthor ? authorName : webHost}`, pad, H - 36);
      return canvas;
    }

    const pad = isStory ? 64 : 52;
    const cw = W - pad * 2;
    const headerY = isStory ? 72 : 48;

    drawPill(ctx, `●  ${categoryText}`, pad, headerY, {
      font: `900 15px ${fonts.sans}`,
      bg: "#dc2626",
      fg: "#ffffff",
      padX: 18,
      height: 38,
      radius: 8,
    });
    ctx.fillStyle = "#ffffff";
    ctx.font = `900 20px ${fonts.serif}`;
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillText(brandName, W - pad, headerY + 19);
    ctx.textAlign = "left";

    const imgY = headerY + 62;
    const imgH = isStory ? Math.round(H * 0.36) : H === W ? Math.round(H * 0.38) : Math.round(H * 0.4);
    drawRoundedCoverImage(ctx, heroImg, pad, imgY, cw, imgH, 18, lead?.image || {});
    ctx.save();
    roundRectPath(ctx, pad, imgY, cw, imgH, 18);
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    const textStartY = imgY + imgH + 34;
    const hlSize = isStory ? 50 : H === W ? 39 : 46;
    const hlH = drawMeasuredParagraph(
      ctx,
      headlineText,
      pad,
      textStartY,
      cw,
      Math.round(hlSize * 1.15),
      `900 ${hlSize}px ${fonts.serif}`,
      "#ffffff",
      { maxLines: isStory ? 5 : 4 }
    );

    if (showDeck && deckText && textStartY + hlH + 90 < H - pad) {
      drawMeasuredParagraph(
        ctx,
        deckText,
        pad,
        textStartY + hlH + 20,
        cw,
        30,
        `500 21px ${fonts.sans}`,
        "#cbd5e1",
        { maxLines: isStory ? 4 : 2 }
      );
    }

    // Bottom Crimson Strip Banner
    const barH = 66;
    const barY = H - pad - barH;
    roundRectPath(ctx, pad, barY, cw, barH, 14);
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    ctx.fill();
    ctx.strokeStyle = "rgba(239,68,68,0.45)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = "#f8fafc";
    ctx.font = `700 17px ${fonts.sans}`;
    ctx.textBaseline = "middle";
    ctx.fillText(
      showAuthor ? `Oleh ${authorName}  ·  ${dateLabel}` : dateLabel,
      pad + 22,
      barY + barH / 2 + 1
    );
    ctx.textAlign = "right";
    ctx.fillStyle = "#f87171";
    ctx.font = `900 16px ${fonts.sans}`;
    ctx.fillText(showReadBadge ? `${webHost} ↗` : webHost, W - pad - 22, barY + barH / 2 + 1);
    ctx.textAlign = "left";
    return canvas;
  }

  // =========================================================================
  // STYLE 4: CLEAN MAGAZINE (Gallery White + Floating Editorial Card)
  // =========================================================================
  ctx.fillStyle = "#f1efe9";
  ctx.fillRect(0, 0, W, H);

  if (isLandscape) {
    const pad = 40;
    const leftW = Math.round(W * 0.52);
    roundRectPath(ctx, pad, pad, W - pad * 2, H - pad * 2, 24);
    ctx.fillStyle = "#ffffff";
    ctx.fill();

    drawRoundedCoverImage(ctx, heroImg, leftW + 14, pad + 18, W - leftW - pad - 32, H - pad * 2 - 36, 18, lead?.image || {});

    drawPill(ctx, `${brandName} · ${categoryText}`, pad + 30, pad + 28, {
      font: `800 13px ${fonts.sans}`,
      bg: "#fef2f2",
      fg: "#be123c",
      padX: 14,
      height: 30,
      radius: 15,
    });
    const hlH = drawMeasuredParagraph(
      ctx,
      headlineText,
      pad + 30,
      pad + 76,
      leftW - pad - 42,
      40,
      `900 33px ${fonts.serif}`,
      "#0f172a",
      { maxLines: 5 }
    );
    if (showDeck && deckText && pad + 92 + hlH < H - pad - 70) {
      drawMeasuredParagraph(
        ctx,
        deckText,
        pad + 30,
        pad + 92 + hlH,
        leftW - pad - 42,
        24,
        `500 16px ${fonts.sans}`,
        "#475569",
        { maxLines: 3 }
      );
    }
    ctx.fillStyle = "#475569";
    ctx.font = `700 13px ${fonts.sans}`;
    ctx.textBaseline = "bottom";
    ctx.fillText(`${showAuthor ? authorName + " · " : ""}${webHost}`, pad + 30, H - pad - 26);
    return canvas;
  }

  const pad = isStory ? 56 : 48;
  const cw = W - pad * 2;
  const topY = isStory ? 58 : 40;

  ctx.fillStyle = "#0f172a";
  ctx.font = `900 22px ${fonts.serif}`;
  ctx.textBaseline = "middle";
  ctx.fillText(brandName, pad, topY + 18);

  const readChipTxt = `⏱  ${readTime} MENIT BACA`;
  ctx.save();
  ctx.font = `800 13px ${fonts.sans}`;
  const rcW = Math.ceil(ctx.measureText(readChipTxt).width) + 28;
  ctx.restore();
  drawPill(ctx, readChipTxt, W - pad - rcW, topY, {
    font: `800 13px ${fonts.sans}`,
    bg: "#ffffff",
    fg: "#334155",
    border: "#e2e8f0",
    padX: 14,
    height: 36,
    radius: 18,
  });

  const imgY = topY + 52;
  const imgH = isStory ? Math.round(H * 0.44) : H === W ? Math.round(H * 0.46) : Math.round(H * 0.48);
  drawRoundedCoverImage(ctx, heroImg, pad, imgY, cw, imgH, 24, lead?.image || {});

  // Overlapping elevated white editorial card
  const cardX = pad + 18;
  const cardW = cw - 36;
  const cardY = imgY + imgH - 64;
  const cardH = H - pad - cardY;

  ctx.save();
  ctx.shadowColor = "rgba(15, 23, 42, 0.14)";
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 10;
  roundRectPath(ctx, cardX, cardY, cardW, cardH, 24);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.restore();

  const innerPad = 38;
  let cy = cardY + 34;

  drawPill(ctx, categoryText, cardX + innerPad, cy, {
    font: `900 13px ${fonts.sans}`,
    bg: "#ffe4e6",
    fg: "#be123c",
    padX: 16,
    height: 32,
    radius: 16,
  });
  cy += 48;

  const hlSize = isStory ? 46 : H === W ? 36 : 42;
  const hlH = drawMeasuredParagraph(
    ctx,
    headlineText,
    cardX + innerPad,
    cy,
    cardW - innerPad * 2,
    Math.round(hlSize * 1.18),
    `900 ${hlSize}px ${fonts.serif}`,
    "#0f172a",
    { maxLines: isStory ? 5 : 4 }
  );
  cy += hlH + 18;

  if (showDeck && deckText && cy < cardY + cardH - 96) {
    drawMeasuredParagraph(
      ctx,
      deckText,
      cardX + innerPad,
      cy,
      cardW - innerPad * 2,
      30,
      `italic 500 20px ${fonts.serif}`,
      "#475569",
      { maxLines: isStory ? 4 : 2 }
    );
  }

  const cardFootY = cardY + cardH - 58;
  ctx.fillStyle = "#e2e8f0";
  ctx.fillRect(cardX + innerPad, cardFootY, cardW - innerPad * 2, 1.5);
  ctx.fillStyle = "#0f172a";
  ctx.font = `700 16px ${fonts.sans}`;
  ctx.textBaseline = "top";
  ctx.fillText(showAuthor ? `Oleh ${authorName}` : dateLabel, cardX + innerPad, cardFootY + 18);

  ctx.textAlign = "right";
  ctx.fillStyle = "#be123c";
  ctx.font = `800 15px ${fonts.sans}`;
  ctx.fillText(showReadBadge ? `BACA DI ${webHost.toUpperCase()} ↗` : webHost, cardX + cardW - innerPad, cardFootY + 18);
  ctx.textAlign = "left";

  return canvas;
}

/**
 * Renders purpose-built Social Media editorial posters (NOT cropped PDFs)
 * specifically balanced for IG Feed, IG Square, IG Story/WhatsApp Status, & Facebook.
 */
export async function exportSocialGraphicBlob({
  composition,
  presetId = "ig_feed",
  styleId = "editorial_glass",
  options = {},
}) {
  const canvas = document.createElement("canvas");
  await renderSocialGraphicToCanvas(canvas, { composition, presetId, styleId, options });
  return canvasToPngBlob(canvas);
}
