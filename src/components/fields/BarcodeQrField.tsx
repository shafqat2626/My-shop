import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { QrCode, RefreshCw } from 'lucide-react';

interface BarcodeQrFieldProps {
  value?: string;
  onChange: (val: string) => void;
  onOpenScanner?: () => void;
}

export const BarcodeQrField: React.FC<BarcodeQrFieldProps> = ({
  value = '',
  onChange,
  onOpenScanner,
}) => {
  const [qrUrl, setQrUrl] = useState<string>('');
  const [showQr, setShowQr] = useState(false);

  useEffect(() => {
    let active = true;
    if (!value || !showQr) {
      setQrUrl('');
      return;
    }
    QRCode.toDataURL(value, { width: 140, margin: 1 })
      .then((url) => {
        if (active) setQrUrl(url);
      })
      .catch(() => {
        if (active) setQrUrl('');
      });
    return () => {
      active = false;
    };
  }, [value, showQr]);

  const generateCode = () => {
    const code = `SKU-${Math.floor(100000 + Math.random() * 900000)}`;
    onChange(code);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={value}
          placeholder="Enter or scan barcode / QR value"
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 px-3 py-2 text-sm font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600/30"
        />
        <button
          type="button"
          onClick={generateCode}
          title="Generate SKU code"
          className="min-h-[40px] px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setShowQr((s) => !s)}
          className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
        >
          <QrCode className="w-4 h-4" />
          {showQr ? 'Hide QR' : 'QR'}
        </button>
        {onOpenScanner && (
          <button
            type="button"
            onClick={onOpenScanner}
            className="min-h-[40px] px-3 rounded-xl bg-teal-700 text-white hover:bg-teal-800 text-xs font-medium whitespace-nowrap transition-colors"
          >
            Scan
          </button>
        )}
      </div>
      {showQr && qrUrl && (
        <div className="inline-flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
          <img src={qrUrl} alt={`QR code for ${value}`} className="w-24 h-24 rounded-lg" />
          <div className="text-xs space-y-1">
            <div className="font-mono font-medium text-slate-900 dark:text-slate-100">{value}</div>
            <a
              href={qrUrl}
              download={`${value.replace(/[^a-z0-9]/gi, '_')}_qr.png`}
              className="text-teal-700 dark:text-teal-400 hover:underline inline-block"
            >
              Download PNG
            </a>
          </div>
        </div>
      )}
    </div>
  );
};
