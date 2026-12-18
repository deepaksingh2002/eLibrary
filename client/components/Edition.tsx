import Link from "next/link";

export function Brand() {
  return (
    <Link href="/" className="brand" aria-label="eLibrary home">
      <svg width="32" height="30" viewBox="0 0 32 30" aria-hidden="true">
        <path fill="#4438ed" d="M1 3 15 8v20L1 23zM31 3 17 8v20l14-5z" />
        <path fill="#827aff" d="m1 3 14 5v6zm30 0L17 8v6z" />
      </svg>
      eLibrary
    </Link>
  );
}

export function Orbits() {
  return (
    <svg viewBox="0 0 320 235" aria-hidden="true" className="orbits">
      <circle cx="148" cy="132" r="72" fill="currentColor" />
      <path
        fill="currentColor"
        opacity=".22"
        d="M322 66A120 120 0 0 0 202 186h120zM0 0a85 85 0 0 1 85 85H0z"
      />
      <g fill="none" stroke="#222435" strokeWidth="1.25">
        <ellipse
          cx="144"
          cy="121"
          rx="183"
          ry="58"
          transform="rotate(18 144 121)"
        />
        <ellipse
          cx="160"
          cy="119"
          rx="49"
          ry="140"
          transform="rotate(33 160 119)"
        />
        <ellipse
          cx="166"
          cy="133"
          rx="211"
          ry="49"
          transform="rotate(-16 166 133)"
        />
      </g>
      <circle cx="234" cy="54" r="9" fill="#789341" />
      <circle cx="42" cy="104" r="6" />
      <circle cx="197" cy="185" r="8" fill="#92ad4b" />
      <circle cx="104" cy="45" r="5" />
    </svg>
  );
}

export function Edition({ title, author }: { title: string; author?: string }) {
  const color = ["#4238ed", "#c46944", "#336760", "#68368b"][
    Array.from(title).reduce((n, c) => n + c.charCodeAt(0), 0) % 4
  ];
  return (
    <div
      className="edition"
      style={{ color: title === "Computer Networks" ? "#4438ed" : color }}
    >
      <b>{title}</b>
      <small>{author || "A study edition"}</small>
      <Orbits />
    </div>
  );
}
