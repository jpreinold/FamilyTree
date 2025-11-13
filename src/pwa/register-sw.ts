import { registerSW } from 'virtual:pwa-register';

const intervalMS = 60 * 60 * 1000;

export const registerServiceWorker = () =>
  registerSW({
    immediate: true,
    onRegisteredSW(swUrl, registration) {
      if (registration) {
        setInterval(() => {
          registration.update();
        }, intervalMS);
      }
      console.info('Service worker registered:', swUrl);
    },
    onOfflineReady() {
      console.info('App ready for offline usage.');
    },
  });

export default registerServiceWorker;

