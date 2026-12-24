// ── infoPages.ts ─────────────────────────────────────────────────────
// Content of the information pages opened from the home screen, in every app
// language. Each page is a list of sections; a section can have text, bullet
// points, phone numbers (tap to call) and links. Edit freely: the screens
// render whatever is here. Tagalog, Malayalam, Russian and Spanish should be
// checked by native speakers. Phone numbers and links were checked in October 2026.
import { LangCode } from "./translations";
import { more, moreList } from "./i18n/moreLanguages";
import { MENU_T } from "./menuStrings";
import { BOT_T } from "./botStrings";

export type Txt = Record<LangCode, string>;
export type InfoLink = { label: Txt; url: string };
export type InfoPhone = { label: Txt; number: string };
export type InfoSection = {
    title: Txt;
    body?: Txt;
    bullets?: Record<LangCode, string[]>;
    phones?: InfoPhone[];
    links?: InfoLink[];
    quote?: { text: Txt; by: Txt };
};
export type InfoPage = { title: Txt; icon: string; intro?: Txt; sections: InfoSection[] };

// Hindi, Tamil and Spanish come from the dictionaries in src/i18n (looked up by the English text).
const t = (en: string, tl: string, ml: string, ru: string): Txt => ({ en, tl, ml, ru, ...more(en) });
const list = (en: string[], tl: string[], ml: string[], ru: string[]) => ({ en, tl, ml, ru, ...moreList(en) });
// Texts that already exist in every language elsewhere (page titles, the legal disclaimer).
const LANGS: LangCode[] = ["en", "tl", "ml", "ru", "hi", "ta", "es"];
const fromMenu = (key: "privacy" | "terms" | "disclaimer"): Txt => Object.fromEntries(LANGS.map((l) => [l, MENU_T[l][key]])) as Txt;
const fromBot = (key: "disclaimerTitle" | "disclaimerBody"): Txt => Object.fromEntries(LANGS.map((l) => [l, BOT_T[l][key]])) as Txt;

/** App-store search, so the link always finds the current app. */
const playSearch = (q: string) => `https://play.google.com/store/search?q=${encodeURIComponent(q)}&c=apps`;
const youtube = (q: string) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;

// ── Shared pieces ───────────────────────────────────────────────────

export const EMERGENCY_SECTION: InfoSection = {
    title: t("Emergency numbers in Israel", "Mga emergency number sa Israel", "ഇസ്രായേലിലെ അടിയന്തര നമ്പറുകൾ", "Экстренные номера в Израиле"),
    body: t(
        "Calls are free, from any phone. Israel has no single number like 911: call the service you need.",
        "Libre ang tawag, kahit anong phone. Walang iisang number gaya ng 911: tawagan ang serbisyong kailangan mo.",
        "ഏത് ഫോണിൽ നിന്നും വിളി സൗജന്യമാണ്. 911 പോലെ ഒരൊറ്റ നമ്പർ ഇല്ല: ആവശ്യമുള്ള സേവനത്തെ വിളിക്കുക.",
        "Звонки бесплатные, с любого телефона. Единого номера, как 911, нет: звоните в нужную службу."
    ),
    phones: [
        { number: "100", label: t("Police", "Pulis", "പോലീസ്", "Полиция") },
        { number: "101", label: t("Ambulance – Magen David Adom", "Ambulansya – Magen David Adom", "ആംബുലൻസ് – മാഗൻ ഡേവിഡ് അഡോം", "Скорая помощь – Маген Давид Адом") },
        { number: "102", label: t("Fire and rescue", "Bumbero at rescue", "അഗ്നിശമന സേന", "Пожарная служба") },
        { number: "103", label: t("Electricity company (power cut)", "Kuryente (brownout)", "വൈദ്യുതി കമ്പനി (വൈദ്യുതി മുടക്കം)", "Электрокомпания (нет света)") },
        { number: "104", label: t("Home Front Command (rockets, war)", "Home Front Command (rocket, giyera)", "ഹോം ഫ്രണ്ട് കമാൻഡ് (റോക്കറ്റ്, യുദ്ധം)", "Служба тыла (ракеты, война)") },
        { number: "106", label: t("Municipality hotline", "Hotline ng munisipyo", "നഗരസഭ ഹോട്ട്‌ലൈൻ", "Горячая линия муниципалитета") },
        { number: "119", label: t("National Cyber Directorate – suspicious messages and hacking, 24 hours", "National Cyber Directorate – kahina-hinalang message at hacking, 24 oras", "നാഷണൽ സൈബർ ഡയറക്ടറേറ്റ് – സംശയകരമായ മെസ്സേജുകൾ, ഹാക്കിംഗ്, 24 മണിക്കൂറും", "Национальное киберуправление – подозрительные сообщения и взломы, круглосуточно") },
        { number: "1202", label: t("Rape crisis center – a woman answers, 24 hours", "Rape crisis center – babae ang sasagot, 24 oras", "റേപ്പ് ക്രൈസിസ് സെന്റർ – ഒരു സ്ത്രീ മറുപടി നൽകും, 24 മണിക്കൂർ", "Центр помощи – отвечает женщина, круглосуточно") },
        { number: "1203", label: t("Rape crisis center – a man answers, 24 hours", "Rape crisis center – lalaki ang sasagot, 24 oras", "റേപ്പ് ക്രൈസിസ് സെന്റർ – ഒരു പുരുഷൻ മറുപടി നൽകും, 24 മണിക്കൂർ", "Центр помощи – отвечает мужчина, круглосуточно") },
        { number: "1201", label: t("ERAN – emotional support, 24 hours", "ERAN – emotional support, 24 oras", "ERAN – മാനസിക പിന്തുണ, 24 മണിക്കൂർ", "ЭРАН – психологическая помощь, круглосуточно") },
        { number: "03-6883766", label: t("Kav LaOved – workers' rights (Tel Aviv)", "Kav LaOved – karapatan ng manggagawa (Tel Aviv)", "കാവ് ലഓവേദ് – തൊഴിലാളി അവകാശങ്ങൾ (ടെൽ അവീവ്)", "Кав ЛаОвед – права работников (Тель-Авив)") },
    ],
};

const COMING_SOON: InfoSection = {
    title: t("More coming soon", "Marami pang darating", "കൂടുതൽ ഉടൻ വരുന്നു", "Скоро будет больше"),
    body: t(
        "We are preparing more information for this page. Have a question now? Ask the Legal assistant.",
        "Naghahanda pa kami ng mas maraming impormasyon. May tanong ka na ngayon? Magtanong sa Legal assistant.",
        "ഈ പേജിനായി കൂടുതൽ വിവരങ്ങൾ തയ്യാറാക്കുന്നു. ഇപ്പോൾ ചോദ്യമുണ്ടോ? ലീഗൽ അസിസ്റ്റന്റിനോട് ചോദിക്കൂ.",
        "Мы готовим больше информации для этой страницы. Есть вопрос сейчас? Спросите юридического помощника."
    ),
};

// ── Pages ───────────────────────────────────────────────────────────

export const INFO_PAGES = {
    agency: {
        icon: "📞",
        title: t("My agency & emergency numbers", "Aking ahensya at emergency numbers", "എന്റെ ഏജൻസിയും അടിയന്തര നമ്പറുകളും", "Моё агентство и экстренные номера"),
        sections: [
            EMERGENCY_SECTION,
            {
                title: t("Before you call", "Bago tumawag", "വിളിക്കുന്നതിന് മുമ്പ്", "Перед звонком"),
                bullets: list(
                    ["Say the full address: city, street, house number, floor and apartment.", "Say the person's age and what happened.", "If you don't speak Hebrew, say \"English please\" – most services have English speakers.", "Then call the family and your agency."],
                    ["Sabihin ang buong address: city, street, house number, floor at apartment.", "Sabihin ang edad ng pasyente at kung ano ang nangyari.", "Kung hindi ka marunong mag-Hebrew, sabihin \"English please\" – karamihan ay may nagsasalita ng English.", "Pagkatapos, tawagan ang pamilya at ang iyong ahensya."],
                    ["പൂർണ്ണ വിലാസം പറയുക: നഗരം, തെരുവ്, വീട്ടുനമ്പർ, നില, അപ്പാർട്ട്മെന്റ്.", "വ്യക്തിയുടെ പ്രായവും എന്ത് സംഭവിച്ചു എന്നും പറയുക.", "ഹീബ്രു അറിയില്ലെങ്കിൽ \"English please\" എന്ന് പറയുക – മിക്ക സേവനങ്ങളിലും ഇംഗ്ലീഷ് സംസാരിക്കുന്നവരുണ്ട്.", "പിന്നെ കുടുംബത്തെയും ഏജൻസിയെയും വിളിക്കുക."],
                    ["Назовите полный адрес: город, улица, номер дома, этаж и квартира.", "Скажите возраст человека и что случилось.", "Если вы не говорите на иврите, скажите «English please» или «по-русски» – часто есть операторы.", "Потом позвоните семье и в агентство."]
                ),
            },
        ],
    },

    arrival: {
        icon: "✈️",
        title: t("Arrival guides", "Gabay sa pagdating", "വരവ് ഗൈഡുകൾ", "Гиды по прибытию"),
        intro: t("Your first weeks in Israel.", "Ang mga unang linggo mo sa Israel.", "ഇസ്രായേലിലെ നിങ്ങളുടെ ആദ്യ ആഴ്ചകൾ.", "Ваши первые недели в Израиле."),
        sections: [
            {
                title: t("First steps", "Mga unang hakbang", "ആദ്യ ചുവടുകൾ", "Первые шаги"),
                bullets: list(
                    ["Keep your passport and visa with you – nobody may take them from you.", "Get a copy of your work contract in a language you understand.", "Save the emergency numbers and your agency's number in your phone.", "Download the Home Front Command app (see Safety & shelters)."],
                    ["Hawakan mo ang passport at visa mo – walang may karapatang kunin ito.", "Humingi ng kopya ng work contract sa wikang naiintindihan mo.", "I-save sa phone ang emergency numbers at number ng ahensya mo.", "I-download ang Home Front Command app (tingnan ang Kaligtasan at Tirahan)."],
                    ["പാസ്‌പോർട്ടും വിസയും നിങ്ങളുടെ കൈയിൽ സൂക്ഷിക്കുക – ആർക്കും അത് എടുക്കാൻ അവകാശമില്ല.", "നിങ്ങൾക്ക് മനസ്സിലാകുന്ന ഭാഷയിൽ തൊഴിൽ കരാറിന്റെ പകർപ്പ് വാങ്ങുക.", "അടിയന്തര നമ്പറുകളും ഏജൻസിയുടെ നമ്പറും ഫോണിൽ സേവ് ചെയ്യുക.", "ഹോം ഫ്രണ്ട് കമാൻഡ് ആപ്പ് ഡൗൺലോഡ് ചെയ്യുക (സുരക്ഷയും അഭയവും കാണുക)."],
                    ["Держите паспорт и визу при себе – никто не имеет права их забирать.", "Получите копию трудового договора на понятном вам языке.", "Сохраните в телефоне экстренные номера и номер агентства.", "Скачайте приложение Службы тыла (см. «Безопасность и убежища»)."]
                ),
            },
            COMING_SOON,
        ],
    },

    safety: {
        icon: "⚠️",
        title: t("Safety & shelters", "Kaligtasan at tirahan", "സുരക്ഷയും അഭയവും", "Безопасность и убежища"),
        intro: t(
            "What to do when there is a rocket alert, and which apps warn you.",
            "Ano ang gagawin kapag may rocket alert, at aling apps ang nagbababala sa iyo.",
            "റോക്കറ്റ് മുന്നറിയിപ്പ് വരുമ്പോൾ എന്ത് ചെയ്യണം, ഏത് ആപ്പുകൾ മുന്നറിയിപ്പ് നൽകുന്നു.",
            "Что делать при ракетной тревоге и какие приложения предупреждают."
        ),
        sections: [
            {
                title: t("When you hear an alert", "Kapag may narinig kang alert", "മുന്നറിയിപ്പ് കേൾക്കുമ്പോൾ", "Когда звучит тревога"),
                bullets: list(
                    ["Go at once to the protected room (mamad), a stairwell or the nearest public shelter.", "Help the person you care for – plan with the family now how to move them quickly.", "Stay inside until the Home Front Command says you can leave.", "If you are outside and there is no shelter: lie on the ground and cover your head."],
                    ["Pumunta agad sa protected room (mamad), sa hagdanan o sa pinakamalapit na public shelter.", "Tulungan ang inaalagaan mo – planuhin na ngayon kasama ang pamilya kung paano siya mabilis na ililipat.", "Manatili sa loob hanggang sabihin ng Home Front Command na puwede nang lumabas.", "Kung nasa labas ka at walang shelter: dumapa sa lupa at takpan ang ulo."],
                    ["ഉടൻ സുരക്ഷാ മുറിയിലേക്ക് (മമാദ്), കോണിപ്പടിയിലേക്ക് അല്ലെങ്കിൽ അടുത്തുള്ള പൊതു ഷെൽട്ടറിലേക്ക് പോകുക.", "നിങ്ങൾ പരിചരിക്കുന്ന വ്യക്തിയെ സഹായിക്കുക – അവരെ വേഗം എങ്ങനെ മാറ്റാമെന്ന് കുടുംബവുമായി ഇപ്പോൾ തന്നെ ആസൂത്രണം ചെയ്യുക.", "ഹോം ഫ്രണ്ട് കമാൻഡ് പറയുന്നതുവരെ അകത്ത് തുടരുക.", "പുറത്താണെങ്കിൽ ഷെൽട്ടർ ഇല്ലെങ്കിൽ: നിലത്ത് കിടന്ന് തല മൂടുക."],
                    ["Сразу идите в защищённую комнату (мамад), на лестничную клетку или в ближайшее общественное убежище.", "Помогите подопечному – заранее договоритесь с семьёй, как быстро его перевести.", "Оставайтесь внутри, пока Служба тыла не разрешит выйти.", "Если вы на улице и убежища нет: лягте на землю и закройте голову руками."]
                ),
            },
            {
                title: t("Keep in the protected room", "Itago sa protected room", "സുരക്ഷാ മുറിയിൽ സൂക്ഷിക്കുക", "Держите в защищённой комнате"),
                bullets: list(
                    ["Water and some food", "The person's medicines for a few days", "A phone charger or power bank, and a flashlight", "Copies of passports and important documents"],
                    ["Tubig at kaunting pagkain", "Mga gamot ng pasyente para sa ilang araw", "Phone charger o power bank, at flashlight", "Kopya ng passport at mahahalagang dokumento"],
                    ["വെള്ളവും കുറച്ച് ഭക്ഷണവും", "കുറച്ച് ദിവസത്തേക്കുള്ള വ്യക്തിയുടെ മരുന്നുകൾ", "ഫോൺ ചാർജർ അല്ലെങ്കിൽ പവർ ബാങ്ക്, ടോർച്ച്", "പാസ്‌പോർട്ടുകളുടെയും പ്രധാന രേഖകളുടെയും പകർപ്പുകൾ"],
                    ["Вода и немного еды", "Лекарства подопечного на несколько дней", "Зарядка или пауэрбанк, фонарик", "Копии паспортов и важных документов"]
                ),
            },
            {
                title: t("Apps to download", "Mga app na dapat i-download", "ഡൗൺലോഡ് ചെയ്യേണ്ട ആപ്പുകൾ", "Какие приложения скачать"),
                bullets: list(
                    [
                        "Home Front Command (Pikud HaOref) – the official app. Alerts for where you are, and what to do. In English, Russian, Arabic and Hebrew. Download this one first.",
                        "Red Alert – free app made by volunteers. Fast alerts from the Home Front Command. Use it as an extra, not instead of the official app.",
                        "Sheltr – shows the nearest public shelter to you (over 20,000 places) and an alert map, in English. Not an official app.",
                    ],
                    [
                        "Home Front Command (Pikud HaOref) – ang opisyal na app. Alert para sa lugar mo at kung ano ang gagawin. May English, Russian, Arabic at Hebrew. Ito ang unang i-download.",
                        "Red Alert – libreng app na gawa ng mga volunteer. Mabilis na alert mula sa Home Front Command. Gamitin bilang dagdag, hindi kapalit ng opisyal na app.",
                        "Sheltr – ipinapakita ang pinakamalapit na public shelter sa iyo (mahigit 20,000 lugar) at alert map, sa English. Hindi opisyal na app.",
                    ],
                    [
                        "ഹോം ഫ്രണ്ട് കമാൻഡ് (പിക്കൂദ് ഹഓറെഫ്) – ഔദ്യോഗിക ആപ്പ്. നിങ്ങൾ ഉള്ള സ്ഥലത്തിനുള്ള മുന്നറിയിപ്പും എന്ത് ചെയ്യണമെന്നും. ഇംഗ്ലീഷ്, റഷ്യൻ, അറബിക്, ഹീബ്രു. ഇത് ആദ്യം ഡൗൺലോഡ് ചെയ്യുക.",
                        "റെഡ് അലേർട്ട് – സന്നദ്ധപ്രവർത്തകർ ഉണ്ടാക്കിയ സൗജന്യ ആപ്പ്. ഹോം ഫ്രണ്ട് കമാൻഡിൽ നിന്നുള്ള വേഗത്തിലുള്ള മുന്നറിയിപ്പുകൾ. ഔദ്യോഗിക ആപ്പിന് പകരമല്ല, അധികമായി ഉപയോഗിക്കുക.",
                        "ഷെൽട്ടർ (Sheltr) – നിങ്ങൾക്ക് ഏറ്റവും അടുത്തുള്ള പൊതു ഷെൽട്ടർ (20,000-ലധികം സ്ഥലങ്ങൾ) മുന്നറിയിപ്പ് മാപ്പും ഇംഗ്ലീഷിൽ കാണിക്കുന്നു. ഔദ്യോഗിക ആപ്പല്ല.",
                    ],
                    [
                        "Служба тыла (Пикуд ха-Ореф) – официальное приложение. Тревоги для вашего места и что делать. На русском, английском, арабском и иврите. Скачайте его первым.",
                        "Red Alert – бесплатное приложение от волонтёров. Быстрые тревоги Службы тыла. Используйте как дополнение, а не вместо официального.",
                        "Sheltr – показывает ближайшее общественное убежище (более 20 000 мест) и карту тревог, на английском. Неофициальное приложение.",
                    ]
                ),
                links: [
                    { label: t("Home Front Command app", "Home Front Command app", "ഹോം ഫ്രണ്ട് കമാൻഡ് ആപ്പ്", "Приложение Службы тыла"), url: playSearch("Home Front Command Pikud HaOref") },
                    { label: t("Red Alert app", "Red Alert app", "റെഡ് അലേർട്ട് ആപ്പ്", "Приложение Red Alert"), url: playSearch("Red Alert Israel") },
                    { label: t("Sheltr app", "Sheltr app", "ഷെൽട്ടർ ആപ്പ്", "Приложение Sheltr"), url: playSearch("Sheltr rocket alerts") },
                    { label: t("Home Front Command website", "Website ng Home Front Command", "ഹോം ഫ്രണ്ട് കമാൻഡ് വെബ്സൈറ്റ്", "Сайт Службы тыла"), url: "https://www.oref.org.il/eng" },
                ],
            },
            {
                title: t("Important numbers", "Mahahalagang number", "പ്രധാന നമ്പറുകൾ", "Важные номера"),
                phones: [
                    { number: "101", label: t("Ambulance – Magen David Adom", "Ambulansya – Magen David Adom", "ആംബുലൻസ് – മാഗൻ ഡേവിഡ് അഡോം", "Скорая помощь") },
                    { number: "104", label: t("Home Front Command", "Home Front Command", "ഹോം ഫ്രണ്ട് കമാൻഡ്", "Служба тыла") },
                    { number: "1201", label: t("ERAN – emotional support", "ERAN – emotional support", "ERAN – മാനസിക പിന്തുണ", "ЭРАН – психологическая помощь") },
                ],
            },
        ],
    },

    // Sexual harassment: who to call (on Home under the emergency numbers), what it is, your rights.
    // Numbers checked on 1202.org.il in December 2026.
    harassment: {
        icon: "🛡️",
        title: t("Sexual harassment", "Sexual harassment", "ലൈംഗിക അതിക്രമം", "Сексуальные домогательства"),
        intro: t(
            "Nobody may touch you or treat you in a sexual way you don't want – not the person you care for, not the family, not anyone at the agency. It is never your fault, and help is free.",
            "Walang may karapatang humawak sa iyo o tratuhin ka sa sekswal na paraang ayaw mo – hindi ang inaalagaan mo, hindi ang pamilya, hindi ang kahit sino sa ahensya. Hindi mo ito kasalanan, at libre ang tulong.",
            "നിങ്ങൾക്ക് ഇഷ്ടമില്ലാത്ത ലൈംഗിക രീതിയിൽ ആരും നിങ്ങളെ തൊടാനോ പെരുമാറാനോ പാടില്ല – നിങ്ങൾ പരിചരിക്കുന്ന ആളോ കുടുംബമോ ഏജൻസിയിലെ ആരുമോ അല്ല. ഇത് ഒരിക്കലും നിങ്ങളുടെ തെറ്റല്ല, സഹായം സൗജന്യമാണ്.",
            "Никто не имеет права прикасаться к вам или обращаться с вами в сексуальном смысле против вашего желания – ни подопечный, ни его семья, ни кто-либо из агентства. Это никогда не ваша вина, и помощь бесплатна."
        ),
        sections: [
            {
                title: t("Help now – free, 24 hours", "Tulong ngayon – libre, 24 oras", "ഇപ്പോൾ സഹായം – സൗജന്യം, 24 മണിക്കൂറും", "Помощь сейчас – бесплатно, круглосуточно"),
                body: t(
                    "In danger now? Go to a safe place and call the police: 100. To talk to someone, call a rape crisis center – free and anonymous, also on Shabbat and holidays. Anyone can call either line. The volunteers speak Hebrew; on their website you can also write on WhatsApp or in an anonymous chat.",
                    "Nasa panganib ka ngayon? Pumunta sa ligtas na lugar at tumawag sa pulis: 100. Para may makausap, tumawag sa rape crisis center – libre at hindi kailangang magpakilala, kahit Shabbat at holiday. Kahit sino ay puwedeng tumawag sa alinmang linya. Hebrew ang salita ng mga volunteer; sa website nila, puwede ka ring mag-message sa WhatsApp o sa anonymous chat.",
                    "ഇപ്പോൾ അപകടത്തിലാണോ? സുരക്ഷിതമായ സ്ഥലത്തേക്ക് പോയി പോലീസിനെ വിളിക്കുക: 100. ആരോടെങ്കിലും സംസാരിക്കാൻ, റേപ്പ് ക്രൈസിസ് സെന്ററിനെ വിളിക്കുക – സൗജന്യം, പേര് പറയേണ്ടതില്ല, ശബ്ബത്തിലും അവധി ദിവസങ്ങളിലും. ആർക്കും ഏത് ലൈനിലും വിളിക്കാം. വോളണ്ടിയർമാർ ഹീബ്രു സംസാരിക്കുന്നു; അവരുടെ വെബ്സൈറ്റിൽ WhatsApp-ലോ അജ്ഞാത ചാറ്റിലോ എഴുതാം.",
                    "Вам грозит опасность? Уйдите в безопасное место и позвоните в полицию: 100. Чтобы поговорить с кем-то, позвоните в центр помощи жертвам сексуального насилия – бесплатно и анонимно, также в шабат и праздники. Любой может звонить на любую из линий. Волонтёры говорят на иврите; на их сайте можно также написать в WhatsApp или в анонимный чат."
                ),
                phones: [
                    { number: "100", label: t("Police – danger now", "Pulis – may panganib ngayon", "പോലീസ് – ഇപ്പോൾ അപകടം", "Полиция – опасность сейчас") },
                    { number: "1202", label: t("Rape crisis center – a woman answers, 24 hours", "Rape crisis center – babae ang sasagot, 24 oras", "റേപ്പ് ക്രൈസിസ് സെന്റർ – ഒരു സ്ത്രീ മറുപടി നൽകും, 24 മണിക്കൂർ", "Центр помощи – отвечает женщина, круглосуточно") },
                    { number: "1203", label: t("Rape crisis center – a man answers, 24 hours", "Rape crisis center – lalaki ang sasagot, 24 oras", "റേപ്പ് ക്രൈസിസ് സെന്റർ – ഒരു പുരുഷൻ മറുപടി നൽകും, 24 മണിക്കൂർ", "Центр помощи – отвечает мужчина, круглосуточно") },
                ],
                links: [{ label: t("1202 website – WhatsApp and anonymous chat", "Website ng 1202 – WhatsApp at anonymous chat", "1202 വെബ്സൈറ്റ് – WhatsApp, അജ്ഞാത ചാറ്റ്", "Сайт 1202 – WhatsApp и анонимный чат"), url: "https://1202.org.il/en" }],
            },
            {
                title: t("What is sexual harassment", "Ano ang sexual harassment", "എന്താണ് ലൈംഗിക അതിക്രമം", "Что такое сексуальные домогательства"),
                bullets: list(
                    ["Touching you in a sexual way you don't want.", "Sexual remarks, jokes or offers again and again, after you showed you don't want them.", "From someone with power over you – the employer, the family, the agency – even one such offer is harassment.", "Asking for sex in return for work, pay, a day off or your visa – or threats if you say no.", "Showing you sexual pictures, or filming or photographing you without your agreement.", "Humiliating remarks about your body or your sex."],
                    ["Paghawak sa iyo sa sekswal na paraang ayaw mo.", "Paulit-ulit na sekswal na komento, biro o alok, kahit ipinakita mong ayaw mo.", "Mula sa taong may kapangyarihan sa iyo – ang employer, ang pamilya, ang ahensya – kahit isang beses lang na alok ay harassment na.", "Paghingi ng sex kapalit ng trabaho, sahod, day off o visa mo – o pananakot kapag tumanggi ka.", "Pagpapakita sa iyo ng sekswal na litrato, o pagkuha ng video o litrato mo nang walang pahintulot mo.", "Nakakahiyang komento tungkol sa katawan mo o sa kasarian mo."],
                    ["നിങ്ങൾക്ക് ഇഷ്ടമില്ലാത്ത ലൈംഗിക രീതിയിൽ നിങ്ങളെ തൊടുന്നത്.", "നിങ്ങൾക്ക് ഇഷ്ടമല്ലെന്ന് കാണിച്ചിട്ടും വീണ്ടും വീണ്ടും ലൈംഗിക പരാമർശങ്ങളോ തമാശകളോ ക്ഷണങ്ങളോ.", "നിങ്ങളുടെ മേൽ അധികാരമുള്ള ഒരാളിൽ നിന്ന് – തൊഴിലുടമ, കുടുംബം, ഏജൻസി – ഒരിക്കൽ മാത്രമുള്ള അത്തരം ക്ഷണം പോലും അതിക്രമമാണ്.", "ജോലി, ശമ്പളം, അവധി ദിവസം അല്ലെങ്കിൽ വിസയ്ക്ക് പകരമായി ലൈംഗികബന്ധം ആവശ്യപ്പെടുന്നത് – അല്ലെങ്കിൽ വേണ്ടെന്ന് പറഞ്ഞാൽ ഭീഷണിപ്പെടുത്തുന്നത്.", "ലൈംഗിക ചിത്രങ്ങൾ കാണിക്കുന്നത്, അല്ലെങ്കിൽ നിങ്ങളുടെ സമ്മതമില്ലാതെ നിങ്ങളെ വീഡിയോ എടുക്കുന്നതോ ഫോട്ടോ എടുക്കുന്നതോ.", "നിങ്ങളുടെ ശരീരത്തെക്കുറിച്ചോ ലിംഗത്തെക്കുറിച്ചോ അപമാനിക്കുന്ന പരാമർശങ്ങൾ."],
                    ["Прикосновения сексуального характера против вашего желания.", "Сексуальные замечания, шутки или предложения снова и снова, после того как вы показали, что не хотите этого.", "От человека, у которого есть власть над вами, – работодателя, семьи, агентства – даже одно такое предложение уже домогательство.", "Требование секса в обмен на работу, зарплату, выходной или визу – или угрозы, если вы отказываетесь.", "Показ вам сексуальных изображений, съёмка видео или фото с вами без вашего согласия.", "Унизительные замечания о вашем теле или поле."]
                ),
            },
            {
                title: t("Your rights", "Ang mga karapatan mo", "നിങ്ങളുടെ അവകാശങ്ങൾ", "Ваши права"),
                bullets: list(
                    ["Israeli law protects every worker – foreign caregivers too.", "Sexual harassment is a crime: you can complain to the police.", "Your employer may not fire you or punish you because you complained.", "You can move to another employer – ask your agency or Kav LaOved how."],
                    ["Pinoprotektahan ng batas ng Israel ang bawat manggagawa – pati ang mga foreign caregiver.", "Krimen ang sexual harassment: puwede kang magreklamo sa pulis.", "Hindi ka puwedeng tanggalin o parusahan ng employer mo dahil nagreklamo ka.", "Puwede kang lumipat sa ibang employer – itanong sa ahensya mo o sa Kav LaOved kung paano."],
                    ["ഇസ്രായേൽ നിയമം എല്ലാ തൊഴിലാളികളെയും സംരക്ഷിക്കുന്നു – വിദേശ പരിചാരകരെയും.", "ലൈംഗിക അതിക്രമം ഒരു കുറ്റകൃത്യമാണ്: നിങ്ങൾക്ക് പോലീസിൽ പരാതി നൽകാം.", "പരാതി നൽകിയതിന്റെ പേരിൽ നിങ്ങളുടെ തൊഴിലുടമയ്ക്ക് നിങ്ങളെ പിരിച്ചുവിടാനോ ശിക്ഷിക്കാനോ പാടില്ല.", "നിങ്ങൾക്ക് മറ്റൊരു തൊഴിലുടമയുടെ അടുത്തേക്ക് മാറാം – എങ്ങനെയെന്ന് നിങ്ങളുടെ ഏജൻസിയോടോ Kav LaOved-നോടോ ചോദിക്കുക."],
                    ["Закон Израиля защищает каждого работника – иностранных сиделок тоже.", "Сексуальные домогательства – преступление: можно подать жалобу в полицию.", "Работодатель не имеет права уволить или наказать вас за то, что вы пожаловались.", "Вы можете перейти к другому работодателю – спросите, как, в агентстве или в Кав ЛаОвед."]
                ),
            },
            {
                title: t("What you can do", "Ano ang puwede mong gawin", "നിങ്ങൾക്ക് ചെയ്യാവുന്നത്", "Что можно сделать"),
                bullets: list(
                    ["Tell someone you trust – a friend, your agency or a hotline.", "Write down what happened: the date, the time, the words. Keep messages and photos.", "If you were attacked, go to a hospital emergency room: they treat you and can keep evidence, even if you haven't decided to complain.", "For a complaint about your work, Kav LaOved and the Commissioner for Foreign Workers' Rights can help, for free."],
                    ["Sabihin sa taong pinagkakatiwalaan mo – kaibigan, ahensya mo o hotline.", "Isulat kung ano ang nangyari: petsa, oras, mga salitang sinabi. Itago ang mga message at litrato.", "Kung inatake ka, pumunta sa emergency room ng ospital: gagamutin ka nila at puwede nilang itago ang ebidensya, kahit hindi ka pa nakakapagpasyang magreklamo.", "Para sa reklamo tungkol sa trabaho mo, puwedeng tumulong nang libre ang Kav LaOved at ang Commissioner for Foreign Workers' Rights."],
                    ["നിങ്ങൾ വിശ്വസിക്കുന്ന ഒരാളോട് പറയുക – ഒരു സുഹൃത്ത്, നിങ്ങളുടെ ഏജൻസി അല്ലെങ്കിൽ ഒരു ഹോട്ട്‌ലൈൻ.", "സംഭവിച്ചത് എഴുതിവെക്കുക: തീയതി, സമയം, പറഞ്ഞ വാക്കുകൾ. മെസ്സേജുകളും ഫോട്ടോകളും സൂക്ഷിക്കുക.", "നിങ്ങൾ ആക്രമിക്കപ്പെട്ടെങ്കിൽ, ആശുപത്രി എമർജൻസി വിഭാഗത്തിലേക്ക് പോകുക: അവർ ചികിത്സിക്കും, പരാതി നൽകാൻ തീരുമാനിച്ചിട്ടില്ലെങ്കിലും തെളിവുകൾ സൂക്ഷിക്കാൻ കഴിയും.", "ജോലിയെക്കുറിച്ചുള്ള പരാതിക്ക്, Kav LaOved-ഉം വിദേശ തൊഴിലാളികളുടെ അവകാശങ്ങൾക്കായുള്ള കമ്മീഷണറും സൗജന്യമായി സഹായിക്കും."],
                    ["Расскажите тому, кому доверяете, – подруге, агентству или на горячей линии.", "Запишите, что произошло: дату, время, слова. Сохраните сообщения и фото.", "Если на вас напали, обратитесь в приёмный покой больницы: вам окажут помощь и могут сохранить доказательства, даже если вы ещё не решили подавать жалобу.", "С жалобой, связанной с работой, бесплатно помогут Кав ЛаОвед и Уполномоченный по правам иностранных работников."]
                ),
                links: [
                    { label: t("Kav LaOved – free help for workers", "Kav LaOved – libreng tulong sa manggagawa", "കാവ് ലഓവേദ് – തൊഴിലാളികൾക്ക് സൗജന്യ സഹായം", "Кав ЛаОвед – бесплатная помощь работникам"), url: "https://www.kavlaoved.org.il/en/" },
                    { label: t("Complain to the Commissioner for Foreign Workers' Rights (online)", "Magreklamo sa Commissioner for Foreign Workers' Rights (online)", "വിദേശ തൊഴിലാളി അവകാശ കമ്മീഷണർക്ക് പരാതി നൽകുക (ഓൺലൈൻ)", "Жалоба Уполномоченному по правам иностранных работников (онлайн)"), url: "https://www.gov.il/en/service/foreign-workers-complaint-service" },
                ],
            },
        ],
    },

    // Scams and hackers: caregivers told us they fear both. Warning signs, the scams they meet,
    // how to protect the phone, and what to do (119 = National Cyber Directorate, checked December 2026).
    scams: {
        icon: "🔒",
        title: t("Scams & hackers", "Scam at hacker", "തട്ടിപ്പുകളും ഹാക്കർമാരും", "Мошенники и хакеры"),
        intro: t("Scammers often target foreign workers: they pretend to be the bank, the police, the immigration office, a company or a friend. Nobody real will ever ask you for a code, a password or money in a message. Not sure? Stop, don't answer, and check first.", "Madalas targetin ng mga scammer ang mga foreign worker: nagpapanggap silang bangko, pulis, immigration office, kumpanya o kaibigan. Walang totoong tao o opisina ang hihingi sa iyo ng code, password o pera sa isang message. Hindi sigurado? Huminto, huwag sumagot, at alamin muna.", "തട്ടിപ്പുകാർ പലപ്പോഴും വിദേശ തൊഴിലാളികളെ ലക്ഷ്യമിടുന്നു: അവർ ബാങ്ക്, പോലീസ്, ഇമിഗ്രേഷൻ ഓഫീസ്, ഒരു കമ്പനി അല്ലെങ്കിൽ ഒരു സുഹൃത്ത് ആണെന്ന് നടിക്കുന്നു. യഥാർത്ഥത്തിൽ ആരും മെസ്സേജിലൂടെ കോഡോ പാസ്‌വേഡോ പണമോ ചോദിക്കില്ല. ഉറപ്പില്ലേ? നിർത്തുക, മറുപടി നൽകരുത്, ആദ്യം പരിശോധിക്കുക.", "Мошенники часто выбирают иностранных работников: они выдают себя за банк, полицию, иммиграционную службу, компанию или знакомого. Настоящие люди и организации никогда не просят в сообщении код, пароль или деньги. Сомневаетесь? Остановитесь, не отвечайте и сначала проверьте."),
        sections: [
            {
                title: t("It's probably a scam if…", "Malamang scam ito kapag…", "ഇങ്ങനെയാണെങ്കിൽ മിക്കവാറും തട്ടിപ്പാണ്…", "Скорее всего, это мошенничество, если…"),
                bullets: list(
                    ["They ask for a code you got by SMS, or for a password. Nobody real needs it – not the bank, not WhatsApp, not CareConnect.", "They rush or frighten you: \"your visa will be cancelled\", \"your account is blocked\", \"pay the fine today\".", "They want payment by gift cards, crypto or a transfer to a private person.", "A link with a strange address, or a message from an unknown or foreign number.", "An offer that is too good: a job, a visa, a prize, an easy loan or a quick profit.", "Someone you met online asks for money – even after weeks of kind messages.", "\"Hi, it's me, this is my new number – please send money\": call the old number first."],
                    ["Humihingi sila ng code na natanggap mo sa SMS, o ng password. Walang totoong nangangailangan nito – hindi ang bangko, hindi ang WhatsApp, hindi ang CareConnect.", "Minamadali ka nila o tinatakot: \"makakansela ang visa mo\", \"na-block ang account mo\", \"bayaran ang multa ngayon\".", "Gusto nilang magbayad ka gamit ang gift card, crypto o transfer sa isang pribadong tao.", "May link na kakaiba ang address, o message mula sa hindi kilala o foreign na number.", "Alok na sobrang ganda: trabaho, visa, premyo, madaling loan o mabilis na kita.", "Humihingi ng pera ang taong nakilala mo online – kahit ilang linggo na siyang mabait sa mga message.", "\"Hi, ako ito, bago kong number ito – padalhan mo ako ng pera\": tawagan muna ang dati niyang number."],
                    ["SMS-ൽ കിട്ടിയ കോഡോ പാസ്‌വേഡോ ചോദിക്കുന്നു. യഥാർത്ഥത്തിൽ ആർക്കും അത് ആവശ്യമില്ല – ബാങ്കിനോ WhatsApp-നോ CareConnect-നോ പോലും.", "അവർ നിങ്ങളെ തിടുക്കപ്പെടുത്തുകയോ പേടിപ്പിക്കുകയോ ചെയ്യുന്നു: \"നിങ്ങളുടെ വിസ റദ്ദാക്കും\", \"നിങ്ങളുടെ അക്കൗണ്ട് ബ്ലോക്ക് ചെയ്തു\", \"ഇന്നുതന്നെ പിഴ അടയ്ക്കുക\".", "ഗിഫ്റ്റ് കാർഡ്, ക്രിപ്റ്റോ, അല്ലെങ്കിൽ ഒരു വ്യക്തിക്കുള്ള ട്രാൻസ്ഫർ വഴി പണം ആവശ്യപ്പെടുന്നു.", "വിചിത്രമായ വിലാസമുള്ള ഒരു ലിങ്ക്, അല്ലെങ്കിൽ അറിയാത്തതോ വിദേശത്തുനിന്നുള്ളതോ ആയ നമ്പറിൽ നിന്നുള്ള മെസ്സേജ്.", "വിശ്വസിക്കാൻ കഴിയാത്തത്ര നല്ല ഓഫർ: ജോലി, വിസ, സമ്മാനം, എളുപ്പമുള്ള വായ്പ അല്ലെങ്കിൽ പെട്ടെന്നുള്ള ലാഭം.", "ഓൺലൈനിൽ പരിചയപ്പെട്ട ഒരാൾ പണം ചോദിക്കുന്നു – ആഴ്ചകളോളം സ്നേഹത്തോടെ മെസ്സേജ് അയച്ചതിനു ശേഷമായാലും.", "\"ഹായ്, ഇത് ഞാനാണ്, ഇതാണ് എന്റെ പുതിയ നമ്പർ – കുറച്ച് പണം അയക്കൂ\": ആദ്യം പഴയ നമ്പറിൽ വിളിച്ചു നോക്കുക."],
                    ["Просят код из SMS или пароль. Настоящим организациям он не нужен – ни банку, ни WhatsApp, ни CareConnect.", "Торопят или пугают: «вашу визу аннулируют», «ваш счёт заблокирован», «оплатите штраф сегодня».", "Просят оплатить подарочными картами, криптовалютой или переводом частному лицу.", "Ссылка со странным адресом или сообщение с незнакомого или иностранного номера.", "Слишком хорошее предложение: работа, виза, приз, лёгкий кредит или быстрая прибыль.", "Человек, с которым вы познакомились в интернете, просит денег – даже после нескольких недель тёплой переписки.", "«Привет, это я, у меня новый номер – пришли денег»: сначала позвоните на старый номер."]
                ),
            },
            {
                title: t("Scams caregivers meet in Israel", "Mga scam na nararanasan ng mga caregiver sa Israel", "ഇസ്രായേലിൽ പരിചാരകർ നേരിടുന്ന തട്ടിപ്പുകൾ", "Какие уловки встречают сиделки в Израиле"),
                bullets: list(
                    ["Jobs or visas for money: only licensed agencies may place caregivers, and they may charge only what the law allows. Ask Kav LaOved before you pay anyone.", "Fake messages from the police, the immigration authority, National Insurance, the post office or a delivery company, with a link to pay. Open the real website or app yourself instead.", "\"I sent you a code by mistake – please send it back\": it's someone stealing your WhatsApp, to ask your friends for money.", "\"Lend\" your bank account, card or SIM card to receive money: it is used for crime, and you would be responsible.", "Sending money home through a private person or an unknown app with a \"better rate\": use a licensed money transfer company."],
                    ["Trabaho o visa kapalit ng pera: mga lisensyadong ahensya lang ang puwedeng maglagay ng caregiver, at ang singil lang na pinapayagan ng batas ang puwede nilang kunin. Magtanong sa Kav LaOved bago ka magbayad kaninuman.", "Pekeng message mula sa pulis, immigration authority, National Insurance, post office o delivery company, na may link para magbayad. Sa halip, ikaw mismo ang magbukas ng totoong website o app.", "\"Napadala ko sa iyo ang code nang hindi sinasadya – pakibalik\": may nagnanakaw ng WhatsApp mo, para humingi ng pera sa mga kaibigan mo.", "\"Ipahiram\" ang bank account, card o SIM card mo para tumanggap ng pera: ginagamit ito sa krimen, at ikaw ang mananagot.", "Pagpapadala ng pera sa pamilya sa pamamagitan ng pribadong tao o hindi kilalang app na may \"mas magandang rate\": gumamit ng lisensyadong money transfer company."],
                    ["പണത്തിന് ജോലിയോ വിസയോ: ലൈസൻസുള്ള ഏജൻസികൾക്ക് മാത്രമേ പരിചാരകരെ നിയമിക്കാൻ കഴിയൂ, നിയമം അനുവദിക്കുന്ന തുക മാത്രമേ അവർക്ക് വാങ്ങാൻ പാടുള്ളൂ. ആർക്കെങ്കിലും പണം നൽകുന്നതിന് മുമ്പ് Kav LaOved-നോട് ചോദിക്കുക.", "പോലീസ്, ഇമിഗ്രേഷൻ അതോറിറ്റി, നാഷണൽ ഇൻഷുറൻസ്, പോസ്റ്റ് ഓഫീസ് അല്ലെങ്കിൽ ഡെലിവറി കമ്പനി എന്നിവയിൽ നിന്നെന്ന പേരിൽ പണമടയ്ക്കാനുള്ള ലിങ്കുമായി വരുന്ന വ്യാജ മെസ്സേജുകൾ. പകരം യഥാർത്ഥ വെബ്സൈറ്റോ ആപ്പോ നിങ്ങൾ തന്നെ തുറക്കുക.", "\"അബദ്ധത്തിൽ ഒരു കോഡ് നിങ്ങൾക്ക് അയച്ചുപോയി – ദയവായി തിരിച്ചയക്കൂ\": ഇത് നിങ്ങളുടെ WhatsApp മോഷ്ടിച്ച് സുഹൃത്തുക്കളോട് പണം ചോദിക്കാനുള്ള ശ്രമമാണ്.", "പണം സ്വീകരിക്കാൻ നിങ്ങളുടെ ബാങ്ക് അക്കൗണ്ടോ കാർഡോ സിം കാർഡോ \"കടം\" ചോദിക്കുന്നത്: ഇത് കുറ്റകൃത്യങ്ങൾക്ക് ഉപയോഗിക്കുന്നു, ഉത്തരവാദി നിങ്ങളായിരിക്കും.", "\"കൂടുതൽ നല്ല നിരക്ക്\" പറഞ്ഞ് ഒരു വ്യക്തി വഴിയോ അറിയാത്ത ആപ്പ് വഴിയോ നാട്ടിലേക്ക് പണം അയക്കുന്നത്: ലൈസൻസുള്ള മണി ട്രാൻസ്ഫർ കമ്പനി ഉപയോഗിക്കുക."],
                    ["Работа или виза за деньги: устраивать сиделок могут только лицензированные агентства, и брать они могут только то, что разрешает закон. Прежде чем кому-то платить, спросите в Кав ЛаОвед.", "Поддельные сообщения якобы от полиции, иммиграционной службы, Битуах Леуми, почты или службы доставки со ссылкой для оплаты. Вместо этого сами откройте настоящий сайт или приложение.", "«Я случайно отправил вам код – пришлите его обратно»: так крадут ваш WhatsApp, чтобы просить деньги у ваших друзей.", "Просьба «одолжить» банковский счёт, карту или SIM-карту, чтобы получить деньги: их используют для преступлений, а отвечать придётся вам.", "Перевод денег домой через частное лицо или неизвестное приложение с «выгодным курсом»: пользуйтесь лицензированной компанией денежных переводов."]
                ),
            },
            {
                title: t("Protect your phone and accounts", "Protektahan ang phone at mga account mo", "നിങ്ങളുടെ ഫോണും അക്കൗണ്ടുകളും സംരക്ഷിക്കുക", "Защитите телефон и аккаунты"),
                bullets: list(
                    ["Never share a code you got by SMS – with anyone.", "Turn on two-step verification in WhatsApp: Settings → Account → Two-step verification.", "Lock your phone with a PIN or fingerprint, and use a different password for your email and your bank.", "Install apps only from Google Play or the App Store – never from a link in a message.", "Update your phone and apps when they ask.", "Don't send photos of your passport, visa or bank card to people you don't know.", "Got a message in Hebrew you don't understand? Type it or take a photo of it in the Translator: it also tells you if it looks like a scam."],
                    ["Huwag kailanman ibigay kaninuman ang code na natanggap mo sa SMS.", "I-on ang two-step verification sa WhatsApp: Settings → Account → Two-step verification.", "I-lock ang phone mo gamit ang PIN o fingerprint, at gumamit ng ibang password para sa email at sa bangko mo.", "Mag-install ng app mula lang sa Google Play o App Store – hindi kailanman mula sa link sa message.", "I-update ang phone at mga app mo kapag hiniling nila.", "Huwag magpadala ng litrato ng passport, visa o bank card mo sa mga taong hindi mo kilala.", "May natanggap kang message sa Hebrew na hindi mo maintindihan? I-type ito o kunan ng litrato sa Tagasalin: sasabihin din nito kung mukhang scam."],
                    ["SMS-ൽ കിട്ടിയ കോഡ് ഒരിക്കലും ആരുമായും പങ്കിടരുത്.", "WhatsApp-ൽ two-step verification ഓൺ ചെയ്യുക: Settings → Account → Two-step verification.", "PIN അല്ലെങ്കിൽ വിരലടയാളം ഉപയോഗിച്ച് ഫോൺ ലോക്ക് ചെയ്യുക, ഇമെയിലിനും ബാങ്കിനും വെവ്വേറെ പാസ്‌വേഡുകൾ ഉപയോഗിക്കുക.", "ആപ്പുകൾ Google Play-ൽ നിന്നോ App Store-ൽ നിന്നോ മാത്രം ഇൻസ്റ്റാൾ ചെയ്യുക – മെസ്സേജിലെ ലിങ്കിൽ നിന്ന് ഒരിക്കലും അരുത്.", "ഫോണും ആപ്പുകളും അപ്ഡേറ്റ് ചോദിക്കുമ്പോൾ അപ്ഡേറ്റ് ചെയ്യുക.", "നിങ്ങളുടെ പാസ്‌പോർട്ട്, വിസ, ബാങ്ക് കാർഡ് എന്നിവയുടെ ഫോട്ടോകൾ അറിയാത്ത ആളുകൾക്ക് അയക്കരുത്.", "മനസ്സിലാകാത്ത ഒരു ഹീബ്രു മെസ്സേജ് കിട്ടിയോ? വിവർത്തകനിൽ അത് ടൈപ്പ് ചെയ്യുകയോ ഫോട്ടോ എടുക്കുകയോ ചെയ്യുക: അത് തട്ടിപ്പ് പോലെ തോന്നുന്നുണ്ടെങ്കിൽ അതും പറയും."],
                    ["Никогда никому не сообщайте код из SMS.", "Включите двухшаговую проверку в WhatsApp: Настройки → Аккаунт → Двухшаговая проверка.", "Заблокируйте телефон PIN-кодом или отпечатком пальца и используйте разные пароли для почты и банка.", "Устанавливайте приложения только из Google Play или App Store – никогда по ссылке из сообщения.", "Обновляйте телефон и приложения, когда они предлагают.", "Не отправляйте фото паспорта, визы или банковской карты незнакомым людям.", "Пришло сообщение на иврите, которое вы не понимаете? Введите или сфотографируйте его в Переводчике: он также скажет, если это похоже на мошенничество."]
                ),
            },
            {
                title: t("If it already happened", "Kung nangyari na", "ഇത് ഇതിനകം സംഭവിച്ചെങ്കിൽ", "Если это уже случилось"),
                body: t("It is not your fault – scammers fool many people. Act fast:", "Hindi mo ito kasalanan – maraming tao ang naloloko ng mga scammer. Kumilos agad:", "ഇത് നിങ്ങളുടെ തെറ്റല്ല – തട്ടിപ്പുകാർ ഒരുപാട് പേരെ കബളിപ്പിക്കുന്നു. വേഗം പ്രവർത്തിക്കുക:", "Это не ваша вина – мошенники обманывают многих. Действуйте быстро:"),
                bullets: list(
                    ["Paid, or gave your card details? Call your bank at once to block the card and the payment.", "Lost your WhatsApp? Sign in again with your phone number, turn on two-step verification, and warn your friends.", "Change your passwords, starting with your email.", "Keep screenshots, phone numbers and receipts.", "Report it: 119 for suspicious messages and hacking, the police for theft and threats, Kav LaOved for job and agency scams."],
                    ["Nagbayad ka o nagbigay ng detalye ng card? Tawagan agad ang bangko mo para i-block ang card at ang bayad.", "Nawala ang WhatsApp mo? Mag-sign in ulit gamit ang phone number mo, i-on ang two-step verification, at bigyan ng babala ang mga kaibigan mo.", "Palitan ang mga password mo, simula sa email mo.", "Itago ang mga screenshot, phone number at resibo.", "I-report: 119 para sa kahina-hinalang message at hacking, ang pulis para sa pagnanakaw at pananakot, ang Kav LaOved para sa scam sa trabaho at ahensya."],
                    ["പണം അടച്ചോ കാർഡ് വിവരങ്ങൾ നൽകിയോ? കാർഡും പേയ്‌മെന്റും ബ്ലോക്ക് ചെയ്യാൻ ഉടൻ ബാങ്കിനെ വിളിക്കുക.", "WhatsApp നഷ്ടപ്പെട്ടോ? നിങ്ങളുടെ ഫോൺ നമ്പർ ഉപയോഗിച്ച് വീണ്ടും സൈൻ ഇൻ ചെയ്യുക, two-step verification ഓൺ ചെയ്യുക, സുഹൃത്തുക്കൾക്ക് മുന്നറിയിപ്പ് നൽകുക.", "പാസ്‌വേഡുകൾ മാറ്റുക, ആദ്യം ഇമെയിലിന്റേത്.", "സ്ക്രീൻഷോട്ടുകളും ഫോൺ നമ്പറുകളും രസീതുകളും സൂക്ഷിക്കുക.", "റിപ്പോർട്ട് ചെയ്യുക: സംശയകരമായ മെസ്സേജുകൾക്കും ഹാക്കിംഗിനും 119, മോഷണത്തിനും ഭീഷണിക്കും പോലീസ്, ജോലി-ഏജൻസി തട്ടിപ്പുകൾക്ക് Kav LaOved."],
                    ["Заплатили или сообщили данные карты? Сразу позвоните в банк, чтобы заблокировать карту и платёж.", "Потеряли доступ к WhatsApp? Войдите заново по своему номеру, включите двухшаговую проверку и предупредите друзей.", "Смените пароли, начиная с электронной почты.", "Сохраните скриншоты, номера телефонов и квитанции.", "Сообщите: в 119 – о подозрительных сообщениях и взломе, в полицию – о краже и угрозах, в Кав ЛаОвед – о мошенничестве с работой и агентствами."]
                ),
                phones: [
                    { number: "119", label: t("National Cyber Directorate – suspicious messages and hacking, 24 hours", "National Cyber Directorate – kahina-hinalang message at hacking, 24 oras", "നാഷണൽ സൈബർ ഡയറക്ടറേറ്റ് – സംശയകരമായ മെസ്സേജുകൾ, ഹാക്കിംഗ്, 24 മണിക്കൂറും", "Национальное киберуправление – подозрительные сообщения и взломы, круглосуточно") },
                    { number: "100", label: t("Police", "Pulis", "പോലീസ്", "Полиция") },
                    { number: "03-6883766", label: t("Kav LaOved – workers' rights (Tel Aviv)", "Kav LaOved – karapatan ng manggagawa (Tel Aviv)", "കാവ് ലഓവേദ് – തൊഴിലാളി അവകാശങ്ങൾ (ടെൽ അവീവ്)", "Кав ЛаОвед – права работников (Тель-Авив)") },
                ],
                links: [{ label: t("Kav LaOved – free help for workers", "Kav LaOved – libreng tulong sa manggagawa", "കാവ് ലഓവേദ് – തൊഴിലാളികൾക്ക് സൗജന്യ സഹായം", "Кав ЛаОвед – бесплатная помощь работникам"), url: "https://www.kavlaoved.org.il/en/" }],
            },
        ],
    },

    migration: {
        icon: "🌐",
        title: t("Visa & migration (PIBA)", "Visa at migrasyon (PIBA)", "വിസയും കുടിയേറ്റവും (PIBA)", "Виза и миграция (PIBA)"),
        intro: t(
            "PIBA is the Population and Immigration Authority: it gives your work visa and permit, and handles changing employers.",
            "Ang PIBA ay ang Population and Immigration Authority: sila ang nagbibigay ng work visa at permit, at sila ang bahala sa paglipat ng employer.",
            "PIBA എന്നത് പോപ്പുലേഷൻ ആൻഡ് ഇമിഗ്രേഷൻ അതോറിറ്റിയാണ്: വർക്ക് വിസയും പെർമിറ്റും നൽകുന്നതും തൊഴിലുടമയെ മാറ്റുന്നതും അവരാണ്.",
            "PIBA – Управление по делам населения и иммиграции: выдаёт рабочую визу и разрешение, занимается сменой работодателя."
        ),
        sections: [
            {
                title: t("Good to know", "Dapat mong malaman", "അറിഞ്ഞിരിക്കേണ്ടത്", "Полезно знать"),
                bullets: list(
                    ["Check that your visa is valid, and renew it on time.", "Your passport is yours: an employer or agency may not keep it.", "Want to change employer? Ask your agency and check the rules on the PIBA website first.", "The government foreign workers app shows your permit and sends updates in several languages."],
                    ["Siguraduhing valid ang visa mo, at i-renew ito sa tamang oras.", "Sa iyo ang passport mo: hindi ito puwedeng itago ng employer o ahensya.", "Gusto mong lumipat ng employer? Magtanong sa ahensya mo at tingnan muna ang rules sa website ng PIBA.", "Ang government app para sa foreign workers ay nagpapakita ng permit mo at nagpapadala ng updates sa iba't ibang wika."],
                    ["നിങ്ങളുടെ വിസ സാധുവാണോ എന്ന് പരിശോധിച്ച് കൃത്യസമയത്ത് പുതുക്കുക.", "പാസ്‌പോർട്ട് നിങ്ങളുടേതാണ്: തൊഴിലുടമയോ ഏജൻസിയോ അത് സൂക്ഷിക്കാൻ പാടില്ല.", "തൊഴിലുടമയെ മാറ്റണോ? ഏജൻസിയോട് ചോദിക്കുക, ആദ്യം PIBA വെബ്സൈറ്റിലെ നിയമങ്ങൾ പരിശോധിക്കുക.", "വിദേശ തൊഴിലാളികൾക്കുള്ള സർക്കാർ ആപ്പ് നിങ്ങളുടെ പെർമിറ്റ് കാണിക്കുകയും പല ഭാഷകളിൽ അപ്‌ഡേറ്റുകൾ അയക്കുകയും ചെയ്യുന്നു."],
                    ["Следите, чтобы виза была действительна, и продлевайте её вовремя.", "Паспорт принадлежит вам: работодатель или агентство не имеют права его забирать.", "Хотите сменить работодателя? Спросите агентство и сначала проверьте правила на сайте PIBA.", "Государственное приложение для иностранных работников показывает ваше разрешение и присылает новости на нескольких языках."]
                ),
                links: [
                    { label: t("Foreign workers app (gov.il)", "Foreign workers app (gov.il)", "വിദേശ തൊഴിലാളി ആപ്പ് (gov.il)", "Приложение для иностранных работников (gov.il)"), url: "https://www.gov.il/en/pages/foreing-workers-app" },
                    { label: t("Check your permit and employer online", "Tingnan online ang permit at employer mo", "പെർമിറ്റും തൊഴിലുടമയും ഓൺലൈനിൽ പരിശോധിക്കുക", "Проверить разрешение и работодателя онлайн"), url: "https://www.gov.il/en/service/foreign_workers_data_files" },
                    { label: t("Your rights – official booklet (PDF)", "Mga karapatan mo – opisyal na booklet (PDF)", "നിങ്ങളുടെ അവകാശങ്ങൾ – ഔദ്യോഗിക ബുക്ക്‌ലെറ്റ് (PDF)", "Ваши права – официальная брошюра (PDF)"), url: "https://www.gov.il/BlobFolder/policy/bileteral-forms-foreign-workers/he/foreign_workers_rights_booklets_en2026.pdf" },
                    { label: t("Kav LaOved – free help for workers", "Kav LaOved – libreng tulong sa manggagawa", "കാവ് ലഓവേദ് – തൊഴിലാളികൾക്ക് സൗജന്യ സഹായം", "Кав ЛаОвед – бесплатная помощь работникам"), url: "https://www.kavlaoved.org.il/en/" },
                ],
                phones: [
                    { number: "03-6883766", label: t("Kav LaOved (Tel Aviv)", "Kav LaOved (Tel Aviv)", "കാവ് ലഓവേദ് (ടെൽ അവീവ്)", "Кав ЛаОвед (Тель-Авив)") },
                ],
            },
            COMING_SOON,
        ],
    },

    transport: {
        icon: "🚌",
        title: t("Public transportation", "Pampublikong sasakyan", "പൊതു ഗതാഗതം", "Общественный транспорт"),
        sections: [
            {
                title: t("The basics", "Ang mga basic", "അടിസ്ഥാനങ്ങൾ", "Основное"),
                bullets: list(
                    ["Buses and trains are paid with a Rav-Kav card or a payment app – not with cash.", "Load your Rav-Kav card before you get on the bus.", "Most buses and trains don't run on Shabbat (Friday afternoon to Saturday night).", "Moovit shows bus lines, times and where to get off, in many languages.", "Google Maps also shows buses and trains: choose the bus/train icon, and it tells you which line to take, where to walk and when to get off."],
                    ["Ang bus at tren ay binabayaran gamit ang Rav-Kav card o payment app – hindi cash.", "Mag-load ng Rav-Kav card bago sumakay ng bus.", "Karamihan ng bus at tren ay walang biyahe tuwing Shabbat (Biyernes ng hapon hanggang Sabado ng gabi).", "Ipinapakita ng Moovit ang bus lines, oras at kung saan bababa, sa maraming wika.", "Ipinapakita rin ng Google Maps ang bus at tren: piliin ang icon ng bus/tren, at sasabihin nito kung aling linya ang sasakyan, saan maglalakad at kailan bababa."],
                    ["ബസുകൾക്കും ട്രെയിനുകൾക്കും റാവ്-കാവ് കാർഡോ പേയ്‌മെന്റ് ആപ്പോ ഉപയോഗിച്ച് പണം നൽകുന്നു – പണമായല്ല.", "ബസിൽ കയറുന്നതിന് മുമ്പ് റാവ്-കാവ് കാർഡ് ലോഡ് ചെയ്യുക.", "മിക്ക ബസുകളും ട്രെയിനുകളും ശബ്ബത്തിൽ ഓടില്ല (വെള്ളി ഉച്ച മുതൽ ശനി രാത്രി വരെ).", "മൂവിറ്റ് ബസ് ലൈനുകൾ, സമയം, എവിടെ ഇറങ്ങണം എന്നിവ പല ഭാഷകളിൽ കാണിക്കുന്നു.", "ഗൂഗിൾ മാപ്സും ബസുകളും ട്രെയിനുകളും കാണിക്കുന്നു: ബസ്/ട്രെയിൻ ഐക്കൺ തിരഞ്ഞെടുക്കുക, ഏത് ലൈൻ, എവിടെ നടക്കണം, എപ്പോൾ ഇറങ്ങണം എന്ന് പറയും."],
                    ["Проезд оплачивается картой Рав-Кав или приложением – не наличными.", "Пополните Рав-Кав до посадки в автобус.", "Большинство автобусов и поездов не ходят в шабат (с вечера пятницы до вечера субботы).", "Moovit показывает маршруты, расписание и где выходить, на многих языках.", "Google Maps тоже показывает автобусы и поезда: выберите значок транспорта – он подскажет линию, куда идти и где выходить."]
                ),
                links: [
                    { label: t("Moovit app", "Moovit app", "മൂവിറ്റ് ആപ്പ്", "Приложение Moovit"), url: playSearch("Moovit") },
                    { label: t("Google Maps", "Google Maps", "ഗൂഗിൾ മാപ്സ്", "Google Maps"), url: "https://www.google.com/maps" },
                    { label: t("Rav-Kav Online app", "Rav-Kav Online app", "റാവ്-കാവ് ഓൺലൈൻ ആപ്പ്", "Приложение Rav-Kav Online"), url: playSearch("Rav-Kav Online") },
                    { label: t("How to use Rav-Kav (videos)", "Paano gamitin ang Rav-Kav (videos)", "റാവ്-കാവ് എങ്ങനെ ഉപയോഗിക്കാം (വീഡിയോകൾ)", "Как пользоваться Рав-Кав (видео)"), url: youtube("how to load Rav-Kav card") },
                ],
            },
            COMING_SOON,
        ],
    },

    faq: {
        icon: "📍",
        title: t("FAQs for caring for elderly clients", "FAQ sa pag-aalaga ng matatanda", "മുതിർന്നവരെ പരിചരിക്കുന്നതിനുള്ള FAQ", "Вопросы об уходе за пожилыми"),
        sections: [
            {
                title: t("If something happens", "Kung may mangyari", "എന്തെങ്കിലും സംഭവിച്ചാൽ", "Если что-то случилось"),
                bullets: list(
                    ["A fall, chest pain, trouble breathing or speaking: call 101 at once, then the family.", "Don't change medicine doses without the doctor or the family.", "Write down when you gave each medicine."],
                    ["Pagkahulog, sakit sa dibdib, hirap huminga o magsalita: tumawag agad sa 101, saka sa pamilya.", "Huwag baguhin ang dosis ng gamot nang walang doktor o pamilya.", "Isulat kung kailan mo ibinigay ang bawat gamot."],
                    ["വീഴ്ച, നെഞ്ചുവേദന, ശ്വസിക്കാനോ സംസാരിക്കാനോ ബുദ്ധിമുട്ട്: ഉടൻ 101 വിളിക്കുക, പിന്നെ കുടുംബത്തെ.", "ഡോക്ടറോ കുടുംബമോ ഇല്ലാതെ മരുന്നിന്റെ അളവ് മാറ്റരുത്.", "ഓരോ മരുന്നും എപ്പോൾ നൽകി എന്ന് എഴുതിവയ്ക്കുക."],
                    ["Падение, боль в груди, трудно дышать или говорить: сразу звоните 101, потом семье.", "Не меняйте дозы лекарств без врача или семьи.", "Записывайте, когда вы дали каждое лекарство."]
                ),
            },
            COMING_SOON,
        ],
    },

    about: {
        icon: "ℹ",
        title: t("About us", "Tungkol sa amin", "ഞങ്ങളെ കുറിച്ച്", "О нас"),
        sections: [
            {
                title: t("CareConnect", "CareConnect", "CareConnect", "CareConnect"),
                body: t(
                    "CareConnect helps foreign caregivers in Israel: a translator that knows Israeli words, a legal assistant for your rights and contract, and practical information in your language.",
                    "Tinutulungan ng CareConnect ang mga foreign caregiver sa Israel: translator na alam ang mga salitang Israeli, legal assistant para sa karapatan at contract mo, at praktikal na impormasyon sa wika mo.",
                    "ഇസ്രായേലിലെ വിദേശ പരിചാരകരെ CareConnect സഹായിക്കുന്നു: ഇസ്രായേലി വാക്കുകൾ അറിയുന്ന വിവർത്തകൻ, അവകാശങ്ങൾക്കും കരാറിനുമുള്ള ലീഗൽ അസിസ്റ്റന്റ്, നിങ്ങളുടെ ഭാഷയിൽ പ്രായോഗിക വിവരങ്ങൾ.",
                    "CareConnect помогает иностранным сиделкам в Израиле: переводчик, знающий израильские слова, юридический помощник по правам и договору и полезная информация на вашем языке."
                ),
            },
            COMING_SOON,
        ],
    },

    // ── Settings → Legal (plain-language drafts, to be reviewed before real users) ──
    privacy: {
        icon: "🔒",
        title: fromMenu("privacy"),
        sections: [
            {
                title: t(
                    "What we keep",
                    "Ano ang itinatago namin",
                    "ഞങ്ങൾ സൂക്ഷിക്കുന്നത്",
                    "Что мы храним"
                ),
                bullets: list(
                    ["Your phone number and/or email, to sign you in.", "Your name, if you add one.", "What you save in the app: your contract and legal chat, your last 10 translations, payment documents, tasks and journal.", "If you join the caregivers list: the name and city you chose, and a phone number you share after accepting someone.", "How you use the app: which pages you open and for how long – never what you type or say. It helps us measure and improve the app; only these counts are stored unencrypted."],
                    ["Ang phone number at/o email mo, para makapag-sign in ka.", "Ang pangalan mo, kung magdagdag ka.", "Ang sine-save mo sa app: ang kontrata at legal chat mo, ang huling 10 salin mo, mga dokumento ng bayad, mga gawain at talaarawan.", "Kung sasali ka sa listahan ng caregivers: ang pangalan at lungsod na pinili mo, at phone number na ibibigay mo kapag tinanggap mo ang isang tao.", "Kung paano mo ginagamit ang app: aling mga page ang binubuksan mo at gaano katagal – hindi kailanman ang tina-type o sinasabi mo. Nakakatulong ito sa amin na sukatin at pagbutihin ang app; ang mga bilang na ito lang ang hindi naka-encrypt."],
                    ["സൈൻ ഇൻ ചെയ്യാൻ നിങ്ങളുടെ ഫോൺ നമ്പറും/അല്ലെങ്കിൽ ഇമെയിലും.", "നിങ്ങൾ ചേർത്താൽ നിങ്ങളുടെ പേര്.", "ആപ്പിൽ നിങ്ങൾ സേവ് ചെയ്യുന്നവ: നിങ്ങളുടെ കരാറും ലീഗൽ ചാറ്റും, അവസാന 10 വിവർത്തനങ്ങൾ, പേയ്‌മെന്റ് രേഖകൾ, ടാസ്ക്കുകൾ, ജേർണൽ.", "കെയർഗിവർ ലിസ്റ്റിൽ ചേർന്നാൽ: നിങ്ങൾ തിരഞ്ഞെടുത്ത പേരും നഗരവും, ഒരാളെ സ്വീകരിച്ച ശേഷം നിങ്ങൾ പങ്കിടുന്ന ഫോൺ നമ്പറും.", "നിങ്ങൾ ആപ്പ് എങ്ങനെ ഉപയോഗിക്കുന്നു: ഏതൊക്കെ പേജുകൾ തുറക്കുന്നു, എത്ര നേരം – നിങ്ങൾ ടൈപ്പ് ചെയ്യുന്നതോ പറയുന്നതോ ഒരിക്കലും അല്ല. ആപ്പ് അളക്കാനും മെച്ചപ്പെടുത്താനും ഇത് സഹായിക്കുന്നു; ഈ എണ്ണങ്ങൾ മാത്രമാണ് എൻക്രിപ്റ്റ് ചെയ്യാതെ സൂക്ഷിക്കുന്നത്."],
                    ["Ваш номер телефона и/или email – для входа.", "Ваше имя, если вы его добавите.", "То, что вы сохраняете в приложении: договор и юридический чат, последние 10 переводов, платёжные документы, задачи и дневник.", "Если вы в списке сиделок: выбранные имя и город, а также номер телефона, которым вы делитесь, приняв чей-то запрос.", "Как вы пользуетесь приложением: какие страницы открываете и как долго – но никогда не то, что вы пишете или говорите. Это помогает нам измерять и улучшать приложение; только эти данные хранятся без шифрования."]
                ),
            },
            {
                title: t(
                    "How it is protected",
                    "Paano ito pinoprotektahan",
                    "എങ്ങനെ സംരക്ഷിക്കുന്നു",
                    "Как это защищено"
                ),
                body: t(
                    "Everything personal is stored encrypted, so the database shows only unreadable data. We don't sell your data and there are no ads.",
                    "Naka-encrypt ang lahat ng personal na impormasyon, kaya hindi mababasa ang laman ng database. Hindi namin ibinebenta ang data mo at walang ads.",
                    "വ്യക്തിപരമായ എല്ലാ വിവരങ്ങളും എൻക്രിപ്റ്റ് ചെയ്താണ് സൂക്ഷിക്കുന്നത്, അതിനാൽ ഡാറ്റാബേസിൽ വായിക്കാനാകാത്ത വിവരങ്ങൾ മാത്രമേ കാണൂ. ഞങ്ങൾ നിങ്ങളുടെ വിവരങ്ങൾ വിൽക്കുന്നില്ല, പരസ്യങ്ങളുമില്ല.",
                    "Всё личное хранится в зашифрованном виде, поэтому в базе данных видны только нечитаемые данные. Мы не продаём ваши данные, и рекламы нет."
                ),
            },
            {
                title: t(
                    "Who sees what",
                    "Sino ang nakakakita ng ano",
                    "ആര് എന്ത് കാണുന്നു",
                    "Кто что видит"
                ),
                bullets: list(
                    ["Other caregivers see only what you show on the caregivers list: your name and city – never your location, phone or photo.", "Your phone number goes only to someone whose request you accepted, and only if you type it in."],
                    ["Ang nakikita lang ng ibang caregiver ay ang ipinakita mo sa listahan: ang pangalan at lungsod mo – hindi ang location, phone o picture mo.", "Ang phone number mo ay napupunta lang sa taong tinanggap mo ang request, at kung ita-type mo lang ito."],
                    ["കെയർഗിവർ ലിസ്റ്റിൽ നിങ്ങൾ കാണിക്കുന്നത് മാത്രമേ മറ്റുള്ളവർ കാണൂ: നിങ്ങളുടെ പേരും നഗരവും – ഒരിക്കലും നിങ്ങളുടെ ലൊക്കേഷനോ ഫോണോ ഫോട്ടോയോ അല്ല.", "നിങ്ങൾ സ്വീകരിച്ച അഭ്യർത്ഥനയുടെ ആൾക്ക് മാത്രമേ നിങ്ങളുടെ ഫോൺ നമ്പർ ലഭിക്കൂ, അതും നിങ്ങൾ ടൈപ്പ് ചെയ്താൽ മാത്രം."],
                    ["Другие сиделки видят только то, что вы показываете в списке: имя и город – никогда ваше местоположение, телефон или фото.", "Ваш номер телефона получает только тот, чей запрос вы приняли, и только если вы сами его введёте."]
                ),
            },
            {
                title: t(
                    "AI services",
                    "Mga AI service",
                    "AI സേവനങ്ങൾ",
                    "Сервисы ИИ"
                ),
                body: t(
                    "To translate, answer your questions and explain documents, the texts you send for that – and your contract, when you ask about it – go to Google's Gemini AI service. Google's terms apply to that service.",
                    "Para magsalin, sumagot sa mga tanong mo at magpaliwanag ng mga dokumento, ang mga text na ipinapadala mo para dito – at ang kontrata mo, kapag nagtanong ka tungkol dito – ay napupunta sa Gemini AI service ng Google. Ang mga tuntunin ng Google ang sinusunod para sa serbisyong iyon.",
                    "വിവർത്തനം ചെയ്യാനും ചോദ്യങ്ങൾക്ക് ഉത്തരം നൽകാനും രേഖകൾ വിശദീകരിക്കാനും, അതിനായി നിങ്ങൾ അയയ്ക്കുന്ന വാചകങ്ങളും – നിങ്ങൾ ചോദിക്കുമ്പോൾ നിങ്ങളുടെ കരാറും – Google-ന്റെ Gemini AI സേവനത്തിലേക്ക് പോകുന്നു. ആ സേവനത്തിന് Google-ന്റെ നിബന്ധനകൾ ബാധകമാണ്.",
                    "Чтобы переводить, отвечать на вопросы и объяснять документы, тексты, которые вы для этого отправляете, – и ваш договор, когда вы о нём спрашиваете, – передаются сервису Google Gemini. К нему применяются условия Google."
                ),
            },
            {
                title: t(
                    "How long we keep it",
                    "Gaano katagal namin ito itinatago",
                    "എത്ര കാലം സൂക്ഷിക്കുന്നു",
                    "Как долго мы храним"
                ),
                bullets: list(
                    ["Translations: your last 10.", "Legal chat: your last 100 messages.", "Your contract: deleted after 90 days without use.", "Accounts not used for a year are deleted with all their data."],
                    ["Mga salin: ang huling 10 mo.", "Legal chat: ang huling 100 mensahe mo.", "Ang kontrata mo: binubura pagkalipas ng 90 araw na hindi ginagamit.", "Ang mga account na hindi nagamit nang isang taon ay binubura kasama ang lahat ng data nito."],
                    ["വിവർത്തനങ്ങൾ: നിങ്ങളുടെ അവസാന 10.", "ലീഗൽ ചാറ്റ്: നിങ്ങളുടെ അവസാന 100 സന്ദേശങ്ങൾ.", "നിങ്ങളുടെ കരാർ: 90 ദിവസം ഉപയോഗിക്കാതിരുന്നാൽ ഇല്ലാതാക്കും.", "ഒരു വർഷം ഉപയോഗിക്കാത്ത അക്കൗണ്ടുകൾ എല്ലാ വിവരങ്ങളോടും കൂടി ഇല്ലാതാക്കും."],
                    ["Переводы: последние 10.", "Юридический чат: последние 100 сообщений.", "Ваш договор: удаляется через 90 дней без использования.", "Аккаунты, не использовавшиеся год, удаляются со всеми данными."]
                ),
            },
            {
                title: t(
                    "Your choices",
                    "Ang mga pagpipilian mo",
                    "നിങ്ങളുടെ തിരഞ്ഞെടുപ്പുകൾ",
                    "Ваш выбор"
                ),
                bullets: list(
                    ["Delete any task, journal entry, payment document or your contract at any time.", "Delete your whole account in Settings: everything in it goes, for good."],
                    ["Burahin ang kahit anong gawain, entry sa talaarawan, dokumento ng bayad o ang kontrata mo anumang oras.", "Burahin ang buong account mo sa Settings: mawawala nang tuluyan ang lahat ng laman nito."],
                    ["ഏത് ടാസ്ക്കും ജേർണൽ എൻട്രിയും പേയ്‌മെന്റ് രേഖയും നിങ്ങളുടെ കരാറും എപ്പോൾ വേണമെങ്കിലും ഇല്ലാതാക്കാം.", "സെറ്റിംഗ്സിൽ നിങ്ങളുടെ മുഴുവൻ അക്കൗണ്ടും ഇല്ലാതാക്കാം: അതിലുള്ളതെല്ലാം എന്നെന്നേക്കുമായി പോകും."],
                    ["Удаляйте любую задачу, запись дневника, платёжный документ или договор в любое время.", "Удалите весь аккаунт в Настройках: всё в нём исчезнет навсегда."]
                ),
            },
            {
                title: t(
                    "About this page",
                    "Tungkol sa page na ito",
                    "ഈ പേജിനെക്കുറിച്ച്",
                    "Об этой странице"
                ),
                body: t(
                    "CareConnect is a research project of the University of Haifa. Last updated: November 2026.",
                    "Ang CareConnect ay isang research project ng University of Haifa. Huling update: Nobyembre 2026.",
                    "CareConnect ഹൈഫ സർവകലാശാലയുടെ ഒരു ഗവേഷണ പദ്ധതിയാണ്. അവസാനം പുതുക്കിയത്: നവംബർ 2026.",
                    "CareConnect – исследовательский проект Хайфского университета. Обновлено: ноябрь 2026."
                ),
            },
        ],
    },

    terms: {
        icon: "📜",
        title: fromMenu("terms"),
        sections: [
            {
                title: t(
                    "About CareConnect",
                    "Tungkol sa CareConnect",
                    "CareConnect-നെക്കുറിച്ച്",
                    "О CareConnect"
                ),
                body: t(
                    "CareConnect is a free app made by a research project of the University of Haifa for foreign caregivers in Israel. By using it, you agree to these terms.",
                    "Ang CareConnect ay libreng app na gawa ng isang research project ng University of Haifa para sa mga foreign caregiver sa Israel. Sa paggamit nito, sumasang-ayon ka sa mga tuntuning ito.",
                    "ഇസ്രായേലിലെ വിദേശ കെയർഗിവർമാർക്കായി ഹൈഫ സർവകലാശാലയുടെ ഒരു ഗവേഷണ പദ്ധതി ഉണ്ടാക്കിയ സൗജന്യ ആപ്പാണ് CareConnect. ഇത് ഉപയോഗിക്കുന്നതിലൂടെ നിങ്ങൾ ഈ നിബന്ധനകൾ അംഗീകരിക്കുന്നു.",
                    "CareConnect – бесплатное приложение исследовательского проекта Хайфского университета для иностранных сиделок в Израиле. Пользуясь им, вы соглашаетесь с этими условиями."
                ),
            },
            {
                title: t(
                    "Information, not advice",
                    "Impormasyon, hindi payo",
                    "വിവരം മാത്രം, ഉപദേശമല്ല",
                    "Информация, а не консультация"
                ),
                bullets: list(
                    ["The legal assistant and the guides explain your rights, but they are not legal advice. For a decision about your own case, talk to a labour lawyer or Kav LaOved.", "Translations and explanations are made by AI and can be wrong. For medicines and medical instructions, always check with the doctor or the family.", "Some content is an example (marked DEMO) and doesn't open anything yet."],
                    ["Ipinapaliwanag ng legal assistant at ng mga gabay ang mga karapatan mo, pero hindi ito legal na payo. Para sa desisyon tungkol sa sarili mong kaso, kumausap ng labor lawyer o ng Kav LaOved.", "Gawa ng AI ang mga salin at paliwanag at maaaring magkamali. Para sa gamot at medical na tagubilin, laging magtanong sa doktor o sa pamilya.", "Halimbawa lang ang ilang nilalaman (may markang DEMO) at hindi pa ito nagbubukas ng kahit ano."],
                    ["ലീഗൽ അസിസ്റ്റന്റും ഗൈഡുകളും നിങ്ങളുടെ അവകാശങ്ങൾ വിശദീകരിക്കുന്നു, പക്ഷേ അവ നിയമോപദേശമല്ല. നിങ്ങളുടെ സ്വന്തം കേസിലെ തീരുമാനത്തിന്, ഒരു തൊഴിൽ അഭിഭാഷകനോടോ Kav LaOved-നോടോ സംസാരിക്കുക.", "വിവർത്തനങ്ങളും വിശദീകരണങ്ങളും AI ഉണ്ടാക്കുന്നതാണ്, തെറ്റുകൾ ഉണ്ടാകാം. മരുന്നുകൾക്കും മെഡിക്കൽ നിർദ്ദേശങ്ങൾക്കും എപ്പോഴും ഡോക്ടറോടോ കുടുംബത്തോടോ ഉറപ്പുവരുത്തുക.", "ചില ഉള്ളടക്കം ഉദാഹരണം മാത്രമാണ് (DEMO എന്ന് അടയാളപ്പെടുത്തിയത്), ഇതുവരെ ഒന്നും തുറക്കില്ല."],
                    ["Юридический помощник и справки объясняют ваши права, но это не юридическая консультация. Для решения по вашему делу обратитесь к юристу по трудовому праву или в Кав ЛаОвед.", "Переводы и объяснения делает ИИ, и они могут быть ошибочными. По лекарствам и медицинским указаниям всегда уточняйте у врача или семьи.", "Часть материалов – примеры (с пометкой DEMO), они пока ничего не открывают."]
                ),
            },
            {
                title: t(
                    "In an emergency",
                    "Sa emergency",
                    "അടിയന്തര സാഹചര്യത്തിൽ",
                    "В экстренной ситуации"
                ),
                body: t(
                    "Don't wait for the app: call 101 (ambulance), 100 (police) or 102 (fire).",
                    "Huwag hintayin ang app: tumawag sa 101 (ambulansya), 100 (pulis) o 102 (bumbero).",
                    "ആപ്പിനായി കാത്തിരിക്കരുത്: 101 (ആംബുലൻസ്), 100 (പോലീസ്) അല്ലെങ്കിൽ 102 (അഗ്നിശമന സേന) വിളിക്കുക.",
                    "Не ждите приложения: звоните 101 (скорая), 100 (полиция) или 102 (пожарные)."
                ),
            },
            {
                title: t(
                    "Using the app kindly",
                    "Gamitin ang app nang mabuti",
                    "ആപ്പ് മാന്യമായി ഉപയോഗിക്കുക",
                    "Уважительное использование"
                ),
                bullets: list(
                    ["Use the caregivers list and invitations with respect. Don't share other people's details without their permission.", "Accounts that are misused can be removed."],
                    ["Gamitin nang may paggalang ang listahan ng caregivers at mga imbitasyon. Huwag ibahagi ang detalye ng ibang tao nang walang pahintulot nila.", "Ang mga account na mali ang paggamit ay maaaring tanggalin."],
                    ["കെയർഗിവർ ലിസ്റ്റും ക്ഷണങ്ങളും ബഹുമാനത്തോടെ ഉപയോഗിക്കുക. മറ്റുള്ളവരുടെ വിവരങ്ങൾ അവരുടെ അനുമതിയില്ലാതെ പങ്കിടരുത്.", "ദുരുപയോഗം ചെയ്യുന്ന അക്കൗണ്ടുകൾ നീക്കം ചെയ്തേക്കാം."],
                    ["Пользуйтесь списком сиделок и приглашениями уважительно. Не передавайте чужие данные без разрешения.", "Аккаунты, используемые во вред, могут быть удалены."]
                ),
            },
            {
                title: t(
                    "Changes",
                    "Mga pagbabago",
                    "മാറ്റങ്ങൾ",
                    "Изменения"
                ),
                bullets: list(
                    ["The app is offered as it is and may change. We work to keep it right and available, but can't promise it always will be.", "Last updated: November 2026."],
                    ["Ibinibigay ang app nang ganito at maaaring magbago. Sinisikap naming panatilihin itong tama at gumagana, pero hindi namin maipapangako na palagi itong ganoon.", "Huling update: Nobyembre 2026."],
                    ["ആപ്പ് ഇപ്പോഴുള്ളതുപോലെ നൽകുന്നു, മാറ്റങ്ങൾ വരാം. അത് ശരിയായും ലഭ്യമായും നിലനിർത്താൻ ഞങ്ങൾ ശ്രമിക്കുന്നു, പക്ഷേ എപ്പോഴും അങ്ങനെയായിരിക്കുമെന്ന് ഉറപ്പ് നൽകാനാവില്ല.", "അവസാനം പുതുക്കിയത്: നവംബർ 2026."],
                    ["Приложение предоставляется как есть и может меняться. Мы стараемся, чтобы оно работало и было точным, но не можем гарантировать этого всегда.", "Обновлено: ноябрь 2026."]
                ),
            },
        ],
    },

    // The legal assistant's own disclaimer (botStrings.ts), to read again any time.
    disclaimer: {
        icon: "⚖️",
        title: fromMenu("disclaimer"),
        sections: [{ title: fromBot("disclaimerTitle"), body: fromBot("disclaimerBody") }],
    },
} satisfies Record<string, InfoPage>;

export type InfoPageId = keyof typeof INFO_PAGES;

// ── Remittance page (below the currency converter) ──────────────────

export const REMITTANCE_SECTIONS: InfoSection[] = [
    {
        title: t("Recommended by a senior caregiver", "Rekomendasyon ng isang senior caregiver", "ഒരു മുതിർന്ന പരിചാരകയുടെ ശുപാർശ", "Совет опытной сиделки"),
        quote: {
            text: t(
                "There are some remittance apps I can recommend: Neema, Remitly, Monox. Those 3 are well known remittance apps for foreign workers – Filipinos, Indians, Chinese, Sri Lankans 😊",
                "May mga remittance app akong mairerekomenda: Neema, Remitly, Monox. Kilala ang 3 ito sa mga foreign worker – Pilipino, Indian, Chinese, Sri Lankan 😊",
                "എനിക്ക് ശുപാർശ ചെയ്യാവുന്ന ചില റെമിറ്റൻസ് ആപ്പുകൾ: Neema, Remitly, Monox. ഫിലിപ്പിനോകൾ, ഇന്ത്യക്കാർ, ചൈനക്കാർ, ശ്രീലങ്കക്കാർ തുടങ്ങിയ വിദേശ തൊഴിലാളികൾക്കിടയിൽ ഈ 3 എണ്ണം പ്രസിദ്ധമാണ് 😊",
                "Могу порекомендовать приложения для переводов: Neema, Remitly, Monox. Эти 3 хорошо известны среди иностранных работников – филиппинцев, индийцев, китайцев, шриланкийцев 😊"
            ),
            by: t("Senior caregiver", "Senior caregiver", "മുതിർന്ന പരിചാരക", "Опытная сиделка"),
        },
    },
    {
        title: t("Remittance apps", "Mga remittance app", "റെമിറ്റൻസ് ആപ്പുകൾ", "Приложения для переводов"),
        bullets: list(
            [
                "Neema – Israeli app made for foreign workers: a digital wallet, a card and transfers abroad, with branches in Israel. You don't need an Israeli bank account.",
                "Remitly – international app: send to a bank account, an e-wallet (like GCash) or for cash pickup. Shows the fee and the rate before you send.",
                "myGMT (GMT) – licensed in Israel, for foreign workers for over 20 years. App in several languages, with branches.",
            ],
            [
                "Neema – Israeli app para sa foreign workers: digital wallet, card at padala sa abroad, may branches sa Israel. Hindi mo kailangan ng Israeli bank account.",
                "Remitly – international app: padala sa bank account, e-wallet (gaya ng GCash) o cash pickup. Makikita mo ang fee at rate bago magpadala.",
                "myGMT (GMT) – licensed sa Israel, para sa foreign workers nang mahigit 20 taon. May app sa iba't ibang wika, at may branches.",
            ],
            [
                "Neema – വിദേശ തൊഴിലാളികൾക്കായുള്ള ഇസ്രായേലി ആപ്പ്: ഡിജിറ്റൽ വാലറ്റ്, കാർഡ്, വിദേശത്തേക്ക് പണം അയക്കൽ, ഇസ്രായേലിൽ ശാഖകൾ. ഇസ്രായേലി ബാങ്ക് അക്കൗണ്ട് ആവശ്യമില്ല.",
                "Remitly – അന്താരാഷ്ട്ര ആപ്പ്: ബാങ്ക് അക്കൗണ്ടിലേക്കോ ഇ-വാലറ്റിലേക്കോ അയക്കാം, അല്ലെങ്കിൽ പണമായി കൈപ്പറ്റാം. അയക്കുന്നതിന് മുമ്പ് ഫീസും നിരക്കും കാണിക്കുന്നു.",
                "myGMT (GMT) – ഇസ്രായേലിൽ ലൈസൻസുള്ളത്, 20 വർഷത്തിലേറെയായി വിദേശ തൊഴിലാളികൾക്കായി. പല ഭാഷകളിൽ ആപ്പ്, ശാഖകളുണ്ട്.",
            ],
            [
                "Neema – израильское приложение для иностранных работников: электронный кошелёк, карта и переводы за границу, есть отделения в Израиле. Израильский банковский счёт не нужен.",
                "Remitly – международное приложение: перевод на банковский счёт, электронный кошелёк или получение наличными. Комиссия и курс видны до отправки.",
                "myGMT (GMT) – лицензия в Израиле, работает с иностранными работниками более 20 лет. Приложение на нескольких языках, есть отделения.",
            ]
        ),
        links: [
            { label: t("Neema app", "Neema app", "Neema ആപ്പ്", "Приложение Neema"), url: playSearch("Neema Israel") },
            { label: t("Remitly website", "Website ng Remitly", "Remitly വെബ്സൈറ്റ്", "Сайт Remitly"), url: "https://www.remitly.com" },
            { label: t("GMT website", "Website ng GMT", "GMT വെബ്സൈറ്റ്", "Сайт GMT"), url: "https://gmtonline.co.il/en" },
        ],
    },
    {
        title: t("How to send money safely", "Paano magpadala nang ligtas", "സുരക്ഷിതമായി പണം അയക്കുന്നത് എങ്ങനെ", "Как безопасно отправлять деньги"),
        bullets: list(
            ["Compare: the fee AND the exchange rate. A \"free\" transfer can have a bad rate – check above how much your money is worth.", "Use only licensed companies and official apps from the app store.", "Never share your password or SMS code with anyone, even someone who says they are from the company.", "Check the receiver's name and account number twice. Keep every receipt."],
            ["Ikumpara: ang fee AT ang exchange rate. Ang \"libreng\" padala ay puwedeng may mababang rate – tingnan sa itaas kung magkano ang halaga ng pera mo.", "Gamitin lang ang mga licensed na kompanya at opisyal na app mula sa app store.", "Huwag ibigay kahit kanino ang password o SMS code mo, kahit sabihin nilang taga-kompanya sila.", "I-check nang dalawang beses ang pangalan at account number ng tatanggap. Itago ang bawat resibo."],
            ["താരതമ്യം ചെയ്യുക: ഫീസും വിനിമയ നിരക്കും. \"സൗജന്യ\" ട്രാൻസ്ഫറിന് മോശം നിരക്ക് ഉണ്ടാകാം – നിങ്ങളുടെ പണത്തിന്റെ മൂല്യം മുകളിൽ പരിശോധിക്കുക.", "ലൈസൻസുള്ള കമ്പനികളും ആപ്പ് സ്റ്റോറിലെ ഔദ്യോഗിക ആപ്പുകളും മാത്രം ഉപയോഗിക്കുക.", "പാസ്‌വേഡോ SMS കോഡോ ആരുമായും പങ്കിടരുത്, കമ്പനിയിൽ നിന്നാണെന്ന് പറഞ്ഞാലും.", "സ്വീകർത്താവിന്റെ പേരും അക്കൗണ്ട് നമ്പറും രണ്ടുതവണ പരിശോധിക്കുക. എല്ലാ രസീതുകളും സൂക്ഷിക്കുക."],
            ["Сравнивайте комиссию И курс. «Бесплатный» перевод может иметь плохой курс – проверьте выше, сколько стоят ваши деньги.", "Пользуйтесь только лицензированными компаниями и официальными приложениями из магазина.", "Никогда никому не сообщайте пароль или SMS-код, даже если говорят, что звонят из компании.", "Дважды проверьте имя получателя и номер счёта. Сохраняйте все квитанции."]
        ),
    },
    {
        title: t("Videos: how to use the apps", "Videos: paano gamitin ang apps", "വീഡിയോകൾ: ആപ്പുകൾ എങ്ങനെ ഉപയോഗിക്കാം", "Видео: как пользоваться приложениями"),
        links: [
            { label: t("How to send money with Remitly", "Paano magpadala gamit ang Remitly", "Remitly ഉപയോഗിച്ച് പണം അയക്കുന്നത്", "Как отправить деньги через Remitly"), url: youtube("how to send money with Remitly app") },
            { label: t("How to use the Neema app", "Paano gamitin ang Neema app", "Neema ആപ്പ് എങ്ങനെ ഉപയോഗിക്കാം", "Как пользоваться приложением Neema"), url: youtube("Neema app Israel how to send money") },
            { label: t("How to use the myGMT app", "Paano gamitin ang myGMT app", "myGMT ആപ്പ് എങ്ങനെ ഉപയോഗിക്കാം", "Как пользоваться приложением myGMT"), url: youtube("myGMT app Israel how to send money") },
        ],
    },
];

// ── Payslips page (below the uploaded payslips) ─────────────────────

export const PAYSLIP_SECTIONS: InfoSection[] = [
    {
        title: t("Payslip, Excel or a list – keep them all", "Payslip, Excel o listahan – itago lahat", "ശമ്പള സ്ലിപ്പ്, എക്സൽ അല്ലെങ്കിൽ ലിസ്റ്റ് – എല്ലാം സൂക്ഷിക്കുക", "Расчётный лист, Excel или список – храните всё"),
        body: t(
            "Some caregivers get a payslip, others an Excel sheet or a list with their hours and salary. Upload whatever you get: it is explained in your language and kept safe here. A table of hours doesn't replace a payslip – your employer must still give you a payslip every month.",
            "May caregiver na nakakatanggap ng payslip, ang iba naman ay Excel o listahan ng oras at sahod. I-upload kung ano ang natatanggap mo: ipapaliwanag ito sa wika mo at itatago nang ligtas dito. Hindi kapalit ng payslip ang listahan ng oras – dapat ka pa ring bigyan ng employer ng payslip bawat buwan.",
            "ചില പരിചാരകർക്ക് ശമ്പള സ്ലിപ്പ് ലഭിക്കുന്നു, മറ്റുള്ളവർക്ക് മണിക്കൂറുകളും ശമ്പളവുമുള്ള എക്സൽ ഷീറ്റോ ലിസ്റ്റോ. ലഭിക്കുന്നതെന്തും അപ്‌ലോഡ് ചെയ്യുക: അത് നിങ്ങളുടെ ഭാഷയിൽ വിശദീകരിക്കുകയും ഇവിടെ സുരക്ഷിതമായി സൂക്ഷിക്കുകയും ചെയ്യും. മണിക്കൂറുകളുടെ പട്ടിക ശമ്പള സ്ലിപ്പിന് പകരമല്ല – തൊഴിലുടമ എല്ലാ മാസവും ശമ്പള സ്ലിപ്പ് നൽകണം.",
            "Кто-то получает расчётный лист, кто-то – таблицу Excel или список с часами и зарплатой. Загружайте то, что получаете: всё будет объяснено на вашем языке и сохранено здесь. Таблица часов не заменяет расчётный лист – работодатель всё равно обязан выдавать его каждый месяц."
        ),
    },
    {
        title: t("What a payslip must show", "Ano ang dapat nasa payslip", "ശമ്പള സ്ലിപ്പിൽ ഉണ്ടായിരിക്കേണ്ടത്", "Что должно быть в расчётном листе"),
        body: t(
            "Your employer must give you a payslip (tlush maskoret) with your salary every month. Keep every one: you may need them to claim your rights later.",
            "Dapat bigyan ka ng employer ng payslip (tlush maskoret) kasama ng sahod mo bawat buwan. Itago ang bawat isa: baka kailanganin mo ito para sa mga karapatan mo.",
            "എല്ലാ മാസവും ശമ്പളത്തോടൊപ്പം തൊഴിലുടമ നിങ്ങൾക്ക് ശമ്പള സ്ലിപ്പ് (തലൂഷ് മസ്കോറെത്) നൽകണം. എല്ലാം സൂക്ഷിക്കുക: പിന്നീട് അവകാശങ്ങൾ ചോദിക്കാൻ ആവശ്യമായേക്കാം.",
            "Работодатель обязан каждый месяц вместе с зарплатой выдавать расчётный лист (тлуш маскорет). Храните все: они могут понадобиться, чтобы потребовать свои права."
        ),
        bullets: list(
            ["The month, your name and passport number, and the employer's name", "Days and hours worked, rest days, vacation and sick days", "Gross salary (before deductions)", "Each deduction, with its name and amount", "Net salary (what you actually get)"],
            ["Ang buwan, pangalan at passport number mo, at pangalan ng employer", "Mga araw at oras ng trabaho, day off, bakasyon at sick days", "Gross salary (bago ang kaltas)", "Bawat kaltas, kasama ang pangalan at halaga", "Net salary (ang talagang natatanggap mo)"],
            ["മാസം, നിങ്ങളുടെ പേരും പാസ്‌പോർട്ട് നമ്പറും, തൊഴിലുടമയുടെ പേരും", "ജോലി ചെയ്ത ദിവസങ്ങളും മണിക്കൂറുകളും, വിശ്രമ ദിനങ്ങൾ, അവധി, അസുഖ അവധി", "മൊത്ത ശമ്പളം (കിഴിവുകൾക്ക് മുമ്പ്)", "ഓരോ കിഴിവും, പേരും തുകയും സഹിതം", "അറ്റ ശമ്പളം (നിങ്ങൾക്ക് യഥാർത്ഥത്തിൽ ലഭിക്കുന്നത്)"],
            ["Месяц, ваше имя и номер паспорта, имя работодателя", "Отработанные дни и часы, выходные, отпуск и больничные", "Зарплата брутто (до вычетов)", "Каждый вычет с названием и суммой", "Зарплата нетто (то, что вы получаете на руки)"]
        ),
    },
    {
        title: t("Deductions", "Mga kaltas", "കിഴിവുകൾ", "Вычеты"),
        bullets: list(
            ["Some deductions are by law, like National Insurance (Bituach Leumi) and health tax.", "Other deductions (for example for housing or extra costs) are allowed only within limits and if you agreed in writing.", "Your salary must not be below the minimum wage.", "Something looks wrong? Ask the Legal assistant, or call Kav LaOved: 03-6883766."],
            ["May mga kaltas na ayon sa batas, gaya ng National Insurance (Bituach Leumi) at health tax.", "Ang ibang kaltas (halimbawa para sa tirahan o dagdag na gastos) ay puwede lang sa limitadong halaga at kung pumayag ka nang nakasulat.", "Hindi dapat mas mababa sa minimum wage ang sahod mo.", "May mukhang mali? Magtanong sa Legal assistant, o tumawag sa Kav LaOved: 03-6883766."],
            ["ചില കിഴിവുകൾ നിയമപ്രകാരമാണ്, ദേശീയ ഇൻഷുറൻസ് (ബിറ്റുവാഹ് ലെയുമി), ആരോഗ്യ നികുതി എന്നിവ പോലെ.", "മറ്റ് കിഴിവുകൾ (ഉദാഹരണത്തിന് താമസത്തിനോ അധിക ചെലവുകൾക്കോ) പരിധിക്കുള്ളിൽ, നിങ്ങൾ രേഖാമൂലം സമ്മതിച്ചാൽ മാത്രം.", "നിങ്ങളുടെ ശമ്പളം മിനിമം വേതനത്തിൽ കുറയരുത്.", "എന്തെങ്കിലും തെറ്റായി തോന്നുന്നുണ്ടോ? ലീഗൽ അസിസ്റ്റന്റിനോട് ചോദിക്കുക, അല്ലെങ്കിൽ കാവ് ലഓവേദിനെ വിളിക്കുക: 03-6883766."],
            ["Некоторые вычеты положены по закону, например Битуах Леуми (нац. страхование) и налог на здоровье.", "Другие вычеты (например, за жильё или доп. расходы) допустимы только в пределах лимитов и при вашем письменном согласии.", "Зарплата не может быть ниже минимальной.", "Что-то кажется неправильным? Спросите юридического помощника или позвоните в Кав ЛаОвед: 03-6883766."]
        ),
        phones: [
            { number: "03-6883766", label: t("Kav LaOved (Tel Aviv)", "Kav LaOved (Tel Aviv)", "കാവ് ലഓവേദ് (ടെൽ അവീവ്)", "Кав ЛаОвед (Тель-Авив)") },
        ],
    },
];
