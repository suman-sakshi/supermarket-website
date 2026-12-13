const firebaseVersion = '11.6.1';

export async function createFirebaseClient() {
  if (typeof __firebase_config === 'undefined' || !__firebase_config) {
    return null;
  }

  let config;
  try {
    config = JSON.parse(__firebase_config);
  } catch (error) {
    console.error('Unable to parse the Firebase configuration:', error);
    throw new Error('The Firebase configuration is invalid.');
  }

  if (!config || typeof config !== 'object' || Array.isArray(config) || Object.keys(config).length === 0) {
    return null;
  }

  const [appSdk, authSdk, firestoreSdk] = await Promise.all([
    import(`https://www.gstatic.com/firebasejs/${firebaseVersion}/firebase-app.js`),
    import(`https://www.gstatic.com/firebasejs/${firebaseVersion}/firebase-auth.js`),
    import(`https://www.gstatic.com/firebasejs/${firebaseVersion}/firebase-firestore.js`)
  ]);

  const appName = 'ruby-supermarket-account';
  let app = appSdk.getApps().find(existingApp => existingApp.name === appName);
  if (!app) {
    app = appSdk.initializeApp(config, appName);
  }

  return {
    appId: typeof __app_id !== 'undefined' && __app_id ? __app_id : 'default-app-id',
    auth: authSdk.getAuth(app),
    db: firestoreSdk.getFirestore(app),
    onAuthStateChanged: authSdk.onAuthStateChanged,
    signInWithEmailAndPassword: authSdk.signInWithEmailAndPassword,
    createUserWithEmailAndPassword: authSdk.createUserWithEmailAndPassword,
    signOut: authSdk.signOut,
    doc: firestoreSdk.doc,
    getDoc: firestoreSdk.getDoc
  };
}
