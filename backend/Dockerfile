FROM node:20-alpine

# 1. Создаём рабочую директорию и сразу передаём права пользователю node
RUN mkdir -p /app && chown -R node:node /app
WORKDIR /app

# 2. Переключаемся на пользователя node
USER node

COPY package*.json ./
RUN npm install
COPY . .
RUN npx prisma generate
CMD ["node", "src/app.js"]
