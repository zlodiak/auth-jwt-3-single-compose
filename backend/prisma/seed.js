import dotenv from 'dotenv';
dotenv.config({ path: '.env' });

import bcrypt from 'bcrypt';
import pkg from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const { PrismaClient } = pkg;
const SALT_ROUNDS = 12;
const TOTAL_USERS = 200_000;
const BATCH_SIZE = 10_000;

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});
const prisma = new PrismaClient({ adapter });

async function seedUsers() {
  const startTime = Date.now();

  try {
    await prisma.$connect();
    console.log('Подключено к PostgreSQL');

    // 1. Очищаем обе таблицы и сбрасываем счётчики ID
    await prisma.$executeRawUnsafe('TRUNCATE TABLE users, roles RESTART IDENTITY CASCADE;');
    console.log('Таблицы users и roles очищены, счётчики ID сброшены');

    // 2. Заполняем справочник ролей и запоминаем их ID
    const roleNames = ['admin', 'editor', 'viewer'];
    const roleMap = {};

    for (const name of roleNames) {
      const createdRole = await prisma.role.create({
        data: { name },
      });
      roleMap[name] = createdRole.id;
    }
    console.log('Справочник roles заполнен:', roleMap);

    // 3. Обязательные 3 пользователя с реальными хешами паролей
    const baseUsers = [
      { login: 'admin', password: 'admin123', role: 'admin', disabled: false },
      { login: 'editor', password: 'edit123', role: 'editor', disabled: false },
      { login: 'viewer', password: 'view123', role: 'viewer', disabled: false },
    ];

    const usersBuffer = [];

    for (const u of baseUsers) {
      const passwordHash = await bcrypt.hash(u.password, SALT_ROUNDS);
      usersBuffer.push({
        login: u.login,
        passwordHash,
        roleId: roleMap[u.role],
        disabled: u.disabled,
      });
    }

    // 4. Генерируем 199 997 тестовых пользователей
    console.log(`Генерация ${TOTAL_USERS} записей в памяти...`);
    const dummyPasswordHash = await bcrypt.hash('test12345', 4);
    const now = Date.now();
    const oneYearMs = 365 * 24 * 60 * 60 * 1000;

    for (let i = baseUsers.length + 1; i <= TOTAL_USERS; i++) {
      const roleName = i % 20 === 0 ? 'admin' : i % 5 === 0 ? 'editor' : 'viewer';

      usersBuffer.push({
        login: `user_${i}`,
        passwordHash: dummyPasswordHash,
        roleId: roleMap[roleName],
        disabled: i % 10 === 0,
        createdAt: new Date(now - Math.floor(Math.random() * oneYearMs)),
      });
    }

    // 5. Загружаем в PostgreSQL пачками по 10 000 записей
    console.log('Запись в PostgreSQL пачками...');
    let inserted = 0;

    for (let i = 0; i < usersBuffer.length; i += BATCH_SIZE) {
      const batch = usersBuffer.slice(i, i + BATCH_SIZE);
      const result = await prisma.user.createMany({
        data: batch,
        skipDuplicates: true,
      });
      inserted += result.count;
      console.log(`  загружено: ${inserted} / ${TOTAL_USERS}`);
    }

    const elapsedSec = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log(`Готово! Создано ${inserted} пользователей за ${elapsedSec} сек.`);
  } catch (err) {
    console.error('Ошибка при сидировании:', err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
    console.log('Соединение закрыто');
  }
}

seedUsers();
