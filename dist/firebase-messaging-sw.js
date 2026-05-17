/* eslint-disable no-undef */
// Firebase Messaging service worker — keep version aligned with app `firebase` package.
importScripts(
  'https://www.gstatic.com/firebasejs/12.12.1/firebase-app-compat.js',
  'https://www.gstatic.com/firebasejs/12.12.1/firebase-messaging-compat.js',
);

firebase.initializeApp({
  apiKey: 'AIzaSyCBW3h7wayR_bVxyNVDp6C807pp6FURLRk',
  authDomain: 'bayanihire.firebaseapp.com',
  projectId: 'bayanihire',
  storageBucket: 'bayanihire.firebasestorage.app',
  messagingSenderId: '399275265137',
  appId: '1:399275265137:web:87ec28b0c4428b5bb15fd0',
  measurementId: 'G-9V18Y9HWYP',
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const notificationTitle = payload.notification?.title || 'BayaniHire';
  const notificationOptions = {
    body: payload.notification?.body || '',
    data: payload.data || {},
  };
  self.registration.showNotification(notificationTitle, notificationOptions);
});
