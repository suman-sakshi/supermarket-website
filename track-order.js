import { createFirebaseClient } from './firebase-client.js';

const authStatus = document.getElementById('orderAuthStatus');
const signInLink = document.getElementById('orderSignInLink');
const form = document.getElementById('orderLookupForm');
const orderInput = document.getElementById('orderId');
const lookupStatus = document.getElementById('orderLookupStatus');
const result = document.getElementById('orderResult');

let firebaseClient;
let currentUser;

function showAuthStatus(message, kind) {
  authStatus.textContent = message;
  authStatus.className = `account-status ${kind || ''}`.trim();
}

function showLookupStatus(message, kind) {
  lookupStatus.textContent = message;
  lookupStatus.className = `account-status ${kind || ''}`.trim();
}

function showUnavailable(message) {
  showAuthStatus(message, 'error');
  signInLink.hidden = true;
}

function renderOrder(orderId, data) {
  if (typeof data.status !== 'string' || !data.status.trim()) {
    showLookupStatus('The order was found, but it does not have a tracking status yet.', 'error');
    result.hidden = true;
    return;
  }

  result.replaceChildren();
  const heading = document.createElement('h2');
  heading.textContent = `Order ${orderId}`;
  const statusLine = document.createElement('p');
  statusLine.textContent = `Status: ${data.status}`;
  result.append(heading, statusLine);

  if (typeof data.createdAt === 'string') {
    const createdLine = document.createElement('p');
    createdLine.textContent = `Placed: ${data.createdAt}`;
    result.appendChild(createdLine);
  }

  if (typeof data.total === 'number' && Number.isFinite(data.total)) {
    const currency = typeof data.currency === 'string' ? data.currency : '';
    const totalLine = document.createElement('p');
    totalLine.textContent = `Total: ${currency ? `${currency} ` : ''}${data.total.toFixed(2)}`;
    result.appendChild(totalLine);
  }

  result.hidden = false;
  showLookupStatus('', '');
}

async function initializeOrderTracking() {
  try {
    firebaseClient = await createFirebaseClient();
  } catch (error) {
    console.error('Unable to initialize order tracking:', error);
    showUnavailable(error.message);
    return;
  }

  if (!firebaseClient) {
    showUnavailable('Order tracking is unavailable because Firebase configuration has not been supplied.');
    return;
  }

  firebaseClient.onAuthStateChanged(firebaseClient.auth, user => {
    currentUser = user && !user.isAnonymous ? user : null;
    form.hidden = !currentUser;
    signInLink.hidden = Boolean(currentUser);
    showAuthStatus(
      currentUser
        ? `Signed in as ${currentUser.email || 'your account'}.`
        : 'Sign in to look up orders belonging to your account.',
      currentUser ? 'success' : ''
    );
  });
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (!firebaseClient || !currentUser) {
    showLookupStatus('Sign in before looking up an order.', 'error');
    return;
  }

  const orderId = orderInput.value.trim();
  if (!orderId || orderId.includes('/')) {
    showLookupStatus('Enter a valid order number without slashes.', 'error');
    return;
  }

  const submitButton = form.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  result.hidden = true;
  showLookupStatus('Looking up your order…', '');

  try {
    // Order documents are scoped to the signed-in user at artifacts/{appId}/users/{uid}/orders/{orderId}.
    const orderRef = firebaseClient.doc(
      firebaseClient.db,
      'artifacts',
      firebaseClient.appId,
      'users',
      currentUser.uid,
      'orders',
      orderId
    );
    const snapshot = await firebaseClient.getDoc(orderRef);

    if (!snapshot.exists()) {
      showLookupStatus('No order with that number was found in your account.', 'error');
      return;
    }

    renderOrder(snapshot.id, snapshot.data());
  } catch (error) {
    console.error('Unable to look up order:', error);
    showLookupStatus(`Order lookup failed: ${error.message}`, 'error');
  } finally {
    submitButton.disabled = false;
  }
});

initializeOrderTracking();
