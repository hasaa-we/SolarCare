import "server-only";
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import { dirname, resolve, sep } from "node:path";
import { AppError } from "@/server/errors";

// Private file storage (Neon Object Storage, S3 compatible). This is the ONLY file that knows
// which provider is used: to switch providers, change this file and the environment variables.
// Only storage KEYS are saved in the database, never addresses.
//
// Variables: STORAGE_ENDPOINT, STORAGE_REGION, STORAGE_ACCESS_KEY_ID, STORAGE_SECRET_ACCESS_KEY, STORAGE_BUCKET.
// On your own computer the AWS_* names that Neon prints are accepted as a fallback. On Vercel only the
// STORAGE_* names count: Vercel reserves AWS_REGION and AWS_SECRET_ACCESS_KEY and sets its own AWS_* values.
//
// Local mode: when NONE of the variables is set and the app is not running in production, photos are
// kept in the folder .local-photos (it must be in .gitignore). A PARTLY configured setup is an error,
// never a silent switch to the local folder.

type Storage = { client: S3Client; bucket: string } | { localDirectory: string };
let cached: Storage | undefined;

// Remove spaces and quotes that sometimes come along when a value is pasted. Empty becomes undefined.
const clean = (value: string | undefined) => value?.trim().replace(/^["']|["']$/g, "") || undefined;

function pick(primary: string, fallback: string): string | undefined {
  // "||" (not "??"): an empty STORAGE_* line must not hide a filled AWS_* line
  return clean(process.env[primary]) || (process.env.VERCEL ? undefined : clean(process.env[fallback]));
}

function localPath(directory: string, key: string): string {
  const file = resolve(directory, key);
  if (!file.startsWith(directory + sep)) throw new AppError("INVALID_STORAGE_KEY", "Invalid photo address", 400);
  return file;
}

function getStorage(): Storage {
  if (cached) return cached;

  const endpoint = pick("STORAGE_ENDPOINT", "AWS_ENDPOINT_URL_S3");
  const region = pick("STORAGE_REGION", "AWS_REGION");
  const accessKeyId = pick("STORAGE_ACCESS_KEY_ID", "AWS_ACCESS_KEY_ID");
  const secretAccessKey = pick("STORAGE_SECRET_ACCESS_KEY", "AWS_SECRET_ACCESS_KEY");
  const bucket = clean(process.env.STORAGE_BUCKET);

  // Nothing configured at all
  if (!endpoint && !region && !accessKeyId && !secretAccessKey && !bucket) {
    if (process.env.NODE_ENV !== "production") {
      if (process.env.NODE_ENV === "development") {
        console.warn("[storage] No storage variables set: photos are kept in .local-photos on this computer.");
      }
      cached = { localDirectory: resolve(process.cwd(), ".local-photos") };
      return cached;
    }
    throw new AppError(
      "STORAGE_UNAVAILABLE",
      "Photo storage is not configured. Ask the workspace owner to set up photo storage.",
      503,
    );
  }

  // Some set, some missing: a mistake to report. The message names variables, never values.
  if (!endpoint || !region || !accessKeyId || !secretAccessKey || !bucket) {
    const missing = [
      ["STORAGE_ENDPOINT", endpoint],
      ["STORAGE_REGION", region],
      ["STORAGE_ACCESS_KEY_ID", accessKeyId],
      ["STORAGE_SECRET_ACCESS_KEY", secretAccessKey],
      ["STORAGE_BUCKET", bucket],
    ]
      .filter(([, value]) => !value)
      .map(([name]) => name);
    throw new AppError("STORAGE_UNAVAILABLE", `Photo storage is only partly configured. Missing: ${missing.join(", ")}.`, 503);
  }
  if (!/^https:\/\//.test(endpoint)) {
    throw new AppError("STORAGE_UNAVAILABLE", "STORAGE_ENDPOINT must start with https://", 503);
  }
  if (!/^[a-z]{2}(-[a-z]+)+-\d+$/.test(region)) {
    throw new AppError("STORAGE_UNAVAILABLE", "STORAGE_REGION does not look like a region (it should be like eu-central-1).", 503);
  }

  cached = {
    bucket,
    client: new S3Client({
      endpoint,
      region,
      credentials: { accessKeyId, secretAccessKey },
      forcePathStyle: true, // required by Neon Object Storage
      requestChecksumCalculation: "WHEN_REQUIRED",
    }),
  };
  return cached;
}

export const storage = {
  async put(key: string, body: Uint8Array, contentType: string): Promise<void> {
    const configured = getStorage();
    if ("localDirectory" in configured) {
      const file = localPath(configured.localDirectory, key);
      await mkdir(dirname(file), { recursive: true });
      await writeFile(file, body);
      return;
    }
    const { client, bucket } = configured;
    await client.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: contentType }));
  },

  // Returns null when the object does not exist
  async get(key: string): Promise<Uint8Array | null> {
    const configured = getStorage();
    if ("localDirectory" in configured) {
      try {
        return new Uint8Array(await readFile(/* turbopackIgnore: true */ localPath(configured.localDirectory, key)));
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
        throw error;
      }
    }
    const { client, bucket } = configured;
    try {
      const response = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
      return (await response.Body?.transformToByteArray()) ?? null;
    } catch (error) {
      if (error instanceof Error && (error.name === "NoSuchKey" || error.name === "NotFound")) return null;
      throw error;
    }
  },

  async remove(key: string): Promise<void> {
    const configured = getStorage();
    if ("localDirectory" in configured) {
      try {
        await unlink(localPath(configured.localDirectory, key));
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      }
      return;
    }
    const { client, bucket } = configured;
    await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
  },
};