import dotenv from 'dotenv';
dotenv.config({ path: '.env' });

import express from 'express';
import cookieParser from 'cookie-parser';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import pino from 'pino';
import promBundle from 'express-prom-bundle';

const PORT = 3000;
const app = express();

const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
    redact: ['password', 'token', 'secret']
});
logger.info("логгер запущен");

app.use(express.json());
app.use(cookieParser());
app.use(express.urlencoded({ extended: true }));

const SALT_ROUNDS = 12;

const UserSchema = new mongoose.Schema({
  login: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  role: { type: String, required: true }
});

const User = mongoose.model('User', UserSchema);

// не нужен так как запросы не кроссдоменные потому что фронт и бек работают через один домен nginx
// app.use((req, res, next) => {
//   res.setHeader('Access-Control-Allow-Origin', process.env.HOST);
//   res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
//   res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
//   res.setHeader('Access-Control-Allow-Credentials', 'true');

//   if (req.method === 'OPTIONS') {
//     return res.sendStatus(204);
//   }

//   next();
// });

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

    const user = await User.findById(decoded.userId);
    if (!user) {
      logger.error('Пользователь не найден');
      return res.status(404).json({ message: "Пользователь не найден" });
    }

    logger.warn('Отправлена информация о пользователе');
    res.status(200).json({ login: user.login, role: user.role });
  } catch (e) {
    res.status(401).json({ message: "Невалидный или истёкший accessToken" + e.message + e.name });
  }
});

app.post("/api/login", async (req, res) => {
  try {
    const { login, password } = req.body;

    const user = await User.findOne({ login });
    if (!user) {
      logger.warn('Неверный логин или пароль');
      return res.status(401).json({ message: 'Неверный логин или пароль' });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      logger.warn('Неверный логин или пароль');
      return res.status(401).json({ message: 'Неверный логин или пароль' });
    }

    const { accessToken, refreshToken } = generateTokens({
      userId: user._id.toString(),
      role: user.role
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
          role: user.role
        }
      });
  } catch (err) {
    logger.error('Ошибка сервера');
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

app.listen(PORT, () => {
  console.log(`Express слушает только :${PORT}`);
  logger.info('Сервер успешно запущен на порту: %d', PORT);
});

async function startServer() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    logger.info('Подключено к MongoDB');

    app.listen(PORT, () => {
      logger.info(`Сервер запущен на порту ${process.env.MONGO_PORT}`);
    });
  } catch (err) {
    logger.info('Ошибка подключения к MongoDB:: %s', err);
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
