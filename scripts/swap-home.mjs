// Después del build: la página de marca queda como portada (/) y el portafolio 3D en /3d.
// /marca sigue funcionando para los enlaces viejos.
import fs from 'node:fs/promises';

const three = await fs.readFile('dist/index.html', 'utf8');
const brand = await fs.readFile('dist/marca/index.html', 'utf8');
await fs.writeFile('dist/3d.html', three);
await fs.writeFile('dist/index.html', brand.replace(/(=\s*["'])\.\.\//g, '$1./'));
console.log('Portada: marca · 3D en /3d');
