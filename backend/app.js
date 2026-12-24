import dotenv from 'dotenv';
dotenv.config({ path: '.env' });

import express from 'express';
import cookieParser from 'cookie-parser';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import pino from 'pino';
import promBundle from 'express-prom-bundle';
import pkg from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import PDFDocument from 'pdfkit';
// import crypto  from 'crypto';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import { savePdfStream, getPdfReadStream } from './services/storage.service.js';

const { PrismaClient } = pkg;

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});
const prisma = new PrismaClient({ adapter });

const PORT = process.env.PORT || 3000;
const app = express();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const STORAGE_DIR = path.join(__dirname, 'uploads', 'pdfs');
fs.mkdirSync(STORAGE_DIR, { recursive: true })

const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
    redact: ['password', 'token', 'secret']
});
logger.info("логгер запущен");

app.use(express.json());
app.use(cookieParser());
app.use(express.urlencoded({ extended: true }));

const metricsMiddleware = promBundle({
  includeMethod: true,
  includePath: true,
  includeStatusCode: true,
  normalizePath: true, // защищает память от бесконечных URL вида /users/1, /users/2
  promClient: {
    collectDefaultMetrics: {} // автоматически собирает CPU, RAM и Event Loop Lag Node.js
  }
});

app.use(metricsMiddleware); // создаст эндпоинт GET /metrics

app.get("/", (req, res)=>{
  logger.info("запрошена корневая страничка");
  return res.status(200).json({ message: 'всем привет' });
})

app.get("/api/auth/me", async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    const body = req.body || {};
    const token = body.accessToken || (authHeader && authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null);

    if (!token) {
      logger.info("Отсутствует accessToken");
      return res.status(401).json({ message: "Отсутствует accessToken" });
    }

    const decoded = jwt.verify(token, process.env.SECRET_ACCESS);
    if (decoded.exp && decoded.exp < Math.floor(Date.now() / 1000)) {
      logger.warh("Время жизни accessToken истекло");
      return res.status(401).json({ message: "Время жизни accessToken истекло" });
    }

    const user = await prisma.user.findUnique({
      where: { id: Number(decoded.userId) },
      include: { role: true }
    });

    if (!user || user.disabled) {
      logger.error('Пользователь не найден или отключён');
      return res.status(404).json({ message: "Пользователь не найден" });
    }    

    logger.warn('Отправлена информация о пользователе');
    res.status(200).json({ login: user.login, role: user.role.name });
  } catch (e) {
    res.status(401).json({ message: "Невалидный или истёкший accessToken" + e.message + e.name });
  }
});

app.post("/api/login", async (req, res) => {
  try {
    const { login, password } = req.body;

    const user = await prisma.user.findUnique({
      where: { login },
      include: { role: true } 
    });

    if (!user) {
      logger.warn('Неверный логин или пароль');
      return res.status(401).json({ message: 'Неверный логин или пароль' });
    }

    if (user.disabled) {
      logger.warn('Попытка входа в отключённый аккаунт: %s', login);
      return res.status(403).json({ message: 'Аккаунт отключён' });
    }    

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      logger.warn('Неверный логин или пароль');
      return res.status(401).json({ message: 'Неверный логин или пароль' });
    }

    const { accessToken, refreshToken } = generateTokens({
      userId: user.id,
      role: user.role.name
    });

    logger.info('Пользователь авторизовался');

    res
      .cookie('refreshToken', refreshToken, {
        httpOnly: true,
        maxAge: 7 * 24 * 60 * 60 * 1000,
        sameSite: process.env.SAME_SITE
      })
      .status(200)
      .type('json')
      .send({
        accessToken,
        user: {
          login: user.login,
          role: user.role.name
        }
      });
  } catch (err) {
    logger.error(err, 'Ошибка сервера при логине');
    res.status(500).json({ message: 'Ошибка сервера' });
  }
});

app.post("/api/refresh-token", async (req, res) => {
  try {
    const refreshToken_ = req.cookies.refreshToken;
    if (!refreshToken_) {
      logger.error('Refresh токен отсутствует');
      return res.status(401).json({ message: 'Refresh токен отсутствует' });
    }

    const decodedRefresh = jwt.verify(refreshToken_, process.env.SECRET_REFRESH);
    if (decodedRefresh.exp && decodedRefresh.exp < Math.floor(Date.now() / 1000)) {
      logger.error('Время жизни refresh токена истекло');
      return res.status(401).json({ message: 'Время жизни refresh токена истекло' });
    }

    const user = { userId: decodedRefresh.userId, role: decodedRefresh.role };
    const { accessToken, refreshToken } = generateTokens(user);

    return res
      .cookie('refreshToken', refreshToken, {
        httpOnly: true,
        maxAge: 7 * 24 * 60 * 60 * 1000,
        sameSite: process.env.SAME_SITE
      })    
      .status(200)    
      .json({ accessToken });    
  } catch(e) {
    logger.error('Невалидный или истёкший refresh токен');
    return res.status(403).json({ message: 'Невалидный или истёкший refresh токен' });
  }
});

app.post("/api/logout", async (req, res) => {
  logger.warn('Пользовательт произвёл разлогин');
  res
    .clearCookie('refreshToken', {
      httpOnly: true,
      sameSite: process.env.SAME_SITE,
      path: '/'
    })
    .status(200)
    .json({ message: 'Logged out' });
});

app.use((req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    logger.error('Заголовок Authorization не предоставлен или неверный формат');
    return res.status(401).json({ message: 'Заголовок Authorization не предоставлен или неверный формат' });
  }

  const token = authHeader.slice(7);
  if (!token || token === 'undefined') {
    logger.error('Отсутствует accessToken' );
    return res.status(401).json({ message: 'Отсутствует accessToken' });
  }

  try {
    const decodedAccessToken = jwt.verify(token, process.env.SECRET_ACCESS);
    if (decodedAccessToken.exp && decodedAccessToken.exp < Math.floor(Date.now() / 1000)) {
      logger.error('Время жизни accessToken истекло' );
      return res.status(401).json({ message: 'Время жизни accessToken истекло' });
    }

    req.user = decodedAccessToken;
    
    next();
  } catch(e) {
    res.status(401).type('json').send({ message: 'no access because fake accessToken' + e });
  }
});

app.get('/api/area1', (req, res) => {
  logger.info('успешно отдала браузеру json для странички area1');
  res.status(200).type('json').send({ message: 'area1 page is available' });
});

// Пример роута GET /api/users?page=1&limit=10
app.get('/api/users', async (req, res, next) => {
  try {
    // 1. Парсим и валидируем query-параметры (защита от отрицательных и слишком больших чисел)
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));
    
    // 2. Вычисляем смещение (сколько записей пропустить)
    const skip = (page - 1) * limit;

    // 3. Выполняем два запроса в одной транзакции: список и общее количество
    const [users, totalItems] = await prisma.$transaction([
      prisma.user.findMany({
        skip,
        take: limit,
        orderBy: {
          createdAt: 'desc', // Использует ваш индекс @@index([createdAt])
        },
        select: {
          id: true,
          login: true,
          createdAt: true,
          disabled: true,
          role: {
            select: { name: true }, // Подтягиваем название роли без лишних данных
          },
          // passwordHash намеренно не выбираем в целях безопасности
        },
      }),
      prisma.user.count(),
    ]);

    // 4. Формируем ответ с метаданными
    const totalPages = Math.ceil(totalItems / limit);

    res.json({
      data: users,
      meta: {
        totalItems,
        totalPages,
        currentPage: page,
        itemsPerPage: limit,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    });
  } catch (error) {
    next(error);
  }
});

const { savePdfStream, getPdfReadStream } = require('./services/storage.service');

app.post('/api/reports/generate', async (req, res, next) => {
  try {
    const userId = Number(req.query.userId);
    if (!userId) {
      return res.status(400).json({ message: 'userId обязателен' });
    }

    const fileName = `${crypto.randomUUID()}.pdf`;
    const content = generateRandomText(1000);

    const doc = new PDFDocument();
    doc.fontSize(12).text(content, { align: 'left' });

    // Сохраняем поток (в S3 или локально — в зависимости от STORAGE_DRIVER)
    const usedStorage = await savePdfStream(doc, fileName);

    const savedDoc = await prisma.document.create({
      data: {
        fileName,
        storage: usedStorage, // Запишет 's3' на проде и 'local' (или тоже 's3') дома
        userId,
      },
    });

    res.status(201).json({
      message: 'PDF успешно создан',
      document: savedDoc,
    });
  } catch (error) {
    next(error);
  }
});

app.get('/api/reports/:id/download', async (req, res, next) => {
  try {
    const documentId = Number(req.params.id);
    if (!documentId) {
      return res.status(400).json({ message: 'Некорректный ID документа' });
    }

    const document = await prisma.document.findUnique({
      where: { id: documentId },
    });

    if (!document) {
      return res.status(404).json({ message: 'Документ не найден в базе' });
    }

    const fileStream = await getPdfReadStream(document);

    if (!fileStream) {
      return res.status(404).json({ message: 'Файл отсутствует в хранилище' });
    }

    // Устанавливаем заголовки скачивания (аналог res.download для потоков)
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="report-${document.id}.pdf"`);

    fileStream.on('error', (err) => {
      if (!res.headersSent) next(err);
    });

    fileStream.pipe(res);
  } catch (error) {
    next(error);
  }
});


// Пример роута GET /api/reports/all?page=1&limit=10
app.get('/api/reports/all', async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;

    const [documents, totalItems] = await prisma.$transaction([
      prisma.document.findMany({
        skip,
        take: limit,
        orderBy: {
          createdAt: 'desc',
        },
        select: {
          id: true,
          fileName: true,
          storage: true,
          userId: true,
          createdAt: true,
        },
      }),
      prisma.document.count(),
    ]);

    const totalPages = Math.ceil(totalItems / limit);

    res.json({
      data: documents,
      meta: {
        totalItems,
        totalPages,
        currentPage: page,
        itemsPerPage: limit,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    });
  } catch (error) {
    next(error);
  }
});

app.listen(PORT, () => {
  console.log(`Express слушает только :${PORT}`);
  logger.info('Сервер успешно запущен на порту: %d', PORT);
});

async function startServer() {
  try {
    await prisma.$connect();
    logger.info('Подключено к PostgreSQL через Prisma');

    app.listen(PORT, () => {
      console.log(`Express слушает только :${PORT}`);
      logger.info('Сервер успешно запущен на порту: %d', PORT);
    });
  } catch (err) {
    logger.error('Ошибка подключения к PostgreSQL: %s', err.message);
    process.exit(1);
  }
}

startServer();

function generateTokens(user) {
  const accessToken = jwt.sign(user, process.env.SECRET_ACCESS, { expiresIn: '1h' });
  const refreshToken = jwt.sign(user, process.env.SECRET_REFRESH, { expiresIn: '7d' });
  logger.info('Сгенерирована пара токенов');
  return { accessToken, refreshToken };
}

function generateRandomText(length = 1000) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 ';
  const bytes = crypto.randomBytes(length);
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars[bytes[i] % chars.length];
  }
  return result;
}