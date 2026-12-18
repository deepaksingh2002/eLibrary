"use client";
import { useAIStudy } from "@/hooks/useAIStudy";
import KeyPoints from "./KeyPoints";
import MCQQuiz, { ShowSource } from "./MCQQuiz";

export default function AIStudyPanel({
  study,
  onSource,
}: {
  study: ReturnType<typeof useAIStudy>;
  onSource: ShowSource;
}) {
  const {
    mcq,
    keyPoints,
    activeTab,
    setActiveTab,
    chapterOptions,
    selectedChapter,
    setSelectedChapter,
    status,
    refetch,
  } = study;
  const data = status.data;
  const quiz = activeTab === "mcq";
  return (
    <>
      <div className="tabs">
        <button aria-pressed={quiz} onClick={() => setActiveTab("mcq")}>
          Quiz
        </button>
        <button aria-pressed={!quiz} onClick={() => setActiveTab("keypoints")}>
          Key points
        </button>
      </div>
      {quiz && chapterOptions.length > 0 && (
        <label className="chapter-picker">
          Practice scope
          <select
            value={selectedChapter}
            onChange={(e) => setSelectedChapter(e.target.value)}
          >
            <option value="">All chapters</option>
            {chapterOptions.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
      )}
      {data && !data.hasPdf ? (
        <p>No PDF is attached to this book.</p>
      ) : (
        <>
          <div hidden={!quiz}>
            {mcq.isLoading ? (
              <p role="status">Preparing questions from the PDF…</p>
            ) : mcq.error || !mcq.questions.length ? (
              <div role="alert">
                <p>
                  {mcq.error ||
                    "No supported questions were found. Try another chapter."}
                </p>
                <button className="secondary" onClick={refetch.mcq}>
                  Retry quiz
                </button>
              </div>
            ) : (
              <>
                <MCQQuiz
                  key={JSON.stringify(mcq.questions)}
                  questions={mcq.questions}
                  onSource={onSource}
                />
                <button className="source" onClick={refetch.mcq}>
                  Generate another quiz
                </button>
              </>
            )}
          </div>
          {!quiz && (
            <>
              <KeyPoints {...keyPoints} />
              <button className="source" onClick={refetch.keyPoints}>
                Refresh key points
              </button>
            </>
          )}
        </>
      )}
    </>
  );
}
