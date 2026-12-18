"use client";

import Workspace from "@/components/reader/Workspace";
import { useAIStudy } from "@/hooks/useAIStudy";
import { chapterAt } from "@/lib/practice";
import { useAddBookmarkMutation } from "@/store/services/api";
import { resumePage, percentRead } from "../../../../../lib/readingPosition";
import React, { useEffect, useRef, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import type {
  PDFDocumentProxy,
  RenderTask,
} from "pdfjs-dist/types/src/display/api";
import {
  useGetBookQuery,
  useGetReadingProgressQuery,
  useDownloadBookMutation,
  useUpdateReadingProgressMutation,
} from "../../../../../store/services/api";
import { useAuthStore } from "../../../../../store/authStore";
import { Spinner } from "../../../../../components/ui/Spinner";
import AIStudyPanel from "../../../../../components/reader/AIStudyPanel";
import { getApiBaseUrl } from "../../../../../lib/apiBaseUrl";
import { getApiErrorMessage } from "../../../../../lib/getApiErrorMessage";

function isRenderingCancelled(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    error.name === "RenderingCancelledException"
  );
}

export default function ReadPage() {
  const params = useParams();
  const id = params.id as string;
  return <Reader key={id} id={id} />;
}

function Reader({ id }: { id: string }) {
  const router = useRouter();
  const { isAuthenticated, hasHydrated } = useAuthStore();
  const [downloadBook] = useDownloadBookMutation();
  const [updateReadingProgress] = useUpdateReadingProgressMutation();

  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [scale, setScale] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isPdfUnavailable, setIsPdfUnavailable] = useState(false);
  const [isRendering, setIsRendering] = useState(false);
  const [quote, highlight] = useState("");
  const [addBookmark, bookmark] = useAddBookmarkMutation();
  const study = useAIStudy(id);
  const { openPanel } = study;
  const currentChapter = chapterAt(study.chapterOptions, currentPage);
  const currentRef = useRef(currentChapter);
  useEffect(() => {
    currentRef.current = currentChapter;
  }, [currentChapter]);
  const choose = study.setSelectedChapter;
  const started = useRef(false);
  const startStudy = useCallback(() => {
    if (started.current) return;
    started.current = true;
    choose(currentRef.current ?? "");
    openPanel();
  }, [openPanel, choose]);
  const [pageInputValue, setPageInputValue] = useState("1");

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const renderTaskRef = useRef<RenderTask | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const restored = useRef(false);
  const pending = useRef<(() => void) | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const returnUrl = `/book/${id}/read`;

  // Redirect if not authenticated
  useEffect(() => {
    if (hasHydrated && !isAuthenticated) {
      router.push(`/login?returnUrl=${encodeURIComponent(returnUrl)}`);
    }
  }, [hasHydrated, isAuthenticated, id, router, returnUrl]);

  // Fetch book info
  const { data: bookData } = useGetBookQuery(id, { skip: !id });
  const book = bookData?.book;

  // Fetch saved progress (wait for hydration before enabling)
  const { currentData: progressData, isError: progressError } =
    useGetReadingProgressQuery(id, {
      skip: !hasHydrated || !id || !isAuthenticated,
    });

  // Load PDF document
  useEffect(() => {
    if (!hasHydrated || !isAuthenticated || !id) return;

    let isActive = true;
    setIsLoading(true);
    setLoadError(null);
    setIsPdfUnavailable(false);

    const loadPDF = async () => {
      try {
        const { getPdfjsLib } = await import("../../../../../lib/pdfWorker");
        const lib = await getPdfjsLib();

        const apiBaseUrl = getApiBaseUrl();
        const token = useAuthStore.getState().accessToken;

        const streamResponse = await fetch(
          `${apiBaseUrl}/api/books/${id}/pdf`,
          {
            method: "GET",
            credentials: "include",
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
          },
        );

        if (streamResponse.ok) {
          const pdfBytes = new Uint8Array(await streamResponse.arrayBuffer());
          const loadingTask = lib.getDocument({ data: pdfBytes });
          const doc = await loadingTask.promise;

          if (!isActive) {
            await doc.destroy();
            return;
          }

          setPdfDoc(doc);
          setTotalPages(doc.numPages);

          return;
        }

        console.warn(
          "[PDF] Streaming endpoint failed, falling back to direct download URL:",
          streamResponse.status,
        );

        const { downloadUrl } = await downloadBook(id).unwrap();

        if (!downloadUrl) {
          throw new Error("Failed to get download URL");
        }

        const loadingTask = lib.getDocument({ url: downloadUrl });

        const doc = await loadingTask.promise;
        if (!isActive) {
          await doc.destroy();
          return;
        }

        setPdfDoc(doc);
        setTotalPages(doc.numPages);
      } catch (err: unknown) {
        console.error("[PDF] Load error:", err);
        const message = getApiErrorMessage(err, "");

        if (message.includes("PDF not available for this book")) {
          setIsPdfUnavailable(true);
          setLoadError(null);
        } else {
          setLoadError("Failed to load PDF. Please try again.");
        }
      } finally {
        if (isActive) setIsLoading(false);
      }
    };

    loadPDF();
    return () => {
      isActive = false;
    };
  }, [id, hasHydrated, isAuthenticated, downloadBook]);

  useEffect(
    () => () => {
      void pdfDoc?.destroy();
    },
    [pdfDoc],
  );
  const rendering = useRef(0);
  // Render page
  const renderPage = useCallback(
    async (pageNum: number) => {
      if (!pdfDoc || !canvasRef.current) return;

      const sequence = ++rendering.current;
      // Cancel in-progress render
      if (renderTaskRef.current) {
        try {
          await renderTaskRef.current.cancel();
        } catch {}
      }

      setIsRendering(true);
      try {
        const page = await pdfDoc.getPage(pageNum);
        if (sequence !== rendering.current) return;
        const viewport = page.getViewport({ scale: Math.max(2, scale) });

        const canvas = canvasRef.current;
        if (!canvas) return;
        const context = canvas.getContext("2d")!;
        canvas.height = viewport.height;
        canvas.width = viewport.width;

        const renderContext = { canvas, canvasContext: context, viewport };
        renderTaskRef.current = page.render(renderContext);
        await renderTaskRef.current.promise;
      } catch (err: unknown) {
        if (!isRenderingCancelled(err) && sequence === rendering.current) {
          setLoadError(
            "Unable to render this page. Try another page or reload.",
          );
        }
      } finally {
        if (sequence === rendering.current) setIsRendering(false);
      }
    },
    [pdfDoc, scale],
  );

  useEffect(() => {
    renderPage(currentPage);
  }, [pdfDoc, currentPage, scale, renderPage]);

  // Restore once, before scheduling writes. Refetches must never move the reader.
  const previousPage = useRef(1);
  useEffect(() => {
    if (!totalPages || !progressData || !isAuthenticated) return;
    if (!restored.current) {
      const page = resumePage(
        totalPages,
        progressData.progress,
        progressData.lastPage,
      );
      previousPage.current = page;
      restored.current = true;
      setCurrentPage(page);
      setPageInputValue(String(page));
      return;
    }
    if (previousPage.current === currentPage) return;
    previousPage.current = currentPage;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    pending.current = () => {
      pending.current = null;
      updateReadingProgress({
        bookId: id,
        body: {
          progress: percentRead(currentPage, totalPages),
          lastPage: currentPage,
          sessionMinutes: 0,
        },
      })
        .unwrap()
        .then(() => setSaveFailed(false))
        .catch(() => setSaveFailed(true));
    };
    debounceRef.current = setTimeout(() => pending.current?.(), 600);
  }, [
    currentPage,
    totalPages,
    id,
    progressData,
    isAuthenticated,
    updateReadingProgress,
  ]);

  useEffect(() => {
    const flush = () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      pending.current?.();
    };
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, []);

  const goToPage = useCallback(
    (page: number, text = "") => {
      if (!totalPages || !Number.isInteger(page)) return;
      const target = Math.max(1, Math.min(page, totalPages));
      highlight(text);
      setLoadError(null);
      setCurrentPage(target);
      setPageInputValue(String(target));
    },
    [totalPages],
  );
  useEffect(() => {
    function handle(e: KeyboardEvent) {
      if (
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        (e.target as Element)?.closest?.(
          "input,select,button,textarea,.tools,.reader-index",
        )
      )
        return;
      if (e.key === "ArrowRight") goToPage(currentPage + 1);
      if (e.key === "ArrowLeft") goToPage(currentPage - 1);
      if (e.key === "+") setScale((v) => Math.min(3, v + 0.2));
      if (e.key === "-") setScale((v) => Math.max(0.6, v - 0.2));
    }
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, [currentPage, goToPage]);
  const saved = progressData?.bookmarks ?? [];
  const marked = saved.some((b) => b.page === currentPage);
  if (!hasHydrated || !isAuthenticated)
    return (
      <div className="p-16">
        <Spinner size="lg" />
      </div>
    );
  return (
    <Workspace
      title={book?.title ?? "Reader"}
      onStudy={startStudy}
      page={currentPage}
      source={quote}
      onClear={() => highlight("")}
      toolbar={
        <>
          <button onClick={() => router.push("/book/" + id)}>Back</button>
          <div className="paging">
            <button
              aria-label="Previous page"
              disabled={currentPage <= 1}
              onClick={() => goToPage(currentPage - 1)}
            >
              ‹
            </button>
            <input
              aria-label="Page number"
              inputMode="numeric"
              value={pageInputValue}
              onChange={(e) => setPageInputValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.currentTarget.blur();
              }}
              onBlur={() => goToPage(Number(pageInputValue) || currentPage)}
            />
            / {totalPages || "…"}
            <button
              aria-label="Next page"
              disabled={currentPage >= totalPages}
              onClick={() => goToPage(currentPage + 1)}
            >
              ›
            </button>
          </div>
          <select
            aria-label="Zoom"
            value={Math.round(scale * 100)}
            onChange={(e) => setScale(Number(e.target.value) / 100)}
          >
            {[
              ...new Set([
                60,
                80,
                100,
                120,
                150,
                200,
                250,
                300,
                Math.round(scale * 100),
              ]),
            ]
              .sort((a, b) => a - b)
              .map((n) => (
                <option key={n} value={n}>
                  {n === 100 ? "Fit" : n + "%"}
                </option>
              ))}
          </select>
        </>
      }
      contents={
        <>
          <p>{book?.title}</p>
          <small>
            {totalPages ? percentRead(currentPage, totalPages) : 0}% read
          </small>
          {study.chapterIndexLoading ? (
            <p>Finding chapters…</p>
          ) : study.chapterOptions.length ? (
            study.chapterOptions.map((c) => (
              <button
                data-jump
                key={c.value}
                aria-current={currentChapter === c.value}
                onClick={() => goToPage(c.startPage ?? 1)}
              >
                {c.label}
              </button>
            ))
          ) : (
            <p>No chapter index. Use the page controls above.</p>
          )}
          <h3>Bookmarks</h3>
          <button
            disabled={marked || bookmark.isLoading || !totalPages}
            onClick={() =>
              addBookmark({ bookId: id, page: currentPage, note: "" })
            }
          >
            {marked ? "Page saved" : "+ Save this page"}
          </button>
          {bookmark.isError && (
            <p role="alert">Could not save bookmark. Try again.</p>
          )}
          {saved.map((b) => (
            <button data-jump key={b._id} onClick={() => goToPage(b.page)}>
              Page {b.page} {b.note}
            </button>
          ))}
        </>
      }
      tools={
        study.isOpen ? <AIStudyPanel study={study} onSource={goToPage} /> : null
      }
    >
      {(saveFailed || progressError) && (
        <p role="alert">Progress unavailable. Check your connection.</p>
      )}
      {(isLoading || isRendering) && <p role="status">Loading page…</p>}
      {(loadError || isPdfUnavailable) && (
        <div role="alert">
          {loadError || "This book has no PDF yet."}{" "}
          <button onClick={() => location.reload()}>Retry</button>
        </div>
      )}
      <canvas
        ref={canvasRef}
        aria-label={"PDF page " + currentPage}
        hidden={!pdfDoc || !!loadError}
        style={{ width: Math.round(scale * 100) + "%" }}
      />
    </Workspace>
  );
}
