import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Lee el .env de la raiz del proyecto, no importa desde donde se ejecute el script
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../.env');
dotenv.config({ path: raiz });
