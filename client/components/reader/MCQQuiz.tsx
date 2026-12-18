"use client";
import { useState } from "react";
import type { MCQQuestion } from "@/hooks/useAIStudy";
import { results } from "@/lib/practice";

type Choice = MCQQuestion["correct"];
export type ShowSource = (page: number, quote: string) => void;

export default function MCQQuiz({
  questions,
  onSource,
}: {
  questions: MCQQuestion[];
  onSource: ShowSource;
}) {
  const [round, setRound] = useState(questions);
  const [answers, setAnswers] = useState<Choice[]>([]);
  const [picked, pick] = useState<Choice>();
  const [index, move] = useState(0);
  const q = round[index];
  const answer = answers[index];
  function start(next: MCQQuestion[]) {
    setRound(next);
    setAnswers([]);
    move(0);
    pick(undefined);
  }
  if (!q) {
    const { score, missed, topics } = results(round, answers);
    return (
      <div className="question" aria-live="polite">
        <span className="eyebrow">Round complete</span>
        <h2>
          {score} of {round.length} correct
        </h2>
        {topics.length > 0 && <p>Review {topics.join(", ")}.</p>}
        {missed.length > 0 && (
          <button className="primary" onClick={() => start(missed)}>
            Retry missed questions
          </button>
        )}
        <button className="secondary" onClick={() => start(questions)}>
          Restart full quiz
        </button>
      </div>
    );
  }
  return (
    <div className="question">
      <p aria-live="polite">
        Question {index + 1} of {round.length}
      </p>
      <progress
        aria-label="Quiz progress"
        value={answers.length}
        max={round.length}
      />
      <h2>{q.question}</h2>
      <div role="group" aria-label="Choose an answer">
        {(["A", "B", "C", "D"] as const).map((k) => (
          <button
            key={k}
            className={
              "option " +
              (answer
                ? k === q.correct
                  ? "right"
                  : k === answer
                    ? "wrong"
                    : ""
                : k === picked
                  ? "picked"
                  : "")
            }
            disabled={!!answer}
            aria-pressed={picked === k}
            onClick={() => pick(k)}
          >
            <b>{k}</b>
            {q.options[k]}
            {answer && q.correct === k && <span>✓</span>}
          </button>
        ))}
      </div>
      {answer ? (
        <>
          <section aria-live="polite">
            <strong>
              {answer === q.correct
                ? "✓ Correct"
                : "Correct answer · " + q.correct}
            </strong>
            <p>{q.explanation}</p>
            {q.sourcePage && q.sourceQuote && (
              <>
                <blockquote>“{q.sourceQuote}”</blockquote>
                <button
                  data-source
                  className="source"
                  onClick={() => onSource(q.sourcePage!, q.sourceQuote!)}
                >
                  View source · Page {q.sourcePage} ↗
                </button>
              </>
            )}
          </section>
          <button
            className="primary"
            onClick={() => {
              move(index + 1);
              pick(undefined);
            }}
          >
            {index + 1 === round.length ? "See results" : "Next question"} →
          </button>
        </>
      ) : (
        <button
          disabled={!picked}
          className="primary"
          onClick={() => picked && setAnswers([...answers, picked])}
        >
          Check answer
        </button>
      )}
    </div>
  );
}
