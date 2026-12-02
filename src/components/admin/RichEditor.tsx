"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlignCenter,
  AlignLeft,
  Bold,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Loader2,
  Minus,
  Quote,
  Redo2,
  Strikethrough,
  Underline,
  Undo2,
  Video,
} from "lucide-react";
import { uploadImage } from "@/lib/client-api";

function youtubeId(url: string): string | null {
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/);
  return m ? m[1] : null;
}

const TOOLS: { Icon: React.ComponentType<{ className?: string }>; title: string; cmd?: string; value?: string }[] = [
  { Icon: Bold, title: "Bold", cmd: "bold" },
  { Icon: Italic, title: "Italic", cmd: "italic" },
  { Icon: Underline, title: "Underline", cmd: "underline" },
  { Icon: Strikethrough, title: "Strike through", cmd: "strikeThrough" },
  { Icon: Heading2, title: "Heading", cmd: "formatBlock", value: "<h2>" },
  { Icon: Heading3, title: "Sub-heading", cmd: "formatBlock", value: "<h3>" },
  { Icon: Quote, title: "Quote", cmd: "formatBlock", value: "<blockquote>" },
  { Icon: List, title: "Bullet list", cmd: "insertUnorderedList" },
  { Icon: ListOrdered, title: "Numbered list", cmd: "insertOrderedList" },
  { Icon: AlignLeft, title: "Normal paragraph", cmd: "formatBlock", value: "<p>" },
  { Icon: AlignCenter, title: "Center", cmd: "justifyCenter" },
  { Icon: Minus, title: "Divider line", cmd: "insertHorizontalRule" },
  { Icon: LinkIcon, title: "Add link" },
  { Icon: ImagePlus, title: "Insert photo" },
  { Icon: Video, title: "Embed YouTube video" },
  { Icon: Undo2, title: "Undo", cmd: "undo" },
  { Icon: Redo2, title: "Redo", cmd: "redo" },
];

export default function RichEditor({ initial, onChange }: { initial: string; onChange: (html: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const savedRange = useRef<Range | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (ref.current) ref.current.innerHTML = initial;
    document.execCommand("defaultParagraphSeparator", false, "p");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const emit = () => onChange(ref.current?.innerHTML ?? "");
  const saveSelection = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount && ref.current?.contains(sel.anchorNode)) savedRange.current = sel.getRangeAt(0).cloneRange();
  };
  const restoreSelection = () => {
    ref.current?.focus();
    const sel = window.getSelection();
    if (savedRange.current && sel) {
      sel.removeAllRanges();
      sel.addRange(savedRange.current);
    }
  };
  const exec = (cmd: string, value?: string) => {
    restoreSelection();
    document.execCommand(cmd, false, value);
    saveSelection();
    emit();
  };

  const runTool = (title: string) => {
    switch (title) {
      case "Add link": {
        const url = window.prompt("Link address (https://…)");
        if (url) exec("createLink", /^https?:\/\//.test(url) ? url : `https://${url}`);
        return;
      }
      case "Insert photo":
        saveSelection();
        fileRef.current?.click();
        return;
      case "Embed YouTube video": {
        const url = window.prompt("YouTube video link");
        if (!url) return;
        const id = youtubeId(url);
        if (!id) return window.alert("That doesn't look like a YouTube link.");
        exec(
          "insertHTML",
          `<p><iframe src="https://www.youtube-nocookie.com/embed/${id}" frameborder="0" allowfullscreen allow="accelerometer; encrypted-media; picture-in-picture"></iframe></p><p><br></p>`,
        );
        return;
      }
      default: {
        const t = TOOLS.find((x) => x.title === title);
        if (t?.cmd) exec(t.cmd, t.value);
      }
    }
  };

  const onPickImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadImage(file);
      const caption = window.prompt("Photo caption (optional)") ?? "";
      const safe = caption.replace(/[<>&"]/g, "");
      exec("insertHTML", `<figure><img src="${url}" alt="${safe}">${safe ? `<figcaption>${safe}</figcaption>` : ""}</figure><p><br></p>`);
    } catch (err) {
      window.alert((err as Error).message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="overflow-hidden rounded-xl border border-gray-300 bg-white focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15">
      <div className="sticky top-0 z-10 flex flex-wrap gap-0.5 border-b border-gray-200 bg-gray-50 p-1.5">
        {TOOLS.map(({ Icon, title }) => (
          <button
            key={title}
            type="button"
            title={title}
            aria-label={title}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runTool(title)}
            className="flex h-8 w-8 items-center justify-center rounded text-gray-600 hover:bg-white hover:text-brand hover:shadow-sm"
          >
            <Icon className="h-4 w-4" />
          </button>
        ))}
        {uploading && (
          <span className="flex items-center gap-1 px-2 text-xs text-gray-500">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Uploading photo…
          </span>
        )}
      </div>
      <div
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        data-placeholder="Write the full news here… (ଏଠାରେ ଖବର ଲେଖନ୍ତୁ)"
        className="editor-area news-body min-h-[420px] px-5 py-4"
        onInput={emit}
        onBlur={() => {
          saveSelection();
          emit();
        }}
        onKeyUp={saveSelection}
        onMouseUp={saveSelection}
        onPaste={(e) => {
          // Paste as clean text so formatting from Word/WhatsApp doesn't break the page.
          e.preventDefault();
          const text = e.clipboardData.getData("text/plain");
          document.execCommand("insertText", false, text);
          emit();
        }}
      />
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onPickImage} />
    </div>
  );
}
