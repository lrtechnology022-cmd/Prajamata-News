import Link from "next/link";
import { Clock } from "lucide-react";
import { timeAgo } from "@/lib/format";
import type { ArticleMeta, Category, Photo } from "@/lib/types";

export function Cover({ photo, alt, className = "" }: { photo: Photo | null; alt: string; className?: string }) {
  if (photo?.url) return <img src={photo.url} alt={alt} loading="lazy" className={`card-img h-full w-full object-cover ${className}`} />;
  return (
    <div className={`card-img flex h-full w-full items-center justify-center bg-gradient-to-br from-brand to-brand-dark ${className}`}>
      <span className="headline text-2xl font-bold text-white/85">ପ୍ରଜାମତ</span>
    </div>
  );
}

function CatLabel({ cat, light }: { cat?: Category; light?: boolean }) {
  if (!cat) return null;
  return (
    <span className={`text-xs font-bold uppercase tracking-wide ${light ? "text-white" : "text-brand"}`}>
      {cat.name}
    </span>
  );
}

const when = (a: ArticleMeta) => a.publishedAt ?? a.updatedAt;

/** Big lead story with the headline over the photo. */
export function HeroCard({ a, cat }: { a: ArticleMeta; cat?: Category }) {
  return (
    <Link href={`/news/${a.id}`} className="group relative block overflow-hidden rounded-xl bg-ink shadow-lg">
      <div className="aspect-[16/10] md:aspect-[16/9]">
        <Cover photo={a.cover} alt={a.title} className="opacity-90" />
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-5 md:p-7">
        {cat && <span className="mb-3 inline-block rounded bg-brand px-2.5 py-1 text-xs font-bold text-white">{cat.name}</span>}
        <h2 className="headline text-2xl font-bold text-white md:text-4xl">{a.title}</h2>
        {a.summary && <p className="mt-2 hidden text-white/80 line-clamp-2 md:block">{a.summary}</p>}
        <p className="mt-3 flex items-center gap-1.5 text-xs text-white/70">
          <Clock className="h-3.5 w-3.5" /> {timeAgo(when(a))} · {a.authorName}
        </p>
      </div>
    </Link>
  );
}

/** Photo on top, headline and summary below. */
export function StandardCard({ a, cat, showSummary = true }: { a: ArticleMeta; cat?: Category; showSummary?: boolean }) {
  return (
    <Link href={`/news/${a.id}`} className="group block">
      <div className="aspect-[16/10] overflow-hidden rounded-lg bg-gray-100">
        <Cover photo={a.cover} alt={a.title} />
      </div>
      <div className="mt-3">
        <CatLabel cat={cat} />
        <h3 className="headline mt-1 text-lg font-bold text-ink line-clamp-2 group-hover:text-brand">{a.title}</h3>
        {showSummary && a.summary && <p className="mt-1.5 text-sm text-gray-600 line-clamp-2">{a.summary}</p>}
        <p className="mt-2 flex items-center gap-1.5 text-xs text-gray-500">
          <Clock className="h-3.5 w-3.5" /> {timeAgo(when(a))}
        </p>
      </div>
    </Link>
  );
}

/** Small thumbnail on the left, headline on the right. */
export function CompactCard({ a, cat, index }: { a: ArticleMeta; cat?: Category; index?: number }) {
  return (
    <Link href={`/news/${a.id}`} className="group flex gap-3 py-3">
      {index !== undefined ? (
        <span className="headline w-8 shrink-0 text-3xl font-bold text-brand/25">{index}</span>
      ) : (
        <div className="h-20 w-28 shrink-0 overflow-hidden rounded-md bg-gray-100">
          <Cover photo={a.cover} alt={a.title} />
        </div>
      )}
      <div className="min-w-0">
        <CatLabel cat={cat} />
        <h4 className="headline font-semibold leading-snug text-ink line-clamp-3 group-hover:text-brand">{a.title}</h4>
        <p className="mt-1 text-xs text-gray-500">{timeAgo(when(a))}</p>
      </div>
    </Link>
  );
}

export function SectionTitle({ title, href, sub }: { title: string; href?: string; sub?: string }) {
  return (
    <div className="mb-5 flex items-end justify-between border-b-2 border-ink/90">
      <h2 className="headline relative -mb-0.5 border-b-4 border-brand pb-2 text-2xl font-bold text-ink">
        {title}
        {sub && <span className="ml-2 align-middle font-sans text-xs font-medium uppercase tracking-wider text-gray-400">{sub}</span>}
      </h2>
      {href && (
        <Link href={href} className="pb-2 text-sm font-semibold text-brand hover:underline">
          ଆହୁରି ପଢ଼ନ୍ତୁ →
        </Link>
      )}
    </div>
  );
}

export function EmptyState({ title, text }: { title: string; text?: string }) {
  return (
    <div className="rounded-xl border-2 border-dashed border-gray-200 bg-paper px-6 py-14 text-center">
      <p className="headline text-xl font-bold text-ink">{title}</p>
      {text && <p className="mt-2 text-sm text-gray-500">{text}</p>}
    </div>
  );
}
