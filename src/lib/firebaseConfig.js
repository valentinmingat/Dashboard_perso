// Configuration de l'app Web Firebase (projet « Dashboard perso »).
// Ces valeurs ne sont pas secrètes : la sécurité vient des règles Firestore (firestore.rules).
// measurementId (Google Analytics) volontairement omis : l'app n'utilise aucun traceur.
export const firebaseConfig = {
  apiKey: 'AIzaSyBKNP7yRrFfyZjwQeEHL4BwvyYyWCd1kxI',
  authDomain: 'dashboard-perso-ee458.firebaseapp.com',
  projectId: 'dashboard-perso-ee458',
  storageBucket: 'dashboard-perso-ee458.firebasestorage.app',
  messagingSenderId: '182580849547',
  appId: '1:182580849547:web:be8c93253a0820f5ff1d8e',
}

// Tant que la config est vide, l'app tourne en local uniquement.
export const isFirebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId)
