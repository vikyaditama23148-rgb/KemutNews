// E. Deterministic Pagination Engine for KEMUT PRESS
// Computes exact printable column boxes for A4/A3 (Portrait/Landscape),
// splits flowing newspaper text cleanly across columns and pages, prevents
// orphaned headings and detached captions, and guarantees zero blank pages.

import { resolveFramedBoxMetrics } from "./photoFraming.js";

const MM_TO_PX = 96 / 25.4;

export function mmToPx(mm) {
  return Math.round(Number(mm || 0) * MM_TO_PX);
}

/**
 * Deterministic word wrapper using calibrated average character advance.
 * Used uniformly by both the DOM preview & Pagination Engine so page splits
 * stay deterministic across server, tests, and browser.
 */
export function wrapTextToLines(text, maxWidthPx, fontSizePx, { bold = false, serif = true } = {}) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (!clean) return [];

  // Calibrated average glyph advance ratio for Merriweather (serif) and Public Sans (sans)
  const avgFactor = serif ? (bold ? 0.56 : 0.505) : (bold ? 0.53 : 0.485);
  const avgCharW = Math.max(4, fontSizePx * avgFactor);
  const maxChars = Math.max(12, Math.floor(maxWidthPx / avgCharW));

  const words = clean.split(" ");
  const lines = [];
  let current = "";

  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current = `${current} ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);

  return lines;
}

function estimateBlockHeight(block, colWidthPx, fontScale = 1) {
  const bodyFont = 12 * fontScale;
  const bodyLeading = Math.round(bodyFont * 1.56);

  switch (block.type) {
    case "heading": {
      const fs = Math.round(14.5 * fontScale);
      const lines = wrapTextToLines(block.text, colWidthPx, fs, { bold: true, serif: true });
      return 10 + lines.length * Math.round(fs * 1.28) + 4;
    }
    case "subheading": {
      const fs = Math.round(12.5 * fontScale);
      const lines = wrapTextToLines(block.text, colWidthPx, fs, { bold: true, serif: false });
      return 8 + lines.length * Math.round(fs * 1.3) + 3;
    }
    case "paragraph": {
      const lines = wrapTextToLines(block.text, colWidthPx, bodyFont, { serif: true });
      return lines.length * bodyLeading + 9;
    }
    case "list_item": {
      const lines = wrapTextToLines(`${block.bullet} ${block.text}`, colWidthPx - 10, bodyFont, {
        serif: true,
      });
      return lines.length * bodyLeading + 6;
    }
    case "pull_quote": {
      const fs = Math.round(13.5 * fontScale);
      const lines = wrapTextToLines(`“${block.quote}”`, colWidthPx - 22, fs, {
        bold: true,
        serif: true,
      });
      const attrH = block.attribution ? 18 : 0;
      return 22 + lines.length * Math.round(fs * 1.42) + attrH + 14;
    }
    case "callout": {
      const fs = Math.round(11 * fontScale);
      const lines = wrapTextToLines(block.text, colWidthPx - 20, fs, { serif: false });
      return 34 + lines.length * Math.round(fs * 1.42) + 12;
    }
    case "inline_image": {
      const { boxH } = resolveFramedBoxMetrics(colWidthPx, 195, block.image);
      const capLines = block.image?.caption
        ? wrapTextToLines(block.image.caption, colWidthPx, 9.5 * fontScale, { serif: false }).length
        : 0;
      const capH = capLines * 13 + (block.image?.credit ? 13 : 0);
      return boxH + capH + 16;
    }
    case "photo_grid": {
      const count = (block.images || []).length;
      const rows = Math.ceil(Math.min(count, 4) / 2);
      const cellH = Math.round((colWidthPx / 2) * 0.78);
      return rows * (cellH + 22) + 12;
    }
    case "sources_box": {
      const lines = (block.sources || []).length;
      return 32 + Math.min(lines, 5) * 15 + 10;
    }
    default:
      return 36;
  }
}

/**
 * Split an overflowing paragraph at word boundary so part fits in remaining height.
 */
function splitParagraphBlock(block, remainingPx, colWidthPx, fontScale = 1) {
  const bodyFont = 12 * fontScale;
  const bodyLeading = Math.round(bodyFont * 1.56);
  const linesFit = Math.floor((remainingPx - 9) / bodyLeading);
  if (linesFit < 2) return null;

  const lines = wrapTextToLines(block.text, colWidthPx, bodyFont, { serif: true });
  if (lines.length <= linesFit || lines.length - linesFit < 2) return null;

  const firstText = lines.slice(0, linesFit).join(" ");
  const restText = lines.slice(linesFit).join(" ");

  return {
    head: { ...block, text: firstText, splitHead: true },
    tail: { ...block, text: restText, isFirstParagraph: false, splitTail: true },
  };
}

function estimateStoryHeaderHeight(story, contentWidthPx, options = {}) {
  const isLead = Boolean(options.isLead);
  const headlineSize = Number(options.headlineFontSize) || (isLead ? 32 : 22);
  const fontScale = Number(options.fontScale) || 1;
  const hasSideImage = isLead && options.imagePosition === "side" && Boolean(story.image?.url);
  const titleWidth = hasSideImage ? Math.round(contentWidthPx * 0.56) : contentWidthPx;

  const titleLines = wrapTextToLines(story.headline, titleWidth, headlineSize, {
    bold: true,
    serif: true,
  });
  let height = 22 + titleLines.length * Math.round(headlineSize * 1.15);

  if (story.subheadline) {
    const subSize = Math.round((isLead ? 13 : 11.5) * fontScale);
    const subLines = wrapTextToLines(story.subheadline, titleWidth, subSize, {
      serif: false,
    });
    height += 8 + subLines.length * Math.round(subSize * 1.38);
  }

  // Author & meta bar
  height += 28;

  if (story.image?.url && options.imagePosition !== "lead-column") {
    if (hasSideImage) {
      const sideCapH = Math.round(190 * (Number(story.image.heightScale) || 1));
      const sideSideW = Math.round(contentWidthPx * 0.42);
      const { boxH } = resolveFramedBoxMetrics(sideSideW, sideCapH, story.image);
      height = Math.max(height, boxH + 28);
    } else {
      const maxImgH = isLead ? options.maxLeadImageHeightPx : 170;
      const { boxH } = resolveFramedBoxMetrics(contentWidthPx, maxImgH, story.image);
      const capH = story.image.caption || story.image.credit ? 22 : 0;
      height += boxH + capH + 14;
    }
  }

  return height + 10;
}

function buildPageShell({
  pageNumber,
  paper,
  marginPx,
  masthead,
  isFirstPage,
  mode,
  story,
  archetype,
  columns,
  fontScale,
  headlineFontSize,
  includeLeadImageInHeader,
  imagePosition,
  supportingTeasers = [],
  indexList = [],
  isContinuation = false,
}) {
  const contentWidth = paper.px.width - marginPx * 2;
  const mastheadHeight = isFirstPage ? 96 : 36;
  const footerHeight = 32;
  const usableHeight = paper.px.height - marginPx * 2 - mastheadHeight - footerHeight;

  const maxLeadImageHeightPx = Math.round(usableHeight * 0.34);
  const headerHeight = story
    ? estimateStoryHeaderHeight(
        {
          ...story,
          image: includeLeadImageInHeader ? story.image : null,
        },
        contentWidth,
        {
          isLead: isFirstPage || !isContinuation,
          headlineFontSize,
          fontScale,
          imagePosition: includeLeadImageInHeader ? imagePosition : "none",
          maxLeadImageHeightPx,
        }
      )
    : 0;

  let bottomTeasersHeight = 0;
  if (isFirstPage && mode === "edition" && supportingTeasers.length > 0) {
    bottomTeasersHeight = 148;
  }

  const columnsHeight = Math.max(
    180,
    usableHeight - (isContinuation ? 40 : headerHeight) - bottomTeasersHeight
  );

  const colGap = 18;
  const colWidth = Math.floor((contentWidth - colGap * (columns - 1)) / columns);

  return {
    pageNumber,
    paper,
    marginPx,
    contentWidth,
    mastheadHeight,
    footerHeight,
    columns,
    colGap,
    colWidth,
    columnsHeight,
    isFirstPage,
    isContinuation,
    masthead,
    archetype,
    fontScale,
    storyHeader:
      story && !isContinuation
        ? {
            articleId: story.articleId,
            slug: story.slug,
            sectionLabel: story.sectionLabel || story.categoryName,
            categoryName: story.categoryName,
            headline: story.headline,
            subheadline: story.subheadline,
            headlineFontSize,
            author: story.author,
            collaborators: story.collaborators,
            publishedAt: story.publishedAt,
            readingTimeMinutes: story.readingTimeMinutes,
            image: includeLeadImageInHeader ? story.image : null,
            imagePosition,
          }
        : null,
    continuationLabel: isContinuation && story ? story.headline : null,
    columnSlots: Array.from({ length: columns }, () => []),
    supportingTeasers: isFirstPage ? supportingTeasers : [],
    indexList: isFirstPage ? indexList : [],
  };
}

/**
 * Flow blocks cleanly across columns of the current page, spawning additional
 * continuation pages whenever columns fill up.
 */
function flowBlocksIntoPages({
  pages,
  initialPage,
  blocks,
  story,
  paper,
  marginPx,
  masthead,
  mode,
  archetype,
  columns,
  fontScale,
  headlineFontSize,
}) {
  let page = initialPage;
  let colIdx = 0;
  let colRemaining = page.columnsHeight;

  const advanceColumnOrPage = () => {
    colIdx += 1;
    if (colIdx < page.columns) {
      colRemaining = page.columnsHeight;
      return;
    }

    // Push finished page if it actually has header or content
    const hasContent =
      Boolean(page.storyHeader) ||
      page.columnSlots.some((slot) => slot.length > 0);
    if (hasContent) {
      pages.push(page);
    }

    const nextPageNumber = pages.length + 1;
    page = buildPageShell({
      pageNumber: nextPageNumber,
      paper,
      marginPx,
      masthead,
      isFirstPage: false,
      mode,
      story,
      archetype,
      columns,
      fontScale,
      headlineFontSize,
      includeLeadImageInHeader: false,
      imagePosition: "none",
      isContinuation: true,
    });
    colIdx = 0;
    colRemaining = page.columnsHeight;
  };

  const queue = [...(blocks || [])];

  // If imagePosition is 'lead-column' and cover image exists, prepend it to column 1
  if (
    initialPage.storyHeader === null ||
    (story?.image?.url && story.imagePosition === "lead-column")
  ) {
    // handled cleanly when caller sets includeLeadImageInHeader = false and injects lead image
  }

  let safety = 0;
  while (queue.length > 0 && safety < 2000) {
    safety += 1;
    const block = queue.shift();
    if (!block) continue;

    const h = estimateBlockHeight(block, page.colWidth, fontScale);
    const isHeading = block.type === "heading" || block.type === "subheading";
    const nextBlock = queue[0];
    const nextMinH = isHeading && nextBlock
      ? Math.min(72, estimateBlockHeight(nextBlock, page.colWidth, fontScale))
      : 0;

    // Prevent orphaned heading: require room for heading + beginning of next block
    const requiredH = isHeading ? h + nextMinH : h;

    if (requiredH <= colRemaining) {
      page.columnSlots[colIdx].push(block);
      colRemaining -= h;
      continue;
    }

    // Try splitting a long paragraph cleanly across columns/pages
    if (block.type === "paragraph" && colRemaining >= 52) {
      const split = splitParagraphBlock(block, colRemaining, page.colWidth, fontScale);
      if (split) {
        page.columnSlots[colIdx].push(split.head);
        queue.unshift(split.tail);
        advanceColumnOrPage();
        continue;
      }
    }

    // If current column already has items, move to next column/page cleanly
    if (page.columnSlots[colIdx].length > 0) {
      queue.unshift(block);
      advanceColumnOrPage();
      continue;
    }

    // Current column is empty but block is huge (e.g., very tall image): clamp/place it once
    page.columnSlots[colIdx].push(block);
    colRemaining = 0;
    if (queue.length > 0) {
      advanceColumnOrPage();
    }
  }

  const finalHasContent =
    Boolean(page.storyHeader) || page.columnSlots.some((slot) => slot.length > 0);
  if (finalHasContent) {
    pages.push(page);
  }
}

export function paginateNewspaper(composition) {
  if (!composition || !composition.leadStory) {
    return { pages: [], totalPages: 0 };
  }

  const {
    mode,
    paper,
    pressTheme = "classic_broadsheet",
    marginsMm,
    showBleedMarks,
    archetype,
    columns,
    fontScale,
    headlineFontSize,
    masthead,
    leadStory,
    supportingStories = [],
    internalStories = [],
    indexList = [],
  } = composition;

  const marginPx = mmToPx(marginsMm || 14);
  const pages = [];

  // 1. Page 1 + Lead Story Pagination
  const leadUseLeadColumnImage =
    Boolean(leadStory.image?.url) && leadStory.imagePosition === "lead-column";

  const leadBlocks = [...(leadStory.bodyItems || [])];
  if (leadUseLeadColumnImage) {
    leadBlocks.unshift({
      type: "inline_image",
      image: leadStory.image,
    });
  }

  const page1 = buildPageShell({
    pageNumber: 1,
    paper,
    marginPx,
    masthead,
    isFirstPage: true,
    mode,
    story: leadStory,
    archetype,
    columns,
    fontScale,
    headlineFontSize,
    includeLeadImageInHeader: !leadUseLeadColumnImage,
    imagePosition: leadStory.imagePosition || "top",
    supportingTeasers: supportingStories,
    indexList,
    isContinuation: false,
  });

  flowBlocksIntoPages({
    pages,
    initialPage: page1,
    blocks: leadBlocks,
    story: leadStory,
    paper,
    marginPx,
    masthead,
    mode,
    archetype,
    columns,
    fontScale,
    headlineFontSize,
  });

  // 2. Internal Stories for Multi-Article Newspaper Editions
  if (mode === "edition" && internalStories.length > 0) {
    for (const story of internalStories) {
      const startPageNo = pages.length + 1;
      const storyCols = Math.min(columns, 3);
      const storyHeaderSize = story.headlineFontSize || 24;

      const storyShell = buildPageShell({
        pageNumber: startPageNo,
        paper,
        marginPx,
        masthead,
        isFirstPage: false,
        mode,
        story,
        archetype: "multi_column",
        columns: storyCols,
        fontScale,
        headlineFontSize: storyHeaderSize,
        includeLeadImageInHeader: true,
        imagePosition: "top",
        isContinuation: false,
      });

      flowBlocksIntoPages({
        pages,
        initialPage: storyShell,
        blocks: story.bodyItems || [],
        story,
        paper,
        marginPx,
        masthead,
        mode,
        archetype: "multi_column",
        columns: storyCols,
        fontScale,
        headlineFontSize: storyHeaderSize,
      });
    }
  }

  const totalPages = pages.length;
  const finalized = pages.map((p, idx) => ({
    ...p,
    pageNumber: idx + 1,
    totalPages,
    pressTheme,
    showBleedMarks: Boolean(showBleedMarks),
  }));

  return {
    pages: finalized,
    totalPages,
  };
}
