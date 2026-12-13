(function () {
  const storageKey = 'ruby-supermarket-wishlist';
  const wishlistItems = document.getElementById('wishlistItems');
  const wishlistEmpty = document.getElementById('wishlistEmpty');

  function showStatus(message, kind) {
    let status = document.getElementById('wishlistStatus');
    if (!status) {
      status = document.createElement('div');
      status.id = 'wishlistToast';
      status.className = 'wishlist-toast';
      status.setAttribute('role', 'status');
      status.setAttribute('aria-live', 'polite');
      document.body.appendChild(status);
    }

    status.textContent = message;
    status.dataset.kind = kind || '';
    status.classList.toggle('error', kind === 'error');
    status.classList.toggle('success', kind === 'success');
  }

  function readWishlist() {
    try {
      const saved = localStorage.getItem(storageKey);
      if (!saved) return [];

      const items = JSON.parse(saved);
      if (!Array.isArray(items) || items.some(item =>
        !item ||
        typeof item.id !== 'string' ||
        typeof item.name !== 'string' ||
        typeof item.image !== 'string' ||
        !Number.isFinite(item.price)
      )) {
        throw new Error('Saved wishlist data has an invalid format.');
      }

      return items;
    } catch (error) {
      console.error('Unable to read the saved wishlist:', error);
      showStatus('Could not read the saved wishlist. It has not been changed.', 'error');
      return null;
    }
  }

  function updateToggleButtons(items) {
    if (!items) return;

    document.querySelectorAll('.wishlist-toggle').forEach(button => {
      const saved = items.some(item => item.id === button.dataset.wishlistId);
      button.classList.toggle('is-saved', saved);
      button.setAttribute('aria-pressed', String(saved));
      button.setAttribute(
        'aria-label',
        `${saved ? 'Remove' : 'Add'} ${button.dataset.wishlistName} ${saved ? 'from' : 'to'} wishlist`
      );
      button.title = saved ? 'Remove from wishlist' : 'Add to wishlist';
    });
  }

  function formatPrice(item) {
    return item.currency === 'INR'
      ? `Rs. ${item.price.toFixed(2)}`
      : `$${item.price.toFixed(2)}`;
  }

  function renderWishlist(items) {
    if (!wishlistItems || !wishlistEmpty) return;

    const currentItems = items || readWishlist();
    if (!currentItems) {
      wishlistItems.replaceChildren();
      wishlistEmpty.hidden = false;
      wishlistEmpty.textContent = 'Could not load your saved items.';
      return;
    }

    wishlistItems.replaceChildren();
    wishlistEmpty.hidden = currentItems.length > 0;
    wishlistEmpty.textContent = 'Your wishlist is empty. Browse the shop and tap the heart to save an item.';

    currentItems.forEach(item => {
      const card = document.createElement('article');
      card.className = 'wishlist-item';

      const image = document.createElement('img');
      image.src = item.image;
      image.alt = item.name;

      const details = document.createElement('div');
      details.className = 'wishlist-item-details';
      const name = document.createElement('h2');
      name.textContent = item.name;
      const price = document.createElement('p');
      price.textContent = formatPrice(item);

      const actions = document.createElement('div');
      actions.className = 'wishlist-item-actions';
      const addToCart = document.createElement('button');
      addToCart.type = 'button';
      addToCart.className = 'normal';
      addToCart.textContent = 'Add to Cart';
      addToCart.dataset.wishlistAction = 'cart';
      addToCart.dataset.itemId = item.id;

      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'wishlist-remove';
      remove.textContent = 'Remove';
      remove.dataset.wishlistAction = 'remove';
      remove.dataset.itemId = item.id;

      actions.append(addToCart, remove);
      details.append(name, price, actions);
      card.append(image, details);
      wishlistItems.appendChild(card);
    });
  }

  function saveWishlist(items, message) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(items));
    } catch (error) {
      console.error('Unable to save the wishlist:', error);
      showStatus('Could not save your wishlist. Check browser storage and try again.', 'error');
      return false;
    }

    renderWishlist(items);
    updateToggleButtons(items);
    if (message) showStatus(message, 'success');
    return true;
  }

  function getProductFromCard(card) {
    const image = card.querySelector('img');
    const name = card.querySelector('.des h5') || card.querySelector('h4');
    const price = card.querySelector('.des h4') || card.querySelector('.text-2xl');
    if (!image || !name || !price) return null;

    const priceText = price.textContent.trim();
    const priceMatch = priceText.replace(/,/g, '').match(/\d+(?:\.\d+)?/);
    if (!priceMatch) return null;

    const action = card.querySelector('[id^="product-action-"]');
    const imagePath = image.getAttribute('src');
    return {
      id: action ? `shop-${action.id.slice('product-action-'.length)}` : imagePath,
      name: name.textContent.trim(),
      image: imagePath,
      price: Number(priceMatch[0]),
      currency: /rs\.?|inr/i.test(priceText) ? 'INR' : 'USD'
    };
  }

  function addToggleButton(card) {
    if (card.querySelector('.wishlist-toggle')) return;

    const item = getProductFromCard(card);
    if (!item) {
      console.error('Could not add a wishlist button because product data is incomplete.', card);
      return;
    }

    card.classList.add('wishlist-product-card');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'wishlist-toggle';
    button.dataset.wishlistId = item.id;
    button.dataset.wishlistName = item.name;
    button.dataset.wishlistImage = item.image;
    button.dataset.wishlistPrice = String(item.price);
    button.dataset.wishlistCurrency = item.currency;
    button.setAttribute('aria-pressed', 'false');
    button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/></svg>';
    card.appendChild(button);
  }

  function initializeProductCards() {
    document.querySelectorAll('.pro-container .pro, #productGrid > .bg-white').forEach(addToggleButton);
    updateToggleButtons(readWishlist());
  }

  document.addEventListener('click', event => {
    const toggleButton = event.target.closest('.wishlist-toggle');
    if (toggleButton) {
      const items = readWishlist();
      if (!items) return;

      const item = {
        id: toggleButton.dataset.wishlistId,
        name: toggleButton.dataset.wishlistName,
        image: toggleButton.dataset.wishlistImage,
        price: Number(toggleButton.dataset.wishlistPrice),
        currency: toggleButton.dataset.wishlistCurrency
      };
      const existing = items.some(savedItem => savedItem.id === item.id);
      const updated = existing
        ? items.filter(savedItem => savedItem.id !== item.id)
        : [...items, item];
      saveWishlist(updated, existing ? 'Removed from your wishlist.' : 'Added to your wishlist.');
      return;
    }

    const actionButton = event.target.closest('[data-wishlist-action]');
    if (!actionButton) return;

    const items = readWishlist();
    if (!items) return;
    const item = items.find(savedItem => savedItem.id === actionButton.dataset.itemId);
    if (!item) {
      showStatus('That item is no longer in your wishlist.', 'error');
      return;
    }

    if (actionButton.dataset.wishlistAction === 'remove') {
      saveWishlist(items.filter(savedItem => savedItem.id !== item.id), 'Item removed from your wishlist.');
      return;
    }

    if (actionButton.dataset.wishlistAction === 'cart') {
      if (!window.RubySupermarketCart) {
        console.error('Cart functionality is not available on this page.');
        showStatus('Could not add the item to your cart. Please reload and try again.', 'error');
        return;
      }

      window.RubySupermarketCart.addItem(item);
    }
  });

  const productGrid = document.getElementById('productGrid');
  if (productGrid) {
    const observer = new MutationObserver(initializeProductCards);
    observer.observe(productGrid, { childList: true, subtree: true });
  }

  initializeProductCards();
  renderWishlist();
  window.addEventListener('storage', () => {
    renderWishlist();
    updateToggleButtons(readWishlist());
  });
})();
