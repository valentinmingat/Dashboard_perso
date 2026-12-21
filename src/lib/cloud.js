import { cloudApi } from './cloudCore'
import { db } from './firebase'

export { clean } from './cloudCore'

// Accès Firestore de l'app (voir cloudCore.js).
export const cloud = db ? cloudApi(db) : null
export const { writeDoc, removeDoc, wipeCollection } = cloud || {}
