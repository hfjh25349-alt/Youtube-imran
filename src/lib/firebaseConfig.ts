// =========================================================================
// YouTube Imran — Live Firebase Configuration (imran-45efc)
// =========================================================================

export const FIREBASE_CONFIG = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyD4Ja2ebnUvqtW6GVLApzo9on87GEa-YJo',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'imran-45efc.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'imran-45efc',
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'imran-45efc.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '659766511005',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:659766511005:web:58a48948be9310b9bb5b74',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-5V9SY2V48S',
};
