import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import binary from "@sparticuz/chromium";
import { setTimeout as wait } from "node:timers/promises";
const base = "http://127.0.0.1:3436";
const server = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "3436"],
  { stdio: "inherit" },
);
const book = {
  _id: "0",
  title: "Computer Networks",
  author: "A. Singh",
  genre: "Computer Science",
  avgRating: 4.5,
  totalReviews: 4,
  downloads: 12,
  description: "A study guide",
  tags: [],
  extractionStatus: "ready",
  pageCount: 2,
  status: "published",
  language: "en",
};
const user = {
  totalBooksRead: 2,
  totalMinutesRead: 120,
  longestStreak: 5,
  isActiveToday: true,
  id: "12",
  name: "Demo Student",
  email: "test@example.org",
  role: "user",
  preferences: { genres: [], language: "en" },
  streak: 2,
  monthlyGoal: 4,
};
const fixture = {
  keyPoints: {
    chapters: [
      {
        number: 1,
        title: "Protocols",
        points: ["TCP delivers ordered bytes."],
      },
    ],
  },
  byStatus: {},
  hasPdf: true,
  isReady: true,
  weeklyActivity: [{ date: "2026-12-18", sessions: 2 }],
  goalProgress: {
    goal: 4,
    booksCompletedThisMonth: 2,
    percentage: 50,
    isGoalSet: true,
  },
  books: [book],
  total: 1,
  page: 1,
  totalPages: 1,
  book,
  reviews: [],
  recommendations: [],
  similarBooks: [],
  progress: { progress: 0, bookmarks: [], sessions: [] },
  extractionStatus: "ready",
  basedOnPDF: true,
  chapterIndex: {
    chapters: [
      { number: 1, title: "Networks", startPage: 1, endPage: 1 },
      { number: 2, title: "Binary Search", startPage: 2, endPage: 2 },
    ],
  },
  questions: [
    {
      id: 1,
      question: "Which protocol is reliable?",
      options: { A: "UDP", B: "TCP", C: "IP", D: "ARP" },
      correct: "B",
      explanation: "TCP provides reliable delivery.",
      topic: "Networks",
      sourcePage: 1,
      sourceQuote: "A transport protocol delivers data between applications.",
    },
  ],
  continueReading: [{ _id: "r", bookId: book, progress: 50 }],
  recentActivity: [],
  recentlyCompleted: [],
  user,
};
let browser;
try {
  for (let i = 0; i < 60; i++) {
    if (await fetch(base).catch(() => null)) break;
    await wait(250);
  }
  browser = await chromium.launch({
    executablePath: await binary.executablePath(),
    args: ["--no-sandbox"],
  });
  for (const mobile of [false, true]) {
    const p = await browser.newPage({
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1440, height: 900 },
    });
    const errors = [],
      writes = [],
      bookmarks = [];
    let offline = true;
    let failQuiz = true;
    p.setDefaultTimeout(7000);
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e.message);
    });
    await p.route("**/api/**", (r) => {
      const req = r.request(),
        url = new URL(req.url());
      if (url.pathname.endsWith("/pdf"))
        return r.fulfill({
          path: "../server/tests/mixed.pdf",
          contentType: "application/pdf",
        });
      if (failQuiz && url.pathname.endsWith("/mcq")) {
        failQuiz = false;
        return r.fulfill({ status: 503, json: { message: "Try again" } });
      }
      if (offline)
        return r.fulfill({ status: 503, json: { message: "Offline" } });
      if (req.method() === "PATCH") writes.push(req.postDataJSON());
      if (url.pathname.endsWith("/bookmarks") && req.method() === "POST")
        bookmarks.push({ _id: "b", ...req.postDataJSON() });
      return r.fulfill({
        json: { ...fixture, progress: { ...fixture.progress, bookmarks } },
      });
    });
    const click = (name) =>
      p.locator("button:visible").filter({ hasText: name }).first().click();
    const visible = (selector) => p.locator(selector).first().waitFor();
    const check = async (name) => {
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        name + " overflow",
      );
      if (process.env.SNAP)
        await p.screenshot({
          path: "/tmp/" + (mobile ? "m" : "d") + name + ".png",
        });
      console.log(mobile ? "mobile" : "desktop", name);
    };
    try {
      await p.goto(base);
      await visible(".sample-card");
      await p.getByText("Retry library").waitFor();
      offline = false;
      await click("Retry library");
      await visible('a[href="/book/0"]');
      await click("TCP");
      await p
        .getByText(/Correct\./)
        .first()
        .waitFor();
      await check("home");
      await p.locator(".sample-card a").click();
      await visible(".excerpt");
      assert.ok((await p.locator(".paper").boundingBox()).width > 300);
      if (mobile) await click("Study tools");
      assert.ok((await p.locator(".tools").boundingBox()).width >= 320);
      await check("demo");
      const answer = async (n) => {
        await p.locator(".option").nth(n).click();
        await click("Check answer");
      };
      await answer(0);
      await click("View source");
      await visible(".excerpt");
      assert.ok((await p.locator(".paper").boundingBox()).width > 300);
      if (mobile) await click("Study tools");
      await click("Key points");
      await click(/^Quiz$/);
      await click("Next question");
      await answer(2);
      await click("See results");
      await p.getByText("1 of 2 correct").waitFor();
      await click("Retry missed");
      await answer(1);
      await click("See results");
      await p.getByText("1 of 1 correct").waitFor();
      await click("Restart full");
      await p.getByText("Question 1 of 2").waitFor();
      if (!mobile) {
        const split = p.getByRole("separator");
        await split.press("ArrowLeft");
        assert.equal(await split.getAttribute("aria-valuenow"), "406");
      }
      await p.goto(base + "/search");
      assert.equal(await p.locator(".filter-toggle").isVisible(), mobile);
      if (mobile) await click("Filters and sort");
      await visible("#genre-filter");
      await check("search");
      await p.addInitScript(
        (user) =>
          localStorage.setItem(
            "elibrary-auth",
            JSON.stringify({
              state: { user, accessToken: "demo" },
              version: 0,
            }),
          ),
        user,
      );
      await p.goto(base + "/dashboard");
      await visible(".resume");
      await check("dashboard");
      await p.locator(".resume .primary").click();
      await p.waitForFunction(
        () => document.querySelector("canvas")?.width > 300,
      );
      if (mobile) await click(/contents/i);
      await click("Save this page");
      await p.getByText("Page saved").waitFor();
      await click("Binary Search");
      await visible('canvas[aria-label="PDF page 2"]');
      await p
        .waitForRequest(
          (r) => r.method() === "PATCH" && r.postDataJSON().lastPage === 2,
        )
        .catch(() => assert.ok(writes.some((w) => w.lastPage === 2)));
      await click("Study tools");
      await click("Retry quiz");
      await visible(".option");
      assert.equal(await p.locator(".chapter-picker select").inputValue(), "2");
      await p.locator(".chapter-picker select").selectOption("");
      await answer(1);
      await check("reader");
      await click(/^Key points$/);
      await p.getByText("TCP delivers ordered bytes.").first().waitFor();
      await click(/^Quiz$/);
      await click("View source");
      await visible(".excerpt");
      assert.ok((await p.locator(".paper").boundingBox()).width > 300);
      await visible('canvas[aria-label="PDF page 1"]');
      if (mobile) await click("Study tools");
      await click("See results");
      await p.getByText("1 of 1 correct").waitFor();
      assert.equal(await p.locator(".chapter-picker select").inputValue(), "");
      assert.deepEqual(errors, []);
      console.log("Passed");
    } catch (e) {
      console.error(
        p.url(),
        (await p.locator("body").innerText()).slice(0, 600),
      );
      throw e;
    }
    await p.close();
  }
} finally {
  await browser?.close();
  server.kill();
}
