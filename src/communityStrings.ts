// ── communityStrings.ts ──────────────────────────────────────────────
// Texts of the community page (map, caregivers list, contact requests) in
// every app language. Tagalog, Malayalam, Russian, Hindi and Tamil should be
// checked by native speakers. The fixed contact messages are in MESSAGES: people can
// only send one of these, never their own text.
import { LangCode } from "./translations";

type Strings = {
    openMap: string;
    searchOnMap: string;
    pickCityFirst: string;
    mapCategory: Record<"clinics" | "taxis" | "atms" | "religious", string>;   // what to search on the map
    findTitle: string;             // above the category chips
    religious: string;             // category chips (the others are in translations.ts)
    social: string;
    // Caregivers list
    joinTitle: string;
    joinBody: string;
    firstName: string;
    join: string;
    leave: string;
    leaveConfirm: string;
    youAppearAs: string;           // {name} {place}
    noPeople: string;
    askToConnect: string;
    chooseMessage: string;
    send: string;
    cancel: string;
    statusSent: string;
    statusAccepted: string;
    statusDeclined: string;
    statusReceived: string;
    // Requests
    requestsTitle: string;
    wantsToConnect: string;        // {name}
    accept: string;
    decline: string;
    block: string;
    blockConfirm: string;
    contactsTitle: string;
    closeAll: string;
    sharePhone: string;
    sharePhoneHint: string;
    phonePlaceholder: string;
    shared: string;                // {phone}
    theirPhone: string;            // {name}
    waitingForPhone: string;       // {name}
    call: string;
    whatsapp: string;
    // Demo cards
    demo: string;
    demoNoLink: string;
    directions: string;
    saved: string;
    save: string;
    privacy: string;
    // "I want to go" on places
    wantToGo: string;
    youWantToGo: string;
    peopleWantToGo: string;        // {n}
    oneWantsToGo: string;          // the same for exactly 1
    nobodyYet: string;
    showWho: string;
    hideWho: string;
    invite: string;
    inviteConfirm: string;         // {name} {place}
    placeVisible: string;          // under "I want to go": what others see
    joinForPlaces: string;         // join box on a place card
    noCityJoin: string;            // joining without a city
    noCityNote: string;            // on the list without a city
    cityHidden: string;            // "Others see you as: Lika · city not shown"
    chooseCity: string;
    openConnection: string;
    inviteSays: string;            // {invite}: the Invite button; before the fixed "visit together" message
    loadFailed: string;
    retry: string;
};

export const COMMUNITY_T: Record<LangCode, Strings> = {
    en: {
        openMap: "Open in Google Maps",
        searchOnMap: "Search on the map",
        pickCityFirst: "Choose your city below to see the map.",
        mapCategory: { clinics: "clinic", taxis: "taxi station", atms: "ATM or bank", religious: "place of worship" },
        findTitle: "Find:",
        religious: "Religious places",
        social: "Social networks",
        joinTitle: "Meet caregivers in your city",
        joinBody: "Join the list to let other caregivers ask to connect with you – in your city and on the places you want to visit. Others see only your name and the city and neighborhood you chose – never your location, phone or photo.",
        firstName: "Your name",
        join: "Join the list",
        leave: "Leave the list",
        leaveConfirm: "Leave the caregivers list? Others won't see you anymore, and your connections and the phone numbers you shared will be removed.",
        youAppearAs: "Others see you as: {name} · {place}",
        noPeople: "No other caregivers on the list in this city yet.",
        askToConnect: "Ask to connect",
        chooseMessage: "Choose a message",
        send: "Send",
        cancel: "Cancel",
        statusSent: "Request sent",
        statusAccepted: "Connected",
        statusDeclined: "Not accepted",
        statusReceived: "Wants to connect",
        requestsTitle: "Requests for you",
        wantsToConnect: "{name} wants to connect:",
        accept: "Accept",
        decline: "Decline",
        block: "Block",
        blockConfirm: "Block this person? You won't see each other anymore, and any shared phone numbers are deleted.",
        contactsTitle: "My connections",
        closeAll: "Close all",
        sharePhone: "Share my phone number",
        sharePhoneHint: "Only this person will see it. Digits only, e.g. 0501234567 (or + and the country code).",
        phonePlaceholder: "Your phone number",
        shared: "You shared: {phone}",
        theirPhone: "{name}'s number:",
        waitingForPhone: "{name} hasn't shared a number yet.",
        call: "Call",
        whatsapp: "WhatsApp",
        demo: "Demo",
        demoNoLink: "This is an example – the real link isn't added yet.",
        directions: "Directions (bus / train)",
        saved: "Saved",
        save: "Save",
        privacy: "For your safety there is no chat and no photos: only fixed messages, and a phone number only if you choose to share it after accepting.",
        wantToGo: "🙋 I want to go",
        youWantToGo: "✓ You want to go (tap to remove)",
        peopleWantToGo: "{n} caregivers want to go",
        oneWantsToGo: "1 caregiver wants to go",
        nobodyYet: "Nobody yet – be the first.",
        showWho: "Show who",
        hideWho: "Hide",
        invite: "Invite",
        inviteConfirm: "Invite {name} to visit {place} together?",
        placeVisible: "Others who want to go will see your name (and your city, if you chose one).",
        joinForPlaces: "“I want to go” and invitations are for caregivers on the list. Join with your name – sharing your city is up to you:",
        noCityJoin: "No city chosen: others will see only your name. You can choose a city in “Where are you now?” at any time.",
        noCityNote: "You didn't choose a city, so others see only your name. To meet caregivers near you, choose your city above.",
        cityHidden: "city not shown",
        chooseCity: "Choose city",
        openConnection: "Open connection ›",
        inviteSays: "Tap “{invite}” to send them:",
        loadFailed: "Couldn't load this list. Check your internet and try again.",
        retry: "Try again",
    },
    tl: {
        openMap: "Buksan sa Google Maps",
        searchOnMap: "Hanapin sa mapa",
        pickCityFirst: "Piliin ang lungsod mo sa ibaba para makita ang mapa.",
        mapCategory: { clinics: "clinic", taxis: "taxi station", atms: "ATM or bank", religious: "place of worship" },
        findTitle: "Hanapin:",
        religious: "Relihiyosong lugar",
        social: "Mga social network",
        joinTitle: "Kilalanin ang mga caregiver sa lungsod mo",
        joinBody: "Sumali sa listahan para makahingi ng connect ang ibang caregiver – sa lungsod mo at sa mga lugar na gusto mong puntahan. Ang makikita lang nila ay ang pangalan mo at ang lungsod at lugar na pinili mo – hindi ang location, phone o picture mo.",
        firstName: "Pangalan mo",
        join: "Sumali sa listahan",
        leave: "Umalis sa listahan",
        leaveConfirm: "Umalis sa listahan ng caregivers? Hindi ka na makikita ng iba, at mabubura ang mga connection mo at ang mga phone number na ibinahagi mo.",
        youAppearAs: "Nakikita ka ng iba bilang: {name} · {place}",
        noPeople: "Wala pang ibang caregiver sa listahan sa lungsod na ito.",
        askToConnect: "Humingi ng connect",
        chooseMessage: "Pumili ng message",
        send: "Ipadala",
        cancel: "Kanselahin",
        statusSent: "Naipadala ang request",
        statusAccepted: "Connected",
        statusDeclined: "Hindi tinanggap",
        statusReceived: "Gustong mag-connect",
        requestsTitle: "Mga request para sa iyo",
        wantsToConnect: "Gustong mag-connect ni {name}:",
        accept: "Tanggapin",
        decline: "Tanggihan",
        block: "I-block",
        blockConfirm: "I-block ang taong ito? Hindi na kayo magkikita sa app, at mabubura ang mga ibinahaging phone number.",
        contactsTitle: "Mga connection ko",
        closeAll: "Isara lahat",
        sharePhone: "Ibahagi ang phone number ko",
        sharePhoneHint: "Siya lang ang makakakita nito. Numero lang, hal. 0501234567 (o + at country code).",
        phonePlaceholder: "Phone number mo",
        shared: "Ibinahagi mo: {phone}",
        theirPhone: "Number ni {name}:",
        waitingForPhone: "Hindi pa nagbabahagi ng number si {name}.",
        call: "Tawagan",
        whatsapp: "WhatsApp",
        demo: "Demo",
        demoNoLink: "Halimbawa lang ito – wala pang totoong link.",
        directions: "Direksyon (bus / tren)",
        saved: "Naka-save",
        save: "I-save",
        privacy: "Para sa kaligtasan mo, walang chat at walang picture: mga nakatakdang message lang, at phone number lang kung pipiliin mong ibahagi pagkatapos tanggapin.",
        wantToGo: "🙋 Gusto kong pumunta",
        youWantToGo: "✓ Gusto mong pumunta (i-tap para alisin)",
        peopleWantToGo: "{n} caregiver ang gustong pumunta",
        oneWantsToGo: "1 caregiver ang gustong pumunta",
        nobodyYet: "Wala pa – ikaw ang mauna.",
        showWho: "Ipakita kung sino",
        hideWho: "Itago",
        invite: "Imbitahan",
        inviteConfirm: "Imbitahan si {name} na pumunta sa {place} nang magkasama?",
        placeVisible: "Makikita ng ibang gustong pumunta ang pangalan mo (at ang lungsod mo, kung pumili ka).",
        joinForPlaces: "Ang “Gusto kong pumunta” at mga imbitasyon ay para sa mga caregiver na nasa listahan. Sumali gamit ang pangalan mo – ikaw ang bahala kung ibabahagi ang lungsod mo:",
        noCityJoin: "Walang napiling lungsod: pangalan mo lang ang makikita ng iba. Puwede kang pumili ng lungsod sa “Nasaan ka ngayon?” kahit kailan.",
        noCityNote: "Hindi ka pumili ng lungsod, kaya pangalan mo lang ang nakikita ng iba. Para makilala ang mga caregiver malapit sa iyo, piliin ang lungsod mo sa itaas.",
        cityHidden: "hindi ipinapakita ang lungsod",
        chooseCity: "Piliin ang lungsod",
        openConnection: "Buksan ang connection ›",
        inviteSays: "I-tap ang “{invite}” para ipadala sa kanila:",
        loadFailed: "Hindi ma-load ang listahan. I-check ang internet mo at subukan ulit.",
        retry: "Subukan ulit",
    },
    ml: {
        openMap: "ഗൂഗിൾ മാപ്സിൽ തുറക്കുക",
        searchOnMap: "മാപ്പിൽ തിരയുക",
        pickCityFirst: "മാപ്പ് കാണാൻ താഴെ നിങ്ങളുടെ നഗരം തിരഞ്ഞെടുക്കുക.",
        mapCategory: { clinics: "clinic", taxis: "taxi station", atms: "ATM or bank", religious: "place of worship" },
        findTitle: "കണ്ടെത്തുക:",
        religious: "മതപരമായ സ്ഥലങ്ങൾ",
        social: "സോഷ്യൽ നെറ്റ്‌വർക്കുകൾ",
        joinTitle: "നിങ്ങളുടെ നഗരത്തിലെ പരിചാരകരെ പരിചയപ്പെടുക",
        joinBody: "ലിസ്റ്റിൽ ചേരുക, മറ്റ് പരിചാരകർക്ക് നിങ്ങളുമായി ബന്ധപ്പെടാൻ അഭ്യർത്ഥിക്കാം – നിങ്ങളുടെ നഗരത്തിലും നിങ്ങൾ പോകാൻ ആഗ്രഹിക്കുന്ന സ്ഥലങ്ങളിലും. നിങ്ങളുടെ പേരും നിങ്ങൾ തിരഞ്ഞെടുത്ത നഗരവും പ്രദേശവും മാത്രമേ അവർ കാണൂ – നിങ്ങളുടെ ലൊക്കേഷനോ ഫോണോ ഫോട്ടോയോ ഒരിക്കലും കാണില്ല.",
        firstName: "നിങ്ങളുടെ പേര്",
        join: "ലിസ്റ്റിൽ ചേരുക",
        leave: "ലിസ്റ്റിൽ നിന്ന് പുറത്തുപോകുക",
        leaveConfirm: "പരിചാരകരുടെ ലിസ്റ്റിൽ നിന്ന് പുറത്തുപോകണോ? മറ്റുള്ളവർ ഇനി നിങ്ങളെ കാണില്ല, നിങ്ങളുടെ ബന്ധങ്ങളും പങ്കിട്ട ഫോൺ നമ്പറുകളും നീക്കം ചെയ്യപ്പെടും.",
        youAppearAs: "മറ്റുള്ളവർ നിങ്ങളെ കാണുന്നത്: {name} · {place}",
        noPeople: "ഈ നഗരത്തിൽ ലിസ്റ്റിൽ മറ്റ് പരിചാരകർ ഇതുവരെ ഇല്ല.",
        askToConnect: "ബന്ധപ്പെടാൻ അഭ്യർത്ഥിക്കുക",
        chooseMessage: "ഒരു സന്ദേശം തിരഞ്ഞെടുക്കുക",
        send: "അയക്കുക",
        cancel: "റദ്ദാക്കുക",
        statusSent: "അഭ്യർത്ഥന അയച്ചു",
        statusAccepted: "ബന്ധപ്പെട്ടു",
        statusDeclined: "സ്വീകരിച്ചില്ല",
        statusReceived: "ബന്ധപ്പെടാൻ ആഗ്രഹിക്കുന്നു",
        requestsTitle: "നിങ്ങൾക്കുള്ള അഭ്യർത്ഥനകൾ",
        wantsToConnect: "{name} ബന്ധപ്പെടാൻ ആഗ്രഹിക്കുന്നു:",
        accept: "സ്വീകരിക്കുക",
        decline: "നിരസിക്കുക",
        block: "ബ്ലോക്ക് ചെയ്യുക",
        blockConfirm: "ഈ വ്യക്തിയെ ബ്ലോക്ക് ചെയ്യണോ? നിങ്ങൾ ഇനി പരസ്പരം കാണില്ല, പങ്കിട്ട ഫോൺ നമ്പറുകൾ ഇല്ലാതാക്കും.",
        contactsTitle: "എന്റെ ബന്ധങ്ങൾ",
        closeAll: "എല്ലാം അടയ്ക്കുക",
        sharePhone: "എന്റെ ഫോൺ നമ്പർ പങ്കിടുക",
        sharePhoneHint: "ഈ വ്യക്തിക്ക് മാത്രമേ കാണാനാകൂ. അക്കങ്ങൾ മാത്രം, ഉദാ. 0501234567 (അല്ലെങ്കിൽ +, രാജ്യ കോഡ്).",
        phonePlaceholder: "നിങ്ങളുടെ ഫോൺ നമ്പർ",
        shared: "നിങ്ങൾ പങ്കിട്ടത്: {phone}",
        theirPhone: "{name}-ന്റെ നമ്പർ:",
        waitingForPhone: "{name} ഇതുവരെ നമ്പർ പങ്കിട്ടിട്ടില്ല.",
        call: "വിളിക്കുക",
        whatsapp: "വാട്ട്സ്ആപ്പ്",
        demo: "ഡെമോ",
        demoNoLink: "ഇതൊരു ഉദാഹരണം മാത്രമാണ് – യഥാർത്ഥ ലിങ്ക് ഇതുവരെ ചേർത്തിട്ടില്ല.",
        directions: "വഴി (ബസ് / ട്രെയിൻ)",
        saved: "സേവ് ചെയ്തു",
        save: "സേവ് ചെയ്യുക",
        privacy: "നിങ്ങളുടെ സുരക്ഷയ്ക്കായി ചാറ്റും ഫോട്ടോകളും ഇല്ല: നിശ്ചിത സന്ദേശങ്ങൾ മാത്രം, സ്വീകരിച്ചതിന് ശേഷം നിങ്ങൾ തീരുമാനിച്ചാൽ മാത്രം ഫോൺ നമ്പർ.",
        wantToGo: "🙋 എനിക്ക് പോകണം",
        youWantToGo: "✓ നിങ്ങൾക്ക് പോകണം (നീക്കാൻ ടാപ്പ് ചെയ്യുക)",
        peopleWantToGo: "{n} പരിചാരകർക്ക് പോകണം",
        oneWantsToGo: "1 പരിചാരകർക്ക് പോകണം",
        nobodyYet: "ഇതുവരെ ആരുമില്ല – ആദ്യത്തെയാളാകൂ.",
        showWho: "ആരൊക്കെ എന്ന് കാണിക്കുക",
        hideWho: "മറയ്ക്കുക",
        invite: "ക്ഷണിക്കുക",
        inviteConfirm: "{name}-നെ ഒരുമിച്ച് {place} സന്ദർശിക്കാൻ ക്ഷണിക്കണോ?",
        placeVisible: "പോകാൻ ആഗ്രഹിക്കുന്ന മറ്റുള്ളവർ നിങ്ങളുടെ പേര് കാണും (നഗരം തിരഞ്ഞെടുത്തിട്ടുണ്ടെങ്കിൽ അതും).",
        joinForPlaces: "“എനിക്ക് പോകണം”, ക്ഷണങ്ങൾ എന്നിവ ലിസ്റ്റിലുള്ള പരിചാരകർക്കുള്ളതാണ്. നിങ്ങളുടെ പേര് ഉപയോഗിച്ച് ചേരുക – നഗരം പങ്കിടണോ എന്നത് നിങ്ങളുടെ ഇഷ്ടം:",
        noCityJoin: "നഗരം തിരഞ്ഞെടുത്തിട്ടില്ല: മറ്റുള്ളവർ നിങ്ങളുടെ പേര് മാത്രം കാണും. “നിങ്ങൾ ഇപ്പോൾ എവിടെയാണ്?” എന്നതിൽ എപ്പോൾ വേണമെങ്കിലും നഗരം തിരഞ്ഞെടുക്കാം.",
        noCityNote: "നിങ്ങൾ നഗരം തിരഞ്ഞെടുത്തിട്ടില്ല, അതിനാൽ മറ്റുള്ളവർ നിങ്ങളുടെ പേര് മാത്രം കാണും. സമീപത്തുള്ള പരിചാരകരെ കാണാൻ മുകളിൽ നിങ്ങളുടെ നഗരം തിരഞ്ഞെടുക്കുക.",
        cityHidden: "നഗരം കാണിക്കുന്നില്ല",
        chooseCity: "നഗരം തിരഞ്ഞെടുക്കുക",
        openConnection: "കണക്ഷൻ തുറക്കുക ›",
        inviteSays: "അവർക്ക് ഇത് അയക്കാൻ “{invite}” അമർത്തുക:",
        loadFailed: "ഈ ലിസ്റ്റ് ലോഡ് ചെയ്യാനായില്ല. ഇന്റർനെറ്റ് പരിശോധിച്ച് വീണ്ടും ശ്രമിക്കുക.",
        retry: "വീണ്ടും ശ്രമിക്കുക",
    },
    ru: {
        openMap: "Открыть в Google Maps",
        searchOnMap: "Искать на карте",
        pickCityFirst: "Выберите город ниже, чтобы увидеть карту.",
        mapCategory: { clinics: "clinic", taxis: "taxi station", atms: "ATM or bank", religious: "place of worship" },
        findTitle: "Найти:",
        religious: "Религиозные места",
        social: "Соцсети",
        joinTitle: "Познакомьтесь с сиделками в вашем городе",
        joinBody: "Присоединитесь к списку, и другие сиделки смогут попросить связаться с вами – в вашем городе и в местах, куда вы хотите поехать. Они видят только ваше имя и выбранные город и район – никогда ваше местоположение, телефон или фото.",
        firstName: "Ваше имя",
        join: "Присоединиться",
        leave: "Выйти из списка",
        leaveConfirm: "Выйти из списка сиделок? Другие больше не будут вас видеть, а ваши контакты и номера, которыми вы поделились, будут удалены.",
        youAppearAs: "Другие видят вас так: {name} · {place}",
        noPeople: "В этом городе в списке пока нет других сиделок.",
        askToConnect: "Попросить связаться",
        chooseMessage: "Выберите сообщение",
        send: "Отправить",
        cancel: "Отмена",
        statusSent: "Запрос отправлен",
        statusAccepted: "На связи",
        statusDeclined: "Не принят",
        statusReceived: "Хочет связаться",
        requestsTitle: "Запросы для вас",
        wantsToConnect: "{name} хочет связаться:",
        accept: "Принять",
        decline: "Отклонить",
        block: "Заблокировать",
        blockConfirm: "Заблокировать этого человека? Вы больше не будете видеть друг друга, а номера, которыми вы поделились, будут удалены.",
        contactsTitle: "Мои контакты",
        closeAll: "Свернуть все",
        sharePhone: "Поделиться номером",
        sharePhoneHint: "Его увидит только этот человек. Только цифры, например 0501234567 (или + и код страны).",
        phonePlaceholder: "Ваш номер телефона",
        shared: "Вы поделились: {phone}",
        theirPhone: "Номер {name}:",
        waitingForPhone: "{name} пока не поделился(-ась) номером.",
        call: "Позвонить",
        whatsapp: "WhatsApp",
        demo: "Пример",
        demoNoLink: "Это пример – настоящей ссылки пока нет.",
        directions: "Маршрут (автобус / поезд)",
        saved: "Сохранено",
        save: "Сохранить",
        privacy: "Для вашей безопасности здесь нет чата и фото: только готовые сообщения, а номер телефона – только если вы решите им поделиться после принятия запроса.",
        wantToGo: "🙋 Хочу поехать",
        youWantToGo: "✓ Вы хотите поехать (нажмите, чтобы убрать)",
        peopleWantToGo: "Хотят поехать: {n}",
        oneWantsToGo: "Хочет поехать: 1",
        nobodyYet: "Пока никого – будьте первой.",
        showWho: "Показать кто",
        hideWho: "Скрыть",
        invite: "Пригласить",
        inviteConfirm: "Пригласить {name} вместе посетить {place}?",
        placeVisible: "Другие, кто хочет поехать, увидят ваше имя (и город, если вы его выбрали).",
        joinForPlaces: "«Хочу поехать» и приглашения – для сиделок из списка. Присоединитесь с именем – указывать город или нет, решаете вы:",
        noCityJoin: "Город не выбран: другие увидят только ваше имя. Город можно выбрать в «Где вы сейчас?» в любое время.",
        noCityNote: "Вы не выбрали город, поэтому другие видят только ваше имя. Чтобы найти сиделок рядом, выберите город выше.",
        cityHidden: "город не указан",
        chooseCity: "Выбрать город",
        openConnection: "Открыть контакт ›",
        inviteSays: "Нажмите «{invite}», чтобы отправить:",
        loadFailed: "Не удалось загрузить список. Проверьте интернет и попробуйте снова.",
        retry: "Попробовать снова",
    },
    hi: {
        openMap: "Google Maps में खोलें",
        searchOnMap: "नक्शे पर खोजें",
        pickCityFirst: "नक्शा देखने के लिए नीचे अपना शहर चुनें।",
        mapCategory: { clinics: "clinic", taxis: "taxi station", atms: "ATM or bank", religious: "place of worship" },
        findTitle: "खोजें:",
        religious: "धार्मिक स्थल",
        social: "सोशल नेटवर्क",
        joinTitle: "अपने शहर के केयरगिवर से मिलें",
        joinBody: "सूची में शामिल हों ताकि दूसरे केयरगिवर आपसे जुड़ने का अनुरोध कर सकें – आपके शहर में और उन जगहों पर जहाँ आप जाना चाहते हैं। दूसरों को सिर्फ़ आपका नाम और आपका चुना हुआ शहर व इलाका दिखता है – कभी आपकी लोकेशन, फ़ोन या फ़ोटो नहीं।",
        firstName: "आपका नाम",
        join: "सूची में शामिल हों",
        leave: "सूची छोड़ें",
        leaveConfirm: "केयरगिवर सूची छोड़ें? दूसरे आपको नहीं देख पाएँगे, और आपके कनेक्शन व आपके शेयर किए फ़ोन नंबर हटा दिए जाएँगे।",
        youAppearAs: "दूसरों को आप ऐसे दिखते हैं: {name} · {place}",
        noPeople: "इस शहर में अभी सूची में कोई दूसरा केयरगिवर नहीं है।",
        askToConnect: "जुड़ने का अनुरोध",
        chooseMessage: "एक संदेश चुनें",
        send: "भेजें",
        cancel: "रद्द करें",
        statusSent: "अनुरोध भेजा गया",
        statusAccepted: "जुड़े हुए",
        statusDeclined: "स्वीकार नहीं हुआ",
        statusReceived: "जुड़ना चाहते हैं",
        requestsTitle: "आपके लिए अनुरोध",
        wantsToConnect: "{name} जुड़ना चाहते हैं:",
        accept: "स्वीकार करें",
        decline: "मना करें",
        block: "ब्लॉक करें",
        blockConfirm: "इस व्यक्ति को ब्लॉक करें? आप एक-दूसरे को नहीं देख पाएँगे, और शेयर किए फ़ोन नंबर मिटा दिए जाएँगे।",
        contactsTitle: "मेरे कनेक्शन",
        closeAll: "सब बंद करें",
        sharePhone: "मेरा फ़ोन नंबर शेयर करें",
        sharePhoneHint: "सिर्फ़ यही व्यक्ति इसे देखेगा। सिर्फ़ अंक, जैसे 0501234567 (या + और देश का कोड)।",
        phonePlaceholder: "आपका फ़ोन नंबर",
        shared: "आपने शेयर किया: {phone}",
        theirPhone: "{name} का नंबर:",
        waitingForPhone: "{name} ने अभी नंबर शेयर नहीं किया है।",
        call: "कॉल करें",
        whatsapp: "WhatsApp",
        demo: "डेमो",
        demoNoLink: "यह एक उदाहरण है – असली लिंक अभी नहीं जोड़ा गया।",
        directions: "रास्ता (बस / ट्रेन)",
        saved: "सहेजा गया",
        save: "सहेजें",
        privacy: "आपकी सुरक्षा के लिए यहाँ न चैट है न फ़ोटो: सिर्फ़ तय संदेश, और फ़ोन नंबर तभी जब आप अनुरोध स्वीकार होने के बाद खुद शेयर करें।",
        wantToGo: "🙋 मैं जाना चाहती/चाहता हूँ",
        youWantToGo: "✓ आप जाना चाहते हैं (हटाने के लिए टैप करें)",
        peopleWantToGo: "{n} केयरगिवर जाना चाहते हैं",
        oneWantsToGo: "1 केयरगिवर जाना चाहते हैं",
        nobodyYet: "अभी कोई नहीं – आप पहले बनें।",
        showWho: "कौन, दिखाएँ",
        hideWho: "छिपाएँ",
        invite: "आमंत्रित करें",
        inviteConfirm: "{name} को साथ में {place} चलने के लिए आमंत्रित करें?",
        placeVisible: "जाना चाहने वाले दूसरे लोग आपका नाम देखेंगे (और आपका शहर, अगर आपने चुना है)।",
        joinForPlaces: "“मैं जाना चाहती/चाहता हूँ” और निमंत्रण सूची में शामिल केयरगिवर के लिए हैं। अपने नाम के साथ शामिल हों – शहर बताना आपकी मर्ज़ी है:",
        noCityJoin: "कोई शहर नहीं चुना: दूसरों को सिर्फ़ आपका नाम दिखेगा। आप कभी भी “आप अभी कहाँ हैं?” में शहर चुन सकते हैं।",
        noCityNote: "आपने शहर नहीं चुना, इसलिए दूसरों को सिर्फ़ आपका नाम दिखता है। अपने पास के केयरगिवर से मिलने के लिए ऊपर अपना शहर चुनें।",
        cityHidden: "शहर नहीं दिखाया गया",
        chooseCity: "शहर चुनें",
        openConnection: "कनेक्शन खोलें ›",
        inviteSays: "उन्हें यह भेजने के लिए “{invite}” दबाएँ:",
        loadFailed: "यह सूची लोड नहीं हो सकी। अपना इंटरनेट जाँचें और फिर से कोशिश करें।",
        retry: "फिर से कोशिश करें",
    },
    ta: {
        openMap: "Google Maps-இல் திற",
        searchOnMap: "வரைபடத்தில் தேடு",
        pickCityFirst: "வரைபடத்தைப் பார்க்க கீழே உங்கள் நகரத்தைத் தேர்வு செய்யுங்கள்.",
        mapCategory: { clinics: "clinic", taxis: "taxi station", atms: "ATM or bank", religious: "place of worship" },
        findTitle: "கண்டறி:",
        religious: "வழிபாட்டுத் தலங்கள்",
        social: "சமூக வலைதளங்கள்",
        joinTitle: "உங்கள் நகரப் பராமரிப்பாளர்களைச் சந்தியுங்கள்",
        joinBody: "பட்டியலில் சேருங்கள், மற்ற பராமரிப்பாளர்கள் உங்களுடன் இணைய கோரிக்கை அனுப்பலாம் – உங்கள் நகரத்திலும் நீங்கள் போக விரும்பும் இடங்களிலும். மற்றவர்கள் உங்கள் பெயரையும் நீங்கள் தேர்ந்தெடுத்த நகரம், பகுதியையும் மட்டுமே பார்ப்பார்கள் – உங்கள் இருப்பிடம், தொலைபேசி அல்லது புகைப்படம் ஒருபோதும் இல்லை.",
        firstName: "உங்கள் பெயர்",
        join: "பட்டியலில் சேர்",
        leave: "பட்டியலிலிருந்து விலகு",
        leaveConfirm: "பராமரிப்பாளர் பட்டியலிலிருந்து விலகவா? மற்றவர்கள் இனி உங்களைப் பார்க்க மாட்டார்கள், உங்கள் இணைப்புகளும் நீங்கள் பகிர்ந்த தொலைபேசி எண்களும் நீக்கப்படும்.",
        youAppearAs: "மற்றவர்கள் உங்களைப் பார்ப்பது: {name} · {place}",
        noPeople: "இந்த நகரத்தில் பட்டியலில் இன்னும் வேறு பராமரிப்பாளர்கள் இல்லை.",
        askToConnect: "இணைய கோரிக்கை",
        chooseMessage: "ஒரு செய்தியைத் தேர்வு செய்யுங்கள்",
        send: "அனுப்பு",
        cancel: "ரத்து",
        statusSent: "கோரிக்கை அனுப்பப்பட்டது",
        statusAccepted: "இணைந்தது",
        statusDeclined: "ஏற்கப்படவில்லை",
        statusReceived: "இணைய விரும்புகிறார்",
        requestsTitle: "உங்களுக்கான கோரிக்கைகள்",
        wantsToConnect: "{name} இணைய விரும்புகிறார்:",
        accept: "ஏற்றுக்கொள்",
        decline: "மறு",
        block: "தடு",
        blockConfirm: "இவரைத் தடுக்கவா? நீங்கள் ஒருவரையொருவர் இனி பார்க்க மாட்டீர்கள், பகிர்ந்த தொலைபேசி எண்களும் நீக்கப்படும்.",
        contactsTitle: "என் இணைப்புகள்",
        closeAll: "அனைத்தையும் மூடு",
        sharePhone: "என் தொலைபேசி எண்ணைப் பகிர்",
        sharePhoneHint: "இவர் மட்டுமே பார்ப்பார். எண்கள் மட்டும், எ.கா. 0501234567 (அல்லது + மற்றும் நாட்டுக் குறியீடு).",
        phonePlaceholder: "உங்கள் தொலைபேசி எண்",
        shared: "நீங்கள் பகிர்ந்தது: {phone}",
        theirPhone: "{name}-இன் எண்:",
        waitingForPhone: "{name} இன்னும் எண்ணைப் பகிரவில்லை.",
        call: "அழை",
        whatsapp: "WhatsApp",
        demo: "டெமோ",
        demoNoLink: "இது ஒரு உதாரணம் – உண்மையான இணைப்பு இன்னும் சேர்க்கப்படவில்லை.",
        directions: "வழி (பேருந்து / ரயில்)",
        saved: "சேமிக்கப்பட்டது",
        save: "சேமி",
        privacy: "உங்கள் பாதுகாப்புக்காக உரையாடலும் புகைப்படங்களும் இல்லை: நிலையான செய்திகள் மட்டுமே, கோரிக்கையை ஏற்ற பிறகு நீங்கள் விரும்பினால் மட்டுமே தொலைபேசி எண்.",
        wantToGo: "🙋 நான் போக விரும்புகிறேன்",
        youWantToGo: "✓ நீங்கள் போக விரும்புகிறீர்கள் (நீக்க தட்டவும்)",
        peopleWantToGo: "{n} பராமரிப்பாளர்கள் போக விரும்புகிறார்கள்",
        oneWantsToGo: "1 பராமரிப்பாளர் போக விரும்புகிறார்",
        nobodyYet: "இன்னும் யாரும் இல்லை – முதலில் நீங்கள்.",
        showWho: "யார் என்று காட்டு",
        hideWho: "மறை",
        invite: "அழைப்பு அனுப்பு",
        inviteConfirm: "{name}-ஐ சேர்ந்து {place} செல்ல அழைக்கவா?",
        placeVisible: "போக விரும்பும் மற்றவர்கள் உங்கள் பெயரைப் பார்ப்பார்கள் (நகரத்தைத் தேர்வு செய்திருந்தால் அதையும்).",
        joinForPlaces: "“நான் போக விரும்புகிறேன்” மற்றும் அழைப்புகள் பட்டியலில் உள்ள பராமரிப்பாளர்களுக்கானவை. உங்கள் பெயருடன் சேருங்கள் – நகரத்தைப் பகிர்வது உங்கள் விருப்பம்:",
        noCityJoin: "நகரம் தேர்வு செய்யப்படவில்லை: மற்றவர்கள் உங்கள் பெயரை மட்டுமே பார்ப்பார்கள். “நீங்கள் இப்போது எங்கே இருக்கிறீர்கள்?” என்பதில் எப்போது வேண்டுமானாலும் நகரத்தைத் தேர்வு செய்யலாம்.",
        noCityNote: "நீங்கள் நகரத்தைத் தேர்வு செய்யவில்லை, எனவே மற்றவர்கள் உங்கள் பெயரை மட்டுமே பார்ப்பார்கள். அருகிலுள்ள பராமரிப்பாளர்களைச் சந்திக்க மேலே உங்கள் நகரத்தைத் தேர்வு செய்யுங்கள்.",
        cityHidden: "நகரம் காட்டப்படவில்லை",
        chooseCity: "நகரத்தைத் தேர்வு செய்",
        openConnection: "இணைப்பைத் திற ›",
        inviteSays: "அவர்களுக்கு இதை அனுப்ப “{invite}” என்பதைத் தட்டவும்:",
        loadFailed: "இந்தப் பட்டியலை ஏற்ற முடியவில்லை. இணையத்தைச் சரிபார்த்து மீண்டும் முயற்சிக்கவும்.",
        retry: "மீண்டும் முயற்சி",
    },
};

/**
 * The only messages a contact request can carry (keys must match backend/services/community.js).
 * "visitTogether" is sent only from a place's "I want to go" list and names the place.
 */
export const MESSAGES: Record<string, Record<LangCode, string>> = {
    hello: {
        en: "Hi! I'm a caregiver in your area. Would you like to be in touch?",
        tl: "Hi! Caregiver din ako sa lugar mo. Gusto mo bang magkakilala tayo?",
        ml: "ഹായ്! ഞാൻ നിങ്ങളുടെ പ്രദേശത്തെ ഒരു പരിചാരകയാണ്. നമുക്ക് ബന്ധപ്പെടാമോ?",
        ru: "Привет! Я сиделка из вашего района. Давайте познакомимся?",
        hi: "नमस्ते! मैं आपके इलाके की केयरगिवर हूँ। क्या हम संपर्क में रहें?",
        ta: "வணக்கம்! நான் உங்கள் பகுதியில் உள்ள பராமரிப்பாளர். நாம் தொடர்பில் இருக்கலாமா?",
    },
    newInArea: {
        en: "I'm new in this area. Could you give me some tips?",
        tl: "Bago lang ako sa lugar na ito. Puwede mo ba akong bigyan ng tips?",
        ml: "ഞാൻ ഈ പ്രദേശത്ത് പുതിയതാണ്. ചില നുറുങ്ങുകൾ തരാമോ?",
        ru: "Я недавно в этом районе. Можете подсказать что-нибудь полезное?",
        hi: "मैं इस इलाके में नई हूँ। क्या आप मुझे कुछ सुझाव दे सकती हैं?",
        ta: "நான் இந்தப் பகுதிக்குப் புதியவர். சில குறிப்புகள் தர முடியுமா?",
    },
    dayOff: {
        en: "Would you like to meet on our day off?",
        tl: "Gusto mo bang magkita tayo sa day off natin?",
        ml: "നമ്മുടെ അവധി ദിവസം കണ്ടുമുട്ടാമോ?",
        ru: "Хотите встретиться в выходной?",
        hi: "क्या आप हमारी छुट्टी के दिन मिलना चाहेंगी?",
        ta: "நம் விடுமுறை நாளில் சந்திக்கலாமா?",
    },
    sameLanguage: {
        en: "I'm looking for someone who speaks my language.",
        tl: "Naghahanap ako ng kausap na pareho ang wika ko.",
        ml: "എന്റെ ഭാഷ സംസാരിക്കുന്ന ഒരാളെ ഞാൻ തിരയുകയാണ്.",
        ru: "Ищу человека, который говорит на моём языке.",
        hi: "मुझे कोई ऐसा चाहिए जो मेरी भाषा बोलता हो।",
        ta: "என் மொழி பேசும் ஒருவரைத் தேடுகிறேன்.",
    },
    visitTogether: {
        en: "Would you like to visit {place} together?",
        tl: "Gusto mo bang pumunta tayo sa {place} nang magkasama?",
        ml: "നമുക്ക് ഒരുമിച്ച് {place} സന്ദർശിക്കാമോ?",
        ru: "Хотите вместе посетить {place}?",
        hi: "क्या आप साथ में {place} चलना चाहेंगी?",
        ta: "நாம் சேர்ந்து {place} செல்லலாமா?",
    },
    advice: {
        en: "Can I ask you for advice about caregiving work?",
        tl: "Puwede ba akong humingi ng payo tungkol sa trabaho ng caregiver?",
        ml: "പരിചരണ ജോലിയെക്കുറിച്ച് ഉപദേശം ചോദിക്കാമോ?",
        ru: "Можно спросить у вас совета о работе сиделки?",
        hi: "क्या मैं आपसे देखभाल के काम के बारे में सलाह ले सकती हूँ?",
        ta: "பராமரிப்பு வேலை பற்றி உங்களிடம் ஆலோசனை கேட்கலாமா?",
    },
};

export const fillC = (text: string, values: Record<string, string>) =>
    text.replace(/\{(\w+)\}/g, (_, k) => values[k] ?? "");

// ── Lists of real places in the chosen area (OpenStreetMap) ───────────
export type PlaceKind = "hospital" | "clinic" | "doctors" | "taxi" | "atm" | "bank" | "church" | "mosque" | "hindu" | "buddhist" | "sikh" | "worship" | "other";
type AreaStrings = {
    listTitle: string;        // {what}, {area}
    religiousTitle: string;   // {area}
    loading: string;
    firstTime: string;        // under "Finding places…"
    stillSearching: string;   // after a while
    none: string;
    failed: string;
    chooseCity: string;
    call: string;
    map: string;
    website: string;
    source: string;
    kinds: Record<PlaceKind, string>;
};
export const AREA_T: Record<LangCode, AreaStrings> = {
    en: {
        listTitle: "{what} in {area}",
        religiousTitle: "Churches, temples and mosques in {area}",
        loading: "Finding places…",
        firstTime: "The first search in an area can take up to half a minute – after that it's instant.",
        stillSearching: "Still searching – the free map servers are busy right now. Thanks for waiting…",
        none: "No places of this kind were found here on OpenStreetMap. Try the whole city, or the map above.",
        failed: "Couldn't load the list. Please try again.",
        chooseCity: "Choose your city (and neighborhood) above to see a list of places.",
        call: "Call", map: "Map", website: "Website",
        source: "Places: © OpenStreetMap contributors",
        kinds: { hospital: "Hospital", clinic: "Clinic", doctors: "Doctor", taxi: "Taxi", atm: "ATM", bank: "Bank", church: "Church", mosque: "Mosque", hindu: "Hindu temple", buddhist: "Buddhist temple", sikh: "Sikh temple (gurdwara)", worship: "Place of worship", other: "Place" },
    },
    tl: {
        listTitle: "{what} sa {area}",
        religiousTitle: "Mga simbahan, templo at moske sa {area}",
        loading: "Hinahanap ang mga lugar…",
        firstTime: "Ang unang paghahanap sa isang lugar ay puwedeng umabot ng kalahating minuto – pagkatapos ay mabilis na.",
        stillSearching: "Naghahanap pa – abala ang mga libreng map server ngayon. Salamat sa paghihintay…",
        none: "Walang nakitang ganitong lugar dito sa OpenStreetMap. Subukan ang buong lungsod, o ang mapa sa itaas.",
        failed: "Hindi ma-load ang listahan. Pakisubukan ulit.",
        chooseCity: "Piliin ang lungsod mo (at lugar) sa itaas para makita ang listahan ng mga lugar.",
        call: "Tawagan", map: "Mapa", website: "Website",
        source: "Mga lugar: © mga nag-ambag sa OpenStreetMap",
        kinds: { hospital: "Ospital", clinic: "Klinika", doctors: "Doktor", taxi: "Taxi", atm: "ATM", bank: "Bangko", church: "Simbahan", mosque: "Moske", hindu: "Templong Hindu", buddhist: "Templong Buddhist", sikh: "Templong Sikh (gurdwara)", worship: "Bahay-dalanginan", other: "Lugar" },
    },
    ml: {
        listTitle: "{area}-ലെ {what}",
        religiousTitle: "{area}-ലെ പള്ളികൾ, ക്ഷേത്രങ്ങൾ, മസ്ജിദുകൾ",
        loading: "സ്ഥലങ്ങൾ തിരയുന്നു…",
        firstTime: "ഒരു പ്രദേശത്തെ ആദ്യ തിരച്ചിലിന് അര മിനിറ്റ് വരെ എടുത്തേക്കാം – അതിനുശേഷം ഉടനടി കിട്ടും.",
        stillSearching: "ഇപ്പോഴും തിരയുന്നു – സൗജന്യ മാപ്പ് സെർവറുകൾ ഇപ്പോൾ തിരക്കിലാണ്. കാത്തിരുന്നതിന് നന്ദി…",
        none: "ഈ തരത്തിലുള്ള സ്ഥലങ്ങൾ ഇവിടെ OpenStreetMap-ൽ കണ്ടെത്തിയില്ല. മുഴുവൻ നഗരമോ മുകളിലെ മാപ്പോ നോക്കുക.",
        failed: "പട്ടിക ലോഡ് ചെയ്യാനായില്ല. വീണ്ടും ശ്രമിക്കുക.",
        chooseCity: "സ്ഥലങ്ങളുടെ പട്ടിക കാണാൻ മുകളിൽ നിങ്ങളുടെ നഗരം (പ്രദേശവും) തിരഞ്ഞെടുക്കുക.",
        call: "വിളിക്കുക", map: "മാപ്പ്", website: "വെബ്സൈറ്റ്",
        source: "സ്ഥലങ്ങൾ: © OpenStreetMap സംഭാവകർ",
        kinds: { hospital: "ആശുപത്രി", clinic: "ക്ലിനിക്", doctors: "ഡോക്ടർ", taxi: "ടാക്സി", atm: "എടിഎം", bank: "ബാങ്ക്", church: "പള്ളി", mosque: "മസ്ജിദ്", hindu: "ഹിന്ദു ക്ഷേത്രം", buddhist: "ബുദ്ധ ക്ഷേത്രം", sikh: "സിഖ് ഗുരുദ്വാര", worship: "ആരാധനാലയം", other: "സ്ഥലം" },
    },
    ru: {
        listTitle: "{what}: {area}",
        religiousTitle: "Церкви, храмы и мечети: {area}",
        loading: "Ищем места…",
        firstTime: "Первый поиск в районе может занять до полминуты – потом всё появляется сразу.",
        stillSearching: "Всё ещё ищем – бесплатные картографические серверы сейчас заняты. Спасибо за ожидание…",
        none: "В OpenStreetMap здесь не нашлось мест такого типа. Попробуйте весь город или карту выше.",
        failed: "Не удалось загрузить список. Попробуйте ещё раз.",
        chooseCity: "Выберите город (и район) выше, чтобы увидеть список мест.",
        call: "Позвонить", map: "Карта", website: "Сайт",
        source: "Места: © участники OpenStreetMap",
        kinds: { hospital: "Больница", clinic: "Клиника", doctors: "Врач", taxi: "Такси", atm: "Банкомат", bank: "Банк", church: "Церковь", mosque: "Мечеть", hindu: "Индуистский храм", buddhist: "Буддийский храм", sikh: "Сикхский храм (гурдвара)", worship: "Место поклонения", other: "Место" },
    },
    hi: {
        listTitle: "{area} में {what}",
        religiousTitle: "{area} में चर्च, मंदिर और मस्जिद",
        loading: "जगहें खोज रहे हैं…",
        firstTime: "किसी इलाके की पहली खोज में आधा मिनट तक लग सकता है – उसके बाद तुरंत मिलेगा।",
        stillSearching: "अभी भी खोज रहे हैं – मुफ़्त नक्शा सर्वर अभी व्यस्त हैं। इंतज़ार के लिए धन्यवाद…",
        none: "OpenStreetMap पर यहाँ इस तरह की कोई जगह नहीं मिली। पूरा शहर या ऊपर का नक्शा देखें।",
        failed: "सूची लोड नहीं हो सकी। कृपया फिर से कोशिश करें।",
        chooseCity: "जगहों की सूची देखने के लिए ऊपर अपना शहर (और इलाका) चुनें।",
        call: "कॉल करें", map: "नक्शा", website: "वेबसाइट",
        source: "जगहें: © OpenStreetMap योगदानकर्ता",
        kinds: { hospital: "अस्पताल", clinic: "क्लिनिक", doctors: "डॉक्टर", taxi: "टैक्सी", atm: "एटीएम", bank: "बैंक", church: "चर्च", mosque: "मस्जिद", hindu: "हिंदू मंदिर", buddhist: "बौद्ध मंदिर", sikh: "गुरुद्वारा", worship: "पूजा स्थल", other: "जगह" },
    },
    ta: {
        listTitle: "{area} இல் {what}",
        religiousTitle: "{area} இல் தேவாலயங்கள், கோயில்கள், மசூதிகள்",
        loading: "இடங்களைத் தேடுகிறோம்…",
        firstTime: "ஒரு பகுதியில் முதல் தேடலுக்கு அரை நிமிடம் வரை ஆகலாம் – அதன் பிறகு உடனே கிடைக்கும்.",
        stillSearching: "இன்னும் தேடுகிறோம் – இலவச வரைபட சர்வர்கள் இப்போது பிஸியாக உள்ளன. காத்திருந்ததற்கு நன்றி…",
        none: "OpenStreetMap இல் இங்கு இந்த வகை இடங்கள் கிடைக்கவில்லை. முழு நகரத்தையோ மேலே உள்ள வரைபடத்தையோ பாருங்கள்.",
        failed: "பட்டியலை ஏற்ற முடியவில்லை. மீண்டும் முயலுங்கள்.",
        chooseCity: "இடங்களின் பட்டியலைப் பார்க்க மேலே உங்கள் நகரத்தை (பகுதியையும்) தேர்வு செய்யுங்கள்.",
        call: "அழை", map: "வரைபடம்", website: "இணையதளம்",
        source: "இடங்கள்: © OpenStreetMap பங்களிப்பாளர்கள்",
        kinds: { hospital: "மருத்துவமனை", clinic: "கிளினிக்", doctors: "மருத்துவர்", taxi: "டாக்ஸி", atm: "ஏடிஎம்", bank: "வங்கி", church: "தேவாலயம்", mosque: "மசூதி", hindu: "இந்துக் கோயில்", buddhist: "பௌத்த கோயில்", sikh: "சீக்கிய குருத்வாரா", worship: "வழிபாட்டுத் தலம்", other: "இடம்" },
    },
};
