document.addEventListener('DOMContentLoaded', () => {
    initBookingForm();

    const closeModalBtn = document.getElementById('closeModal');
    const modal = document.getElementById('successModal');

    if (closeModalBtn) closeModalBtn.addEventListener('click', closeModal);
    if (modal) {
        modal.addEventListener('click', (event) => {
            if (event.target === modal) closeModal();
        });
    }

    window.addEventListener('hashchange', handleRoute);
    handleRoute();
});

/* ---------- Маршрутизация (вместо отдельных auth.html и dashboard.html) ---------- */

function getRoute() {
    const hash = window.location.hash;
    return hash.startsWith('#/') ? (hash.slice(2).split('/')[0] || 'home') : 'home';
}

function handleRoute() {
    const homeView = document.getElementById('home-view');
    const dynamicView = document.getElementById('dynamic-view');
    if (!homeView || !dynamicView) return;

    const route = getRoute();

    if (route === 'auth' || route === 'dashboard') {
        homeView.hidden = true;
        dynamicView.hidden = false;
        dynamicView.replaceChildren();

        if (route === 'auth') renderAuthView(dynamicView);
        else renderDashboardView(dynamicView);

        window.scrollTo(0, 0);
        return;
    }

    homeView.hidden = false;
    dynamicView.hidden = true;
    dynamicView.replaceChildren();

    const hash = window.location.hash;
    if (hash && !hash.startsWith('#/')) {
        const target = document.getElementById(decodeURIComponent(hash.slice(1)));
        if (target) requestAnimationFrame(() => target.scrollIntoView({ behavior: 'smooth' }));
    }
}

/* ---------- Бронирование ---------- */

function initBookingForm() {
    const form = document.getElementById('bookingForm');
    if (!form) return;

    const checkin = document.getElementById('checkin');
    const checkout = document.getElementById('checkout');
    const today = new Date().toISOString().split('T')[0];

    checkin.min = today;
    checkout.min = today;

    checkin.addEventListener('change', () => {
        checkout.min = checkin.value || today;
        if (checkout.value && checkout.value < checkout.min) checkout.value = '';
    });

    form.addEventListener('submit', (event) => {
        event.preventDefault();

        const newBooking = {
            id: Date.now(),
            clientName: document.getElementById('clientName').value,
            city: document.getElementById('city').value,
            guests: document.getElementById('guests').value,
            checkin: checkin.value,
            checkout: checkout.value,
            status: 'Новая'
        };

        const bookings = loadBookings();
        bookings.push(newBooking);
        saveBookings(bookings);

        const modal = document.getElementById('successModal');
        if (modal) modal.classList.add('active');

        form.reset();
        checkin.min = today;
        checkout.min = today;
    });
}

function closeModal() {
    const modal = document.getElementById('successModal');
    if (modal) modal.classList.remove('active');
}

/* ---------- Личный кабинет ---------- */

function renderAuthView(root) {
    const section = document.createElement('section');
    section.className = 'booking-container auth-container';
    section.innerHTML = `
        <h2 class="section-title auth-title">Вход для гостей</h2>
        <form class="auth-form" id="loginForm">
            <div class="form-group">
                <label for="loginName">Ваше имя</label>
                <input type="text" id="loginName" placeholder="Введите имя" required>
            </div>
            <div class="form-group">
                <label for="loginEmail">Email</label>
                <input type="email" id="loginEmail" placeholder="your@email.com" required>
            </div>
            <button type="submit">Войти</button>
        </form>
        <p class="auth-note">* Это демо-версия входа</p>
    `;
    root.appendChild(section);

    section.querySelector('#loginForm').addEventListener('submit', (event) => {
        event.preventDefault();
        const name = section.querySelector('#loginName').value.trim();
        if (!name) return;

        localStorage.setItem('warmLampUser', name);
        alert(`Добро пожаловать, ${name}! Вы успешно вошли в личный кабинет.`);
        window.location.hash = '#/';
    });
}

/* ---------- Админ-панель ---------- */

function renderDashboardView(root) {
    const section = document.createElement('section');
    section.className = 'admin-container';
    section.innerHTML = `
        <h2 class="section-title">Управление бронированиями</h2>
        <div class="bookings-list" id="bookingsList"></div>
    `;
    root.appendChild(section);

    const list = section.querySelector('#bookingsList');
    list.addEventListener('click', (event) => {
        const action = event.target.closest('[data-action]');
        if (!action || !list.contains(action)) return;

        const id = Number(action.closest('[data-id]')?.dataset.id);
        if (action.dataset.action === 'approve') approveBooking(id);
        if (action.dataset.action === 'delete') deleteBooking(id);
    });

    renderBookings();
}

function renderBookings() {
    const list = document.getElementById('bookingsList');
    if (!list) return;

    const bookings = loadBookings();

    if (bookings.length === 0) {
        list.innerHTML = '<p class="empty-bookings">Бронирований пока нет.</p>';
        return;
    }

    list.innerHTML = [...bookings].reverse().map((booking) => {
        const statusClass = booking.status === 'Новая' ? 'status-new' : 'status-approved';
        const approveButton = booking.status === 'Новая'
            ? '<button class="btn-approve" type="button" data-action="approve">Одобрить</button>'
            : '';

        return `
            <article class="booking-item" data-id="${escapeHtml(booking.id)}">
                <div>
                    <h3 class="booking-client">${escapeHtml(booking.clientName)}</h3>
                    <p class="booking-meta">
                        Город: ${escapeHtml(booking.city)} | Гостей: ${escapeHtml(booking.guests)}<br>
                        Заезд: ${escapeHtml(booking.checkin)} → Выезд: ${escapeHtml(booking.checkout)}
                    </p>
                    <p class="booking-status-line">Статус: <span class="${statusClass}">${escapeHtml(booking.status)}</span></p>
                </div>
                <div class="booking-actions">
                    ${approveButton}
                    <button class="btn-delete" type="button" data-action="delete">Удалить</button>
                </div>
            </article>
        `;
    }).join('');
}

function deleteBooking(id) {
    if (!confirm('Вы уверены, что хотите удалить эту заявку?')) return;

    saveBookings(loadBookings().filter((booking) => booking.id !== id));
    renderBookings();
}

function approveBooking(id) {
    const bookings = loadBookings();
    const index = bookings.findIndex((booking) => booking.id === id);

    if (index !== -1) {
        bookings[index].status = 'Одобрена';
        saveBookings(bookings);
        renderBookings();
    }
}

/* ---------- Вспомогательные функции ---------- */

function loadBookings() {
    try {
        const data = JSON.parse(localStorage.getItem('warmLampBookings'));
        return Array.isArray(data) ? data : [];
    } catch (error) {
        return [];
    }
}

function saveBookings(bookings) {
    localStorage.setItem('warmLampBookings', JSON.stringify(bookings));
}

function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (char) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[char]));
}
