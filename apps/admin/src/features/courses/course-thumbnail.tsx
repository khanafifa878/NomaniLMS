import { useState } from "react";
import { BookOpen } from "lucide-react";
import { cn } from "@/lib/utils";

interface CourseThumbnailProps {
  url: string | null;
  title: string;
  className?: string;
}

// Shows the course image, or a green placeholder when there is no image or it cannot be loaded.
export function CourseThumbnail({ url, title, className }: CourseThumbnailProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const image = url && url !== failedUrl ? url : null;

  return (
    <div className={cn("relative overflow-hidden rounded-lg bg-linear-to-br from-emerald-700 to-emerald-500", className)}>
      {image ? (
        <img
          src={image}
          alt={`${title} thumbnail`}
          loading="lazy"
          onError={() => setFailedUrl(image)}
          className="size-full object-cover"
        />
      ) : (
        <div className="flex size-full items-center justify-center text-white/90">
          <BookOpen className="size-1/2" aria-hidden="true" />
        </div>
      )}
    </div>
  );
}
