FROM node:22-alpine

ENV NODE_ENV=production
ENV PORT=3000

WORKDIR /app

# su-exec: el contenedor arranca como root solo para arreglar los permisos de uploads
# y luego ejecuta la API como el usuario node (ver docker-entrypoint.sh)
RUN apk add --no-cache su-exec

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
COPY docker-entrypoint.sh /usr/local/bin/tarantines-entrypoint.sh

# Quita los CRLF del script (si el repo se clonó en Windows) y deja uploads a nombre de node
RUN sed -i 's/\r$//' /usr/local/bin/tarantines-entrypoint.sh \
    && chmod +x /usr/local/bin/tarantines-entrypoint.sh \
    && mkdir -p /app/uploads/productos \
    && chown -R node:node /app/uploads

EXPOSE 3000

ENTRYPOINT ["tarantines-entrypoint.sh"]
CMD ["node", "server.js"]
