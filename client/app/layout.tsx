import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "./Providers";
import { ToastContainer } from "../components/ui/Toast";

export const metadata: Metadata = {
  title: {
    default: "eLibrary | PDF Reader and Chapter Quizzes",
    template: "%s | eLibrary",
  },
  description:
    "Read PDFs, save your place and practice with AI-generated chapter quizzes. Check answers against passages from the original PDF.",
  keywords: ["PDF reader", "chapter quizzes", "study tools", "OCR", "digital library"],
  authors: [{ name: "eLibrary" }],
  openGraph: {
    type: "website",
    title: "eLibrary | PDF Reader and Chapter Quizzes",
    description: "Read a chapter, try a quiz and jump back to the source page.",
    siteName: "eLibrary",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body suppressHydrationWarning>
        <Providers>
          {children}
          <ToastContainer />
        </Providers>
      </body>
    </html>
  );
}
