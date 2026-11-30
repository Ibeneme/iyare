import { Download, ExternalLink, FileText, Image as ImageIcon } from "lucide-react";
import type { PaymentReceipt } from "../../../store/models";

export const fileSize = (bytes: number) =>
  bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

export const isImage = (mime: string) => mime.startsWith("image/");

/**
 * Uploaded receipts with View / Download links. `thumbnails` shows small previews for images
 * (used on the admin review screen).
 */
export default function ReceiptList({ receipts, thumbnails = false }: { receipts: PaymentReceipt[]; thumbnails?: boolean }) {
  if (!receipts?.length) return null;
  return (
    <ul className={thumbnails ? "grid gap-2 sm:grid-cols-2" : "space-y-1.5"}>
      {receipts.map((r) => {
        const img = isImage(r.mimeType);
        const Icon = img ? ImageIcon : FileText;
        return (
          <li
            key={r._id || r.url}
            className="rounded-xl border border-[var(--color-card-border)] bg-[var(--color-card)] overflow-hidden"
          >
            {thumbnails && img && (
              <a href={r.url} target="_blank" rel="noopener noreferrer" className="block bg-[var(--color-surface)]">
                <img src={r.url} alt={`Receipt ${r.fileName}`} width={320} height={160} loading="lazy" decoding="async" className="w-full h-40 object-contain" />
              </a>
            )}
            <div className="flex items-center gap-2 px-3 py-2 text-xs">
              <Icon size={14} className="shrink-0 text-[var(--color-muted)]" aria-hidden="true" />
              <span className="flex-1 min-w-0 truncate font-medium text-[var(--color-primary)]" title={r.fileName}>
                {r.fileName}
              </span>
              <span className="text-[var(--color-muted)] shrink-0">{fileSize(r.size)}</span>
              <a
                href={r.url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-ghost btn-sm !px-2"
                aria-label={`View ${r.fileName}`}
                title="View"
              >
                <ExternalLink size={14} />
              </a>
              <a
                href={r.url}
                download={r.fileName}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-ghost btn-sm !px-2"
                aria-label={`Download ${r.fileName}`}
                title="Download"
              >
                <Download size={14} />
              </a>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
