import Link from "next/link";

type MediaItem = {
  id: string;
  kind: string;
  title: string | null;
  originalName: string;
  takenAt: Date | null;
  status?: string;
};

export function MediaGrid({ items, hrefBase }: { items: MediaItem[]; hrefBase?: string }) {
  if (items.length === 0) {
    return (
      <div className="border border-dashed rule px-6 py-16 text-center">
        <p className="display text-xl text-ink-700">Nog geen beelden</p>
        <p className="mt-2 text-sm text-ink-500">Uploads verschijnen hier zodra ze zijn toegevoegd.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {items.map((m) => {
        const inner = (
          <figure className="group relative aspect-[4/3] overflow-hidden bg-ink-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/api/media/${m.id}/file?v=thumb`}
              alt={m.title ?? m.originalName}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
            {m.kind === "VIDEO" && (
              <span className="absolute left-2 top-2 rounded-sm bg-ink-950/80 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-white">
                video
              </span>
            )}
            {m.status && m.status !== "PUBLISHED" && (
              <span className="absolute right-2 top-2 rounded-sm bg-paper/90 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-ink-700">
                {m.status.toLowerCase()}
              </span>
            )}
          </figure>
        );
        return hrefBase ? (
          <Link key={m.id} href={`${hrefBase}/${m.id}`} className="block">
            {inner}
          </Link>
        ) : (
          <div key={m.id}>{inner}</div>
        );
      })}
    </div>
  );
}
