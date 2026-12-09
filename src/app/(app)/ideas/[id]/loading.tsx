import { LoaderPane } from "@/components/spinner";

/** Shown while the server loads and decompresses an idea's files. */
export default function Loading() {
  return (
    <div className="relative h-full">
      <LoaderPane label="Opening your file" />
    </div>
  );
}
