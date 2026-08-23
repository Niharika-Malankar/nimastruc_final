import { useRef, useState } from "react";
import { ImageUp, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

const ACCEPTED = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

export default function ImageUploader({
  images = [],
  onImages,
  onRemove,
  onAnalyze,
  disabled = false,
}) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState(0);

  const handleFiles = (fileList) => {
    const files = Array.from(fileList ?? []);

    if (!files.length) return;

    const validFiles = files.filter((file) => ACCEPTED.includes(file.type));

    if (validFiles.length !== files.length) {
      toast.error("Some files could not be uploaded.", {
        description: "Supported formats: JPG, JPEG, PNG or WEBP.",
      });
    }

    if (!validFiles.length) return;

    setProgress(12);

    let completed = 0;
    const uploaded = [];

    validFiles.forEach((file) => {
      const reader = new FileReader();

      reader.onprogress = (e) => {
        if (e.total) {
          const fileProgress = Math.round((e.loaded / e.total) * 90);
          setProgress(fileProgress);
        }
      };

      reader.onerror = () => {
        toast.error(`Unable to upload ${file.name}.`);
      };

      reader.onload = () => {
        uploaded.push({
          id: `${file.name}-${file.lastModified}-${Math.random()}`,
          name: file.name,
          url: reader.result,
          size: file.size,
          file,
        });

        completed += 1;

        if (completed === validFiles.length) {
          setProgress(100);

          onImages([...(images ?? []), ...uploaded]);

          toast.success(
            `${validFiles.length} image${validFiles.length === 1 ? "" : "s"} uploaded successfully.`,
          );

          setTimeout(() => setProgress(0), 600);
        }
      };

      reader.readAsDataURL(file);
    });
  };

  const handleRemove = (id) => {
    onRemove(id);
  };

  return (
    <div className="space-y-4">
      {images.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {images.map((image) => (
            <div
              key={image.id}
              className="overflow-hidden rounded-xl border border-border bg-card"
            >
              <img
                src={image.url}
                alt={`Uploaded structural component: ${image.name}`}
                className="h-40 w-full object-cover"
              />

              <div className="flex items-center justify-between gap-2 p-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{image.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {(image.size / 1024).toFixed(0)} KB
                  </p>
                </div>

                <Button
                  variant="outline"
                  size="icon"
                  className="shrink-0 rounded-xl"
                  onClick={() => handleRemove(image.id)}
                  disabled={disabled}
                  aria-label={`Remove ${image.name}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);

          if (!disabled) {
            handleFiles(e.dataTransfer.files);
          }
        }}
        className={cn(
          "flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border bg-muted/40 px-6 py-10 text-center",
          dragging && "border-brand bg-brand-soft",
          disabled && "cursor-not-allowed opacity-60",
        )}
      >
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-card text-brand shadow-soft">
          <ImageUp className="h-5 w-5" />
        </span>

        <p className="mt-3 text-sm font-medium">
          Upload Structural Images
        </p>

        <p className="text-xs text-muted-foreground">
          Select multiple JPG, JPEG, PNG, or WEBP images
        </p>

        <Button
          variant="secondary"
          className="mt-4 rounded-xl"
          onClick={() => inputRef.current?.click()}
          disabled={disabled}
        >
          Choose Images
        </Button>

        {images.length > 0 && (
  <Button
    className="mt-2 rounded-xl"
    onClick={onAnalyze}
    disabled={disabled}
  >
    Analyze {images.length} Image{images.length === 1 ? "" : "s"} with AI
  </Button>
)}

        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          aria-label="Choose structural images"
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = "";
          }}
        />

        {progress > 0 && (
          <Progress
            value={progress}
            className="mt-4 h-1.5 w-full max-w-xs"
          />
        )}
      </div>
    </div>
  );
}