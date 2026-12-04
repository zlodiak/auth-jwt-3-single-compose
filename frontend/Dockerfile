# Этап 1: Сборка приложения
FROM node:20-alpine AS build
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build -- --configuration production

# Этап 2: Раздача статики через Nginx
FROM nginx:alpine

# Копируем наш конфиг Nginx
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Копируем собранный билд Angular в папку Nginx
# ВНИМАНИЕ: проверьте путь! В Angular 17+ сборка лежит в dist/<имя-проекта>/browser
COPY --from=build /app/dist/frontend/browser /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
