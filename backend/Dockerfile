FROM node:20-alpine

WORKDIR /app

# Сначала копируем только файлы зависимостей (для кэширования слоёв)
COPY package*.json ./
# Переключаемся с root на обычного пользователя
USER node
RUN npm ci --only=production

# Затем копируем остальной код приложения
COPY . .

EXPOSE 3000

CMD ["node", "app.js"]
