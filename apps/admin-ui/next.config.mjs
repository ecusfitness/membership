import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  // Required for pnpm monorepo — traces deps from repo root and emits apps/admin-ui/server.js
  outputFileTracingRoot: path.join(__dirname, '../..'),
};

export default nextConfig;
