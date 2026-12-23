# Long-lived Node deployment (web + worker + realtime sidecars share this image)
FROM node:20-bookworm-slim
WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .
RUN npx prisma generate && npm run build

ENV NODE_ENV=production
ENV PORT=8083
EXPOSE 8083 8084

CMD ["npm", "run", "start"]
