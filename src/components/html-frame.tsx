"use client";

import { useEffect, useImperativeHandle, useMemo, useRef, useState, useSyncExternalStore, type Ref } from "react";
import { parseFrameOutline, prefersReducedMotion, type OutlineItem } from "@/lib/outline";
import { LoaderPane } from "./spinner";
import type { ViewerHandle } from "./viewer-handle";

/** Hide the loader even if the page never finishes loading (for example, a hung external script). */
const LOADER_TIMEOUT_MS = 20_000;

const noSubscribe = () => () => {};
/** False while rendering on the server and during hydration, true afterwards in the browser. */
function useIsClient(): boolean {
  return useSyncExternalStore(noSubscribe, () => true, () => false);
}

/**
 * Runs inside the sandboxed frame.
 * - Fragment links (#section) would otherwise navigate the srcdoc frame, and external
 *   links would replace the artifact, so both are handled here.
 * - It reports the page's headings and reading position to the app, and scrolls to a
 *   heading when asked. Only plain data crosses the boundary.
 */
const BRIDGE = `<script>
(function () {
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest && e.target.closest("a[href]");
    if (!a) return;
    var href = a.getAttribute("href") || "";
    if (href.charAt(0) === "#") {
      e.preventDefault();
      var id = decodeURIComponent(href.slice(1));
      var el = id ? document.getElementById(id) : document.documentElement;
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    } else if (/^https?:/i.test(href)) {
      e.preventDefault();
      window.open(href, "_blank", "noopener,noreferrer");
    }
  });

  var SEL = "h1,h2,h3,h4";
  var lastOutline = "";
  var lastActive = -2;
  var queued = false;
  var mutationTimer = 0;

  function heads() { return document.querySelectorAll(SEL); }
  function shown(el) { return el.getClientRects().length > 0; }

  function sendOutline() {
    var out = [];
    var hs = heads();
    for (var i = 0; i < hs.length && out.length < 300; i++) {
      var text = (hs[i].textContent || "").replace(/\\s+/g, " ").trim();
      if (!text) continue;
      out.push({ index: i, level: +hs[i].tagName.charAt(1), text: text.slice(0, 120) });
    }
    var key = JSON.stringify(out);
    if (key === lastOutline) return;
    lastOutline = key;
    parent.postMessage({ type: "ib-outline", items: out }, "*");
  }

  function sendActive() {
    queued = false;
    var hs = heads();
    var current = -1;
    var firstShown = -1;
    var lastShown = -1;
    for (var i = 0; i < hs.length; i++) {
      if (!shown(hs[i])) continue;
      if (firstShown < 0) firstShown = i;
      lastShown = i;
      if (hs[i].getBoundingClientRect().top <= 80) current = i;
    }
    var atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
    if (atBottom && window.scrollY > 0) current = lastShown;
    if (current < 0) current = firstShown;
    if (current === lastActive) return;
    lastActive = current;
    parent.postMessage({ type: "ib-active", index: current }, "*");
  }

  function queueActive() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(sendActive);
  }

  function refresh() { sendOutline(); sendActive(); }

  function init() {
    refresh();
    setTimeout(refresh, 500);
    setTimeout(refresh, 2000);
  }

  document.addEventListener("scroll", queueActive, true);
  window.addEventListener("resize", queueActive);
  window.addEventListener("load", init);
  window.addEventListener("message", function (e) {
    var d = e.data;
    if (e.source !== parent || !d || d.type !== "ib-scroll") return;
    var el = heads()[d.index | 0];
    if (el) el.scrollIntoView({ behavior: d.smooth ? "smooth" : "auto", block: "start" });
  });
  if (window.MutationObserver && document.body) {
    new MutationObserver(function () {
      clearTimeout(mutationTimer);
      mutationTimer = setTimeout(refresh, 300);
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
</script>`;

function withBridge(html: string): string {
  const idx = html.search(/<\/body\s*>/i);
  return idx === -1 ? html + BRIDGE : html.slice(0, idx) + BRIDGE + html.slice(idx);
}

/**
 * Renders untrusted HTML. The sandbox has no allow-same-origin, so the page gets
 * an opaque origin: it cannot read this app's cookies, storage or API.
 */
export function HtmlFrame({
  html,
  title,
  ref,
  onOutline,
  onActive,
}: {
  html: string;
  title: string;
  ref?: Ref<ViewerHandle>;
  onOutline: (items: OutlineItem[]) => void;
  onActive: (index: number) => void;
}) {
  const doc = useMemo(() => withBridge(html), [html]);
  const frame = useRef<HTMLIFrameElement>(null);
  // The frame is only mounted in the browser. A frame sent in the server HTML can finish
  // loading before React attaches onLoad, which would leave the loader up forever.
  const mounted = useIsClient();
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setLoaded(true), LOADER_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      scrollToHeading(index: number) {
        frame.current?.contentWindow?.postMessage(
          { type: "ib-scroll", index, smooth: !prefersReducedMotion() },
          "*",
        );
      },
    }),
    [],
  );

  useEffect(() => {
    function onMessage(e: MessageEvent) {
      // Only this frame, and only well-formed data: the page inside is untrusted.
      if (e.source !== frame.current?.contentWindow) return;
      const data: unknown = e.data;
      if (!data || typeof data !== "object") return;
      const msg = data as Record<string, unknown>;
      if (msg.type === "ib-outline") onOutline(parseFrameOutline(msg.items));
      else if (msg.type === "ib-active" && Number.isInteger(msg.index)) onActive(msg.index as number);
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [onOutline, onActive]);

  return (
    <div className="relative h-full w-full">
      {mounted && (
        <iframe
          ref={frame}
          title={title}
          srcDoc={doc}
          sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
          referrerPolicy="no-referrer"
          onLoad={() => setLoaded(true)}
          className="block h-full w-full border-0 bg-white"
        />
      )}
      {!loaded && <LoaderPane label="Rendering HTML" />}
    </div>
  );
}
