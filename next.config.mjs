/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  compress: true,
  experimental: {
    /* O unpdf traz o pdf.js já preparado para servidor; deixá-lo fora do
       bundle evita que o webpack o tente reempacotar. */
    serverComponentsExternalPackages: ['unpdf'],
  },
}

export default nextConfig
