import { useRef, useState } from 'react';
import { CheckCircle2, RefreshCw, Trash2, UploadCloud } from 'lucide-react';
import { formatFileSize } from '../utils/format.js';

const TYPE_STYLES = {
  pdf: 'bg-rose-50 text-rose-600 ring-rose-200',
  docx: 'bg-brand-50 text-brand-600 ring-brand-200',
  txt: 'bg-slate-100 text-slate-600 ring-slate-200',
};

/** A file icon with its extension, coloured by type. */
function FileTypeIcon({ name }) {
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  return (
    <span className={`flex size-11 shrink-0 flex-col items-center justify-center rounded-lg ring-1 ring-inset ${TYPE_STYLES[ext] ?? TYPE_STYLES.txt}`}>
      <span className="font-display text-[10px] font-bold uppercase">{ext.slice(0, 4)}</span>
    </span>
  );
}

/**
 * Drag-and-drop or click-to-choose file input.
 * `accept` is a comma list of extensions, e.g. ".pdf,.docx".
 */
export default function FileDropzone({ file, onChange, accept, hint, error, disabled, label = 'file' }) {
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

  const input = (
    <input
      ref={inputRef}
      type="file"
      accept={accept}
      className="hidden"
      onChange={(event) => pickFile(event.target.files)}
    />
  );

  if (file) {
    return (
      <div className="animate-pop-in">
        <div className={`flex items-center gap-3 rounded-xl border bg-white p-3 pr-2 shadow-[var(--shadow-card)] ${error ? 'border-red-300' : 'border-slate-200'}`}>
          <FileTypeIcon name={file.name} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-slate-900" title={file.name}>{file.name}</p>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
              {formatFileSize(file.size)}
              {!error && (
                <>
                  <span className="text-slate-300">·</span>
                  <CheckCircle2 className="size-3.5 text-emerald-500" /> Ready
                </>
              )}
            </p>
          </div>
          <button type="button" onClick={() => inputRef.current?.click()} disabled={disabled} className="btn-icon" aria-label={`Replace ${file.name}`} title="Replace">
            <RefreshCw className="size-4" />
          </button>
          <button type="button" onClick={handleRemove} disabled={disabled} className="btn-icon hover:bg-red-50 hover:text-red-600" aria-label={`Remove ${file.name}`} title="Remove">
            <Trash2 className="size-4" />
          </button>
        </div>
        {error && <p className="field-error">{error}</p>}
        {input}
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
        className={`group flex w-full flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-6 py-10 text-center transition disabled:cursor-not-allowed disabled:opacity-60 ${
          dragging
            ? 'border-brand-500 bg-brand-50/70'
            : 'border-slate-200 bg-slate-50/50 hover:border-brand-400 hover:bg-brand-50/30'
        }`}
      >
        <span className={`flex size-12 items-center justify-center rounded-xl bg-white shadow-[var(--shadow-card)] ring-1 ring-slate-200 transition group-hover:-translate-y-0.5 ${dragging ? 'text-brand-600' : 'text-slate-500 group-hover:text-brand-600'}`}>
          <UploadCloud className="size-6" />
        </span>
        <span className="text-sm text-slate-600">
          <span className="font-semibold text-brand-600">Click to upload</span> or drag and drop your {label}
        </span>
        <span className="text-xs text-slate-400">{hint}</span>
      </button>
      {input}
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}
