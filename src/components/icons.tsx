export function ArrowLeftIcon() {
  return (
    <svg className="shrink-0" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
      <path
        d="M13 8H3m4.5-4.5L3 8l4.5 4.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PanelIcon() {
  return (
    <svg className="shrink-0" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
      <rect x="1.75" y="2.75" width="12.5" height="10.5" rx="2" stroke="currentColor" strokeWidth="1.4" />
      <path d="M6 3v10" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

/**
 * A folder with a sheet inside. The parent needs the `folder-tile` class: it lifts
 * the folder and slides the sheet up on hover (see globals.css).
 * `add` draws a dashed outline with a plus, for the "new idea" tile.
 */
export function FolderIcon({ add = false }: { add?: boolean }) {
  return (
    <svg
      className={add ? "folder folder-add" : "folder"}
      viewBox="0 0 112 88"
      width="112"
      height="88"
      aria-hidden
      focusable="false"
    >
      <ellipse className="folder-shadow" cx="56" cy="84" rx="42" ry="4" />
      <g className="folder-body">
        <path
          className="folder-back"
          d="M6 14a6 6 0 0 1 6-6h24a6 6 0 0 1 4.6 2.2L46 17h54a6 6 0 0 1 6 6v53a6 6 0 0 1-6 6H12a6 6 0 0 1-6-6z"
        />
        {!add && <rect className="folder-sheet" x="16" y="22" width="80" height="50" rx="4" />}
        <path
          className="folder-front"
          d="M6 34a6 6 0 0 1 6-6h88a6 6 0 0 1 6 6v42a6 6 0 0 1-6 6H12a6 6 0 0 1-6-6z"
        />
        {add && <path className="folder-plus" d="M56 46v22M45 57h22" />}
      </g>
    </svg>
  );
}
