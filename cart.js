(function () {
  const storageKey = 'ruby-supermarket-cart';
  const cartLink = document.querySelector('#navbar a[href="cart.html"]');

  function readCart() {
    try {
      const savedCart = localStorage.getItem(storageKey);
      return savedCart ? JSON.parse(savedCart) : [];
    } catch (error) {
      console.error('Unable to read the saved cart:', error);
      return [];
    }
  }

  function updateCartCount() {
    if (!cartLink) return;

    let count = cartLink.querySelector('.cart-count');
    if (!count) {
      count = document.createElement('span');
      count.className = 'cart-count';
      count.setAttribute('aria-label', 'items in cart');
      cartLink.appendChild(count);
    }

    const itemCount = readCart().reduce((total, item) => total + item.quantity, 0);
    count.textContent = itemCount;
    cartLink.setAttribute('aria-label', `Shopping cart, ${itemCount} ${itemCount === 1 ? 'item' : 'items'}`);
  }

  function showCartStatus(message) {
    let status = document.getElementById('cartStatus');
    if (!status) {
      status = document.createElement('div');
      status.id = 'cartStatus';
      status.className = 'cart-status';
      status.setAttribute('role', 'status');
      status.setAttribute('aria-live', 'polite');
      document.body.appendChild(status);
    }

    status.textContent = message;
    status.classList.add('visible');
    window.clearTimeout(status.hideTimer);
    status.hideTimer = window.setTimeout(() => status.classList.remove('visible'), 2500);
  }

  function saveCart(items) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(items));
    } catch (error) {
      console.error('Unable to save the cart:', error);
      showCartStatus('Could not save your cart. Please check your browser storage.');
      return false;
    }

    updateCartCount();
    renderCartPage();
    return true;
  }

  function addItem(product) {
    const items = readCart();
    const existingItem = items.find(item => item.id === product.id);

    if (existingItem) {
      existingItem.quantity += 1;
    } else {
      items.push({ ...product, quantity: 1 });
    }

    if (saveCart(items)) {
      showCartStatus(`${product.name} added to your cart.`);
    }
  }

  function updateQuantity(id, change) {
    const items = readCart();
    const item = items.find(cartItem => cartItem.id === id);
    if (!item) return;

    item.quantity += change;
    saveCart(items.filter(cartItem => cartItem.quantity > 0));
  }

  function removeItem(id) {
    saveCart(readCart().filter(item => item.id !== id));
  }

  function formatPrice(item, value) {
    return item.currency === 'INR'
      ? `Rs. ${value.toFixed(2)}`
      : `$${value.toFixed(2)}`;
  }

  function renderCartPage() {
    const container = document.getElementById('cartPageItems');
    if (!container) return;

    const items = readCart();
    const emptyMessage = document.getElementById('cartPageEmpty');
    const summary = document.getElementById('cartPageSummary');
    const totalElement = document.getElementById('cartPageTotal');
    container.replaceChildren();
    emptyMessage.hidden = items.length > 0;
    summary.hidden = items.length === 0;

    let total = 0;
    items.forEach(item => {
      total += item.price * item.quantity;

      const row = document.createElement('article');
      row.className = 'cart-item';

      const image = document.createElement('img');
      image.src = item.image;
      image.alt = item.name;

      const details = document.createElement('div');
      details.className = 'cart-item-details';

      const name = document.createElement('h2');
      name.textContent = item.name;
      const price = document.createElement('p');
      price.textContent = `${formatPrice(item, item.price)} each`;

      const controls = document.createElement('div');
      controls.className = 'cart-item-controls';
      const decrease = document.createElement('button');
      decrease.type = 'button';
      decrease.textContent = '-';
      decrease.setAttribute('aria-label', `Decrease ${item.name} quantity`);
      decrease.addEventListener('click', () => updateQuantity(item.id, -1));

      const quantity = document.createElement('span');
      quantity.textContent = item.quantity;

      const increase = document.createElement('button');
      increase.type = 'button';
      increase.textContent = '+';
      increase.setAttribute('aria-label', `Increase ${item.name} quantity`);
      increase.addEventListener('click', () => updateQuantity(item.id, 1));

      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'cart-item-remove';
      remove.textContent = 'Remove';
      remove.addEventListener('click', () => removeItem(item.id));

      controls.append(decrease, quantity, increase, remove);
      details.append(name, price, controls);
      row.append(image, details);
      container.appendChild(row);
    });

    if (totalElement && items.length) {
      const currencies = new Set(items.map(item => item.currency));
      totalElement.textContent = currencies.size === 1
        ? formatPrice(items[0], total)
        : 'See item prices';
    }
  }

  [
    ['#hero button', 'shop.html'],
    ['#banner button', 'shop.html']
  ].forEach(([selector, destination]) => {
    const button = document.querySelector(selector);
    if (button) {
      button.addEventListener('click', () => {
        window.location.href = destination;
      });
    }
  });

  const newsletterForm = document.getElementById('newsletterForm');
  if (newsletterForm) {
    newsletterForm.addEventListener('submit', event => {
      event.preventDefault();
      const email = document.getElementById('newsletterEmail').value.trim().toLowerCase();
      const status = document.getElementById('newsletterStatus');

      try {
        const savedEmails = JSON.parse(localStorage.getItem('ruby-supermarket-newsletter-signups') || '[]');
        if (!Array.isArray(savedEmails)) {
          throw new Error('Saved newsletter signups are not in the expected format.');
        }

        if (!savedEmails.includes(email)) {
          savedEmails.push(email);
          localStorage.setItem('ruby-supermarket-newsletter-signups', JSON.stringify(savedEmails));
        }

        status.textContent = 'Signup saved in this browser. Email delivery is not connected yet.';
        status.hidden = false;
        newsletterForm.reset();
      } catch (error) {
        console.error('Unable to save newsletter signup:', error);
        status.textContent = 'Could not save your signup. Please try again later.';
        status.hidden = false;
      }
    });
  }

  document.addEventListener('click', event => {
    const addLink = event.target.closest('.pro > a');
    if (!addLink) return;

    event.preventDefault();
    const productCard = addLink.closest('.pro');
    const priceText = productCard.querySelector('.des h4').textContent.trim();
    const priceMatch = priceText.replace(/,/g, '').match(/\d+(?:\.\d+)?/);
    const image = productCard.querySelector('img');
    const name = productCard.querySelector('.des h5').textContent.trim();

    if (!priceMatch || !image) {
      console.error('Unable to add product because its price or image is missing.');
      showCartStatus('This product could not be added to your cart.');
      return;
    }

    addItem({
      id: image.getAttribute('src'),
      name,
      image: image.getAttribute('src'),
      price: Number(priceMatch[0]),
      currency: /rs\.?|inr/i.test(priceText) ? 'INR' : 'USD'
    });
  });

  window.RubySupermarketCart = { addItem, getItems: readCart, updateQuantity };
  window.addEventListener('storage', updateCartCount);
  updateCartCount();
  renderCartPage();
})();
