const fs = require('fs');
const path = require('path');
const { S3Client, GetObjectCommand } = require('@aws-sdk/client-s3');
const { Upload } = require('@aws-sdk/lib-storage');

const STORAGE_DIR = path.join(__dirname, '..', 'uploads');
const STORAGE_DRIVER = process.env.STORAGE_DRIVER || 'local'; // 'local' или 's3'

const s3Client = new S3Client({
  region: process.env.S3_REGION || 'ru-1',
  endpoint: process.env.S3_ENDPOINT || 'https://selcloud.ru',
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY,
    secretAccessKey: process.env.S3_SECRET_KEY,
  },
  forcePathStyle: true,
});

/**
 * Сохраняет поток PDFDocument в выбранное хранилище (s3 или local)
 */
async function savePdfStream(pdfDoc, fileName) {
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

    pdfDoc.end(); // Запускаем генерацию PDF в поток
    await parallelUpload.done();
    return 's3';
  }

  // Fallback для локального сохранения (STORAGE_DRIVER === 'local')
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

/**
 * Возвращает поток чтения (ReadableStream) для скачивания файла
 */
async function getPdfReadStream(document) {
  if (document.storage === 's3') {
    const command = new GetObjectCommand({
      Bucket: process.env.S3_BUCKET,
      Key: document.fileName,
    });
    const response = await s3Client.send(command);
    return response.Body; // В AWS SDK v3 это стандартный Node.js Readable stream
  }

  // Чтение старых локальных файлов (document.storage === 'local')
  const filePath = path.join(STORAGE_DIR, document.fileName);
  if (!fs.existsSync(filePath)) {
    return null;
  }
  return fs.createReadStream(filePath);
}

module.exports = { savePdfStream, getPdfReadStream };
