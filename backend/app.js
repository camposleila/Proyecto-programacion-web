// configuración de express

import express from 'express';
import cors from 'cors';
import routes from './routes/index.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';
import { CARPETA_UPLOADS } from './middleware/subirImagen.js';

const app = express();

app.use(cors());          // permite que el frontend (otro puerto) llame a la API
app.use(express.json());

// Archivos subidos (imágenes de productos): GET /uploads/productos/<archivo>
app.use('/uploads', express.static(CARPETA_UPLOADS, { index: false, dotfiles: 'deny' }));

app.use('/api', routes);  // todas las rutas cuelgan de /api

app.use(notFound);        // 404 en formato JSON
app.use(errorHandler);    // manejo global de errores

export default app;
