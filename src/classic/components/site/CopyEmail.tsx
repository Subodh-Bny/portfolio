"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { copyText } from "@/classic/lib/toast";

export default function CopyEmail({ email }: { email: string }) {
  const [copied, setCopied] = useState(false);

  return (
    <button
      type="button"
      onClick={async () => {
        if (await copyText(email, "Email address copied")) {
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        }
      }}
      className="press inline-flex h-12 items-center gap-2 rounded-full border border-ink-subtle/50 px-5 font-medium text-ink hover:border-ink hover:bg-surface-raised"
    >
      <span className="relative grid h-4 w-4 place-items-center" aria-hidden>
        <Copy className={`absolute h-4 w-4 transition-[transform,opacity] duration-200 ${copied ? "scale-50 opacity-0" : "scale-100 opacity-100"}`} />
        <Check className={`absolute h-4 w-4 text-signal transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${copied ? "scale-100 opacity-100" : "scale-50 opacity-0"}`} />
      </span>
      {copied ? "Copied" : "Copy email"}
    </button>
  );
}
