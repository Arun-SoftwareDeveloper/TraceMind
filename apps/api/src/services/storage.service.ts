import fs from 'node:fs/promises';
import path from 'node:path';
import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';

const LOCAL_UPLOAD_DIR = path.resolve(process.cwd(), '.data', 'uploads');

function getS3Client(): S3Client | null {
  if (!process.env.S3_ENDPOINT || process.env.NODE_ENV === 'test') {
    return null;
  }
  return new S3Client({
    region: process.env.S3_REGION || 'us-east-1',
    endpoint: process.env.S3_ENDPOINT,
    forcePathStyle: process.env.S3_FORCE_PATH_STYLE === 'true',
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY || 'minioadmin',
      secretAccessKey: process.env.S3_SECRET_KEY || 'minioadmin',
    },
  });
}

export async function storeRawLogObject(key: string, content: Buffer | string): Promise<void> {
  const client = getS3Client();
  const bucket = process.env.S3_BUCKET || 'tracemind-logs';

  if (client) {
    try {
      await client.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: key,
          Body: content,
          ContentType: 'text/plain; charset=utf-8',
        }),
      );
      return;
    } catch (err) {
      console.warn('[storage] S3/MinIO unavailable, falling back to local storage:', err);
    }
  }

  const localPath = path.join(LOCAL_UPLOAD_DIR, key);
  await fs.mkdir(path.dirname(localPath), { recursive: true });
  await fs.writeFile(localPath, content);
}

export async function readRawLogObject(key: string): Promise<string> {
  const client = getS3Client();
  const bucket = process.env.S3_BUCKET || 'tracemind-logs';

  if (client) {
    try {
      const resp = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
      if (resp.Body) {
        return await resp.Body.transformToString('utf-8');
      }
    } catch {
      // Fall through to local disk
    }
  }

  const localPath = path.join(LOCAL_UPLOAD_DIR, key);
  return await fs.readFile(localPath, 'utf-8');
}
