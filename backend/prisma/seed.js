import dotenv from 'dotenv';
dotenv.config({ path: '.env' });

import bcrypt from 'bcrypt';
import pkg from '@prisma/client';
const { PrismaClient } = pkg;

import { PrismaPg } from '@prisma/adapter-pg';

const SALT_ROUNDS = 12;

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});
const prisma = new PrismaClient({ adapter });

async function seedUsers() {
  try {
    await prisma.$connect();
    console.log('Подключено к PostgreSQL');

    const plainUsers = [
      { login: 'admin', password: 'admin123', role: 'admin' },
      { login: 'editor', password: 'edit123', role: 'editor' },
      { login: 'viewer', password: 'view123', role: 'viewer' },
    ];

    await prisma.user.deleteMany({});
    console.log('Таблица users очищена');

    let created = 0;
    let skipped = 0;

    for (const u of plainUsers) {
      const existing = await prisma.user.findUnique({
        where: { login: u.login },
      });

      if (existing) {
        console.log(`  пропущен (уже существует): ${u.login}`);
        skipped++;
      } else {
        const passwordHash = await bcrypt.hash(u.password, SALT_ROUNDS);
        await prisma.user.create({
          data: {
            login: u.login,
            passwordHash,
            role: u.role,
          },
        });
        console.log(`  создан: ${u.login} | ${u.role}`);
        created++;
      }
    }

    console.log(`Итого: создано ${created}, пропущено ${skipped}`);
  } catch (err) {
    console.error('Ошибка:', err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
    console.log('Соединение закрыто');
  }
}

seedUsers();
