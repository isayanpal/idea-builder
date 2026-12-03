import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-3 p-6 text-center">
      <h1 className="text-xl font-semibold">Not found</h1>
      <p className="text-mut">That idea or file does not exist.</p>
      <Link href="/" className="btn btn-primary">
        Back to library
      </Link>
    </div>
  );
}
