import * as React from "react";
import {
    ScrollView,
    Text,
    View,
    Pressable,
    Linking,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import TopBar from "../components/TopBar";
import NameEditor from "../components/NameEditor";
import { useLang } from "../AppContext";
import { T, LangCode } from "../translations";
import { NAME_T, nameIn } from "../nameStrings";
import BottomNav from "../components/BottomNav";
import ListenButton from "../components/ListenButton";
import { APP_SPEECH_LANG } from "../speech";
import { themedColors, themedStyles } from "../theme";

// ── Colour & style tokens (from your GlobalStyles) ──────────────────
const Color = themedColors({
    aliceBlue: "#f3faff",
    blackPearl: "#071e27",
    cinnamon: "#775800",
    creamBrulee: "#ffdfa0",
    goldenrod: "#f8bd2a",
    endeavour: "#005dac",
    linkWater: "#cfe6f2",
    mako: "#414752",
    white: "#fff",
    silver: "rgba(193,198,212,0.3)",
});

// ── Tool card data ───────────────────────────────────────────────────
// Each card opens its page: InfoScreen shows the content in infoPages.ts.
const TOOLS = [
    { id: "1", labelKey: "arrivalGuides" as const, emoji: "✈️", screen: "Info", params: { page: "arrival" } },
    { id: "2", labelKey: "safetyShelters" as const, emoji: "⚠️", screen: "Info", params: { page: "safety" } },
    { id: "3", labelKey: "migrationSupport" as const, emoji: "🌐", screen: "Info", params: { page: "migration" } },
    { id: "4", labelKey: "payslips" as const, emoji: "💵", screen: "Payslips" },
    { id: "5", labelKey: "publicTransport" as const, emoji: "🚌", screen: "Info", params: { page: "transport" } },
    { id: "6", labelKey: "remittanceApps" as const, emoji: "💲", screen: "Remittance" },
    { id: "7", labelKey: "faqElderly" as const, emoji: "📍", screen: "Info", params: { page: "faq" } },
    { id: "8", labelKey: "aboutUs" as const, emoji: "ℹ", screen: "Info", params: { page: "about" } },
];

// Tapping one calls the number directly. Kept in number order (100, 101, 102).
// All numbers are on the agency page.
const EMERGENCY = [
    { number: "100", emoji: "👮", label: { en: "Police", tl: "Pulis", ml: "പോലീസ്", ru: "Полиция", hi: "पुलिस", ta: "காவல்துறை", es: "Policía" } },
    { number: "101", emoji: "🚑", label: { en: "Ambulance", tl: "Ambulansya", ml: "ആംബുലൻസ്", ru: "Скорая", hi: "एम्बुलेंस", ta: "ஆம்புலன்ஸ்", es: "Ambulancia" } },
    { number: "102", emoji: "🚒", label: { en: "Fire", tl: "Bumbero", ml: "അഗ്നിശമനം", ru: "Пожарные", hi: "दमकल", ta: "தீயணைப்பு", es: "Bomberos" } },
] as const;

// Under the emergency numbers: free help with sexual harassment or assault, 24 hours
// (Israel's rape crisis centers; anyone may call either line). The page has more.
const HARASS_T: Record<LangCode, { title: string; woman: string; man: string; more: string }> = {
    en: { title: "Sexual harassment? Free help, 24 hours", woman: "a woman answers", man: "a man answers", more: "More ›" },
    tl: { title: "Sexual harassment? Libreng tulong, 24 oras", woman: "babae ang sasagot", man: "lalaki ang sasagot", more: "Higit pa ›" },
    ml: { title: "ലൈംഗിക അതിക്രമം? സൗജന്യ സഹായം, 24 മണിക്കൂറും", woman: "സ്ത്രീ മറുപടി നൽകും", man: "പുരുഷൻ മറുപടി നൽകും", more: "കൂടുതൽ ›" },
    ru: { title: "Домогательства? Бесплатная помощь круглосуточно", woman: "отвечает женщина", man: "отвечает мужчина", more: "Подробнее ›" },
    hi: { title: "यौन उत्पीड़न? मुफ़्त मदद, 24 घंटे", woman: "महिला जवाब देगी", man: "पुरुष जवाब देगा", more: "और जानें ›" },
    ta: { title: "பாலியல் துன்புறுத்தலா? இலவச உதவி, 24 மணி நேரமும்", woman: "பெண் பதிலளிப்பார்", man: "ஆண் பதிலளிப்பார்", more: "மேலும் ›" },
    es: { title: "¿Acoso sexual? Ayuda gratis, las 24 horas", woman: "contesta una mujer", man: "contesta un hombre", more: "Más ›" },
};

// Below it: scammers and hackers (caregivers told us they fear both). Check a message in the
// Translator (it warns when one looks like a scam), report one to 119, or read how to stay safe.
const SCAM_T: Record<LangCode, { title: string; check: string; checkWho: string; reportWho: string; more: string }> = {
    en: { title: "Scammers and hackers: stay safe", check: "Check a message", checkWho: "in the Translator", reportWho: "report a scam, 24 hours", more: "More ›" },
    tl: { title: "Mga scammer at hacker: mag-ingat", check: "Suriin ang message", checkWho: "sa Tagasalin", reportWho: "i-report ang scam, 24 oras", more: "Higit pa ›" },
    ml: { title: "തട്ടിപ്പുകാരും ഹാക്കർമാരും: സുരക്ഷിതരായിരിക്കുക", check: "മെസ്സേജ് പരിശോധിക്കുക", checkWho: "വിവർത്തകനിൽ", reportWho: "തട്ടിപ്പ് റിപ്പോർട്ട് ചെയ്യുക, 24 മണിക്കൂറും", more: "കൂടുതൽ ›" },
    ru: { title: "Мошенники и хакеры: как защититься", check: "Проверить сообщение", checkWho: "в Переводчике", reportWho: "сообщить о мошенничестве, круглосуточно", more: "Подробнее ›" },
    hi: { title: "धोखेबाज़ और हैकर: सुरक्षित रहें", check: "मैसेज जाँचें", checkWho: "अनुवादक में", reportWho: "धोखे की शिकायत, 24 घंटे", more: "और जानें ›" },
    ta: { title: "மோசடிக்காரர்களும் ஹேக்கர்களும்: பாதுகாப்பாக இருங்கள்", check: "மெசேஜைச் சரிபாருங்கள்", checkWho: "மொழிபெயர்ப்பில்", reportWho: "மோசடியைப் புகாரளிக்க, 24 மணி நேரமும்", more: "மேலும் ›" },
    es: { title: "Estafadores y hackers: cómo protegerte", check: "Revisar un mensaje", checkWho: "en el Traductor", reportWho: "denunciar una estafa, 24 horas", more: "Más ›" },
};

// ════════════════════════════════════════════════════════════════════
export default function HomeDashboard({ navigation }: any) {
    const insets = useSafeAreaInsets();
    const { lang, user } = useLang();
    const t = T[lang];
    // The user's name in the letters of the app language (रोहित in Hindi, ரோஹித் in Tamil…).
    const name = nameIn(user, lang);
    const [editingName, setEditingName] = React.useState(false);

    return (
        <View style={[s.root, { paddingTop: insets.top }]}>

            {/* ── Top app bar (with working hamburger + language picker) ── */}
            <TopBar title={t.appTitle} navigation={navigation} />

            {/* ── Scrollable content ── */}
            <ScrollView
                style={s.scroll}
                contentContainerStyle={s.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {/* Top: greeting (left), word of the day square (right) */}
                <View style={s.topRow}>
                    <View style={s.greetingCol}>
                        <Text style={s.greeting}>{name ? `${t.goodMorning}, ${name}` : t.goodMorning}</Text>
                        <Pressable onPress={() => setEditingName(true)} style={s.nameBtn} accessibilityRole="button">
                            <Text style={s.nameBtnText}>{name ? `✎ ${NAME_T[lang].changeName}` : `＋ ${NAME_T[lang].addName}`}</Text>
                        </Pressable>
                    </View>
                    <View style={s.wordCard}>
                        <Text style={s.wordLabel} numberOfLines={2}>{t.wordOfDay}</Text>
                        <Text style={s.hebrewWord}>תודה</Text>
                        <Text style={s.phonetic}>Toda</Text>
                        {/* The meaning, and 🔊 to hear it said in Hebrew (on one line, to keep the card small).
                            A phone without a Hebrew voice reads "Toda" in the app language's voice. */}
                        <View style={s.translationRow}>
                            <Text style={s.translation} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{t.thankYou}</Text>
                            <ListenButton
                                id="word-of-the-day"
                                text="תודה"
                                language="he-IL"
                                fallback={{ text: "Toda", language: APP_SPEECH_LANG[lang] }}
                                style={s.speakerBtn}
                            />
                        </View>
                    </View>
                </View>

                {/* Essential Tools heading */}
                <Text style={s.sectionTitle}>{t.essentialTools}</Text>

                {/* 2-column tool grid */}
                <View style={s.grid}>
                    {TOOLS.map((tool) => (
                        <Pressable key={tool.id} style={s.toolCard} onPress={() => navigation.navigate(tool.screen, tool.params)}>
                            <Text style={s.toolEmoji}>{tool.emoji}</Text>
                            <Text style={s.toolLabel}>{t[tool.labelKey]}</Text>
                        </Pressable>
                    ))}
                </View>

                {/* At the bottom: My Agency + one-tap emergency calls */}
                <View style={s.quickRow}>
                    <Pressable
                        style={[s.quickBtn, s.agencyBtn]}
                        onPress={() => navigation.navigate("Info", { page: "agency" })}
                        accessibilityRole="button"
                    >
                        <Text style={s.quickEmoji}>🏢</Text>
                        <Text style={s.agencyLabel} numberOfLines={2}>{t.myAgency}</Text>
                    </Pressable>
                    {EMERGENCY.map((e) => (
                        <Pressable
                            key={e.number}
                            style={[s.quickBtn, s.emergencyBtn]}
                            onPress={() => Linking.openURL(`tel:${e.number}`)}
                            accessibilityRole="button"
                            accessibilityLabel={`${e.label[lang]} ${e.number}`}
                        >
                            <Text style={s.quickEmoji}>{e.emoji}</Text>
                            <Text style={s.emergencyNumber}>{e.number}</Text>
                            <Text style={s.emergencyLabel} numberOfLines={1}>{e.label[lang]}</Text>
                        </Pressable>
                    ))}
                </View>

                {/* Sexual harassment: call a rape crisis center at once, or read what to do */}
                <View style={s.helpCard}>
                    <Pressable
                        style={s.helpHead}
                        onPress={() => navigation.navigate("Info", { page: "harassment" })}
                        accessibilityRole="button"
                    >
                        <Text style={s.helpTitle}>🛡️ {HARASS_T[lang].title}</Text>
                        <Text style={s.helpMore}>{HARASS_T[lang].more}</Text>
                    </Pressable>
                    <View style={s.helpCalls}>
                        {([["1202", HARASS_T[lang].woman], ["1203", HARASS_T[lang].man]] as const).map(([number, who]) => (
                            <Pressable
                                key={number}
                                style={s.helpCall}
                                onPress={() => Linking.openURL(`tel:${number}`)}
                                accessibilityRole="button"
                                accessibilityLabel={`${number} – ${who}`}
                            >
                                <Text style={s.helpNumber}>📞 {number}</Text>
                                <Text style={s.helpWho} numberOfLines={1}>{who}</Text>
                            </Pressable>
                        ))}
                    </View>
                </View>

                {/* Scammers and hackers: check a message in the Translator, report to 119, or read more */}
                <View style={s.scamCard}>
                    <Pressable
                        style={s.helpHead}
                        onPress={() => navigation.navigate("Info", { page: "scams" })}
                        accessibilityRole="button"
                    >
                        <Text style={s.scamTitle}>🔒 {SCAM_T[lang].title}</Text>
                        <Text style={s.scamMore}>{SCAM_T[lang].more}</Text>
                    </Pressable>
                    <View style={s.helpCalls}>
                        <Pressable
                            style={s.scamBtn}
                            onPress={() => navigation.navigate("Translator", { open: "type" })}
                            accessibilityRole="button"
                            accessibilityLabel={`${SCAM_T[lang].check} – ${SCAM_T[lang].checkWho}`}
                        >
                            <Text style={s.scamBtnText} numberOfLines={1}>🔍 {SCAM_T[lang].check}</Text>
                            <Text style={s.helpWho} numberOfLines={1}>{SCAM_T[lang].checkWho}</Text>
                        </Pressable>
                        <Pressable
                            style={s.scamBtn}
                            onPress={() => Linking.openURL("tel:119")}
                            accessibilityRole="button"
                            accessibilityLabel={`119 – ${SCAM_T[lang].reportWho}`}
                        >
                            <Text style={s.scamBtnText}>📞 119</Text>
                            <Text style={s.helpWho} numberOfLines={1}>{SCAM_T[lang].reportWho}</Text>
                        </Pressable>
                    </View>
                </View>
            </ScrollView>

            <NameEditor visible={editingName} onClose={() => setEditingName(false)} />

            {/* ── Bottom navigation (the same on every main page) ── */}
            <BottomNav active="Home" navigation={navigation} />

        </View>
    );
}

// ════════════════════════════════════════════════════════════════════
const s = themedStyles({
    root: {
        flex: 1,
        backgroundColor: Color.aliceBlue,
    },

    // Scroll
    scroll: { flex: 1 },
    scrollContent: {
        // On a laptop the page stays phone-width in the middle instead of
        // stretching the buttons across the whole screen.
        width: "100%",
        maxWidth: 640,
        alignSelf: "center",
        paddingHorizontal: 16,
        paddingTop: 12,
        paddingBottom: 40,
        // Tight enough that the agency / 100 / 101 / 102 row at the bottom shows above the bar on a phone.
        gap: 12,
    },

    // Top row
    topRow: { flexDirection: "row", alignItems: "stretch", gap: 12 },
    greetingCol: { flex: 1, justifyContent: "flex-start", alignItems: "flex-start", gap: 8 },
    greeting: {
        fontSize: 24,
        fontWeight: "700",
        color: Color.blackPearl,
        lineHeight: 28,
        marginTop: -2,   // line the top of the text up with the word-of-the-day card
    },
    nameBtn: {
        borderWidth: 1,
        borderColor: Color.linkWater,
        backgroundColor: Color.white,
        borderRadius: 9999,
        paddingHorizontal: 10,
        paddingVertical: 4,
    },
    nameBtnText: { fontSize: 12, fontWeight: "600", color: Color.endeavour },

    // Word of the Day (square)
    wordCard: {
        width: 118,
        minHeight: 112,
        backgroundColor: Color.creamBrulee,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: Color.goldenrod,
        alignItems: "center",
        justifyContent: "center",
        padding: 8,
    },
    wordLabel: {
        fontSize: 9,
        fontWeight: "700",
        color: Color.cinnamon,
        textTransform: "uppercase",
        letterSpacing: 0.4,
        textAlign: "center",
    },
    hebrewWord: { fontSize: 26, fontWeight: "700", color: Color.cinnamon, marginTop: 2 },
    phonetic: { fontSize: 12, fontStyle: "italic", color: "rgba(119,88,0,0.8)" },
    translationRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2, maxWidth: "100%" },
    translation: { fontSize: 13, fontWeight: "600", color: Color.cinnamon, flexShrink: 1 },
    // Next to the meaning, so it never covers the text.
    speakerBtn: { width: 26, height: 26, borderRadius: 13 },

    // Section title
    sectionTitle: {
        fontSize: 18,
        fontWeight: "700",
        color: Color.blackPearl,
    },

    // Quick row (agency + emergency numbers): 4 equal small buttons
    quickRow: { flexDirection: "row", gap: 8, marginTop: 2 },
    quickBtn: {
        flex: 1,
        height: 78,
        borderRadius: 12,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 4,
        gap: 2,
    },
    quickEmoji: { fontSize: 20 },
    agencyBtn: { backgroundColor: Color.white, borderWidth: 1, borderColor: Color.linkWater },
    agencyLabel: { fontSize: 12, fontWeight: "700", color: Color.endeavour, textAlign: "center" },
    emergencyBtn: { backgroundColor: Color.white, borderWidth: 1, borderColor: "#f3c4c4" },
    emergencyNumber: { fontSize: 18, fontWeight: "800", color: "#c62828" },
    emergencyLabel: { fontSize: 11, fontWeight: "600", color: Color.mako },
    helpCard: { backgroundColor: "#f6efff", borderWidth: 1, borderColor: "#dcc8f5", borderRadius: 14, padding: 10, gap: 8 },
    helpHead: { flexDirection: "row", alignItems: "center", gap: 8 },
    helpTitle: { flex: 1, fontSize: 14, fontWeight: "700", color: "#4a2a7a" },
    helpMore: { fontSize: 13, fontWeight: "700", color: "#6b3fb0" },
    helpCalls: { flexDirection: "row", gap: 8 },
    helpCall: { flex: 1, backgroundColor: Color.white, borderWidth: 1, borderColor: "#dcc8f5", borderRadius: 10, paddingVertical: 6, alignItems: "center" },
    helpNumber: { fontSize: 16, fontWeight: "800", color: "#4a2a7a" },
    helpWho: { fontSize: 11, fontWeight: "600", color: Color.mako },
    scamCard: { backgroundColor: "#fff5e6", borderWidth: 1, borderColor: "#f2d3a2", borderRadius: 14, padding: 10, gap: 8 },
    scamTitle: { flex: 1, fontSize: 14, fontWeight: "700", color: "#6e4300" },
    scamMore: { fontSize: 13, fontWeight: "700", color: "#9a5b00" },
    scamBtn: { flex: 1, backgroundColor: Color.white, borderWidth: 1, borderColor: "#f2d3a2", borderRadius: 10, paddingVertical: 6, paddingHorizontal: 4, alignItems: "center" },
    scamBtnText: { fontSize: 14, fontWeight: "800", color: "#6e4300" },

    // Tool grid
    grid: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 10,
    },
    toolCard: {
        // Two columns that always fill the row exactly (any screen width).
        flexBasis: "40%",
        flexGrow: 1,
        backgroundColor: Color.white,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: Color.linkWater,
        paddingHorizontal: 14,
        paddingVertical: 10,
        gap: 4,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 1,
    },
    toolEmoji: { fontSize: 22 },
    toolLabel: {
        fontSize: 14,
        fontWeight: "700",
        color: Color.blackPearl,
        lineHeight: 18,
    },

});