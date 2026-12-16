import { useRef, useState } from "react";
import { Camera, ImageOff, LoaderCircle, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ApiError, api } from "@/lib/api";
import { cn } from "@/lib/utils";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

interface ImageUploadProps {
  value: string | null;
  onChange: (url: string | null) => void;
  label: string;
  hint?: string;
  className?: string;
}

// A picture with a camera button on it: pick a photo, it is uploaded, and the new link is handed back.
export function ImageUpload({ value, onChange, label, hint, className }: ImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const image = value && value !== failedUrl ? value : null;

  async function handleFile(file: File) {
    if (!ALLOWED_TYPES.includes(file.type)) {
      toast.error("Choose a JPG, PNG or WebP image");
      return;
    }
    if (file.size > MAX_BYTES) {
      toast.error("The image must be 5 MB or smaller");
      return;
    }
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const result = await api.upload<{ url: string }>("/admin/uploads/image", form);
      onChange(result.url);
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Could not upload the image. Please try again.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className={cn("space-y-2", className)}>
      <p className="text-sm font-medium">{label}</p>
      <div className="relative aspect-video w-full overflow-hidden rounded-xl border bg-muted">
        {image ? (
          <img src={image} alt={label} onError={() => setFailedUrl(image)} className="size-full object-cover" />
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-2 text-muted-foreground">
            <ImageOff className="size-8" aria-hidden="true" />
            <span className="text-sm">No image yet</span>
          </div>
        )}
        {uploading && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/70">
            <LoaderCircle className="size-6 animate-spin" aria-label="Uploading" />
          </div>
        )}
        <Button
          type="button"
          size="icon"
          variant="outline"
          className="absolute bottom-2 right-2 bg-background shadow"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          aria-label={image ? "Change image" : "Choose image"}
        >
          <Camera aria-hidden="true" />
        </Button>
      </div>
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">{hint ?? "JPG, PNG or WebP, up to 5 MB."}</p>
        {value && (
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null)} disabled={uploading}>
            <Trash2 aria-hidden="true" />
            Remove
          </Button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void handleFile(file);
        }}
      />
    </div>
  );
}
