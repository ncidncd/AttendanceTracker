import { Platform } from 'react-native';

function ensureMeta(name, content) {
  if (typeof document === 'undefined') return;
  let meta = document.querySelector(`meta[name="${name}"]`);
  if (!meta) {
    meta = document.createElement('meta');
    meta.setAttribute('name', name);
    document.head.appendChild(meta);
  }
  meta.setAttribute('content', content);
}

function ensureLink(rel, href) {
  if (typeof document === 'undefined') return;
  let link = document.querySelector(`link[rel="${rel}"]`);
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', rel);
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function applyPwaMeta() {
  ensureLink('manifest', '/manifest.webmanifest');
  ensureLink('apple-touch-icon', '/assets/icon.png');
  ensureMeta('theme-color', '#f7f7f7');
  ensureMeta('apple-mobile-web-app-capable', 'yes');
  ensureMeta('apple-mobile-web-app-title', 'Attendance');
  ensureMeta('apple-mobile-web-app-status-bar-style', 'default');
  ensureMeta('mobile-web-app-capable', 'yes');
}

function registerServiceWorker() {
  if (typeof window === 'undefined') return;
  if (!('serviceWorker' in navigator)) return;

  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

export function initPwa() {
  if (Platform.OS !== 'web') return;
  applyPwaMeta();
  registerServiceWorker();
}
