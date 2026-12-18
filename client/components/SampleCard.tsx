"use client";
import Link from "next/link";
import { useState } from "react";
import { Edition, Orbits } from "./Edition";

export function SampleCard() {
  const [answer, setAnswer] = useState("");
  return (
    <div className="sample-art">
      <Orbits />
      <div className="display-book">
        <Edition
          title="Computer Networks"
          author="Transport and communication"
        />
      </div>
      <div className="sample-card">
        <span className="eyebrow">Chapter 3 · Try a question</span>
        <h2>Which protocol provides reliable delivery?</h2>
        {["UDP", "TCP"].map((a) => (
          <button
            key={a}
            aria-pressed={answer === a}
            className={answer === a ? (a === "TCP" ? "right" : "wrong") : ""}
            onClick={() => setAnswer(a)}
          >
            {a}
            <span>{answer === a ? (a === "TCP" ? "✓" : "×") : "○"}</span>
          </button>
        ))}
        <div aria-live="polite">
          {answer && (answer === "TCP" ? "Correct. " : "Try again. ")}
          <Link href="/demo#source">View source · p. 124 ↗</Link>
        </div>
      </div>
    </div>
  );
}
