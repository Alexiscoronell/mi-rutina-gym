// =========================================================
// CONFIGURACIÓN DE FIREBASE (SDK MODULAR v10 DESDE CDN)
// =========================================================

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

export const firebaseConfig = {
  apiKey: "AIzaSyCtr_5wzMe3OgPmrd6oCAn8pFwz4hCsJQI",
  authDomain: "gymtrack-personal.firebaseapp.com",
  projectId: "gymtrack-personal",
  storageBucket: "gymtrack-personal.firebasestorage.app",
  messagingSenderId: "941977578526",
  appId: "1:941977578526:web:b7f71aa2a41a67bea6920f"
};

export function isFirebaseConfigured() {
  return (
    Boolean(firebaseConfig.apiKey) &&
    !firebaseConfig.apiKey.startsWith("TU_") &&
    Boolean(firebaseConfig.projectId) &&
    !firebaseConfig.projectId.startsWith("TU_")
  );
}

let app = null;
let auth = null;
let db = null;
let googleProvider = null;

if (isFirebaseConfigured()) {
  try {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
    googleProvider = new GoogleAuthProvider();
    googleProvider.setCustomParameters({ prompt: "select_account" });

    // Resuelve el retorno si en celular se usó redirect
    getRedirectResult(auth).catch((err) => {
      console.warn("Firebase redirect result warning:", err);
    });
  } catch (err) {
    console.error("Error inicializando Firebase:", err);
  }
}

export function subscribeAuth(callback) {
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGoogle() {
  if (!auth || !googleProvider) {
    throw new Error("Firebase todavía no está configurado en js/firebaseConfig.js");
  }
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (err) {
    // Si el navegador móvil bloquea popups, usa redirección automáticamente
    if (
      err?.code === "auth/popup-blocked" ||
      err?.code === "auth/operation-not-supported-in-this-environment"
    ) {
      await signInWithRedirect(auth, googleProvider);
      return null;
    }
    throw err;
  }
}

export async function signOutUser() {
  if (!auth) return;
  await signOut(auth);
}

export { db, auth, doc, getDoc, setDoc };
