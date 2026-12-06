import path from 'node:path';
import { fileURLToPath } from 'node:url';
const repoDir = path.dirname(fileURLToPath(import.meta.url));
export default {
  plugins: {
    tailwindcss: { config: path.join(repoDir, 'tailwind.config.js') },
    autoprefixer: {}
  }
};
