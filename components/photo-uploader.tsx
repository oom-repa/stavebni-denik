"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { confirmPhotoUploads, preparePhotoUploads } from "@/app/actions";

/** Zmenší fotku z mobilu v prohlížeči (JPEG, max. 1600 px), ať jde rychle nahrát i na slabém signálu. */
async function compress(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob!), "image/jpeg", 0.8));
}

export function PhotoUploader({ projectId, date }: { projectId: string; date: string }) {
  const router = useRouter();
  const [status, setStatus] = useState("");

  async function upload(list: FileList | null) {
    const files = Array.from(list ?? []);
    if (!files.length) return;
    try {
      setStatus(`Zmenšuji ${files.length} fotek…`);
      const blobs = await Promise.all(files.map(compress));
      setStatus("Nahrávám…");
      const uploads = await preparePhotoUploads(projectId, date, blobs.length);
      const results = await Promise.allSettled(
        uploads.map(({ url }, i) =>
          fetch(url, { method: "PUT", body: blobs[i], headers: { "Content-Type": "image/jpeg" } }).then((r) => {
            if (!r.ok) throw new Error("Nahrání fotky se nepovedlo");
          }),
        ),
      );
      // K záznamu zapíšeme jen fotky, které jsou opravdu v úložišti.
      const done = uploads.filter((_, i) => results[i].status === "fulfilled").map((u) => u.key);
      if (done.length) await confirmPhotoUploads(projectId, date, done);
      router.refresh();
      if (done.length < uploads.length) throw new Error(`Nepovedlo se nahrát ${uploads.length - done.length} z ${uploads.length} fotek`);
      setStatus("");
    } catch (e) {
      setStatus(`Chyba: ${e instanceof Error ? e.message : e}`);
    }
  }

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <label className="btn cursor-pointer">
          📷 Vyfotit
          <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => upload(e.target.files)} />
        </label>
        <label className="btn cursor-pointer">
          🖼️ Z galerie
          <input
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            data-testid="photo-input"
            onChange={(e) => upload(e.target.files)}
          />
        </label>
      </div>
      {status && <p role="status">{status}</p>}
    </div>
  );
}
