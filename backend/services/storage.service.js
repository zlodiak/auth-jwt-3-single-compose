import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3';
import { Upload } from '@aws-sdk/lib-storage';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const STORAGE_DIR = path.join(__dirname, '..', 'uploads');
const STORAGE_DRIVER = process.env.STORAGE_DRIVER || 'local';

const s3Client = new S3Client({
  region: process.env.S3_REGION || 'ru-1',
  endpoint: process.env.S3_ENDPOINT || 'https://selcloud.ru',
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY,
    secretAccessKey: process.env.S3_SECRET_KEY,
  },
  forcePathStyle: true,
});

export async function savePdfStream(pdfDoc, fileName) {
  if (STORAGE_DRIVER === 's3') {
    const parallelUpload = new Upload({
      client: s3Client,
      params: {
        Bucket: process.env.S3_BUCKET,
        Key: fileName,
        Body: pdfDoc,
        ContentType: 'application/pdf',
      },
    });

    pdfDoc.end();
    await parallelUpload.done();
    return 's3';
  }

  await fs.promises.mkdir(STORAGE_DIR, { recursive: true });
  const filePath = path.join(STORAGE_DIR, fileName);

  await new Promise((resolve, reject) => {
    const writeStream = fs.createWriteStream(filePath);
    pdfDoc.pipe(writeStream);
    pdfDoc.end();

    writeStream.on('finish', resolve);
    writeStream.on('error', reject);
    pdfDoc.on('error', reject);
  });

  return 'local';
}

export async function getPdfReadStream(document) {
  if (document.storage === 's3') {
    const command = new GetObjectCommand({
      Bucket: process.env.S3_BUCKET,
      Key: document.fileName,
    });
    const response = await s3Client.send(command);
    return response.Body;
  }

  const filePath = path.join(STORAGE_DIR, document.fileName);
  if (!fs.existsSync(filePath)) {
    return null;
  }
  return fs.createReadStream(filePath);
}
