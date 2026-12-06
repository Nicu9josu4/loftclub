import { ref } from 'vue'

// Admin panel texts in RO / RU / EN. Keys are flat; {name} placeholders are filled by tf().
const D = {
  'app.title': ['Administrare', 'Администрирование', 'Admin'],
  'nav.bookings': ['Rezervări', 'Бронирования', 'Bookings'],
  'nav.new': ['Adaugă', 'Добавить', 'Add'],
  'nav.settings': ['Setări', 'Настройки', 'Settings'],
  'nav.logout': ['Ieșire', 'Выйти', 'Log out'],
  'nav.site': ['Site', 'Сайт', 'Website'],

  'login.title': ['Intră în panou', 'Вход в панель', 'Sign in'],
  'login.user': ['Utilizator', 'Пользователь', 'Username'],
  'login.pass': ['Parolă', 'Пароль', 'Password'],
  'login.go': ['Intră', 'Войти', 'Sign in'],
  'login.bad': ['Utilizator sau parolă greșită.', 'Неверное имя или пароль.', 'Wrong username or password.'],
  'login.rate': ['Prea multe încercări. Așteaptă 15 minute.', 'Слишком много попыток. Подождите 15 минут.', 'Too many attempts. Wait 15 minutes.'],

  'setup.title': ['Prima configurare', 'Первая настройка', 'First setup'],
  'setup.text': ['Creează primul administrator. Codul de configurare se află în private/config.php (setup_token).', 'Создайте первого администратора. Код настройки — в private/config.php (setup_token).', 'Create the first admin. The setup code is in private/config.php (setup_token).'],
  'setup.token': ['Cod de configurare', 'Код настройки', 'Setup code'],
  'setup.name': ['Nume afișat', 'Отображаемое имя', 'Display name'],
  'setup.go': ['Creează', 'Создать', 'Create'],
  'setup.done': ['Gata. Acum intră cu utilizatorul creat.', 'Готово. Теперь войдите.', 'Done. Now sign in.'],
  'setup.link': ['Prima configurare', 'Первая настройка', 'First setup'],

  'list.pending': ['În așteptare', 'Ожидают', 'Pending'],
  'list.upcoming': ['Următoare', 'Предстоящие', 'Upcoming'],
  'list.past': ['Trecute', 'Прошедшие', 'Past'],
  'list.closed': ['Respinse / anulate', 'Отклонённые / отменённые', 'Rejected / cancelled'],
  'list.search': ['Caută nume, telefon, cod…', 'Поиск: имя, телефон, код…', 'Search name, phone, code…'],
  'list.empty': ['Nimic aici.', 'Здесь пусто.', 'Nothing here.'],
  'list.guests': ['{n} inv.', '{n} гост.', '{n} guests'],

  'status.pending': ['În așteptare', 'Ожидает', 'Pending'],
  'status.approved': ['Confirmată', 'Подтверждена', 'Approved'],
  'status.rejected': ['Respinsă', 'Отклонена', 'Rejected'],
  'status.cancelled': ['Anulată', 'Отменена', 'Cancelled'],
  'status.blocked': ['Blocat', 'Заблокировано', 'Blocked'],

  'pkg.day': ['Zi', 'День', 'Day'],
  'pkg.evening': ['Seară', 'Вечер', 'Evening'],
  'pkg.custom': ['Personalizat', 'Индивидуально', 'Custom'],
  'pkg.block': ['Blocare', 'Блокировка', 'Block'],

  'event.birthday': ['Zi de naștere', 'День рождения', 'Birthday'],
  'event.christening': ['Cumetrie', 'Крестины', 'Christening'],
  'event.anniversary': ['Aniversare', 'Юбилей', 'Anniversary'],
  'event.wedding': ['Nuntă / logodnă', 'Свадьба / помолвка', 'Wedding / engagement'],
  'event.ceremony': ['Ceremonie', 'Церемония', 'Ceremony'],
  'event.corporate': ['Corporativ', 'Корпоратив', 'Corporate'],
  'event.private': ['Petrecere privată', 'Частная вечеринка', 'Private party'],
  'event.other': ['Altceva', 'Другое', 'Other'],

  'food.own': ['Mâncare proprie', 'Своя еда', 'Own food'],
  'food.catering': ['Catering', 'Кейтеринг', 'Catering'],
  'food.mixed': ['Mixt', 'Смешанно', 'Mixed'],

  'adv.paid': ['Avans primit', 'Предоплата получена', 'Deposit received'],
  'adv.unpaid': ['Fără avans', 'Без предоплаты', 'No deposit'],
  'adv.bank': ['Transfer bancar', 'Банковский перевод', 'Bank transfer'],
  'adv.mia': ['MIA', 'MIA', 'MIA'],
  'adv.card': ['Card', 'Карта', 'Card'],
  'adv.cash': ['Numerar', 'Наличные', 'Cash'],

  'b.new': ['Rezervare nouă', 'Новое бронирование', 'New booking'],
  'b.newBlock': ['Blochează un interval', 'Заблокировать время', 'Block a time slot'],
  'b.kind': ['Tip', 'Тип', 'Type'],
  'b.kind.booking': ['Rezervare (telefon, cash…)', 'Бронь (телефон, наличные…)', 'Booking (phone, cash…)'],
  'b.kind.block': ['Blocare fără client', 'Блокировка без клиента', 'Block, no client'],
  'b.when': ['Când', 'Когда', 'When'],
  'b.start': ['Început', 'Начало', 'Start'],
  'b.end': ['Sfârșit', 'Окончание', 'End'],
  'b.cleaning': ['Adaugă timp de curățenie după', 'Добавить время на уборку после', 'Add cleaning time after'],
  'b.package': ['Pachet', 'Пакет', 'Package'],
  'b.client': ['Client', 'Клиент', 'Client'],
  'b.name': ['Nume', 'Имя', 'Name'],
  'b.phone': ['Telefon', 'Телефон', 'Phone'],
  'b.email': ['Email', 'Email', 'Email'],
  'b.lang': ['Limba clientului', 'Язык клиента', 'Client language'],
  'b.event': ['Eveniment', 'Мероприятие', 'Event'],
  'b.guests': ['Invitați', 'Гости', 'Guests'],
  'b.standing': ['În picioare (ceremonie)', 'Стоя (церемония)', 'Standing (ceremony)'],
  'b.food': ['Mâncare', 'Еда', 'Food'],
  'b.cateringGuests': ['Persoane cu catering', 'Гостей с кейтерингом', 'Guests with catering'],
  'b.preferences': ['Preferințe client', 'Пожелания клиента', 'Client preferences'],
  'b.notes': ['Notițe interne (clientul nu le vede)', 'Внутренние заметки (клиент не видит)', 'Internal notes (client does not see them)'],
  'b.price': ['Preț', 'Цена', 'Price'],
  'b.base': ['Pachet', 'Пакет', 'Package'],
  'b.extra': ['Timp suplimentar ({h})', 'Доп. время ({h})', 'Extra time ({h})'],
  'b.extraGuests': ['Invitați peste limită', 'Гости сверх лимита', 'Extra guests'],
  'b.discount': ['Reducere (lei)', 'Скидка (лей)', 'Discount (lei)'],
  'b.manual': ['Preț stabilit manual', 'Цена вручную', 'Set price manually'],
  'b.total': ['Total', 'Итого', 'Total'],
  'b.advance': ['Avans', 'Предоплата', 'Deposit'],
  'b.rest': ['Rest de plată', 'Остаток', 'Balance due'],
  'b.save': ['Salvează', 'Сохранить', 'Save'],
  'b.saved': ['Salvat', 'Сохранено', 'Saved'],
  'b.approve': ['Aprobă', 'Подтвердить', 'Approve'],
  'b.reject': ['Respinge', 'Отклонить', 'Reject'],
  'b.cancel': ['Anulează rezervarea', 'Отменить бронь', 'Cancel booking'],
  'b.reopen': ['Readu în așteptare', 'Вернуть в ожидание', 'Back to pending'],
  'b.delete': ['Șterge blocarea', 'Удалить блокировку', 'Delete block'],
  'b.confirmReject': ['Sigur respingi cererea? Intervalul devine liber.', 'Отклонить заявку? Время освободится.', 'Reject this request? The time slot becomes free.'],
  'b.confirmCancel': ['Sigur anulezi rezervarea? Intervalul devine liber.', 'Отменить бронь? Время освободится.', 'Cancel this booking? The time slot becomes free.'],
  'b.confirmDelete': ['Ștergi blocarea?', 'Удалить блокировку?', 'Delete this block?'],
  'b.receipt': ['Bonul clientului', 'Чек клиента', 'Client receipt'],
  'b.copy': ['Copiază linkul', 'Копировать ссылку', 'Copy link'],
  'b.copied': ['Copiat', 'Скопировано', 'Copied'],
  'b.open': ['Deschide', 'Открыть', 'Open'],
  'b.sendMail': ['Trimite pe email', 'Отправить на email', 'Send by email'],
  'b.mailSent': ['Email trimis', 'Письмо отправлено', 'Email sent'],
  'b.lock': ['Mai sunt sub {d} zile până la eveniment. Modificările se fac doar cu acordul echipei.', 'До мероприятия меньше {d} дней. Изменения — только по согласованию.', 'Less than {d} days to the event. Changes only by team agreement.'],
  'b.source.site': ['Cerere de pe site', 'Заявка с сайта', 'Request from website'],
  'b.source.admin': ['Adăugată din admin', 'Добавлено в админке', 'Added in admin'],
  'b.created': ['Creată', 'Создано', 'Created'],
  'b.code': ['Cod', 'Код', 'Code'],
  'b.back': ['Înapoi la listă', 'Назад к списку', 'Back to list'],
  'b.nextDay': ['a doua zi', 'след. день', 'next day'],

  'err.taken': ['Intervalul se suprapune cu altă rezervare (inclusiv curățenia).', 'Время пересекается с другой бронью (включая уборку).', 'This overlaps another booking (cleaning included).'],
  'err.window': ['Verifică orele: sfârșitul trebuie să fie după început.', 'Проверьте время: окончание должно быть позже начала.', 'Check the times: the end must be after the start.'],
  'err.email': ['Clientul nu are o adresă de email validă.', 'У клиента нет корректного email.', 'The client has no valid email.'],
  'err.mail': ['Emailul nu a putut fi trimis.', 'Не удалось отправить письмо.', 'The email could not be sent.'],
  'err.generic': ['Ceva n-a mers. Încearcă din nou.', 'Что-то пошло не так. Попробуйте ещё раз.', 'Something went wrong. Try again.'],
  'err.validation': ['Verifică datele introduse.', 'Проверьте введённые данные.', 'Check the entered data.'],

  's.rules': ['Program și reguli', 'Расписание и правила', 'Schedule and rules'],
  's.prices': ['Prețuri (lei)', 'Цены (лей)', 'Prices (lei)'],
  's.company': ['Datele firmei (apar pe bon)', 'Данные компании (в чеке)', 'Company details (on the receipt)'],
  's.password': ['Schimbă parola', 'Сменить пароль', 'Change password'],
  's.dayOpen': ['Cel mai devreme început', 'Самое раннее начало', 'Earliest start'],
  's.dayLatestEnd': ['Programul de zi se termină până la', 'Дневная программа до', 'Day package ends by'],
  's.eveningStart': ['Seara începe', 'Вечер начинается', 'Evening starts'],
  's.eveningEnd': ['Seara se termină', 'Вечер заканчивается', 'Evening ends'],
  's.latestEnd': ['Cel mai târziu sfârșit (noaptea)', 'Самое позднее окончание (ночью)', 'Latest end (at night)'],
  's.baseMinutes': ['Durata pachetului (minute)', 'Длительность пакета (мин)', 'Package length (minutes)'],
  's.cleaningMinutes': ['Curățenie după eveniment (minute)', 'Уборка после мероприятия (мин)', 'Cleaning after event (minutes)'],
  's.stepMinutes': ['Pasul orelor (minute)', 'Шаг времени (мин)', 'Time step (minutes)'],
  's.maxDaysAhead': ['Rezervare cu maximum (zile înainte)', 'Бронь максимум за (дней)', 'Book at most (days ahead)'],
  's.editLockDays': ['Modificări până la (zile înainte)', 'Изменения до (дней)', 'Changes allowed until (days before)'],
  's.maxGuestsSeated': ['Invitați maxim (așezați)', 'Макс. гостей (сидя)', 'Max guests (seated)'],
  's.maxGuestsStanding': ['Invitați maxim (în picioare)', 'Макс. гостей (стоя)', 'Max guests (standing)'],
  's.p.day': ['Program de zi', 'Дневная программа', 'Day package'],
  's.p.evening': ['Program de seară', 'Вечерняя программа', 'Evening package'],
  's.p.extraHour': ['Oră suplimentară', 'Доп. час', 'Extra hour'],
  's.p.includedGuests': ['Invitați incluși', 'Гостей включено', 'Guests included'],
  's.p.extraGuest': ['Fiecare invitat în plus', 'Каждый доп. гость', 'Each extra guest'],
  's.p.advance': ['Avans', 'Предоплата', 'Deposit'],
  's.c.name': ['Denumire', 'Название', 'Name'],
  's.c.idno': ['IDNO', 'IDNO', 'IDNO'],
  's.c.address': ['Adresă', 'Адрес', 'Address'],
  's.c.bank': ['Banca', 'Банк', 'Bank'],
  's.c.iban': ['IBAN', 'IBAN', 'IBAN'],
  's.c.mia': ['MIA (telefon / alias)', 'MIA (телефон / алиас)', 'MIA (phone / alias)'],
  's.c.phone': ['Telefon', 'Телефон', 'Phone'],
  's.c.email': ['Email', 'Email', 'Email'],
  's.c.note': ['Notă pe bon', 'Примечание в чеке', 'Note on receipt'],
  's.current': ['Parola actuală', 'Текущий пароль', 'Current password'],
  's.new': ['Parola nouă (min. 10 caractere)', 'Новый пароль (мин. 10 символов)', 'New password (min. 10 characters)'],
  's.changed': ['Parola a fost schimbată', 'Пароль изменён', 'Password changed'],
}

const LANGS = ['ro', 'ru', 'en']
const KEY = 'loftclub.adminLang'

function initial() {
  try {
    const s = localStorage.getItem(KEY)
    if (LANGS.includes(s)) return s
  } catch { /* ignore */ }
  return 'ro'
}

export const lang = ref(initial())
export const langs = LANGS

export function setLang(l) {
  lang.value = l
  document.documentElement.lang = l
  try { localStorage.setItem(KEY, l) } catch { /* ignore */ }
}

export function t(key) {
  return D[key]?.[LANGS.indexOf(lang.value)] ?? D[key]?.[0] ?? key
}

export function tf(key, params = {}) {
  return Object.entries(params).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, v), t(key))
}
