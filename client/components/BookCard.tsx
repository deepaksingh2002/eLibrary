import {Edition} from "./Edition";
import Image from "next/image";
import Link from "next/link";
import { Book } from "../types";
import { Badge } from "./ui/Badge";

interface BookCardProps {
  book: Book;
}

export const BookCard: React.FC<BookCardProps> = ({ book }) => {
  return (
    <Link href={`/book/${book._id}`} className="group block focus:outline-none focus:ring-2 focus:ring-blue-500 rounded-xl">
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow">
        <div className="aspect-[3/4] relative w-full bg-gray-200">
          {book.coverUrl ? (
            <Image
              src={book.coverUrl}
              alt={`Cover of ${book.title}`}
              fill
              className="object-cover"
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
            />
          ) : (
            <Edition title={book.title} author={book.author}/>
          )}
        </div>
        
        <div className="p-4">
          <h3 className="font-semibold text-gray-900 line-clamp-2" title={book.title}>
            {book.title}
          </h3>
          <p className="text-sm text-gray-500 mt-1 line-clamp-1" title={book.author}>
            {book.author}
          </p>
          
          <div className="mt-2 text-left">
            <Badge variant="info">{book.genre}</Badge>
          </div>
          
          <div className="mt-3 flex items-center justify-between text-sm">
            <div className="text-yellow-500 font-medium">
              ★ {book.avgRating.toFixed(1)}
            </div>
            <div className="text-gray-500">
              <span className="sr-only">Downloads: </span>
              {book.downloads} ↓
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
};
