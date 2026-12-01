// ── tasksJournalStrings.ts ───────────────────────────────────────────
// Texts of the Tasks and Journal pages (adding, completing, sharing and deleting)
// in every app language. Tagalog, Malayalam, Russian, Hindi and Tamil should be
// checked by native speakers. Headings and the example texts are in translations.ts.
import { LangCode, T } from "./translations";
import type { Task } from "./api/client";

// Example tasks for new users have one of these keys instead of a text (T.task1… in translations.ts).
const TASK_EXAMPLE_KEYS = ["task1", "task2", "task3", "task4", "task5"] as const;
type TaskExampleKey = (typeof TASK_EXAMPLE_KEYS)[number];
const isTaskExampleKey = (k: string | null): k is TaskExampleKey => (TASK_EXAMPLE_KEYS as readonly (string | null)[]).includes(k);

/** A task's text in the app language: the example's text, its translation, or as it was written. */
export function taskText(task: Task, lang: LangCode): string {
    if (isTaskExampleKey(task.exampleKey)) return T[lang][task.exampleKey];
    return task.translations[lang] ?? task.label ?? "";
}

type Strings = {
    // Tasks
    addTask: string;
    newTask: string;             // placeholder of the task text
    time: string;
    save: string;
    cancel: string;
    noTasks: string;
    completed: string;           // {n}
    hideCompleted: string;
    noCompleted: string;
    doneOn: string;              // {date}
    markDone: string;            // for screen readers
    markNotDone: string;
    deleteTaskConfirm: string;
    tooManyTasks: string;
    edit: string;
    noTime: string;
    chooseTime: string;          // title of the list of times
    repeat: string;
    repeatNone: string;
    repeatDaily: string;
    repeatSomeDays: string;
    chooseDays: string;
    otherDays: string;           // {n} repeating tasks that aren't for today
    hideOtherDays: string;
    closeReminder: string;       // for screen readers
    // Journal
    deleteEntryConfirm: string;
    noEntries: string;
    journalFull: string;
    allEntries: string;          // the first journal tab
    allEntriesSub: string;
    chooseBook: string;
    showAll: string;
    noEntriesInBook: string;
    showOriginal: string;        // an entry shown translated into the app language
    showTranslation: string;
    // Both
    example: string;
    share: string;
    copied: string;
    delete: string;
    loading: string;
    loadError: string;
    retry: string;
    saveError: string;
};

export const TJ_T: Record<LangCode, Strings> = {
    en: {
        addTask: "+ Add task",
        newTask: "What needs to be done?",
        time: "Time (optional)",
        save: "Save",
        cancel: "Cancel",
        noTasks: "Nothing to do right now. Tap “+ Add task” to add one.",
        completed: "Completed tasks ({n})",
        hideCompleted: "Hide completed tasks",
        noCompleted: "No completed tasks yet. Tick a task when it's done.",
        doneOn: "Done {date}",
        markDone: "Mark as done",
        markNotDone: "Mark as not done",
        deleteTaskConfirm: "Delete this task?",
        tooManyTasks: "You have 100 open tasks. Tick or delete some first.",
        edit: "Edit",
        noTime: "No time",
        chooseTime: "Choose a time",
        repeat: "Repeat",
        repeatNone: "Doesn't repeat",
        repeatDaily: "Every day",
        repeatSomeDays: "On some days",
        chooseDays: "Choose at least one day.",
        otherDays: "Other days ({n})",
        hideOtherDays: "Hide other days",
        closeReminder: "Close",
        deleteEntryConfirm: "Delete this entry? It can't be brought back.",
        noEntries: "No entries yet. Write your first one above.",
        journalFull: "Your journal is full (1000 entries). Delete some old entries first.",
        allEntries: "All entries",
        allEntriesSub: "(Both books)",
        chooseBook: "Choose a book above to write in it.",
        showAll: "Show all entries",
        noEntriesInBook: "No entries in this book yet.",
        showOriginal: "Show original",
        showTranslation: "Show translation",
        example: "Example",
        share: "Share",
        copied: "Copied ✓",
        delete: "Delete",
        loading: "Loading…",
        loadError: "Couldn't load. Check your internet connection.",
        retry: "Try again",
        saveError: "Couldn't save. Please try again.",
    },
    tl: {
        addTask: "+ Magdagdag ng gawain",
        newTask: "Ano ang kailangang gawin?",
        time: "Oras (hindi kailangan)",
        save: "I-save",
        cancel: "Kanselahin",
        noTasks: "Wala pang gawain. Pindutin ang “+ Magdagdag ng gawain”.",
        completed: "Mga natapos na gawain ({n})",
        hideCompleted: "Itago ang mga natapos",
        noCompleted: "Wala pang natapos na gawain. Lagyan ng tsek ang gawain kapag tapos na.",
        doneOn: "Natapos {date}",
        markDone: "Markahan bilang tapos",
        markNotDone: "Markahan bilang hindi pa tapos",
        deleteTaskConfirm: "Burahin ang gawaing ito?",
        tooManyTasks: "May 100 gawain ka pang hindi tapos. Tapusin o burahin muna ang ilan.",
        edit: "I-edit",
        noTime: "Walang oras",
        chooseTime: "Pumili ng oras",
        repeat: "Ulitin",
        repeatNone: "Hindi inuulit",
        repeatDaily: "Araw-araw",
        repeatSomeDays: "Sa ilang araw",
        chooseDays: "Pumili ng kahit isang araw.",
        otherDays: "Ibang araw ({n})",
        hideOtherDays: "Itago ang ibang araw",
        closeReminder: "Isara",
        deleteEntryConfirm: "Burahin ang entry na ito? Hindi na ito maibabalik.",
        noEntries: "Wala pang entry. Isulat ang una mo sa itaas.",
        journalFull: "Puno na ang iyong talaarawan (1000 entry). Burahin muna ang ilang luma.",
        allEntries: "Lahat ng entry",
        allEntriesSub: "(Dalawang book)",
        chooseBook: "Pumili ng book sa itaas para makapagsulat.",
        showAll: "Ipakita lahat ng entry",
        noEntriesInBook: "Wala pang entry sa book na ito.",
        showOriginal: "Ipakita ang orihinal",
        showTranslation: "Ipakita ang salin",
        example: "Halimbawa",
        share: "Ibahagi",
        copied: "Nakopya ✓",
        delete: "Burahin",
        loading: "Naglo-load…",
        loadError: "Hindi ma-load. Tingnan ang iyong internet.",
        retry: "Subukan ulit",
        saveError: "Hindi na-save. Pakisubukan ulit.",
    },
    ml: {
        addTask: "+ ടാസ്ക് ചേർക്കുക",
        newTask: "എന്താണ് ചെയ്യേണ്ടത്?",
        time: "സമയം (നിർബന്ധമില്ല)",
        save: "സേവ് ചെയ്യുക",
        cancel: "റദ്ദാക്കുക",
        noTasks: "ഇപ്പോൾ ടാസ്ക്കുകൾ ഒന്നുമില്ല. “+ ടാസ്ക് ചേർക്കുക” അമർത്തുക.",
        completed: "പൂർത്തിയായ ടാസ്ക്കുകൾ ({n})",
        hideCompleted: "പൂർത്തിയായവ മറയ്ക്കുക",
        noCompleted: "ഇതുവരെ പൂർത്തിയായ ടാസ്ക്കുകൾ ഇല്ല. ചെയ്തു കഴിഞ്ഞാൽ ടിക്ക് ചെയ്യുക.",
        doneOn: "പൂർത്തിയായത് {date}",
        markDone: "പൂർത്തിയായി എന്ന് അടയാളപ്പെടുത്തുക",
        markNotDone: "പൂർത്തിയായിട്ടില്ല എന്ന് അടയാളപ്പെടുത്തുക",
        deleteTaskConfirm: "ഈ ടാസ്ക് ഇല്ലാതാക്കണോ?",
        tooManyTasks: "പൂർത്തിയാകാത്ത 100 ടാസ്ക്കുകൾ ഉണ്ട്. ആദ്യം ചിലത് ടിക്ക് ചെയ്യുകയോ ഇല്ലാതാക്കുകയോ ചെയ്യുക.",
        edit: "തിരുത്തുക",
        noTime: "സമയമില്ല",
        chooseTime: "സമയം തിരഞ്ഞെടുക്കുക",
        repeat: "ആവർത്തനം",
        repeatNone: "ആവർത്തിക്കില്ല",
        repeatDaily: "എല്ലാ ദിവസവും",
        repeatSomeDays: "ചില ദിവസങ്ങളിൽ",
        chooseDays: "കുറഞ്ഞത് ഒരു ദിവസം തിരഞ്ഞെടുക്കുക.",
        otherDays: "മറ്റ് ദിവസങ്ങൾ ({n})",
        hideOtherDays: "മറ്റ് ദിവസങ്ങൾ മറയ്ക്കുക",
        closeReminder: "അടയ്ക്കുക",
        deleteEntryConfirm: "ഈ എൻട്രി ഇല്ലാതാക്കണോ? ഇത് പിന്നീട് തിരികെ ലഭിക്കില്ല.",
        noEntries: "ഇതുവരെ എൻട്രികൾ ഇല്ല. ആദ്യത്തേത് മുകളിൽ എഴുതുക.",
        journalFull: "നിങ്ങളുടെ ജേർണൽ നിറഞ്ഞു (1000 എൻട്രികൾ). ആദ്യം ചില പഴയവ ഇല്ലാതാക്കുക.",
        allEntries: "എല്ലാ എൻട്രികളും",
        allEntriesSub: "(രണ്ട് പുസ്തകങ്ങളും)",
        chooseBook: "എഴുതാൻ മുകളിൽ നിന്ന് ഒരു പുസ്തകം തിരഞ്ഞെടുക്കുക.",
        showAll: "എല്ലാ എൻട്രികളും കാണിക്കുക",
        noEntriesInBook: "ഈ പുസ്തകത്തിൽ ഇതുവരെ എൻട്രികൾ ഇല്ല.",
        showOriginal: "യഥാർത്ഥം കാണിക്കുക",
        showTranslation: "വിവർത്തനം കാണിക്കുക",
        example: "ഉദാഹരണം",
        share: "പങ്കിടുക",
        copied: "കോപ്പി ചെയ്തു ✓",
        delete: "ഇല്ലാതാക്കുക",
        loading: "ലോഡ് ചെയ്യുന്നു…",
        loadError: "ലോഡ് ചെയ്യാൻ കഴിഞ്ഞില്ല. ഇന്റർനെറ്റ് കണക്ഷൻ പരിശോധിക്കുക.",
        retry: "വീണ്ടും ശ്രമിക്കുക",
        saveError: "സേവ് ചെയ്യാൻ കഴിഞ്ഞില്ല. വീണ്ടും ശ്രമിക്കുക.",
    },
    ru: {
        addTask: "+ Добавить задачу",
        newTask: "Что нужно сделать?",
        time: "Время (необязательно)",
        save: "Сохранить",
        cancel: "Отмена",
        noTasks: "Сейчас задач нет. Нажмите «+ Добавить задачу».",
        completed: "Выполненные задачи ({n})",
        hideCompleted: "Скрыть выполненные",
        noCompleted: "Выполненных задач пока нет. Отметьте задачу, когда она сделана.",
        doneOn: "Выполнено {date}",
        markDone: "Отметить как выполненную",
        markNotDone: "Отметить как невыполненную",
        deleteTaskConfirm: "Удалить эту задачу?",
        tooManyTasks: "У вас 100 невыполненных задач. Сначала отметьте или удалите некоторые.",
        edit: "Изменить",
        noTime: "Без времени",
        chooseTime: "Выберите время",
        repeat: "Повтор",
        repeatNone: "Не повторять",
        repeatDaily: "Каждый день",
        repeatSomeDays: "В некоторые дни",
        chooseDays: "Выберите хотя бы один день.",
        otherDays: "Другие дни ({n})",
        hideOtherDays: "Скрыть другие дни",
        closeReminder: "Закрыть",
        deleteEntryConfirm: "Удалить эту запись? Её нельзя будет вернуть.",
        noEntries: "Записей пока нет. Напишите первую выше.",
        journalFull: "Дневник заполнен (1000 записей). Сначала удалите старые записи.",
        allEntries: "Все записи",
        allEntriesSub: "(Обе книги)",
        chooseBook: "Выберите книгу выше, чтобы писать в ней.",
        showAll: "Показать все записи",
        noEntriesInBook: "В этой книге пока нет записей.",
        showOriginal: "Показать оригинал",
        showTranslation: "Показать перевод",
        example: "Пример",
        share: "Поделиться",
        copied: "Скопировано ✓",
        delete: "Удалить",
        loading: "Загрузка…",
        loadError: "Не удалось загрузить. Проверьте подключение к интернету.",
        retry: "Повторить",
        saveError: "Не удалось сохранить. Попробуйте ещё раз.",
    },
    hi: {
        addTask: "+ नया काम जोड़ें",
        newTask: "क्या करना है?",
        time: "समय (ज़रूरी नहीं)",
        save: "सहेजें",
        cancel: "रद्द करें",
        noTasks: "अभी कोई काम नहीं है। “+ नया काम जोड़ें” दबाएँ।",
        completed: "पूरे हुए काम ({n})",
        hideCompleted: "पूरे हुए काम छिपाएँ",
        noCompleted: "अभी तक कोई काम पूरा नहीं हुआ। काम हो जाने पर उस पर टिक करें।",
        doneOn: "पूरा हुआ {date}",
        markDone: "पूरा हुआ मार्क करें",
        markNotDone: "अधूरा मार्क करें",
        deleteTaskConfirm: "यह काम मिटाएँ?",
        tooManyTasks: "आपके 100 काम बाकी हैं। पहले कुछ पर टिक करें या उन्हें मिटाएँ।",
        edit: "बदलें",
        noTime: "कोई समय नहीं",
        chooseTime: "समय चुनें",
        repeat: "दोहराएँ",
        repeatNone: "नहीं दोहराना",
        repeatDaily: "हर दिन",
        repeatSomeDays: "कुछ दिनों पर",
        chooseDays: "कम से कम एक दिन चुनें।",
        otherDays: "दूसरे दिन ({n})",
        hideOtherDays: "दूसरे दिन छिपाएँ",
        closeReminder: "बंद करें",
        deleteEntryConfirm: "यह बात मिटाएँ? यह वापस नहीं मिलेगी।",
        noEntries: "अभी कुछ नहीं लिखा गया। ऊपर अपनी पहली बात लिखें।",
        journalFull: "आपकी डायरी भर गई है (1000 बातें)। पहले कुछ पुरानी बातें मिटाएँ।",
        allEntries: "सारी बातें",
        allEntriesSub: "(दोनों किताबें)",
        chooseBook: "लिखने के लिए ऊपर से एक किताब चुनें।",
        showAll: "सारी बातें दिखाएँ",
        noEntriesInBook: "इस किताब में अभी कुछ नहीं लिखा गया।",
        showOriginal: "मूल दिखाएँ",
        showTranslation: "अनुवाद दिखाएँ",
        example: "उदाहरण",
        share: "शेयर करें",
        copied: "कॉपी हो गया ✓",
        delete: "मिटाएँ",
        loading: "लोड हो रहा है…",
        loadError: "लोड नहीं हो सका। अपना इंटरनेट कनेक्शन देखें।",
        retry: "फिर कोशिश करें",
        saveError: "सहेजा नहीं जा सका। फिर कोशिश करें।",
    },
    ta: {
        addTask: "+ புதிய பணி சேர்",
        newTask: "என்ன செய்ய வேண்டும்?",
        time: "நேரம் (கட்டாயமில்லை)",
        save: "சேமி",
        cancel: "ரத்து",
        noTasks: "இப்போது எந்தப் பணியும் இல்லை. “+ புதிய பணி சேர்” என்பதை அழுத்துங்கள்.",
        completed: "முடிந்த பணிகள் ({n})",
        hideCompleted: "முடிந்த பணிகளை மறை",
        noCompleted: "இன்னும் முடிந்த பணிகள் இல்லை. பணி முடிந்ததும் டிக் செய்யுங்கள்.",
        doneOn: "முடிந்தது {date}",
        markDone: "முடிந்ததாகக் குறி",
        markNotDone: "முடியவில்லை எனக் குறி",
        deleteTaskConfirm: "இந்தப் பணியை நீக்கவா?",
        tooManyTasks: "முடிக்காத 100 பணிகள் உள்ளன. முதலில் சிலவற்றை டிக் செய்யுங்கள் அல்லது நீக்குங்கள்.",
        edit: "திருத்து",
        noTime: "நேரம் இல்லை",
        chooseTime: "நேரத்தைத் தேர்ந்தெடுக்கவும்",
        repeat: "மீண்டும் செய்",
        repeatNone: "மீண்டும் செய்ய வேண்டாம்",
        repeatDaily: "தினமும்",
        repeatSomeDays: "சில நாட்களில்",
        chooseDays: "குறைந்தது ஒரு நாளைத் தேர்ந்தெடுக்கவும்.",
        otherDays: "மற்ற நாட்கள் ({n})",
        hideOtherDays: "மற்ற நாட்களை மறை",
        closeReminder: "மூடு",
        deleteEntryConfirm: "இந்தப் பதிவை நீக்கவா? இதைத் திரும்பப் பெற முடியாது.",
        noEntries: "இன்னும் பதிவுகள் இல்லை. உங்கள் முதல் பதிவை மேலே எழுதுங்கள்.",
        journalFull: "உங்கள் நாட்குறிப்பு நிரம்பிவிட்டது (1000 பதிவுகள்). முதலில் சில பழைய பதிவுகளை நீக்குங்கள்.",
        allEntries: "எல்லாப் பதிவுகளும்",
        allEntriesSub: "(இரண்டு புத்தகங்களும்)",
        chooseBook: "எழுத மேலே ஒரு புத்தகத்தைத் தேர்ந்தெடுக்கவும்.",
        showAll: "எல்லாப் பதிவுகளையும் காட்டு",
        noEntriesInBook: "இந்தப் புத்தகத்தில் இன்னும் பதிவுகள் இல்லை.",
        showOriginal: "மூலத்தைக் காட்டு",
        showTranslation: "மொழிபெயர்ப்பைக் காட்டு",
        example: "உதாரணம்",
        share: "பகிர்",
        copied: "நகலெடுக்கப்பட்டது ✓",
        delete: "நீக்கு",
        loading: "ஏற்றுகிறது…",
        loadError: "ஏற்ற முடியவில்லை. இணைய இணைப்பைச் சரிபார்க்கவும்.",
        retry: "மீண்டும் முயற்சி",
        saveError: "சேமிக்க முடியவில்லை. மீண்டும் முயற்சி செய்யுங்கள்.",
    },
    es: {
        addTask: "+ Agregar tarea",
        newTask: "¿Qué hay que hacer?",
        time: "Hora (opcional)",
        save: "Guardar",
        cancel: "Cancelar",
        noTasks: "No hay nada que hacer por ahora. Toca “+ Agregar tarea” para agregar una.",
        completed: "Tareas completadas ({n})",
        hideCompleted: "Ocultar tareas completadas",
        noCompleted: "Aún no hay tareas completadas. Marca una tarea cuando esté hecha.",
        doneOn: "Hecha: {date}",
        markDone: "Marcar como hecha",
        markNotDone: "Marcar como no hecha",
        deleteTaskConfirm: "¿Eliminar esta tarea?",
        tooManyTasks: "Tienes 100 tareas pendientes. Primero marca o elimina algunas.",
        edit: "Editar",
        noTime: "Sin hora",
        chooseTime: "Elige una hora",
        repeat: "Repetir",
        repeatNone: "No se repite",
        repeatDaily: "Todos los días",
        repeatSomeDays: "Algunos días",
        chooseDays: "Elige al menos un día.",
        otherDays: "Otros días ({n})",
        hideOtherDays: "Ocultar otros días",
        closeReminder: "Cerrar",
        deleteEntryConfirm: "¿Eliminar esta entrada? No se podrá recuperar.",
        noEntries: "Aún no hay entradas. Escribe la primera arriba.",
        journalFull: "Tu diario está lleno (1000 entradas). Primero elimina algunas entradas antiguas.",
        allEntries: "Todas las entradas",
        allEntriesSub: "(Los dos libros)",
        chooseBook: "Elige un libro arriba para escribir en él.",
        showAll: "Mostrar todas las entradas",
        noEntriesInBook: "Aún no hay entradas en este libro.",
        showOriginal: "Ver original",
        showTranslation: "Ver traducción",
        example: "Ejemplo",
        share: "Compartir",
        copied: "Copiado ✓",
        delete: "Eliminar",
        loading: "Cargando…",
        loadError: "No se pudo cargar. Revisa tu conexión a internet.",
        retry: "Reintentar",
        saveError: "No se pudo guardar. Inténtalo de nuevo.",
    },
};
