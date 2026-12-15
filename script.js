// ПРОСТЫЕ ДАННЫЕ ДЛЯ ВХОДА 
const polzovateli = {
    sotrudnik: { password: "123", role: "Сотрудник" },
    dispetcher: { password: "123", role: "Диспетчер" }
};

// Ключ, под которым заявки хранятся в памяти браузер
const KLYUCH_PAMYATI = "zhurnal_zayavok_v6";

// Переменные состояния сайта
let tekushchiyPolzovatel = null; // кто сейчас вошёл
let zayavki = [];                // массив всех заявок
let grafik = null;               // объект графика Chart.js

// Заявки, которые показываются при самом первом запуске
const nachalnyeZayavki = [
    {
        id: 101,
        equipment: "Экскаватор",
        workshop: "Участок №1",
        faultType: "Гидравлика",
        description: "Течь масла в гидросистеме",
        priority: "Срочная",
        status: "Новая",
        created: "11.12.2026, 10:00",
        employee: "Антонова А.В.",
        phone: "+7 905 111-67-67",
        detected: "2026-12-11",
        responsible: "Не назначен",
        comment: "Требуется осмотр",
        userLogin: "sotrudnik"
    },
    {
        id: 102,
        equipment: "Конвейер",
        workshop: "Участок №2",
        faultType: "Механическая",
        description: "Ослабло натяжение ленты",
        priority: "Обычная",
        status: "В работе",
        created: "12.12.2026, 08:30",
        employee: "Уйманова А.В.",
        phone: "+7 963 100-23-32",
        detected: "2026-12-12",
        responsible: "Шевченко А.Р.",
        comment: "Выполняется регулировка",
        userLogin: "sotrudnik"
    },
    {
        id: 103,
        equipment: "Насос",
        workshop: "Ремонтная служба",
        faultType: "Электрическая",
        description: "Срабатывает защита при запуске",
        priority: "Критическая",
        status: "Новая",
        created: "13.12.2026, 14:15",
        employee: "Новиков О.Д.",
        phone: "+7 999 666-69-69",
        detected: "2026-12-13",
        responsible: "Белов А.О.",
        comment: "",
        userLogin: "sotrudnik"
    }
];

// ЗАГРУЗКА ЗАЯВОК ИЗ ПАМЯТИ БРАУЗЕРА
function zagruzitZayavki() {
    try {
        const sohraneno = localStorage.getItem(KLYUCH_PAMYATI);
        zayavki = sohraneno ? JSON.parse(sohraneno) : nachalnyeZayavki;
    } catch (oshibka) {
        zayavki = nachalnyeZayavki;
        alert("Ошибка загрузки данных");
    }
}

// СОХРАНЕНИЕ ЗАЯВОК В ПАМЯТЬ БРАУЗЕРА
function sohranitZayavki() {
    try {
        localStorage.setItem(KLYUCH_PAMYATI, JSON.stringify(zayavki));
    } catch (oshibka) {
        alert("Ошибка сохранения данных");
    }
}

// КЛАССЫ ДЛЯ ЦВЕТНЫХ БЕЙДЖЕЙ
function klassPrioriteta(prioritet) {
    if (prioritet === "Критическая") return "badge critical";
    if (prioritet === "Срочная") return "badge urgent";
    return "badge normal";
}

function klassStatusa(status) {
    if (status === "В работе") return "badge status-work";
    if (status === "Выполнена") return "badge status-done";
    return "badge status-new";
}

// НАСТРОЙКА ИНТЕРФЕЙСА ПОД РОЛЬ
function nastroitInterfeysPoRoli() {
    const zona = document.getElementById("rabochayaZona");
    const kartaSpiska = document.getElementById("kartaSpiska");
    if (zona && kartaSpiska && kartaSpiska.parentElement !== zona) {
        zona.appendChild(kartaSpiska);
    }

    const etoDispetcher = tekushchiyPolzovatel.role === "Диспетчер";
    const kartaSozdaniya = document.getElementById("kartaSozdaniya");
    const kartaGrafika = document.getElementById("kartaGrafika");
    const banner = document.getElementById("bannerRoli");
    const zagolovokSpiska = document.getElementById("zagolovokSpiska");

    if (etoDispetcher) {
        // Диспетчер: нет формы создания, есть график, видит все заявки
        zona.classList.add("rezhim-dispetchera");
        kartaSozdaniya.classList.add("hidden");
        kartaGrafika.classList.remove("hidden");
        zagolovokSpiska.textContent = "Все заявки";
        banner.textContent =
            "Режим диспетчера: просмотр всех заявок, смена статусов, удаление любой заявки и отчёт.";
    } else {
        // Сотрудник: есть форма создания, графика нет, видит только свои заявки
        zona.classList.remove("rezhim-dispetchera");
        kartaSozdaniya.classList.remove("hidden");
        kartaGrafika.classList.add("hidden");
        zagolovokSpiska.textContent = "Мои заявки";
        banner.textContent =
            "Режим сотрудника: создание заявок, просмотр своих заявок и удаление заявок в статусе «Новая».";
    }
}

// ПРОВЕРКА: МОЖНО ЛИ УДАЛИТЬ ЗАЯВКУ
function mozhnoUdalit(zayavka) {
    // Диспетчер может удалить любую
    if (tekushchiyPolzovatel.role === "Диспетчер") return true;

    // Сотрудник — только свою и только если статус "Новая"
    return zayavka.userLogin === tekushchiyPolzovatel.login && zayavka.status === "Новая";
}

// ОТРИСОВКА ТАБЛИЦЫ ЗАЯВОК
function pokazatZayavki() {
    const filtrStatusa = document.getElementById("filtrStatusa").value;
    const filtrPrioriteta = document.getElementById("filtrPrioriteta").value;
    const telo = document.getElementById("teloTablitsy");
    const netZayavok = document.getElementById("netZayavok");

    const etoDispetcher = tekushchiyPolzovatel.role === "Диспетчер";

    // Очищаем таблицу перед перерисовкой
    telo.innerHTML = "";

    // Оставляем только подходящие заявки
    const vidimye = zayavki.filter(z => {
        // Сотрудник видит только свои заявки
        if (!etoDispetcher && z.userLogin !== tekushchiyPolzovatel.login) return false;

        // Фильтр по статусу
        const poStatusu = filtrStatusa === "Все" || z.status === filtrStatusa;

        // Фильтр по приоритету
        const poPrioritetu = filtrPrioriteta === "Все" || z.priority === filtrPrioriteta;

        return poStatusu && poPrioritetu;
    });

    // Если ничего нет — показываем надпись
    netZayavok.classList.toggle("hidden", vidimye.length > 0);

    // Для каждой заявки создаём строку таблицы
    vidimye.forEach(z => {
        const tr = document.createElement("tr");

        const yacheykaStatusa = etoDispetcher
            ? `<select class="vybor-statusa" data-id="${z.id}">
                 ${["Новая", "В работе", "Выполнена"]
                   .map(s => `<option ${z.status === s ? "selected" : ""}>${s}</option>`)
                   .join("")}
               </select>`
            : `<span class="${klassStatusa(z.status)}">${z.status}</span>`;

        // Дополнительная строка с типом неисправности и комментарием
        const dopolnitelno = [z.faultType, z.comment].filter(Boolean).join(" • ");

        // Кнопка удалить или прочерк
        const yacheykaDeystviya = mozhnoUdalit(z)
            ? `<button class="knopka-udalit" data-id="${z.id}" type="button">Удалить</button>`
            : `<span class="net-deystviya">—</span>`;

        tr.innerHTML = `
            <td>${z.id}</td>
            <td>
                <span class="tekst-glavny">${z.equipment}</span>
                <span class="tekst-melkiy">${z.workshop || "—"}</span>
            </td>
            <td>
                <span class="tekst-glavny">${z.description}</span>
                <span class="tekst-melkiy">${dopolnitelno || "—"}</span>
            </td>
            <td><span class="${klassPrioriteta(z.priority)}">${z.priority}</span></td>
            <td>${yacheykaStatusa}</td>
            <td>
                <span class="tekst-glavny">${z.created}</span>
                <span class="tekst-melkiy">${z.employee || "—"}${z.phone ? " • " + z.phone : ""}</span>
            </td>
            <td>${z.responsible || "Не назначен"}</td>
            <td>${yacheykaDeystviya}</td>
        `;

        telo.appendChild(tr);
    });

    // Если вошёл диспетчер, вешаем обработчик на выпадающие списки статуса
    if (etoDispetcher) {
        document.querySelectorAll(".vybor-statusa").forEach(select => {
            select.addEventListener("change", izmenitStatus);
        });
    }

    // Вешаем обработчик на все кнопки «Удалить»
    document.querySelectorAll(".knopka-udalit").forEach(btn => {
        btn.addEventListener("click", udalitZayavku);
    });
}

// ИЗМЕНЕНИЕ СТАТУСА ЗАЯВКИ (ТОЛЬКО ДИСПЕТЧЕР)
function izmenitStatus(sobytie) {
    if (tekushchiyPolzovatel.role !== "Диспетчер") return;

    const id = Number(sobytie.target.dataset.id);
    const zayavka = zayavki.find(z => z.id === id);
    if (!zayavka) return;

    zayavka.status = sobytie.target.value;
    sohranitZayavki();
    pokazatZayavki();
    pokazatGrafik();
}

// УДАЛЕНИЕ ЗАЯВКИ
function udalitZayavku(sobytie) {
    const id = Number(sobytie.target.dataset.id);
    const zayavka = zayavki.find(z => z.id === id);
    if (!zayavka) return;

    // Дополнительная проверка прав
    if (!mozhnoUdalit(zayavka)) {
        alert("Недостаточно прав для удаления заявки");
        return;
    }

    // Спрашиваем подтверждение
    const soglasen = confirm(`Удалить заявку №${id} (${zayavka.equipment})?`);
    if (!soglasen) return;

    zayavki = zayavki.filter(z => z.id !== id);
    sohranitZayavki();
    pokazatZayavki();
    pokazatGrafik();
}

// ПОСТРОЕНИЕ ГРАФИКА CHART.JS (ТОЛЬКО ДИСПЕТЧЕР)
function pokazatGrafik() {
    if (tekushchiyPolzovatel.role !== "Диспетчер") return;
    if (typeof Chart === "undefined") return; // если нет интернета и Chart не загрузился

    const holst = document.getElementById("grafikStatusov");
    if (!holst) return;

    // Удаляем старый график, чтобы нарисовать новый
    if (grafik) grafik.destroy();

    // Считаем количество заявок по каждому статусу
    const kolichestvo = {};
    zayavki.forEach(z => {
        kolichestvo[z.status] = (kolichestvo[z.status] || 0) + 1;
    });

    const podpisi = Object.keys(kolichestvo);
    const znacheniya = Object.values(kolichestvo);

    // Если заявок нет — показываем нулевую диаграмму
    if (!podpisi.length) {
        podpisi.push("Нет заявок");
        znacheniya.push(0);
    }

    grafik = new Chart(holst, {
        type: "bar",
        data: {
            labels: podpisi,
            datasets: [{
                label: "Количество заявок",
                data: znacheniya,
                backgroundColor: "rgba(59, 158, 255, 0.55)",
                borderColor: "#3b9eff",
                borderWidth: 1.5,
                borderRadius: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                x: {
                    ticks: { color: "#9bb4d8" },
                    grid: { color: "rgba(86, 158, 255, 0.08)" }
                },
                y: {
                    beginAtZero: true,
                    ticks: { color: "#9bb4d8", precision: 0 },
                    grid: { color: "rgba(86, 158, 255, 0.1)" }
                }
            }
        }
    });
}

// НАЖАТИЕ НА КНОПКУ «ВОЙТИ»
document.getElementById("knopkaVoyti").addEventListener("click", () => {
    const login = document.getElementById("poleLogina").value.trim();
    const parol = document.getElementById("poleParolya").value;
    const polzovatel = polzovateli[login];

    // Проверяем логин и пароль
    if (polzovatel && polzovatel.password === parol) {
        tekushchiyPolzovatel = { login: login, role: polzovatel.role };

        // Прячем форму входа, показываем рабочую зону
        document.getElementById("blokVhoda").classList.add("hidden");
        document.getElementById("blokRaboty").classList.remove("hidden");
        document.getElementById("knopkaVyhod").classList.remove("hidden");

        // Выводим, кто вошёл
        document.getElementById("infoPolzovatelya").textContent =
            `${tekushchiyPolzovatel.login} — ${tekushchiyPolzovatel.role}`;

        // Загружаем заявки и настраиваем интерфейс
        zagruzitZayavki();
        nastroitInterfeysPoRoli();
        pokazatZayavki();
        pokazatGrafik();
    } else {
        alert("Неверный логин или пароль");
    }
});

// ОТПРАВКА ФОРМЫ НОВОЙ ЗАЯВКИ
document.getElementById("formaZayavki").addEventListener("submit", (sobytie) => {
    // Останавливаем стандартную перезагрузку страницы
    sobytie.preventDefault();

    const opisanie = document.getElementById("poleOpisaniya").value.trim();

    // Проверяем, что описание не пустое
    if (!opisanie) {
        alert("Введите описание неисправности");
        return;
    }

    // Дата обнаружения: из поля или сегодняшняя
    const data = document.getElementById("poleDaty").value ||
        new Date().toISOString().slice(0, 10);

    // Добавляем новую заявку в массив
    zayavki.push({
        id: Date.now(),
        equipment: document.getElementById("vyborOborudovaniya").value,
        workshop: document.getElementById("vyborUchastka").value,
        faultType: document.getElementById("vyborTipaPolomki").value,
        description: opisanie,
        priority: document.getElementById("vyborPrioriteta").value,
        status: "Новая",
        created: new Date().toLocaleString("ru-RU"),
        employee: document.getElementById("poleSotrudnika").value.trim() || tekushchiyPolzovatel.login,
        phone: document.getElementById("poleTelefona").value.trim(),
        detected: data,
        responsible: document.getElementById("vyborOtveta").value,
        comment: document.getElementById("poleKommentariya").value.trim(),
        userLogin: tekushchiyPolzovatel.login
    });
// Доработка: добавлены фильтры и удаление заявок
    // Сохраняем, перерисовываем таблицу и очищаем форму
    sohranitZayavki();
    pokazatZayavki();
    pokazatGrafik();
    sobytie.target.reset();
});

// ПЕРЕРИСОВАТЬ ПРИ ВЫБОРЕ ДРУГОГО ЗНАЧЕНИЯ
document.getElementById("filtrStatusa").addEventListener("change", pokazatZayavki);
document.getElementById("filtrPrioriteta").addEventListener("change", pokazatZayavki);

// КНОПКА «ВЫЙТИ» 
document.getElementById("knopkaVyhod").addEventListener("click", () => {
    location.reload();
});
