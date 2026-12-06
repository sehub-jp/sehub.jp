import { createMDX } from 'fumadocs-mdx/next';

const withMDX = createMDX();

/** @type {import('next').NextConfig} */
const config = { reactStrictMode: true, transpilePackages: ['@sehub/ui', '@sehub/auth'] };

export default withMDX(config);
