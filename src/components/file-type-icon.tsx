import {
  File,
  FileArchive,
  FileAudio,
  FileCode,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileVideo,
  Presentation,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

type Kind = { icon: LucideIcon; className: string };

const KINDS: Record<string, Kind> = {
  pdf: { icon: FileText, className: "bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300" },
  doc: { icon: FileText, className: "bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-300" },
  sheet: { icon: FileSpreadsheet, className: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300" },
  slides: { icon: Presentation, className: "bg-orange-50 text-orange-600 dark:bg-orange-500/10 dark:text-orange-300" },
  image: { icon: FileImage, className: "bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-300" },
  archive: { icon: FileArchive, className: "bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-300" },
  code: { icon: FileCode, className: "bg-slate-100 text-slate-700 dark:bg-slate-500/15 dark:text-slate-200" },
  video: { icon: FileVideo, className: "bg-pink-50 text-pink-600 dark:bg-pink-500/10 dark:text-pink-300" },
  audio: { icon: FileAudio, className: "bg-cyan-50 text-cyan-600 dark:bg-cyan-500/10 dark:text-cyan-300" },
  other: { icon: File, className: "bg-slate-100 text-slate-500 dark:bg-slate-500/15 dark:text-slate-300" },
};

const EXT: Record<string, keyof typeof KINDS> = {
  pdf: "pdf",
  doc: "doc", docx: "doc", odt: "doc", rtf: "doc", txt: "doc", md: "doc", tex: "doc",
  xls: "sheet", xlsx: "sheet", csv: "sheet", ods: "sheet",
  ppt: "slides", pptx: "slides", key: "slides", odp: "slides",
  png: "image", jpg: "image", jpeg: "image", gif: "image", webp: "image", svg: "image", heic: "image",
  zip: "archive", rar: "archive", "7z": "archive", tar: "archive", gz: "archive",
  js: "code", ts: "code", tsx: "code", jsx: "code", py: "code", ipynb: "code", java: "code",
  c: "code", cpp: "code", cs: "code", go: "code", rs: "code", php: "code", html: "code", css: "code",
  sql: "code", json: "code", r: "code", m: "code",
  mp4: "video", mov: "video", webm: "video", avi: "video",
  mp3: "audio", wav: "audio", m4a: "audio",
};

export function fileExt(name: string) {
  const i = name.lastIndexOf(".");
  return i > 0 ? name.slice(i + 1).toLowerCase() : "";
}

export function FileTypeIcon({ name, className }: { name: string; className?: string }) {
  const ext = fileExt(name);
  const kind = KINDS[EXT[ext] ?? "other"];
  const Icon = kind.icon;
  return (
    <span
      className={cn(
        "relative flex size-10 shrink-0 items-center justify-center rounded-lg",
        kind.className,
        className
      )}
      aria-hidden
    >
      <Icon className="size-5" strokeWidth={1.75} />
      {ext && (
        <span className="absolute -bottom-1 rounded-sm bg-background px-1 text-[9px] leading-tight font-semibold tracking-wide uppercase shadow-card ring-1 ring-border">
          {ext.slice(0, 4)}
        </span>
      )}
    </span>
  );
}
