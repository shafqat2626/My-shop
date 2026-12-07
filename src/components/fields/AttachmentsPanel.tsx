import React, { useRef } from 'react';
import { FileText, Image as ImageIcon, Music, Paperclip, Trash2, Download } from 'lucide-react';
import { AttachmentItem } from '../../types/database';

interface AttachmentsPanelProps {
  attachments: AttachmentItem[];
  onChange: (items: AttachmentItem[]) => void;
}

export const AttachmentsPanel: React.FC<AttachmentsPanelProps> = ({
  attachments,
  onChange,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const added: AttachmentItem[] = [];
    for (const file of Array.from(files)) {
      const dataUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result ?? ''));
        reader.readAsDataURL(file);
      });
      let category: AttachmentItem['category'] = 'document';
      if (file.type.startsWith('image/')) category = 'image';
      else if (file.type === 'application/pdf') category = 'pdf';
      else if (file.type.startsWith('audio/')) category = 'audio';

      added.push({
        id: `att_${Math.random().toString(36).slice(2, 9)}`,
        name: file.name,
        mimeType: file.type || 'application/octet-stream',
        size: file.size,
        dataUrl,
        category,
        createdAt: new Date().toISOString(),
      });
    }
    onChange([...attachments, ...added]);
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
          Attachments (Images, PDFs, Documents, Audio)
        </span>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <Paperclip className="w-3.5 h-3.5" />
          Attach File
        </button>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/*,.pdf,.doc,.docx,.txt,.csv,audio/*"
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
      </div>

      {attachments.length === 0 ? (
        <p className="text-xs text-slate-400 dark:text-slate-500">
          No local attachments yet. Files save offline in IndexedDB.
        </p>
      ) : (
        <div className="space-y-2">
          {attachments.map((att) => (
            <div
              key={att.id}
              className="flex flex-col gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  {att.category === 'image' && <ImageIcon className="w-4 h-4 text-teal-600 shrink-0" />}
                  {att.category === 'audio' && <Music className="w-4 h-4 text-amber-600 shrink-0" />}
                  {(att.category === 'pdf' || att.category === 'document') && (
                    <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                  )}
                  <span className="text-xs font-medium truncate text-slate-800 dark:text-slate-200">
                    {att.name}
                  </span>
                  <span className="text-[11px] text-slate-400 font-mono tabular-nums shrink-0">
                    {formatSize(att.size)}
                  </span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <a
                    href={att.dataUrl}
                    download={att.name}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-700"
                    title="Download attachment"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={() => onChange(attachments.filter((a) => a.id !== att.id))}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                    title="Remove attachment"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              {att.category === 'image' && (
                <img
                  src={att.dataUrl}
                  alt={att.name}
                  className="max-h-36 rounded-lg object-cover border border-slate-200 dark:border-slate-700"
                />
              )}
              {att.category === 'audio' && (
                <audio controls src={att.dataUrl} className="w-full h-8" />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
