"use client";

import { SampleCard } from "@/components/SampleCard";
import Link from "next/link";

import { ReadingProgress, Book } from "../../types";
import { BookCard } from "../../components/BookCard";
import { Spinner } from "../../components/ui/Spinner";
import { useAuthStore } from "../../store/authStore";
import { RecommendationsShelf } from "../../components/RecommendationsShelf";
import Image from "next/image";
import {
  useGetBooksQuery,
  useGetDashboardQuery,
} from "../../store/services/api";

const ContinueReadingCard = ({
  progressItem,
}: {
  progressItem: ReadingProgress & { bookId: Book };
}) => {
  const { bookId: book, progress } = progressItem;
  return (
    <Link href={`/book/${book._id}`} className="block w-36 flex-shrink-0 group">
      <div className="relative aspect-[3/4] w-full rounded-lg overflow-hidden bg-gray-100 mb-2 border border-gray-200 group-hover:border-blue-400 transition-colors">
        {book.coverUrl ? (
          <Image
            src={book.coverUrl}
            alt={book.title}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 50vw, 20vw"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-400 text-xs">
            No Cover
          </div>
        )}
      </div>
      <h3 className="text-xs font-medium text-gray-900 line-clamp-2 leading-tight">
        {book.title}
      </h3>
      <div className="mt-1.5">
        <div className="h-1 bg-gray-200 rounded w-full overflow-hidden">
          <div
            className="bg-blue-500 h-full rounded"
            style={{ width: `${Math.min(100, progress)}%` }}
          />
        </div>
        <p className="text-[10px] text-gray-400 mt-1">
          {Math.round(progress)}% complete
        </p>
      </div>
    </Link>
  );
};

export default function HomePage() {
  const { data, isLoading, isError, refetch } = useGetBooksQuery({
    page: 1,
    limit: 12,
    status: "published",
  });
  const { user } = useAuthStore();

  const { data: dashData } = useGetDashboardQuery(undefined, { skip: !user });
  const continueReading: Array<ReadingProgress & { bookId: Book }> =
    dashData?.continueReading ?? [];

  return (
    <div className="landing">
      <section className="intro">
        <div>
          <span className="eyebrow">AI study workspace</span>
          <h1>
            Turn your PDFs
            <br /> into <em>practice.</em>
          </h1>
          <p>
            Read a chapter, test yourself, and check each answer against the
            original page.
          </p>
          <div className="actions">
            <Link className="primary" href={user ? "/dashboard" : "/register"}>
              {user ? "My dashboard" : "Start learning"} →
            </Link>
            <Link className="secondary" href="/demo">
              Try a sample ↗
            </Link>
          </div>
        </div>
        <SampleCard />
      </section>
      <section className="process">
        <h2>From reading to recall</h2>
        <div>
          {[
            [
              "Open a PDF",
              "Pick a book from the library or resume your last page.",
            ],
            [
              "Practice a chapter",
              "Choose a section and answer one question at a time.",
            ],
            ["Review the source", "Jump back to the page behind each answer."],
          ].map(([title, copy], i) => (
            <article key={title}>
              <span>0{i + 1}</span>
              <h3>{title}</h3>
              <p>{copy}</p>
            </article>
          ))}
        </div>
      </section>
      {user && (
        <section className="max-w-7xl mx-auto px-4 py-8">
          <RecommendationsShelf
            title="Recommended for You"
            showRefresh={false}
          />
        </section>
      )}

      {user && continueReading.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 pb-8">
          <h2 className="font-bold text-xl text-gray-900 mb-4">
            Continue Reading
          </h2>
          <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide">
            {continueReading
              .filter((item) => item.bookId)
              .map((prog) => (
                <ContinueReadingCard key={prog._id} progressItem={prog} />
              ))}
          </div>
        </section>
      )}

      <section className="mx-auto max-w-7xl px-4 py-12">
        <h2 className="mb-6 text-2xl font-bold text-gray-900">Browse Books</h2>

        {isLoading ? (
          <div className="flex justify-center py-20">
            <Spinner size="lg" />
          </div>
        ) : isError ? (
          <div className="py-20 text-center text-red-500">
            <p>The catalogue is temporarily unavailable.</p>
            <button className="secondary" onClick={() => refetch()}>
              Retry library
            </button>
          </div>
        ) : !data?.books || data.books.length === 0 ? (
          <div className="py-20 text-center">
            <div className="mb-4 inline-flex h-24 w-24 items-center justify-center rounded-full bg-gray-100">
              <svg
                className="h-10 w-10 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-gray-900">
              No books found
            </h3>
            <p className="mt-1 text-gray-500">
              Check back later for new additions.
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {data.books.map((book) => (
                <BookCard key={book._id} book={book} />
              ))}
            </div>
            <div className="mt-8">
              <Link
                href="/search"
                className="font-medium text-blue-600 hover:text-blue-700"
              >
                View all books →
              </Link>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
