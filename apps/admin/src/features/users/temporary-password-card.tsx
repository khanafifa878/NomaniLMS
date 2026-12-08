import { useState } from "react";
import { Eye, EyeOff, TriangleAlert } from "lucide-react";
import { CopyButton } from "@/components/copy-button";
import { Button } from "@/components/ui/button";

export function TemporaryPasswordCard({ password }: { password: string }) {
  const [revealed, setRevealed] = useState(false);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2 rounded-xl border px-4 py-3">
        <div className="min-w-0 space-y-0.5">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Temporary password
          </p>
          <p className="truncate font-mono text-sm font-medium tracking-wider">
            {revealed ? password : "\u2022".repeat(password.length)}
          </p>
        </div>
        <div className="flex shrink-0">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setRevealed((current) => !current)}
            aria-label={revealed ? "Hide password" : "Show password"}
          >
            {revealed ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
          </Button>
          <CopyButton value={password} label="password" />
        </div>
      </div>

      <div
        role="note"
        className="flex gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-900 dark:text-amber-200"
      >
        <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <p>
          Save this password now. It is shown only once and cannot be viewed again. The user must
          choose a new password the next time they sign in.
        </p>
      </div>
    </div>
  );
}
