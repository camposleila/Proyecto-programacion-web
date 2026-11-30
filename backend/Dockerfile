FROM node:22-alpine

ENV NODE_ENV=production
ENV PORT=3000

WORKDIR /app

# Instalar dependencias primero para aprovechar la caché de capas
COPY package*.json ./
RUN npm ci --omit=dev

# Copiar archivos de arranque y carpetas de ejecución del backend
COPY app.js server.js ./
COPY config ./config
COPY controllers ./controllers
COPY datos_quemados ./datos_quemados
COPY middleware ./middleware
COPY routes ./routes
COPY scripts ./scripts
COPY uploads ./uploads

USER node

EXPOSE 3000

CMD ["node", "server.js"]