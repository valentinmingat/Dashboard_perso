// Configuration de l'app Web Firebase (projet « Dashboard perso »).
// Ces valeurs ne sont pas secrètes : la sécurité vient des règles Firestore (firestore.rules).
// À remplir avec l'objet firebaseConfig copié depuis la console Firebase.
export const firebaseConfig = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: '',
}

// Tant que la config est vide, l'app tourne en local uniquement.
export const isFirebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId)
