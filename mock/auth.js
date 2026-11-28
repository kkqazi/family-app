const listeners = new Set();
const st = { user: JSON.parse(sessionStorage.getItem('mockUser') || 'null') };
const set = u => { st.user = u; sessionStorage.setItem('mockUser', JSON.stringify(u)); listeners.forEach(f => f(u)); };
export const getAuth = () => ({ get currentUser() { return st.user && Object.assign(st.user, { getIdToken: async () => 'mock-token' }); } });
export const connectAuthEmulator = () => {};
export function onAuthStateChanged(a, f) { listeners.add(f); setTimeout(() => f(st.user), 0); return () => listeners.delete(f); }
export class GoogleAuthProvider { setCustomParameters() {} }
export async function signInWithPopup() { set({ uid: 'u_khurram', email: 'qazi.khurram@gmail.com', displayName: 'Khurram Qazi' }); return { user: st.user }; }
export const signInWithRedirect = signInWithPopup;
export async function createUserWithEmailAndPassword(a, email) { set({ uid: 'u_' + email.split('@')[0], email, displayName: '' }); return { user: st.user }; }
export async function signInWithEmailAndPassword(a, email) { set({ uid: 'u_' + email.split('@')[0], email, displayName: '' }); return { user: st.user }; }
export async function updateProfile(u, p) { Object.assign(st.user, p); set({ ...st.user }); }
export async function sendPasswordResetEmail() {}
export async function signOut() { set(null); }
