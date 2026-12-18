import { createHash } from "node:crypto"
import { ApiError } from "../utils/ApiError"

export function bookFilter(id: string, role?: string) {
  return { _id: id, isDeleted: false, ...(role === "admin" ? {} : { status: "published" as const }) }
}

// Keep the existing unique book/type index. A changed scope replaces the previous slot.
export function cacheScope(book: { pdfUrl?: string; updatedAt?: Date; extractedAt?: Date }, count = 0, chapter = "all") {
  return createHash("sha256").update(JSON.stringify([
    "study-v2", book.pdfUrl, book.updatedAt, book.extractedAt, count, chapter,
  ])).digest("hex")
}

type Range = { number: number; title: string; startPage: number; endPage: number }
export function chapterSource(pages: { pageNumber: number; text: string }[], ranges: Range[], key: string) {
  const range = ranges.find(r => String(r.number) === key)
  if (!range || range.startPage < 1 || range.endPage < range.startPage)
    throw new ApiError(422, "Chapter unavailable. Refresh the chapter list and choose again.")
  const selected = pages.filter(p => p.pageNumber >= range.startPage && p.pageNumber <= range.endPage)
  const text = selected.map(p => p.text).join("\n\n").trim()
  if (text.length < 200) throw new ApiError(422, "Too little readable text in this chapter. Check the PDF or OCR.")
  return { text, title: range.title, range }
}
