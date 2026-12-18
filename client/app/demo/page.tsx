"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Edition } from "@/components/Edition";
import Workspace from "@/components/reader/Workspace";
import MCQQuiz from "@/components/reader/MCQQuiz";
import type { MCQQuestion } from "@/hooks/useAIStudy";

const pages = [
  {
    title: "Transport layer",
    quote:
      "The transport layer connects applications running on different hosts.",
    body: "A port identifies the application that should receive incoming data. A web browser and a mail client can use the network at the same time.",
  },
  {
    title: "Reliable delivery",
    quote: "TCP provides reliable, ordered delivery of a stream of bytes.",
    body: "The receiver acknowledges the data it receives. If the sender detects that data is missing, it retransmits the missing bytes. Sequence numbers help the receiver put the stream back in order.",
  },
  {
    title: "Datagrams",
    quote: "UDP sends datagrams without guaranteeing delivery or order.",
    body: "For a live audio call, a late packet can be less useful than the next packet. Applications using UDP can decide how to handle losses themselves.",
  },
];
const questions: MCQQuestion[] = [
  {
    id: 1,
    question: "Which protocol provides reliable, ordered delivery?",
    options: { A: "UDP", B: "TCP", C: "IP", D: "ARP" },
    correct: "B",
    explanation:
      "TCP uses acknowledgments and retransmissions to recover missing data.",
    sourcePage: 124,
    sourceQuote: pages[1].quote,
    topic: "Reliable delivery",
  },
  {
    id: 2,
    question: "What does UDP send without a delivery guarantee?",
    options: {
      A: "Ordered streams",
      B: "Page numbers",
      C: "Datagrams",
      D: "Web pages",
    },
    correct: "C",
    explanation: "Each UDP datagram can arrive independently or be lost.",
    sourcePage: 125,
    sourceQuote: pages[2].quote,
    topic: "Datagrams",
  },
];
function sampleStudy() {}
export default function Demo() {
  const [page, go] = useState(124);
  const [quote, highlight] = useState("");
  const [quiz, tab] = useState(true);
  useEffect(() => {
    if (location.hash === "#source") highlight(pages[1].quote);
  }, []);
  const section = pages[page - 123];
  function jump(n: number, text = "") {
    go(n);
    highlight(text);
  }
  return (
    <Workspace
      sample
      onStudy={sampleStudy}
      title="Computer Networks"
      page={page}
      source={quote}
      onClear={() => highlight("")}
      toolbar={
        <>
          <span>Sample · {page}</span>
          <Link className="primary" href="/register">
            Sign up
          </Link>
        </>
      }
      contents={
        <>
          <Edition title="Computer Networks" />
          <b>Chapter 3</b>
          {pages.map((p, i) => (
            <button
              data-jump
              key={p.title}
              aria-current={page === i + 123}
              onClick={() => jump(i + 123)}
            >
              3.{i + 1}　{p.title}
            </button>
          ))}
        </>
      }
      tools={
        <>
          <div className="tabs">
            <button aria-pressed={quiz} onClick={() => tab(true)}>
              Quiz
            </button>
            <button aria-pressed={!quiz} onClick={() => tab(false)}>
              Key points
            </button>
          </div>
          <div hidden={!quiz}>
            <MCQQuiz questions={questions} onSource={jump} />
          </div>
          {!quiz && pages.map((p) => <p key={p.title}>{p.quote}</p>)}
        </>
      }
    >
      <article className="sample-page">
        <small>CHAPTER 3　 /　 TRANSPORT LAYER</small>
        <h1>
          3.{page - 122}　{section.title}
        </h1>
        <p>
          Applications exchange data across networks. The choice of transport
          protocol affects how the data arrives.
        </p>
        <p>{quote ? <mark>{section.quote}</mark> : section.quote}</p>
        <p>{section.body}</p>
        {page === 124 && (
          <figure>
            <svg
              viewBox="0 0 480 146"
              aria-label="A sender transmits data and the receiver acknowledges it"
              role="img"
            >
              {[10, 380].map((x) => (
                <g key={x} stroke="#20213e" strokeWidth="2" fill="#edecff">
                  <rect x={x} y="40" width="90" height="60" rx="6" />
                  <path d={`M${x - 6} 107h102`} />
                </g>
              ))}
              <path
                d="M120 55H360l-9 -6m9 6-9 6M360 89H120l9 -6m-9 6 9 6"
                stroke="#4338ed"
                fill="none"
                strokeWidth="3"
              />
              <g textAnchor="middle" fontSize="17">
                <text x="240" y="40">
                  Data segment
                </text>
                <text x="240" y="113">
                  Acknowledgment
                </text>
                <text x="55" y="132">
                  Sender
                </text>
                <text x="425" y="132">
                  Receiver
                </text>
              </g>
            </svg>
            <figcaption>Figure 3.4　Sending and acknowledging data</figcaption>
          </figure>
        )}
        <footer>
          <button disabled={page === 123} onClick={() => jump(page - 1)}>
            ← Previous
          </button>
          {page}
          <button disabled={page === 125} onClick={() => jump(page + 1)}>
            Next →
          </button>
        </footer>
      </article>
    </Workspace>
  );
}
