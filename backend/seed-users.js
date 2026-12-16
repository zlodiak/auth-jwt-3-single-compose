import dotenv from 'dotenv';
dotenv.config({ path: '.env' });

import bcrypt from 'bcrypt';
import pkg from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const { PrismaClient } = pkg;
const SALT_ROUNDS = 12;

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});
const prisma = new PrismaClient({ adapter });

async function seedDatabase() {
  try {
    await prisma.$connect();
    console.log('Подключено к PostgreSQL');

    // 1. Сначала очищаем дочернюю таблицу (users), затем родительскую (roles)
    await prisma.user.deleteMany({});
    await prisma.role.deleteMany({});
    console.log('Таблицы users и roles очищены');

    // 2. Заполняем справочник ролей (родительская таблица)
    const roleNames = ['admin', 'editor', 'viewer'];
    for (const name of roleNames) {
      await prisma.role.create({
        data: { name },
      });
    }
    console.log('Справочник roles заполнен:', roleNames.join(', '));

    // 3. Создаём пользователей и связываем их с ролями по имени
    const plainUsers = [
      { login: 'admin', password: 'admin123', role: 'admin' },
      { login: 'editor', password: 'edit123', role: 'editor' },
      { login: 'viewer', password: 'view123', role: 'viewer' },
    ];

    let created = 0;

    for (const u of plainUsers) {
      const passwordHash = await bcrypt.hash(u.password, SALT_ROUNDS);

      await prisma.user.create({
        data: {
          login: u.login,
          passwordHash,
          // Prisma сама найдёт запись в таблице roles по уникальному name и подставит её id в role_id
          role: {
            connect: { name: u.role },
          },
        },
      });

      console.log(`  создан: ${u.login} | роль: ${u.role}`);
      created++;
    }

    console.log(`Итого: создано пользователей — ${created}`);
  } catch (err) {
    console.error('Ошибка при сидировании:', err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
    console.log('Соединение закрыто');
  }
}

seedDatabase();
