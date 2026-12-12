FROM node:20-alpine

# 1. Создаём рабочую директорию и сразу передаём права пользователю node
RUN mkdir -p /app && chown -R node:node /app
WORKDIR /app

# 2. Переключаемся на пользователя node
USER node

# 3. Копируем файлы зависимостей с назначением владельца node
COPY --chown=node:node package*.json ./
RUN npm ci --omit=dev

# 4. Копируем остальной код (также от имени node)
COPY --chown=node:node . .

EXPOSE 3000

CMD ["node", "app.js"]
