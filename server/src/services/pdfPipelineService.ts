import axios from "axios"
import {
  chapterForPage as resolveChapterForPage,
  detectChaptersFromPages as detectSemanticChaptersFromPages,
} from "../rag/chapterDetection"
import { buildChapterAwareChunks as buildSemanticChapterAwareChunks } from "../rag/chunkingService"
import { ocrPdfPages } from "../ocr/ocrService"

export interface PdfPageRecord {
  pageNumber: number
  text: string
  chapter: string
  bookName: string
  source: "text" | "ocr"
  quality: number
}

export interface PdfChapterRange {
  chapter: string
  startPage: number
  endPage: number
}

export interface PdfProcessingResult {
  success: boolean
  pages: PdfPageRecord[]
  chapters: PdfChapterRange[]
  totalPages: number
  text: string
  source: "text" | "ocr" | "mixed"
  usedOcr: boolean
  ocrFailedPages: number[]
  warnings: string[]
  error?: string
}

export interface ChapterAwareChunk {
  chunkIndex: number
  content: string
  chapter: string
  page: number
  bookName: string
}

const OCR_DPI = Number(process.env.PDF_OCR_DPI || 250)
const OCR_LANGUAGE = process.env.PDF_OCR_LANG || "eng"
const MIN_TEXT_WORDS = Number(process.env.PDF_TEXT_MIN_WORDS || 120)
const MIN_PAGE_WORDS = Number(process.env.PDF_TEXT_MIN_PAGE_WORDS || 18)

function normalizeWhitespace(text: string): string {
  return text.replace(/\s+/g, " ").trim()
}

function cleanupExtractedText(text: string): string {
  return text
    .replace(/\r/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}

function removeRepeatedLinesAcrossPages<T extends { pageNumber: number; text: string }>(pages: T[]): T[] {
  const lineCounts = new Map<string, number>()

  for (const page of pages) {
    const uniqueLines = new Set(
      page.text
        .split(/\n+/)
        .map((line) => normalizeWhitespace(line))
        .filter((line) => line.length > 0),
    )

    for (const line of uniqueLines) {
      if (line.length > 120) {
        continue
      }

      lineCounts.set(line.toLowerCase(), (lineCounts.get(line.toLowerCase()) || 0) + 1)
    }
  }

  const repeatThreshold = Math.max(2, Math.ceil(pages.length * 0.5))

  return pages.map((page) => {
    const cleanedLines = page.text
      .split(/\n+/)
      .map((line) => normalizeWhitespace(line))
      .filter((line) => {
        if (!line) return false
        const count = lineCounts.get(line.toLowerCase()) || 0
        return count < repeatThreshold
      })

    return {
      ...page,
      text: cleanedLines.join("\n").trim(),
    } as T
  })
}

function cleanChunkText(text: string): string {
  const configuredTerms = (process.env.PDF_STRIP_TERMS || "")
    .split(",")
    .map((term) => term.trim())
    .filter(Boolean)
  const stripped = configuredTerms.length > 0
    ? new RegExp(`\\b(?:${configuredTerms.map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})\\b`, "gi")
    : null
  return cleanupExtractedText(text)
    .replace(stripped || /$^/, " ")
    .replace(/\s{2,}/g, " ")
    .trim()
}

// Coalesce concurrent requests for the same file without retaining its contents afterwards.
const running = new Map<string, Promise<PdfProcessingResult>>()
export function processBookPdf(pdfUrl: string, bookName: string): Promise<PdfProcessingResult> {
  const key = JSON.stringify([pdfUrl, bookName])
  const active = running.get(key)
  if (active) return active
  const task = processOnce(pdfUrl, bookName).finally(() => running.delete(key))
  running.set(key, task)
  return task
}

async function downloadPdf(pdfUrl: string): Promise<Buffer | null> {
  try {
    const response = await axios.get(pdfUrl, {
      responseType: "arraybuffer",
      timeout: 30000,
      maxContentLength: 80 * 1024 * 1024,
      headers: {
        "User-Agent": "eLibrary-Server/1.0",
      },
    })

    const buffer = Buffer.from(response.data)
    return buffer
  } catch {
    return null
  }
}

async function extractTextPages(pdfBuffer: Buffer): Promise<{ pages: Array<{ pageNumber: number; text: string; source: "text"; quality: number }>; totalPages: number }> {
  const mupdf = await new Function("return import('mupdf')")() as typeof import("mupdf")
  const document = mupdf.Document.openDocument(pdfBuffer, "application/pdf")
  try {
    const totalPages = document.countPages()
    const pages = Array.from({ length: totalPages }, (_, index) => {
      const page = document.loadPage(index)
      try {
        const text = cleanupExtractedText(page.toStructuredText({}).asText())
        const words = text.split(/\s+/).filter(Boolean).length
        const printable = text.replace(/[^\x20-\x7e\n\r\t]/g, "").length
        const quality = text.length > 0 ? printable / text.length : 0
        return { pageNumber: index + 1, text, source: "text" as const, quality: Math.min(1, quality * Math.min(1, words / MIN_PAGE_WORDS)) }
      } finally {
        page.destroy()
      }
    })
    return { pages, totalPages }
  } finally {
    document.destroy()
  }
}

function shouldUseOcr(page: { text: string; quality: number }): boolean {
  const words = page.text.split(/\s+/).filter((word) => word.length > 2).length
  return words < MIN_PAGE_WORDS || page.quality < 0.65
}

async function processOnce(pdfUrl: string, bookName: string): Promise<PdfProcessingResult> {
  const buffer = await downloadPdf(pdfUrl)
  if (!buffer) {    return {
      success: false,
      pages: [],
      chapters: [],
      totalPages: 0,
      text: "",
      source: "text",
      usedOcr: false,
      ocrFailedPages: [],
      warnings: [],
      error: "Could not download PDF. Check if the PDF URL is accessible.",
    }
  }

  try {
    const textExtraction = await extractTextPages(buffer)
    const textPages = textExtraction.pages
    const totalPages = textExtraction.totalPages
    const pagesNeedingOcr = textPages.filter(shouldUseOcr).map((page) => page.pageNumber)
    const ocrPages = pagesNeedingOcr.length > 0
      ? await ocrPdfPages(buffer, totalPages, { dpi: OCR_DPI, language: OCR_LANGUAGE, pageNumbers: pagesNeedingOcr })
      : Object.assign([], { failedPages: [], warnings: [] })
    const ocrByPage = new Map(ocrPages.map((page) => [page.pageNumber, page]))
    const pages = textPages.map((page) => {
      const scan = ocrByPage.get(page.pageNumber)
      const selected = scan && scan.text.length > page.text.length ? scan : page
      return { ...selected, text: cleanChunkText(selected.text) }
    })
    const source: "text" | "ocr" | "mixed" = pages.every((page) => page.source === "ocr")
      ? "ocr"
      : pages.some((page) => page.source === "ocr")
        ? "mixed"
        : "text"
    const usedOcr = ocrPages.length > 0 || pagesNeedingOcr.length > 0

    const cleanedRepeatedPages = removeRepeatedLinesAcrossPages(pages)
    const chapters = detectSemanticChaptersFromPages(cleanedRepeatedPages)
    const chapterAwarePages = cleanedRepeatedPages.map((page) => ({
      ...page,
      chapter: resolveChapterForPage(page.pageNumber, chapters),
      bookName,
    }))

    const hasChapters = chapters.length > 0
    const contentPages = hasChapters
      ? chapterAwarePages.filter((page) => page.chapter !== "Uncategorized")
      : chapterAwarePages

    const text = (contentPages.length > 0 ? contentPages : chapterAwarePages)
      .map((page) => page.text)
      .join("\n\n")
      .trim()

    if (text.length === 0) {
      return {
        success: false,
        pages: chapterAwarePages,
        chapters,
        totalPages,
        text: "",
        source,
        usedOcr,
        ocrFailedPages: ocrPages.failedPages,
        warnings: ocrPages.warnings,
        error: "No readable text could be extracted from the PDF",
      }
    }

    return {
      success: true,
      pages: chapterAwarePages,
      chapters,
      totalPages,
      text,
      source,
      usedOcr,
      ocrFailedPages: ocrPages.failedPages,
      warnings: ocrPages.warnings,
    }
  } catch (error) {
    return {
      success: false,
      pages: [],
      chapters: [],
      totalPages: 0,
      text: "",
      source: "text",
      usedOcr: false,
      ocrFailedPages: [],
      warnings: [],
      error: error instanceof Error ? error.message : String(error),
    }
  }
}

export async function buildChapterAwareChunks(params: {
  pages: PdfPageRecord[]
  bookName: string
}): Promise<ChapterAwareChunk[]> {
  return buildSemanticChapterAwareChunks(params)
}
