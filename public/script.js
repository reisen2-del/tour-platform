console.log('✅ script.js загружен');
console.log('Socket.io доступен?', typeof io !== 'undefined');

// =====================
// ОСНОВНЫЕ ПЕРЕМЕННЫЕ
// =====================

let toursData = [];
const socket = io();

// =====================
// ПОДКЛЮЧЕНИЕ К СЕРВЕРУ
// =====================

socket.on('init', (data) => {
    toursData = data || [];
    renderAll();
    console.log('📥 Получены данные от сервера, записей:', toursData.length);
});

socket.on('sync', (data) => {
    toursData = data || [];
    renderAll();
    showNotification('Данные обновлены с сервера!', 'info');
});

// =====================
// СОХРАНЕНИЕ ДАННЫХ
// =====================

function saveToServer() {
    console.log('📤 saveToServer, toursData.length =', toursData.length);
    if (socket.connected) {
        socket.emit('update', toursData);
    } else {
        console.error('❌ Соединение с сервером потеряно');
        showNotification('Ошибка соединения с сервером', 'error');
    }
}

// =====================
// ФОРМАТИРОВАНИЕ ДАТЫ
// =====================

function formatDate(dateString) {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('ru-RU');
}

// =====================
// РАСЧЁТ КОЛИЧЕСТВА НОМЕРОВ
// =====================

function calculateRooms(dbl, sgl, twin, trpl) {
    return (parseInt(dbl) || 0) + (parseInt(sgl) || 0) +
        (parseInt(twin) || 0) + (parseInt(trpl) || 0);
}

// =====================
// ОТОБРАЖЕНИЕ ТАБЛИЦЫ И КАРТОЧЕК
// =====================

function renderDesktopTable() {
    const tableBody = document.getElementById('tableBody');
    if (!tableBody) return;
    if (toursData.length === 0) {
        tableBody.innerHTML = `<tr class="empty-row"><td colspan="13">Нет данных. Добавьте первый тур!</td></tr>`;
        return;
    }
    let html = '';
    toursData.forEach(tour => {
        html += `<tr>
            <td><strong>${tour.code}</strong></td>
            <td>${formatDate(tour.start_date)}</td>
            <td>${formatDate(tour.end_date)}</td>
            <td>${tour.guide || '-'}</td>
            <td><span class="status status-${tour.language}">${tour.language}</span></td>
            <td>${tour.tourists || '0'}</td>
            <td>${tour.rooms || '0'}</td>
            <td>${tour.dbl || '0'}</td>
            <td>${tour.sgl || '0'}</td>
            <td>${tour.twin || '0'}</td>
            <td>${tour.trpl || '0'}</td>
            <td>${tour.dsu || '0'}</td>
            <td class="action-buttons">
                <button class="action-btn edit-btn" onclick="editTour(${tour.id})">✏️ Редактировать</button>
                <button class="action-btn delete-btn" onclick="deleteTour(${tour.id})">🗑️ Удалить</button>
            </td>
        </tr>`;
    });
    tableBody.innerHTML = html;
}

function renderMobileCards() {
    const mobileCards = document.getElementById('mobileCards');
    if (!mobileCards) return;
    if (toursData.length === 0) {
        mobileCards.innerHTML = `<div class="mobile-card empty-card">📱 Нет данных. Добавьте первый тур!</div>`;
        return;
    }
    let html = '';
    toursData.forEach(tour => {
        html += `<div class="mobile-card">
            <div class="card-row"><strong>Код тура:</strong><span>${tour.code}</span></div>
            <div class="card-row"><strong>Даты:</strong><span>${formatDate(tour.start_date)} - ${formatDate(tour.end_date)}</span></div>
            <div class="card-row"><strong>Гид:</strong><span>${tour.guide || '-'}</span></div>
            <div class="card-row"><strong>Язык:</strong><span class="status status-${tour.language}">${tour.language}</span></div>
            <div class="card-row"><strong>Туристов:</strong><span>${tour.tourists || '0'}</span></div>
            <div class="card-row"><strong>Номеров:</strong><span>${tour.rooms || '0'}</span></div>
            <div class="card-row" style="justify-content: center; gap: 10px; padding-top: 15px;">
                <button class="action-btn edit-btn" onclick="editTour(${tour.id})">✏️ Редактировать</button>
                <button class="action-btn delete-btn" onclick="deleteTour(${tour.id})">🗑️ Удалить</button>
            </div>
        </div>`;
    });
    mobileCards.innerHTML = html;
}

function updateStats() {
    const totalRecords = document.getElementById('totalRecords');
    const totalCount = document.getElementById('totalCount');
    if (totalRecords) totalRecords.textContent = toursData.length;
    if (totalCount) totalCount.textContent = toursData.length;
}

function renderAll() {
    renderDesktopTable();
    renderMobileCards();
    updateStats();
}

// =====================
// ФИЛЬТРАЦИЯ
// =====================

function applyFilters() {
    const search = document.getElementById('searchInput')?.value.toLowerCase() || '';
    const language = document.getElementById('languageSelect')?.value || 'Все языки';
    const dateFrom = document.getElementById('dateFrom')?.value || '';
    const dateTo = document.getElementById('dateTo')?.value || '';

    const filtered = toursData.filter(tour => {
        if (search && !tour.code.toLowerCase().includes(search)) return false;
        if (language !== 'Все языки' && tour.language !== language.split(' ')[0]) return false;
        if (dateFrom && tour.start_date < dateFrom) return false;
        if (dateTo && tour.end_date > dateTo) return false;
        return true;
    });
    alert(`Найдено ${filtered.length} туров по вашему запросу`);
}

function resetFilters() {
    const searchInput = document.getElementById('searchInput');
    const languageSelect = document.getElementById('languageSelect');
    const dateFrom = document.getElementById('dateFrom');
    const dateTo = document.getElementById('dateTo');
    if (searchInput) searchInput.value = '';
    if (languageSelect) languageSelect.value = 'Все языки';
    if (dateFrom) dateFrom.value = '';
    if (dateTo) dateTo.value = '';
    renderAll();
    alert('Фильтры сброшены');
}

// =====================
// ОПЕРАЦИИ С ТУРАМИ
// =====================

function addTour(tourData) {
    console.log('addTour вызвана, данные:', tourData);

    // Проверка обязательных полей (если убрали required из HTML)
    if (!tourData.code || !tourData.start_date || !tourData.language) {
        alert('Заполните обязательные поля: Код тура, Дата начала, Язык');
        return;
    }

    const newTour = {
        id: Date.now(),
        code: tourData.code,
        start_date: tourData.start_date,
        end_date: tourData.end_date || tourData.start_date,
        guide: tourData.guide || '',
        language: tourData.language,
        tourists: parseInt(tourData.tourists) || 0,
        rooms: calculateRooms(tourData.dbl, tourData.sgl, tourData.twin, tourData.trpl),
        dbl: parseInt(tourData.dbl) || 0,
        sgl: parseInt(tourData.sgl) || 0,
        twin: parseInt(tourData.twin) || 0,
        trpl: parseInt(tourData.trpl) || 0,
        dsu: 0
    };
    toursData.push(newTour);
    saveToServer();
    renderAll();
    showNotification(`Тур ${newTour.code} успешно добавлен!`, 'success');
}

function editTour(id) {
    const tour = toursData.find(t => t.id === id);
    if (!tour) return;

    // Заполняем форму
    const form = document.getElementById('tourForm');
    if (!form) return;
    form.elements['code'].value = tour.code;
    form.elements['start_date'].value = tour.start_date;
    form.elements['end_date'].value = tour.end_date;
    form.elements['guide'].value = tour.guide;
    form.elements['language'].value = tour.language;
    form.elements['tourists'].value = tour.tourists;
    form.elements['dbl'].value = tour.dbl;
    form.elements['sgl'].value = tour.sgl;
    form.elements['twin'].value = tour.twin;
    form.elements['trpl'].value = tour.trpl;

    showModal();
    document.querySelector('.modal-header h3').textContent = '✏️ Редактировать тур';

    // Временно меняем обработчик на редактирование
    form.onsubmit = function (e) {
        e.preventDefault();
        updateTour(id);
    };
}

function updateTour(id) {
    const form = document.getElementById('tourForm');
    if (!form) return;
    const formData = new FormData(form);
    const tourIndex = toursData.findIndex(t => t.id === id);
    if (tourIndex === -1) return;

    toursData[tourIndex] = {
        ...toursData[tourIndex],
        code: formData.get('code'),
        start_date: formData.get('start_date'),
        end_date: formData.get('end_date'),
        guide: formData.get('guide'),
        language: formData.get('language'),
        tourists: parseInt(formData.get('tourists')) || 0,
        rooms: calculateRooms(formData.get('dbl'), formData.get('sgl'), formData.get('twin'), formData.get('trpl')),
        dbl: parseInt(formData.get('dbl')) || 0,
        sgl: parseInt(formData.get('sgl')) || 0,
        twin: parseInt(formData.get('twin')) || 0,
        trpl: parseInt(formData.get('trpl')) || 0
    };
    saveToServer();
    renderAll();
    hideModal();
    resetForm(); // восстанавливаем стандартный обработчик
    showNotification(`Тур ${toursData[tourIndex].code} обновлен!`, 'success');
}

function deleteTour(id) {
    if (!confirm('Вы уверены, что хотите удалить этот тур?')) return;
    const tourIndex = toursData.findIndex(t => t.id === id);
    if (tourIndex === -1) return;
    const tourCode = toursData[tourIndex].code;
    toursData.splice(tourIndex, 1);
    saveToServer();
    renderAll();
    showNotification(`Тур ${tourCode} удален!`, 'error');
}

function clearAll() {
    if (!confirm('ВНИМАНИЕ! Вы собираетесь удалить ВСЕ туры. Это действие нельзя отменить.')) return;
    toursData = [];
    saveToServer();
    renderAll();
    showNotification('Все туры удалены!', 'error');
}

// =====================
// ЭКСПОРТ
// =====================

function exportData() {
    if (toursData.length === 0) {
        alert('Нет данных для экспорта');
        return;
    }
    const dataStr = JSON.stringify(toursData, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tours_export_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showNotification('Данные экспортированы в JSON файл!', 'success');
}

// =====================
// МОДАЛЬНОЕ ОКНО
// =====================

function showModal() {
    const modal = document.getElementById('tourModal');
    if (modal) modal.style.display = 'flex';
}

function hideModal() {
    const modal = document.getElementById('tourModal');
    if (modal) modal.style.display = 'none';
    resetForm();
}

function resetForm() {
    const form = document.getElementById('tourForm');
    if (form) {
        form.reset();
        // Восстанавливаем стандартный обработчик (добавление тура)
        form.onsubmit = defaultSubmitHandler;
    }
    const header = document.querySelector('.modal-header h3');
    if (header) header.textContent = '➕ Добавить новый тур';
}

// Стандартный обработчик отправки формы (добавление)
function defaultSubmitHandler(e) {
    e.preventDefault();
    console.log('defaultSubmitHandler: отправка формы');
    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData.entries());
    addTour(data);
    hideModal();
}

// =====================
// УВЕДОМЛЕНИЯ
// =====================

function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed; top: 20px; right: 20px; padding: 15px 25px;
        border-radius: 8px; color: white; font-weight: 600; z-index: 10000;
        animation: slideIn 0.3s ease-out; box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        background: ${type === 'success' ? '#27ae60' : type === 'error' ? '#e74c3c' : '#3498db'};
    `;
    document.body.appendChild(notification);
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease-in';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Стили для анимации (добавляем один раз)
if (!document.getElementById('notification-styles')) {
    const style = document.createElement('style');
    style.id = 'notification-styles';
    style.textContent = `
        @keyframes slideIn {
            from { transform: translateX(100%); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
        }
        @keyframes slideOut {
            from { transform: translateX(0); opacity: 1; }
            to { transform: translateX(100%); opacity: 0; }
        }
    `;
    document.head.appendChild(style);
}

// =====================
// ВРЕМЯ
// =====================

function updateTime() {
    const timeEl = document.getElementById('currentTime');
    if (!timeEl) return;
    const now = new Date();
    timeEl.textContent = `🕒 Готово ${now.toLocaleTimeString('ru-RU', {
        hour: '2-digit', minute: '2-digit', second: '2-digit'
    })}`;
}

// =====================
// ИНИЦИАЛИЗАЦИЯ
// =====================

document.addEventListener('DOMContentLoaded', function () {
    console.log('DOM загружен, инициализация...');

    updateTime();
    setInterval(updateTime, 1000);

    // Кнопки
    document.getElementById('addTourBtn')?.addEventListener('click', showModal);
    document.getElementById('addDepartureBtn')?.addEventListener('click', showModal);
    document.getElementById('applyBtn')?.addEventListener('click', applyFilters);
    document.getElementById('resetBtn')?.addEventListener('click', resetFilters);
    document.getElementById('exportBtn')?.addEventListener('click', exportData);
    document.getElementById('clearBtn')?.addEventListener('click', clearAll);
    document.getElementById('closeModal')?.addEventListener('click', hideModal);
    document.getElementById('cancelBtn')?.addEventListener('click', hideModal);

    // Закрытие модалки по клику на фон
    const modal = document.getElementById('tourModal');
    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) hideModal();
        });
    }

    // Форма — один обработчик на всё
    const form = document.getElementById('tourForm');
    if (form) {
        form.onsubmit = defaultSubmitHandler;
        console.log('Обработчик формы назначен');
    } else {
        console.error('Форма не найдена!');
    }
});

// Глобальные функции для onclick в кнопках
window.editTour = editTour;
window.deleteTour = deleteTour;