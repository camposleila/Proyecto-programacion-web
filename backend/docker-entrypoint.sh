#!/bin/sh
# Arranque del contenedor del backend.
# En un servidor Linux, Docker crea la carpeta montada ./uploads con dueño root y la API
# (que corre como el usuario node, sin privilegios) no podría guardar imágenes. Por eso, antes
# de iniciar, se crea uploads/productos, se le asigna al usuario node y recién entonces se
# arranca la API como node.
set -e

if [ "$(id -u)" = "0" ]; then
  mkdir -p /app/uploads/productos
  chown -R node:node /app/uploads 2>/dev/null || echo "Aviso: no se pudo cambiar el dueño de /app/uploads" >&2
  exec su-exec node "$@"
fi

exec "$@"
