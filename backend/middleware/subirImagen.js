// Subida de imágenes de productos con multer.
// Las imágenes se guardan en backend/uploads/productos y se sirven en /uploads/productos/<archivo>.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import multer from 'multer';

const aqui = path.dirname(fileURLToPath(import.meta.url));
export const CARPETA_UPLOADS = path.resolve(aqui, '../uploads');
export const CARPETA_PRODUCTOS = path.join(CARPETA_UPLOADS, 'productos');
export const URL_PRODUCTOS = '/uploads/productos';

const TAMANO_MAXIMO_MB = 2;
const EXTENSIONES = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp'
};

fs.mkdirSync(CARPETA_PRODUCTOS, { recursive: true });

const almacenamiento = multer.diskStorage({
  destination: CARPETA_PRODUCTOS,
  // Nombre único generado por el servidor: nunca se usa el nombre que envía el cliente
  filename: (req, archivo, cb) => {
    cb(null, `producto-${Number(req.params.id)}-${Date.now()}${EXTENSIONES[archivo.mimetype]}`);
  }
});

const subir = multer({
  storage: almacenamiento,
  limits: { fileSize: TAMANO_MAXIMO_MB * 1024 * 1024, files: 1 },
  fileFilter: (req, archivo, cb) => {
    if (!EXTENSIONES[archivo.mimetype]) {
      const err = new Error('La imagen debe ser JPG, PNG o WEBP');
      err.status = 400;
      return cb(err);
    }
    cb(null, true);
  }
}).single('imagen');

// Middleware: recibe un archivo en el campo "imagen" (multipart/form-data)
// y traduce los errores de multer al formato del equipo { ok: false, mensaje }.
export function subirImagenProducto(req, res, next) {
  subir(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
      const mensaje = err.code === 'LIMIT_FILE_SIZE'
        ? `La imagen no puede pesar más de ${TAMANO_MAXIMO_MB} MB`
        : 'Envía una sola imagen en el campo "imagen"';
      return res.status(400).json({ ok: false, mensaje });
    }
    if (err.status) return res.status(err.status).json({ ok: false, mensaje: err.message });
    return next(err);
  });
}

// Borra del disco una imagen guardada por este módulo (ignora rutas ajenas o inexistentes)
export function borrarImagenProducto(imagenUrl) {
  if (typeof imagenUrl !== 'string' || !imagenUrl.startsWith(`${URL_PRODUCTOS}/`)) return;
  const archivo = path.join(CARPETA_PRODUCTOS, path.basename(imagenUrl));
  fs.promises.unlink(archivo).catch(() => {});
}
