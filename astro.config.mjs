import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwind from '@astrojs/tailwind';
import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
    integrations: [
        react({
            experimentalReactChildren: true,
        }),
        tailwind({
            applyBaseStyles: false,
        }),
        sitemap(),
    ],
    i18n: {
        defaultLocale: 'en',
        locales: ['en', 'vi', 'ko', 'zh', 'ja', 'ru', 'fr', 'de', 'es'],
        routing: {
            prefixDefaultLocale: false,
        },
    },
    output: 'server', // Enable SSR for dynamic property pages and SEO
    vite: {
        resolve: {
            alias: {
                '@': '/src', // Map @ to the new src directory for shadcn and other imports
            },
        },
    },
});
