import {initializeApp} from 'firebase/app';
import {getAuth,GoogleAuthProvider,signInWithPopup,signOut,onAuthStateChanged,type User} from 'firebase/auth';
import {getFirestore,doc,getDocFromServer,runTransaction} from 'firebase/firestore';
import {isState,type State} from './domain';
const env=import.meta.env;
const config={apiKey:env.VITE_FIREBASE_API_KEY,authDomain:env.VITE_FIREBASE_AUTH_DOMAIN,projectId:env.VITE_FIREBASE_PROJECT_ID,appId:env.VITE_FIREBASE_APP_ID};
export const configured=Object.values(config).every(Boolean);
const app=configured?initializeApp(config):null;
const auth=app?getAuth(app):null,db=app?getFirestore(app):null;
export function observe(cb:(u:User|null)=>void){return auth?onAuthStateChanged(auth,cb):()=>{}}
export async function connect(){if(!auth)throw new Error('Configura o Firebase primeiro.');return (await signInWithPopup(auth,new GoogleAuthProvider())).user}
export async function disconnect(){if(auth)await signOut(auth)}
function ref(user:User){if(!db)throw new Error('Firebase indisponível');return doc(db,'owners',user.uid,'planner','state')}
export async function pull(user:User):Promise<{state:State;revision:number}|null>{const snap=await getDocFromServer(ref(user));if(!snap.exists())return null;const data=snap.data();if(!isState(data.state)||!Number.isInteger(data.revision))throw new Error('Dados incompatíveis');return {state:data.state,revision:data.revision}}
export async function push(user:User,state:State,expected:number){if(new TextEncoder().encode(JSON.stringify(state)).length>700000)throw new Error('Dados próximos do limite de um documento Firestore. Exporta um backup; é necessária a migração para documentos separados.');if(!db)throw new Error('Firebase indisponível');const target=ref(user);return runTransaction(db,async tx=>{const old=await tx.get(target);const revision=old.exists()?old.data().revision:0;if(revision!==expected)throw new RevisionChanged();const next=revision+1;tx.set(target,{state,revision:next});return next})}

export class RevisionChanged extends Error{constructor(){super('A versão remota mudou; será feita nova tentativa.');this.name='RevisionChanged'}}
