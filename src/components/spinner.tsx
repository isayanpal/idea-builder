/** Small ring spinner. Inherits the text colour, so it works on any button or pane. */
export function Spinner({ size = 16 }: { size?: number }) {
  return <span aria-hidden className="spinner" style={{ width: size, height: size }} />;
}

/**
 * Fills the nearest positioned parent with a spinner and a label.
 * It fades in after a short delay, so work that finishes quickly never flashes it.
 */
export function LoaderPane({ label }: { label: string }) {
  return (
    <div role="status" aria-live="polite" className="loader-pane">
      <span className="text-acc">
        <Spinner size={28} />
      </span>
      <span>{label}</span>
    </div>
  );
}
