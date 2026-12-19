const STATUSES = { confirmed: 'Onaylandı', done: 'Tamamlandı' };
const SERVICES = { gorusme: 'Görüşme', akupunktur: 'Akupunktur', hacamat: 'Hacamat' };
const WEEKDAYS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

const calendar = document.querySelector('[data-calendar]');
const periodTitle = document.querySelector('[data-period-title]');
const message = document.querySelector('[data-message]');
const viewButtons = [...document.querySelectorAll('[data-view]')];
const previousButton = document.querySelector('[data-previous]');
const todayButton = document.querySelector('[data-today]');
const nextButton = document.querySelector('[data-next]');
const refreshButton = document.querySelector('[data-refresh]');
const calendarDialog = document.querySelector('[data-calendar-dialog]');
const calendarName = document.querySelector('[data-calendar-name]');
const calendarPhone = document.querySelector('[data-calendar-phone]');
const calendarDate = document.querySelector('[data-calendar-date]');
const calendarServices = document.querySelector('[data-calendar-services]');
const calendarStatus = document.querySelector('[data-calendar-status]');
const calendarNote = document.querySelector('[data-calendar-note]');
const editCalendarAppointment = document.querySelector('[data-edit-calendar-appointment]');

let appointments = [];
let view = 'week';
let anchor = startOfDay(new Date());

function startOfDay(date) {
    const result = new Date(date);
    result.setHours(0, 0, 0, 0);
    return result;
}

function addDays(date, amount) {
    const result = new Date(date);
    result.setDate(result.getDate() + amount);
    return result;
}

function addMonths(date, amount) {
    const result = new Date(date.getFullYear(), date.getMonth() + amount, 1);
    return startOfDay(result);
}

function startOfWeek(date) {
    const result = startOfDay(date);
    const mondayOffset = (result.getDay() + 6) % 7;
    return addDays(result, -mondayOffset);
}

function dateKey(date) {
    const pad = number => String(number).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function appointmentDate(row) {
    return new Date(row.scheduled_at);
}

function sameDay(first, second) {
    return dateKey(first) === dateKey(second);
}

function formatTime(date) {
    return date.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', hour12: false });
}

function containingSlot(date) {
    const slot = new Date(date);
    slot.setMinutes(Math.floor(slot.getMinutes() / 30) * 30, 0, 0);
    return slot;
}

function formatDate(date, options) {
    return date.toLocaleDateString('tr-TR', options);
}

function formatPeriod() {
    if (view === 'day') {
        return formatDate(anchor, { day: 'numeric', month: 'long', year: 'numeric' });
    }
    if (view === 'month') {
        return formatDate(anchor, { month: 'long', year: 'numeric' });
    }
    const first = startOfWeek(anchor);
    const last = addDays(first, 6);
    const firstText = formatDate(first, { day: 'numeric', month: 'short' });
    const lastText = formatDate(last, { day: 'numeric', month: 'short', year: 'numeric' });
    return `${firstText} - ${lastText}`;
}

function servicesText(row) {
    const services = (row.service_types ?? []).map(value => SERVICES[value] ?? value);
    return services.length ? services.join(', ') : 'İşlem belirtilmedi';
}

function timeInputValue(date) {
    const pad = number => String(number).padStart(2, '0');
    return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function openCreateAt(date, includeTime = false) {
    const params = new URLSearchParams({ newAppointment: '1', date: dateKey(date) });
    if (includeTime) params.set('time', timeInputValue(date));
    location.href = `appointments.html?${params}`;
}

function eventNode(row) {
    const date = appointmentDate(row);
    const statusClass = row.status === 'done' ? ' done' : '';
    return el('div', {
        class: 'calendar-event' + statusClass,
        title: `${row.name} - ${formatTime(date)}`,
        role: 'button',
        tabindex: '0',
        ondblclick: event => {
            event.stopPropagation();
            openCalendarDialog(row);
        }
    },
        el('strong', { text: formatTime(date) }),
        el('span', { text: row.name || 'İsimsiz hasta' }),
        el('small', { text: servicesText(row) }));
}

function openCalendarDialog(row) {
    const date = appointmentDate(row);
    calendarName.textContent = row.name || 'İsimsiz hasta';
    calendarPhone.textContent = row.phone || 'Telefon belirtilmedi';
    calendarPhone.href = row.phone ? 'tel:' + row.phone.replace(/[^0-9+]/g, '') : '#';
    calendarDate.textContent = date.toLocaleString('tr-TR', { dateStyle: 'full', timeStyle: 'short' });
    calendarServices.textContent = servicesText(row);
    calendarStatus.textContent = STATUSES[row.status] ?? row.status;
    calendarNote.textContent = row.admin_note || 'Not eklenmemiş.';
    editCalendarAppointment.dataset.appointmentId = row.id;
    calendarDialog.showModal();
}

function dayHead(date) {
    const weekday = WEEKDAYS[(date.getDay() + 6) % 7];
    return el('div', { class: 'calendar-day-head' + (sameDay(date, new Date()) ? ' today' : '') },
        el('span', { text: weekday }),
        el('strong', { text: formatDate(date, { day: 'numeric', month: 'short' }) }));
}

function timeGrid(days) {
    const head = el('div', { class: 'calendar-week-head' + (days.length === 1 ? ' day' : '') },
        el('div', { class: 'calendar-day-head', text: 'Saat' }),
        ...days.map(dayHead));
    const grid = el('div', { class: 'calendar-time-grid' + (days.length === 1 ? ' day' : '') });
    const slotHeights = [];
    for (let hour = 8; hour < 20; hour++) {
        for (const minute of [0, 30]) {
            grid.append(el('div', {
                class: 'calendar-time-label',
                text: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
            }));
            let slotHeight = 28;
            days.forEach(day => {
                const slot = new Date(day);
                slot.setHours(hour, minute, 0, 0);
                const slotAppointments = appointments
                    .filter(row => {
                        const date = containingSlot(appointmentDate(row));
                        return sameDay(date, day) && date.getHours() === hour && date.getMinutes() === minute;
                    })
                    .sort((first, second) => appointmentDate(first) - appointmentDate(second));
                const cell = el('div', {
                    class: 'calendar-time-cell' + (sameDay(day, new Date()) ? ' today' : '') + (slotAppointments.length ? '' : ' free'),
                    ondblclick: () => openCreateAt(slot, true)
                });
                if (slotAppointments.length) {
                    slotAppointments.forEach(row => cell.append(eventNode(row)));
                    slotHeight = Math.max(slotHeight, slotAppointments.length === 1 ? 86 : 156);
                } else {
                    cell.append(el('span', { class: 'calendar-free-label', text: 'free' }));
                }
                grid.append(cell);
            });
            slotHeights.push(slotHeight);
        }
    }
    grid.style.gridTemplateRows = slotHeights.map(height => `${height}px`).join(' ');
    return [head, grid];
}

function renderDay() {
    const [head, grid] = timeGrid([startOfDay(anchor)]);
    calendar.append(head, grid);
}

function renderWeek() {
    const first = startOfWeek(anchor);
    const days = Array.from({ length: 7 }, (_, index) => addDays(first, index));
    const [head, grid] = timeGrid(days);
    calendar.append(head, grid);
}

function monthCell(date) {
    const currentMonth = date.getMonth() === anchor.getMonth();
    const classes = ['calendar-date-cell'];
    if (!currentMonth) classes.push('outside');
    if (sameDay(date, new Date())) classes.push('today');
    const cell = el('div', { class: classes.join(' '), ondblclick: () => openCreateAt(date) },
        el('span', { class: 'calendar-date-number', text: String(date.getDate()) }));
    appointments
        .filter(row => sameDay(appointmentDate(row), date))
        .sort((first, second) => appointmentDate(first) - appointmentDate(second))
        .forEach(row => cell.append(eventNode(row)));
    return cell;
}

function renderMonth() {
    const weekdays = el('div', { class: 'calendar-month-grid' },
        ...WEEKDAYS.map(day => el('div', { class: 'calendar-weekday', text: day })));
    const first = startOfWeek(new Date(anchor.getFullYear(), anchor.getMonth(), 1));
    const cells = el('div', { class: 'calendar-month-grid' },
        ...Array.from({ length: 42 }, (_, index) => monthCell(addDays(first, index))));
    calendar.append(weekdays, cells);
}

function visibleAppointments() {
    if (view === 'day') return appointments.filter(row => sameDay(appointmentDate(row), anchor));
    if (view === 'month') return appointments.filter(row => appointmentDate(row).getMonth() === anchor.getMonth() && appointmentDate(row).getFullYear() === anchor.getFullYear());
    const first = startOfWeek(anchor);
    const last = addDays(first, 7);
    return appointments.filter(row => appointmentDate(row) >= first && appointmentDate(row) < last);
}

function render() {
    periodTitle.textContent = formatPeriod();
    viewButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.view === view)));
    calendar.replaceChildren();
    if (view === 'day') renderDay();
    else if (view === 'month') renderMonth();
    else renderWeek();
    const count = visibleAppointments().length;
    message.textContent = count ? `${count} randevu gösteriliyor.` : 'Bu dönem için planlanmış randevu yok.';
}

function movePeriod(amount) {
    if (view === 'day') anchor = addDays(anchor, amount);
    else if (view === 'month') anchor = addMonths(anchor, amount);
    else anchor = addDays(anchor, amount * 7);
    render();
}

async function loadAppointments() {
    refreshButton.disabled = true;
    const { data, error } = await db.from('appointments')
        .select('id,name,phone,status,scheduled_at,service_types,admin_note')
        .order('scheduled_at', { ascending: true });
    refreshButton.disabled = false;
    if (error) {
        setMessage('Randevular yüklenemedi: ' + error.message, 'error');
        return;
    }
    appointments = (data ?? []).filter(row => (row.status === 'confirmed' || row.status === 'done') && row.scheduled_at);
    render();
}

function setMessage(text, kind) {
    message.className = 'message' + (kind ? ' ' + kind : '');
    message.textContent = text;
}

requireAdmin().then(session => {
    if (!session) return;
    viewButtons.forEach(button => button.addEventListener('click', () => {
        view = button.dataset.view;
        render();
    }));
    previousButton.addEventListener('click', () => movePeriod(-1));
    nextButton.addEventListener('click', () => movePeriod(1));
    todayButton.addEventListener('click', () => {
        anchor = startOfDay(new Date());
        render();
    });
    refreshButton.addEventListener('click', loadAppointments);
    editCalendarAppointment.addEventListener('click', () => {
        const appointmentId = editCalendarAppointment.dataset.appointmentId;
        if (appointmentId) location.href = `appointments.html?appointment=${encodeURIComponent(appointmentId)}`;
    });
    document.querySelector('[data-close-calendar-dialog]').addEventListener('click', () => calendarDialog.close());
    calendarDialog.addEventListener('cancel', event => { event.preventDefault(); calendarDialog.close(); });
    loadAppointments();
});
