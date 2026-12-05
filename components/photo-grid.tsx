/** Náhledy fotek dne (presigned URL, platí 10 minut). */
export function PhotoGrid({ urls }: { urls: string[] }) {
  if (!urls.length) return <p className="text-slate-500">Bez fotek.</p>;
  return (
    <div className="grid grid-cols-3 gap-2">
      {urls.map((url, i) => (
        <a key={url} href={url} target="_blank" rel="noreferrer">
          {/* eslint-disable-next-line @next/next/no-img-element -- privátní presigned URL, bez optimalizace */}
          <img src={url} alt={`Fotka ${i + 1}`} className="aspect-square w-full rounded-lg object-cover" />
        </a>
      ))}
    </div>
  );
}
