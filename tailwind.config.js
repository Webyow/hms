import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.dirname(fileURLToPath(import.meta.url));
export default {
  content: [
    path.join(root, 'apps/admin/index.html'),
    path.join(root, 'apps/admin/src/**/*.{js,jsx}'),
    path.join(root, 'apps/patient/src/**/*.{js,jsx}'),
    path.join(root, 'apps/doctor/src/**/*.{js,jsx}'),
    path.join(root, 'apps/nurse/src/**/*.{js,jsx}'),
    path.join(root, 'apps/staff/src/**/*.{js,jsx}'),
    path.join(root, 'packages/ui/src/**/*.{js,jsx}')
  ],
  theme: { extend: { colors: { medicore: { 700: '#0f766e', 800: '#115e59', 900: '#102b32' } } } },
  plugins: []
};
