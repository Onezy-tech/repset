// Minimal service worker to prevent 404 errors
self.addEventListener('install', () => {
    console.log('Service worker installed');
});

self.addEventListener('activate', () => {
    console.log('Service worker activated');
});