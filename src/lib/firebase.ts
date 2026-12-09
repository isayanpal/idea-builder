import "server-only";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import { env, parseServiceAccount } from "./env";

let instance: Firestore | undefined;

export function db(): Firestore {
  if (!instance) {
    if (!getApps().length) {
      initializeApp({
        credential: cert(parseServiceAccount(env().FIREBASE_SERVICE_ACCOUNT)),
      });
    }
    instance = getFirestore();
    instance.settings({ ignoreUndefinedProperties: true });
  }
  return instance;
}
