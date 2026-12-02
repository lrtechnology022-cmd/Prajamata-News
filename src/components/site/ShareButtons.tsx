"use client";

import { useState } from "react";
import { Check, Link2, Share2 } from "lucide-react";
import { FacebookIcon, WhatsappIcon, XIcon } from "./BrandIcons";

export default function ShareButtons({ title, path }: { title: string; path: string }) {
  const [copied, setCopied] = useState(false);
  const url = () => (typeof window === "undefined" ? path : new URL(path, window.location.origin).toString());
  const open = (href: string) => window.open(href, "_blank", "noopener,noreferrer,width=640,height=560");
  const btn = "flex h-9 w-9 items-center justify-center rounded-full text-white transition hover:scale-110";

  return (
    <div className="flex items-center gap-2">
      <span className="mr-1 text-xs font-semibold text-gray-500">ସେୟାର:</span>
      <button aria-label="Share on WhatsApp" className={`${btn} bg-[#25d366]`} onClick={() => open(`https://wa.me/?text=${encodeURIComponent(`${title}\n${url()}`)}`)}>
        <WhatsappIcon className="h-4 w-4" />
      </button>
      <button aria-label="Share on Facebook" className={`${btn} bg-[#1877f2]`} onClick={() => open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url())}`)}>
        <FacebookIcon className="h-4 w-4" />
      </button>
      <button
        aria-label="Share on X"
        className={`${btn} bg-black`}
        onClick={() => open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url())}`)}
      >
        <XIcon className="h-4 w-4" />
      </button>
      <button
        aria-label="Copy link"
        className={`${btn} bg-gray-700`}
        onClick={async () => {
          await navigator.clipboard.writeText(url());
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        }}
      >
        {copied ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}
      </button>
      <button
        aria-label="More sharing options"
        className={`${btn} bg-brand sm:hidden`}
        onClick={() => navigator.share?.({ title, url: url() }).catch(() => {})}
      >
        <Share2 className="h-4 w-4" />
      </button>
    </div>
  );
}
