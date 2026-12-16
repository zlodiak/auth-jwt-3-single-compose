FROM node:22-alpine

# 1. Создаём рабочую директорию и сразу передаём права пользователю node
RUN mkdir -p /app && chown -R node:node /app
WORKDIR /app

RUN chown -R node:node /app

USER node

# Копируем файлы с правами пользователя node
COPY --chown=node:node package*.json ./
COPY --chown=node:node prisma ./prisma/
COPY --chown=node:node prisma7.config.ts ./
RUN npm install
RUN npx prisma generate

COPY --chown=node:node . .

EXPOSE 3000

# 4. При старте контейнера накатываем неприменённые миграции и запускаем сервер
CMD ["sh", "-c", "npx prisma migrate deploy && node app.js"]
