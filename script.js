
let menuItems = [];
let cart = [];
let activeCategory = 'All';
let activeDietary = 'all';

const specialContainer = document.getElementById('special-container');
const menuGrid = document.getElementById('menu-grid');
const filterBtns = document.querySelectorAll('.filter-btn');
const dietarySwitch = document.getElementById('dietary-toggle');
const cartTotalSpan = document.getElementById('cart-total');
const reservationForm = document.getElementById('reservation-form');


function navigateTo(viewId) {
    const views = document.querySelectorAll('.page-view');
    views.forEach(view => view.classList.remove('active'));

    const targetView = document.getElementById(`view-${viewId}`);
    if (targetView) {
        targetView.classList.add('active');
    }

    const links = document.querySelectorAll('.nav-links a, .nav-links li');
    links.forEach(link => link.classList.remove('active-link'));

    const activeLink = document.getElementById(`link-${viewId}`);
    if (activeLink) activeLink.classList.add('active-link');

    window.scrollTo(0, 0);

    if (viewId === 'contact') {
        setTimeout(() => {
            if (typeof initMap === 'function') initMap();
        }, 100);
    }
    if (viewId === 'cart') {
        renderCartPage();
    }
}

async function fetchChefSpecial() {
    try {
        const response = await fetch('https://www.themealdb.com/api/json/v1/1/filter.php?c=Vegetarian');
        const data = await response.json();

        const randomIndex = Math.floor(Math.random() * data.meals.length);
        const randomMealId = data.meals[randomIndex].idMeal;

        const detailResponse = await fetch(`https://www.themealdb.com/api/json/v1/1/lookup.php?i=${randomMealId}`);
        const detailData = await detailResponse.json();

        const meal = detailData.meals[0];
        renderSpecial(meal);
    } catch (error) {
        console.error("Error fetching special:", error);
        if (specialContainer) specialContainer.innerHTML = "<p>Sorry, the chef is on break (API Error).</p>";
    }
}

async function fetchMenuData() {
    const categories = ['Breakfast', 'Chicken', 'Starter', 'Vegetarian', 'Dessert'];
    const displayNames = {
        'Breakfast': 'Breakfast',
        'Chicken': 'Lunch',
        'Starter': 'Starter',
        'Vegetarian': 'Vegetarian',
        'Dessert': 'Dessert'
    };

    menuItems = [];

    await Promise.all(categories.map(async (cat) => {
        try {
            const response = await fetch(`https://www.themealdb.com/api/json/v1/1/filter.php?c=${cat}`);
            const data = await response.json();

            if (!data.meals) return;

            const itemsWithDetails = data.meals.map(meal => {
                let type = 'veg';
                if (cat === 'Chicken') type = 'non-veg';
                else if (cat === 'Vegetarian' || cat === 'Dessert') type = 'veg';
                else {
                    type = Math.random() > 0.5 ? 'veg' : 'non-veg';
                }

                return {
                    id: meal.idMeal,
                    name: meal.strMeal,
                    image: meal.strMealThumb,
                    category: displayNames[cat] || cat,
                    type: type,
                    price: Math.floor(Math.random() * 500) + 200
                };
            });

            menuItems = [...menuItems, ...itemsWithDetails];
        } catch (error) {
            console.error(`Error fetching ${cat}:`, error);
        }
    }));

    menuItems.sort(() => Math.random() - 0.5);
    renderMenu(menuItems);
}

function renderSpecial(meal) {
    if (!specialContainer) return;
    const html = `
        <img src="${meal.strMealThumb}" alt="${meal.strMeal}" class="special-img">
        <div class="special-info">
            <h3>${meal.strMeal}</h3>
            <p>Category: ${meal.strCategory}</p>
            <p>Origin: ${meal.strArea}</p>
            <br>
            <p><em>"${meal.strInstructions ? meal.strInstructions.substring(0, 100) : 'Specialty'}..."</em></p>
            <br>
            <button class="btn-cta" onclick="navigateTo('menu')">Try This Today!</button>
        </div>
    `;
    specialContainer.innerHTML = html;
}

function renderMenu(items) {
    if (!menuGrid) return;
    menuGrid.innerHTML = '';

    if (items.length === 0) {
        menuGrid.innerHTML = '<p>No items found matching criteria.</p>';
        return;
    }

    const cardsHTML = items.map(item => {
        const cartItem = cart.find(ci => ci.id === item.id);
        const quantity = cartItem ? cartItem.quantity : 0;

        let actionHTML = '';
        if (quantity > 0) {
            actionHTML = `
                <div class="quantity-controls">
                    <button class="btn-qty" onclick="updateQuantity('${item.id}', -1)">-</button>
                    <span>${quantity}</span>
                    <button class="btn-qty" onclick="updateQuantity('${item.id}', 1)">+</button>
                </div>
            `;
        } else {
            actionHTML = `
                <button class="add-btn" onclick="addToCart('${item.id}')">Add to Cart</button>
            `;
        }

        return `
        <div class="food-card">
            <div class="veg-indicator indicator-${item.type}" title="${item.type}"></div>
            <img src="${item.image}" alt="${item.name}">
            <div class="food-info">
                <h3>${item.name}</h3>
                <p style="color: #aaa; font-size: 0.9rem;">${item.category}</p>
                <div class="food-price">₹${item.price}</div>
                ${actionHTML}
            </div>
        </div>
        `;
    }).join('');

    menuGrid.innerHTML = cardsHTML;
}

function applyFilters() {
    let filtered = menuItems;

    if (activeCategory !== 'All') {
        filtered = filtered.filter(item => item.category === activeCategory);
    }

    if (activeDietary !== 'all') {
        filtered = filtered.filter(item => item.type === activeDietary);
    }

    renderMenu(filtered);
}

function addToCart(id) {
    const existingItem = cart.find(i => i.id === id);

    if (existingItem) {
        existingItem.quantity = (existingItem.quantity || 1) + 1;
    } else {
        const item = menuItems.find(i => i.id === id);
        if (item) {
            cart.push({
                ...item,
                quantity: 1
            });
        }
    }
    saveCart();
    updateCartUI();
    applyFilters();
}

function updateQuantity(id, change) {
    const item = cart.find(i => i.id === id);
    if (item) {
        item.quantity += change;
        if (item.quantity <= 0) {
            cart = cart.filter(i => i.id !== id);
        }
    }
    saveCart();
    updateCartUI();
    applyFilters();
    if (document.getElementById('view-cart').classList.contains('active')) {
        renderCartPage();
    }
}

function updateCartUI() {
    const total = cart.reduce((acc, item) => acc + (item.price * (item.quantity || 1)), 0);
    if (cartTotalSpan) cartTotalSpan.innerText = total;

    const count = cart.reduce((acc, item) => acc + (item.quantity || 1), 0);
    const cartCountBadge = document.getElementById('cart-total');
    if (cartCountBadge) {
        cartCountBadge.innerText = count;
    }
}

function saveCart() {
    localStorage.setItem('saffronEmbassyCart', JSON.stringify(cart));
}

function loadCart() {
    const storedCart = localStorage.getItem('saffronEmbassyCart');
    if (storedCart) {
        const rawCart = JSON.parse(storedCart);
        cart = Object.values(rawCart.reduce((acc, item) => {
            if (!acc[item.id]) acc[item.id] = {
                ...item,
                quantity: 0
            };
            acc[item.id].quantity += (item.quantity || 1);
            return acc;
        }, {}));
        updateCartUI();
    }
}

function renderCartPage() {
    const container = document.getElementById('cart-items-container');
    const totalSpan = document.getElementById('cart-page-total');

    if (!container) return;

    container.innerHTML = '';

    if (cart.length === 0) {
        container.innerHTML = '<p style="text-align: center;">Your cart is empty. <br><br> <a onclick="navigateTo(\'menu\')" style="color:var(--accent-color); cursor:pointer;">Go to Menu</a></p>';
        if (totalSpan) totalSpan.innerText = '0';
        return;
    }

    cart.forEach((item) => {
        const div = document.createElement('div');
        div.className = 'cart-item';
        div.innerHTML = `
            <div style="display:flex; align-items:center;">
                <img src="${item.image}" alt="${item.name}">
                <div class="cart-details">
                    <h4>${item.name}</h4>
                    <span style="color: var(--accent-color)">₹${item.price}</span>
                </div>
            </div>
            <div class="quantity-controls">
                <button class="btn-qty" onclick="updateQuantity('${item.id}', -1)">-</button>
                <span>${item.quantity}</span>
                <button class="btn-qty" onclick="updateQuantity('${item.id}', 1)">+</button>
            </div>
        `;
        container.appendChild(div);
    });

    const total = cart.reduce((acc, item) => acc + (item.price * item.quantity), 0);
    if (totalSpan) totalSpan.innerText = total;
}

function removeFromCart(index) {
    cart.splice(index, 1);
    saveCart();
    updateCartUI();
    renderCartPage();
}

function checkout() {
    if (cart.length === 0) return alert("Cart is empty!");
    alert("Thank you for your order! Your delicious meal is on the way.");
    cart = [];
    saveCart();
    updateCartUI();
    renderCartPage();
    navigateTo('home');
}

function initMap() {
    const accessToken = 'pk.eyJ1IjoidmlrYXMwNyIsImEiOiJjbWlrYmNoZGYwYmd1M2NzMWRnMXpheXp2In0.j85TxC4DmEhRAlYRCnm6Ig';
    const mapEl = document.getElementById('map-container');

    if (!mapEl || mapEl.innerHTML !== "") return;

    try {
        mapboxgl.accessToken = accessToken;
        const map = new mapboxgl.Map({
            container: 'map-container',
            style: 'mapbox://styles/mapbox/dark-v10',
            center: [73.0285, 19.0424],
            zoom: 10
        });
        map.on('load', function() {
            map.resize();
        });
    } catch (e) {
        console.log("Mapbox requires a valid API key to render tiles.");
    }
}

window.navigateTo = navigateTo;
window.addToCart = addToCart;
window.updateQuantity = updateQuantity;
window.removeFromCart = removeFromCart;
window.checkout = checkout;
window.initMap = initMap;
window.renderCartPage = renderCartPage;

document.addEventListener('DOMContentLoaded', () => {
    fetchChefSpecial();
    fetchMenuData();
    loadCart();

    if (filterBtns) {
        filterBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                filterBtns.forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                activeCategory = e.target.getAttribute('data-category');
                applyFilters();
            });
        });
    }

    if (dietarySwitch) {
        dietarySwitch.addEventListener('click', () => {
            const currentState = dietarySwitch.getAttribute('data-state');
            let nextState = 'all';
            if (currentState === 'all') nextState = 'veg';
            else if (currentState === 'veg') nextState = 'non-veg';
            else if (currentState === 'non-veg') nextState = 'all';

            dietarySwitch.setAttribute('data-state', nextState);
            activeDietary = nextState;
            applyFilters();
        });
    }

    if (reservationForm) {
        reservationForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const nameInput = document.getElementById('name');
            const emailInput = document.getElementById('email');
            let isValid = true;

            if (nameInput.value.trim() === '') {
                setError(nameInput, true);
                isValid = false;
            } else {
                setError(nameInput, false);
            }

            if (!emailInput.value.includes('@')) {
                setError(emailInput, true);
                isValid = false;
            } else {
                setError(emailInput, false);
            }

            if (isValid) {
                const submitBtn = reservationForm.querySelector('button[type="submit"]');
                const originalText = submitBtn.innerText;
                submitBtn.innerText = 'Booking...';
                submitBtn.disabled = true;

                const formData = new FormData(reservationForm);

                fetch('https://api.web3forms.com/submit', {
                        method: 'POST',
                        headers: {
                            'Accept': 'application/json'
                        },
                        body: formData
                    })
                    .then(async (response) => {
                        const json = await response.json();
                        if (response.status == 200) {
                            alert(`Table reserved for ${nameInput.value}! We sent a confirmation to ${emailInput.value}.`);
                            reservationForm.reset();
                        } else {
                            alert('Error submitting reservation. Please try again.');
                        }
                    })
                    .catch(error => {
                        console.error(error);
                        alert('Something went wrong!');
                    })
                    .finally(() => {
                        submitBtn.innerText = originalText;
                        submitBtn.disabled = false;
                    });
            }
        });
    }

    navigateTo('home');
});

const setError = (input, isError) => {
    const small = input.nextElementSibling;
    if (isError) {
        small.style.display = 'block';
        input.style.border = '1px solid var(--error-color)';
    } else {
        small.style.display = 'none';
        input.style.border = '1px solid #555';
    }
};