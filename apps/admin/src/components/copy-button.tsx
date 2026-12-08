import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

interface CopyButtonProps {
  value: string;
  label: string;
  children?: ReactNode;
}

// Without children it is a small icon button. With children it is a labelled button.
export function CopyButton({ value, label, children }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      toast.error("Could not copy. Select the text and copy it manually.");
    }
  };

  const Icon = copied ? Check : Copy;

  if (children) {
    return (
      <Button type="button" variant="outline" onClick={() => void copy()}>
        <Icon aria-hidden="true" />
        {copied ? "Copied" : children}
      </Button>
    );
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={() => void copy()}
      aria-label={copied ? `${label} copied` : `Copy ${label}`}
    >
      <Icon aria-hidden="true" />
    </Button>
  );
}
