import { useRef, useState } from 'react';
import { FileText, UploadCloud, X } from 'lucide-react';
import { formatFileSize } from '../utils/format.js';

/**
 * Drag-and-drop or click-to-choose file input.
 * `accept` is a comma list of extensions, e.g. ".pdf,.docx".
 */
export default function FileDropzone({ file, onChange, accept, hint, error, disabled }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  function pickFile(files) {
    if (disabled || !files?.length) return;
    onChange(files[0]);
  }

  function handleDrop(event) {
    event.preventDefault();
    setDragging(false);
    pickFile(event.dataTransfer.files);
  }

  function handleRemove() {
    onChange(null);
    if (inputRef.current) inputRef.current.value = '';
  }

  if (file) {
    return (
      <div>
        <div className={`flex items-center gap-3 rounded-lg border bg-gray-50 p-3 ${error ? 'border-red-300' : 'border-gray-200'}`}>
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
            <FileText className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-gray-900" title={file.name}>{file.name}</p>
            <p className="text-xs text-gray-500">{formatFileSize(file.size)}</p>
          </div>
          <button
            type="button"
            onClick={handleRemove}
            disabled={disabled}
            className="rounded-md p-1.5 text-gray-500 hover:bg-gray-200 hover:text-gray-700 disabled:opacity-50"
            aria-label={`Remove ${file.name}`}
          >
            <X className="size-4" />
          </button>
        </div>
        {error && <p className="field-error">{error}</p>}
      </div>
    );
  }

  return (
    <div>
      <button
        type="button"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`flex w-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-4 py-8 text-center transition disabled:cursor-not-allowed disabled:opacity-60 ${
          dragging ? 'border-brand-500 bg-brand-50' : 'border-gray-300 hover:border-brand-500 hover:bg-gray-50'
        }`}
      >
        <UploadCloud className="size-8 text-gray-400" />
        <span className="text-sm text-gray-700">
          <span className="font-semibold text-brand-600">Click to upload</span> or drag and drop
        </span>
        <span className="text-xs text-gray-500">{hint}</span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(event) => pickFile(event.target.files)}
      />
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}
