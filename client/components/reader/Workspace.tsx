"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { clampPanel } from "@/lib/practice";
import { Brand } from "../Edition";

type Pane = "contents" | "read" | "study";
type Props = {
  title: string;
  toolbar: ReactNode;
  contents: ReactNode;
  tools: ReactNode;
  children: ReactNode;
  onStudy: () => void;
  page: number;
  source?: string;
  onClear: () => void;
  sample?: boolean;
};
export default function Workspace({
  title,
  toolbar,
  contents,
  tools,
  children,
  onStudy,
  page,
  source,
  onClear,
  sample,
}: Props) {
  const [pane, setPane] = useState<Pane>("read");
  const [left, toggleLeft] = useState(true);
  const [right, toggleRight] = useState(!!sample);
  const [width, resize] = useState(386);
  const paper = useRef<HTMLElement>(null);
  useEffect(() => {
    if (source) setPane("read");
    paper.current?.scrollTo(0, 0);
  }, [source, page]);
  useEffect(() => {
    if (!sample && location.hash === "#practice") {
      toggleRight(true);
      setPane("study");
      onStudy();
    }
  }, [onStudy, sample]);
  function show(which: Pane) {
    setPane(which);
    if (which === "study") {
      toggleRight(true);
      onStudy();
    }
  }
  return (
    <div className="workspace" data-pane={pane}>
      <header>
        <Brand />
        <button
          className="desktop"
          aria-pressed={left}
          onClick={() => toggleLeft(!left)}
        >
          Contents
        </button>
        <strong>{title}</strong>
        {toolbar}
        <button
          className="desktop"
          aria-pressed={right}
          onClick={() => (right ? toggleRight(false) : show("study"))}
        >
          Study tools
        </button>
      </header>
      <div className="desk">
        <aside
          className={"reader-index " + (!left ? "fold" : "")}
          onClick={(e) => {
            if ((e.target as Element).closest("[data-jump]")) show("read");
          }}
        >
          <h2>Contents</h2>
          {contents}
        </aside>
        <section
          ref={paper}
          className="paper"
          aria-label="Reading area"
          tabIndex={0}
        >
          {source && (
            <div className="excerpt" role="status">
              <button aria-label="Dismiss source" onClick={onClear}>
                ×
              </button>
              <b>Page {page} · Source</b>
              <br />
              <mark>{source}</mark>
            </div>
          )}
          {children}
        </section>
        <aside className={"tools " + (!right ? "fold" : "")} style={{ width }}>
          <div
            className="split"
            role="separator"
            aria-label="Study panel width"
            aria-orientation="vertical"
            aria-valuemin={320}
            aria-valuemax={500}
            aria-valuenow={width}
            tabIndex={0}
            onPointerDown={(e) =>
              e.currentTarget.setPointerCapture(e.pointerId)
            }
            onPointerMove={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId))
                resize(clampPanel(window.innerWidth - e.clientX));
            }}
            onKeyDown={(e) => {
              if (["ArrowRight", "ArrowLeft"].includes(e.key)) {
                e.preventDefault();
                resize(clampPanel(width + (e.key === "ArrowLeft" ? 20 : -20)));
              }
            }}
          />
          <div
            className="tools-body"
            onClick={(e) => {
              if ((e.target as Element).closest("[data-source]")) {
                show("read");
                paper.current?.scrollTo(0, 0);
              }
            }}
          >
            <h2>Study tools</h2>
            {tools}
          </div>
        </aside>
      </div>
      <nav aria-label="Reader views">
        {(["contents", "read", "study"] as const).map((t) => (
          <button aria-pressed={pane === t} key={t} onClick={() => show(t)}>
            {t === "study" ? "Study tools" : t}
          </button>
        ))}
      </nav>
    </div>
  );
}
