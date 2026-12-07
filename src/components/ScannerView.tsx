import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Camera, QrCode, Search, StopCircle, ArrowRight } from 'lucide-react';
import { TableSchema } from '../types/database';
import { formatCellDisplay } from '../utils/formulaEngine';

interface ScannerViewProps {
  tables: TableSchema[];
  onOpenRecord: (tableId: string, recordId: string) => void;
}

export const ScannerView: React.FC<ScannerViewProps> = ({ tables, onOpenRecord }) => {
  const [queryCode, setQueryCode] = useState('SKU-890124-PRO');
  const [qrInput, setQrInput] = useState('SKU-890124-PRO');
  const [qrImage, setQrImage] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    let active = true;
    if (!qrInput.trim()) {
      setQrImage('');
      return;
    }
    QRCode.toDataURL(qrInput.trim(), { width: 180, margin: 1 })
      .then((url) => {
        if (active) setQrImage(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [qrInput]);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const startCamera = async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);

      // Use native BarcodeDetector if available in Chromium/Android WebView
      const Detector = (window as unknown as { BarcodeDetector?: new (opts: { formats: string[] }) => { detect: (el: HTMLVideoElement) => Promise<{ rawValue: string }[]> } }).BarcodeDetector;
      if (Detector && videoRef.current) {
        const detector = new Detector({
          formats: ['qr_code', 'ean_13', 'code_128', 'upc_a'],
        });
        const timer = setInterval(async () => {
          if (!videoRef.current || !streamRef.current) {
            clearInterval(timer);
            return;
          }
          try {
            const codes = await detector.detect(videoRef.current);
            if (codes.length > 0 && codes[0].rawValue) {
              setQueryCode(codes[0].rawValue);
              stopCamera();
              clearInterval(timer);
            }
          } catch {
            // Frame not ready
          }
        }, 500);
      }
    } catch (err) {
      setCameraError(
        err instanceof Error
          ? err.message
          : 'Camera permission unavailable. Enter or test a code below.'
      );
    }
  };

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraActive(false);
  };

  const matches = React.useMemo(() => {
    const q = queryCode.trim().toLowerCase();
    if (!q) return [];
    const results: { table: TableSchema; recordId: string; summary: string }[] = [];
    for (const tbl of tables) {
      for (const rec of tbl.records) {
        const matched = tbl.columns.some((col) =>
          formatCellDisplay(rec.cells[col.id], col).toLowerCase().includes(q)
        );
        if (matched) {
          const summary = tbl.columns
            .slice(0, 3)
            .map((c) => formatCellDisplay(rec.cells[c.id], c))
            .filter(Boolean)
            .join(' · ');
          results.push({ table: tbl, recordId: rec.id, summary });
        }
      }
    }
    return results;
  }, [queryCode, tables]);

  return (
    <div className="space-y-6 pb-20 lg:pb-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
          Barcode & QR Studio
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Scan camera barcodes, look up matching inventory records, and generate QR labels
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Scanner & Lookup */}
        <section className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Scanner & Instant Product Lookup
            </h2>
            {cameraActive ? (
              <button
                type="button"
                onClick={stopCamera}
                className="px-3 py-1.5 rounded-xl bg-red-600 text-white text-xs font-medium inline-flex items-center gap-1.5"
              >
                <StopCircle className="w-4 h-4" />
                Stop Camera
              </button>
            ) : (
              <button
                type="button"
                onClick={startCamera}
                className="px-3 py-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-medium inline-flex items-center gap-1.5"
              >
                <Camera className="w-4 h-4" />
                Open Camera
              </button>
            )}
          </div>

          {cameraActive && (
            <div className="rounded-xl overflow-hidden bg-slate-950 aspect-video">
              <video ref={videoRef} className="w-full h-full object-cover" muted playsInline />
            </div>
          )}

          {cameraError && (
            <p className="text-xs text-amber-700 dark:text-amber-400">{cameraError}</p>
          )}

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={queryCode}
              onChange={(e) => setQueryCode(e.target.value)}
              placeholder="Scan or type barcode / SKU (e.g. SKU-890124-PRO)"
              className="w-full pl-9 pr-3 py-2.5 text-sm font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-teal-600/30"
            />
          </div>

          <div className="space-y-2">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
              {matches.length} matching records across all tables
            </div>
            {matches.map((m) => (
              <button
                key={m.recordId}
                type="button"
                onClick={() => onOpenRecord(m.table.id, m.recordId)}
                className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-teal-600 flex items-center justify-between text-left transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-teal-700 dark:text-teal-400">
                    {m.table.name}
                  </div>
                  <div className="text-xs text-slate-700 dark:text-slate-300 truncate mt-0.5">
                    {m.summary}
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            ))}
          </div>
        </section>

        {/* QR Code Generator */}
        <section className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
          <div className="flex items-center gap-2">
            <QrCode className="w-4 h-4 text-teal-700 dark:text-teal-400" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              QR Code Label Generator
            </h2>
          </div>

          <input
            type="text"
            value={qrInput}
            onChange={(e) => setQrInput(e.target.value)}
            placeholder="Enter SKU, URL, or record ID..."
            className="w-full px-3 py-2.5 text-sm font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-teal-600/30"
          />

          {qrImage && (
            <div className="flex flex-col items-center justify-center p-6 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-3">
              <img
                src={qrImage}
                alt={`Generated QR code for ${qrInput}`}
                className="w-44 h-44 rounded-xl bg-white p-2"
              />
              <span className="text-xs font-mono text-slate-600 dark:text-slate-300">
                {qrInput}
              </span>
              <a
                href={qrImage}
                download={`qr_${qrInput.replace(/[^a-z0-9]/gi, '_')}.png`}
                className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-medium"
              >
                Download QR PNG
              </a>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
