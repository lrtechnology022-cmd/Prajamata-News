import Link from "next/link";
import type { ArticleMeta } from "@/lib/types";

export default function Ticker({ items, extra }: { items: ArticleMeta[]; extra: string }) {
  const entries = [...(extra ? [{ id: "", title: extra }] : []), ...items.map((a) => ({ id: a.id, title: a.title }))];
  if (entries.length === 0) return null;
  const loop = [...entries, ...entries];
  const duration = `${Math.max(25, entries.length * 9)}s`;
  return (
    <div className="border-b border-gray-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-stretch overflow-hidden">
        <span className="relative z-10 flex shrink-0 items-center gap-2 bg-ink px-4 py-2 text-sm font-bold text-white">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-brand" />
          </span>
          ବ୍ରେକିଂ
        </span>
        <div className="relative flex-1 overflow-hidden">
          <div className="ticker-track flex w-max items-center py-2" style={{ "--ticker-duration": duration } as React.CSSProperties}>
            {loop.map((e, i) => {
              const inner = (
                <>
                  <span className="mr-3 text-brand">◆</span>
                  {e.title}
                </>
              );
              return e.id ? (
                <Link key={i} href={`/news/${e.id}`} className="flex items-center whitespace-nowrap px-6 text-sm font-medium hover:text-brand">
                  {inner}
                </Link>
              ) : (
                <span key={i} className="flex items-center whitespace-nowrap px-6 text-sm font-medium">
                  {inner}
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
