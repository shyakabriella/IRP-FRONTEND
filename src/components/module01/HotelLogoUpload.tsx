"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from "react";

import {
  ImagePlus,
  Upload,
  X,
  ImageIcon,
} from "lucide-react";

import Image from "next/image";

const supportedTypes = [
  "image/png",
  "image/jpeg",
  "image/webp",
];

const maximumSize = 2 * 1024 * 1024;

export default function HotelLogoUpload() {
  const fileInput = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);

  const [preview, setPreview] = useState("");

  const [error, setError] = useState("");

  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    if (!file) return;

    const url = URL.createObjectURL(file);

    return () => URL.revokeObjectURL(url);
  }, [file]);

  async function selectFile(selected?: File) {
    setError("");

    if (!selected) return;

    if (!supportedTypes.includes(selected.type)) {
      setError("Please choose a PNG, JPG or WebP image.");
      return;
    }

    if (selected.size > maximumSize) {
      setError("The hotel logo must not exceed 2 MB.");
      return;
    }

    if (selected.size === 0) {
      setError("The selected image is empty.");
      return;
    }

    try {
      const bitmap = await createImageBitmap(selected);
      bitmap.close();

      const reader = new FileReader();

      reader.onload = () => {
        if (typeof reader.result === "string") {
          setPreview(reader.result);
          setFile(selected);
        }
      };

      reader.onerror = () => {
        setError("Unable to read the selected image.");
      };

      reader.readAsDataURL(selected);

    } catch {
      setError("The selected file is not a valid image.");
    }
  }

  function handleChange(
    event: ChangeEvent<HTMLInputElement>,
  ) {
    void selectFile(event.target.files?.[0]);

    event.target.value = "";
  }

  function handleDrop(
    event: DragEvent<HTMLDivElement>,
  ) {
    event.preventDefault();

    setDragging(false);

    void selectFile(event.dataTransfer.files?.[0]);
  }

  function removeLogo() {
    setFile(null);
    setPreview("");
    setError("");

    if (fileInput.current) {
      fileInput.current.value = "";
    }
  }

  return (
    <div className="space-y-2">

      <label className="text-sm font-medium text-slate-700">
        Hotel logo
      </label>

      <input
        ref={fileInput}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={handleChange}
        aria-label="Choose hotel logo"
      />

      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`rounded-xl border-2 border-dashed p-5 transition ${
          dragging
            ? "border-[#575bd5] bg-indigo-50"
            : "border-slate-200 bg-slate-50"
        }`}
      >

        {file && preview ? (
          <div className="flex flex-wrap items-center gap-4">

            <div className="relative h-24 w-24 overflow-hidden rounded-xl border border-slate-200 bg-white">

              <Image
                src={preview}
                alt="Selected hotel logo"
                fill
                unoptimized
                sizes="96px"
                className="object-contain p-2"
              />

            </div>

            <div className="min-w-0 flex-1">

              <p className="truncate text-sm font-semibold text-slate-800">
                {file.name}
              </p>

              <p className="mt-1 text-xs text-slate-500">
                {(file.size / 1024).toFixed(1)} KB
              </p>

              <p className="mt-2 text-xs text-amber-700">
                Image selected. Permanent upload requires
                backend storage integration.
              </p>

              <div className="mt-3 flex flex-wrap gap-2">

                <button
                  type="button"
                  onClick={() => fileInput.current?.click()}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium"
                >
                  <Upload size={14} />
                  Replace
                </button>

                <button
                  type="button"
                  onClick={removeLogo}
                  className="inline-flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-600"
                >
                  <X size={14} />
                  Remove
                </button>

              </div>

            </div>

          </div>
        ) : (
          <div className="flex flex-col items-center py-3 text-center">

            <div className="rounded-2xl bg-indigo-100 p-4 text-[#575bd5]">
              <ImagePlus size={29} />
            </div>

            <h3 className="mt-3 text-sm font-semibold text-slate-800">
              Upload hotel logo
            </h3>

            <p className="mt-1 text-xs text-slate-500">
              Drag and drop an image or browse your computer.
            </p>

            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#575bd5] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#484cba]"
            >
              <Upload size={16} />
              Choose image
            </button>

            <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-400">
              <ImageIcon size={14} />
              PNG, JPG, WebP · Maximum 2 MB
            </p>

          </div>
        )}

      </div>

      {error && (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}

    </div>
  );
}
