import { DeleteObjectsCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

// Neon Object Storage (S3 API), privátní bucket. Prohlížeč dostává jen krátkodobé presigned URL,
// které server vydá až po kontrole, že stavba patří přihlášenému uživateli.

const EXPIRES_IN = 600; // 10 minut

let instance: S3Client | undefined;

function s3() {
  instance ??= new S3Client({
    endpoint: process.env.STORAGE_ENDPOINT,
    region: process.env.STORAGE_REGION || "eu-central-1",
    credentials: {
      accessKeyId: process.env.STORAGE_ACCESS_KEY_ID!,
      secretAccessKey: process.env.STORAGE_SECRET_ACCESS_KEY!,
    },
    forcePathStyle: true,
  });
  return instance;
}

const bucket = () => process.env.STORAGE_BUCKET || "fotky";

/** Klíč fotky: uživatel / stavba / den / náhodné id. */
export function photoKey(userId: string, projectId: string, date: string) {
  return `${userId}/${projectId}/${date}/${crypto.randomUUID()}.jpg`;
}

export function uploadUrl(key: string) {
  return getSignedUrl(s3(), new PutObjectCommand({ Bucket: bucket(), Key: key, ContentType: "image/jpeg" }), {
    expiresIn: EXPIRES_IN,
  });
}

export function downloadUrl(key: string) {
  return getSignedUrl(s3(), new GetObjectCommand({ Bucket: bucket(), Key: key }), { expiresIn: EXPIRES_IN });
}

export async function readObject(key: string) {
  const response = await s3().send(new GetObjectCommand({ Bucket: bucket(), Key: key }));
  return response.Body!.transformToByteArray();
}

/** Smaže fotky (přegenerování dema); po 1000 klíčích, chyby jen zaloguje. */
export async function deleteObjects(keys: string[]) {
  for (let i = 0; i < keys.length; i += 1000) {
    const chunk = keys.slice(i, i + 1000);
    await s3()
      .send(new DeleteObjectsCommand({ Bucket: bucket(), Delete: { Objects: chunk.map((Key) => ({ Key })), Quiet: true } }))
      .catch((error) => console.error("Mazání fotek z úložiště", error));
  }
}
