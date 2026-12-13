import { createFirebaseClient } from './firebase-client.js';

const form = document.getElementById('accountForm');
const emailInput = document.getElementById('accountEmail');
const passwordInput = document.getElementById('accountPassword');
const submitButton = document.getElementById('accountSubmit');
const modeToggle = document.getElementById('accountModeToggle');
const signOutButton = document.getElementById('accountSignOut');
const accountSession = document.getElementById('accountSession');
const title = document.getElementById('accountTitle');
const status = document.getElementById('accountStatus');

let firebaseClient;
let createAccountMode = false;

function showStatus(message, kind) {
  status.textContent = message;
  status.className = `account-status ${kind || ''}`.trim();
}

function updateMode() {
  title.textContent = createAccountMode ? 'Create Account' : 'Sign In';
  submitButton.textContent = createAccountMode ? 'Create Account' : 'Sign In';
  passwordInput.autocomplete = createAccountMode ? 'new-password' : 'current-password';
  modeToggle.textContent = createAccountMode
    ? 'Already have an account? Sign In'
    : 'Create an account';
}

function showUnavailable(message) {
  showStatus(message, 'error');
  form.querySelectorAll('input, button').forEach(control => {
    control.disabled = true;
  });
  modeToggle.disabled = true;
}

function showAuthError(error) {
  console.error('Firebase authentication failed:', error);
  const messages = {
    'auth/invalid-email': 'Enter a valid email address.',
    'auth/invalid-credential': 'The email or password is incorrect.',
    'auth/email-already-in-use': 'An account already uses this email address.',
    'auth/weak-password': 'Choose a password with at least 6 characters.',
    'auth/operation-not-allowed': 'Email and password sign-in is not enabled for this Firebase project.',
    'auth/network-request-failed': 'Could not reach Firebase. Check your connection and try again.'
  };
  showStatus(messages[error.code] || `Authentication failed: ${error.message}`, 'error');
}

async function initializeAccount() {
  try {
    firebaseClient = await createFirebaseClient();
  } catch (error) {
    console.error('Unable to initialize account services:', error);
    showUnavailable(error.message);
    return;
  }

  if (!firebaseClient) {
    showUnavailable('Sign-in is unavailable because Firebase configuration has not been supplied.');
    return;
  }

  firebaseClient.onAuthStateChanged(firebaseClient.auth, user => {
    const signedIn = Boolean(user && !user.isAnonymous);
    form.hidden = signedIn;
    modeToggle.hidden = signedIn;
    accountSession.hidden = !signedIn;

    if (signedIn) {
      showStatus(`Signed in as ${user.email || 'your account'}.`, 'success');
    } else {
      showStatus('Sign in or create an account to continue.', '');
    }
  });
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (!firebaseClient) return;

  submitButton.disabled = true;
  showStatus(createAccountMode ? 'Creating your account…' : 'Signing in…', '');

  try {
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    if (createAccountMode) {
      await firebaseClient.createUserWithEmailAndPassword(firebaseClient.auth, email, password);
    } else {
      await firebaseClient.signInWithEmailAndPassword(firebaseClient.auth, email, password);
    }
  } catch (error) {
    showAuthError(error);
  } finally {
    submitButton.disabled = false;
  }
});

modeToggle.addEventListener('click', () => {
  createAccountMode = !createAccountMode;
  form.reset();
  updateMode();
  showStatus('', '');
});

signOutButton.addEventListener('click', async () => {
  if (!firebaseClient) return;

  signOutButton.disabled = true;
  try {
    await firebaseClient.signOut(firebaseClient.auth);
  } catch (error) {
    console.error('Unable to sign out:', error);
    showStatus(`Sign out failed: ${error.message}`, 'error');
  } finally {
    signOutButton.disabled = false;
  }
});

updateMode();
initializeAccount();
