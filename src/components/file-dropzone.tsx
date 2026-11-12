"use client";

import { useId, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, CloudUpload, Loader2, X } from "lucide-react";
import { FileTypeIcon } from "@/components/file-type-icon";
import { formatBytes } from "@/lib/format";
import { cn } from "@/lib/utils";

export type UploadState = "idle" | "uploading" | "done" | "error";

export type FileItem = {
  id: string;
  file: File;
  state: UploadState;
  error?: string;
};

export function toFileItem(file: File): FileItem {
  return { id: `${file.name}-${file.size}-${file.lastModified}`, file, state: "idle" };
}

export function FileDropzone({
  items,
  onChange,
  maxFiles = 5,
  maxSize = 20 * 1024 * 1024,
  disabled,
  label = "Drop files here or click to browse",
  invalid,
}: {
  items: FileItem[];
  onChange: (items: FileItem[]) => void;
  maxFiles?: number;
  maxSize?: number;
  disabled?: boolean;
  label?: string;
  invalid?: boolean;
}) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const multiple = maxFiles > 1;

  function add(list: FileList | null) {
    if (!list || disabled) return;
    const next = multiple ? [...items] : [];
    let err: string | null = null;
    for (const f of Array.from(list)) {
      const item = toFileItem(f);
      if (f.size > maxSize) err = `“${f.name}” is larger than ${formatBytes(maxSize)}.`;
      else if (next.some((n) => n.id === item.id)) continue;
      else if (next.length >= maxFiles) err = `You can attach up to ${maxFiles} file${maxFiles > 1 ? "s" : ""}.`;
      else next.push(item);
    }
    setError(err);
    onChange(next);
    if (inputRef.current) inputRef.current.value = "";
  }

  const full = items.length >= maxFiles && multiple;

  return (
    <div className="space-y-3">
      <label
        htmlFor={inputId}
        onDragEnter={(e) => {
          e.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragOver={(e) => e.preventDefault()}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          add(e.dataTransfer.files);
        }}
        className={cn(
          "group relative flex cursor-pointer flex-col items-center gap-2 overflow-hidden rounded-xl border-2 border-dashed px-6 py-8 text-center transition-all",
          "hover:border-primary/40 hover:bg-accent/40 has-focus-visible:ring-3 has-focus-visible:ring-ring/40",
          dragging && "scale-[1.01] border-primary bg-accent/60",
          (invalid || error) && !dragging && "border-destructive/50",
          (disabled || full) && "pointer-events-none opacity-60"
        )}
      >
        <span
          className={cn(
            "flex size-12 items-center justify-center rounded-full bg-accent text-primary ring-8 ring-accent/40 transition-transform",
            dragging ? "-translate-y-0.5 scale-110" : "group-hover:-translate-y-0.5"
          )}
        >
          <CloudUpload className="size-6" strokeWidth={1.75} />
        </span>
        <span className="text-sm">
          <span className="font-semibold text-primary">{dragging ? "Release to upload" : "Click to upload"}</span>
          {!dragging && <span className="text-muted-foreground"> or drag and drop</span>}
        </span>
        <span className="text-xs text-muted-foreground">
          {label} · {multiple ? `Up to ${maxFiles} files, ` : ""}max {formatBytes(maxSize)}
          {multiple ? " each" : ""}
        </span>
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          multiple={multiple}
          className="sr-only"
          disabled={disabled}
          onChange={(e) => add(e.target.files)}
        />
      </label>

      {error && (
        <p className="flex items-center gap-1.5 text-xs text-destructive">
          <AlertCircle className="size-3.5" /> {error}
        </p>
      )}

      {items.length > 0 && (
        <ul className="space-y-2">
          {items.map((it) => (
            <li
              key={it.id}
              className={cn(
                "relative overflow-hidden rounded-lg border bg-card px-3 py-2.5 shadow-card",
                it.state === "error" && "border-destructive/40"
              )}
            >
              <div className="flex items-center gap-3">
                <FileTypeIcon name={it.file.name} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{it.file.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatBytes(it.file.size)}
                    {it.state === "uploading" && " · Uploading…"}
                    {it.state === "done" && " · Uploaded"}
                    {it.state === "error" && (
                      <span className="text-destructive"> · {it.error ?? "Upload failed"}</span>
                    )}
                  </p>
                </div>
                {it.state === "uploading" && <Loader2 className="size-4 animate-spin text-primary" />}
                {it.state === "done" && <CheckCircle2 className="size-5 text-emerald-500" />}
                {it.state === "error" && <AlertCircle className="size-5 text-destructive" />}
                {it.state === "idle" && (
                  <button
                    type="button"
                    onClick={() => onChange(items.filter((x) => x.id !== it.id))}
                    disabled={disabled}
                    className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    aria-label={`Remove ${it.file.name}`}
                  >
                    <X className="size-4" />
                  </button>
                )}
              </div>
              {it.state === "uploading" && (
                <span className="absolute inset-x-0 bottom-0 h-0.5 overflow-hidden bg-primary/10">
                  <span className="absolute inset-y-0 w-1/3 animate-[ug-indeterminate_1.2s_ease-in-out_infinite] rounded-full bg-primary" />
                </span>
              )}
              {it.state === "done" && <span className="absolute inset-x-0 bottom-0 h-0.5 bg-emerald-500" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
