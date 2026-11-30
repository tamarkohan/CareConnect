// ── WelcomeGuide.tsx ─────────────────────────────────────────────────
// One card that explains each button of the bottom navigation bar.
// - After an account's first sign-in: just the short texts, to keep it simple.
// - From Menu → App Guide: the same, with "More" for a few tips on each page.
// Tapping outside the card closes it, like the menu.
// Open/closed state lives in AppContext (guideOpen), so it is rendered once in App.tsx.
import * as React from "react";
import { Modal, View, Text, Pressable, ScrollView, StyleSheet } from "react-native";
import { useApp } from "../AppContext";
import { T } from "../translations";
import { GUIDE_T, GUIDE_DETAILS } from "../guideStrings";
import { reopenMenuNow } from "./TopBar";
import { themedColors, themedStyles } from "../theme";

const Color = themedColors({
    aliceBlue: "#f3faff",
    blackPearl: "#071e27",
    endeavour: "#005dac",
    linkWater: "#cfe6f2",
    mako: "#414752",
    white: "#fff",
});

// Same order and emojis as the bottom navigation bar on the screens.
// Personal is Tasks and Journal together: it shows both texts (and both sets of tips).
const ITEMS = [
    { id: "home", emoji: "🏠", nameKey: "navHome", texts: [["", "home"]] },
    { id: "translator", emoji: "🔤", nameKey: "navTranslator", texts: [["", "translator"]] },
    { id: "assistant", emoji: "⚖️", nameKey: "navAssistant", texts: [["", "assistant"]] },
    { id: "community", emoji: "👥", nameKey: "navCommunity", texts: [["", "community"]] },
    { id: "personal", emoji: "🗂️", nameKey: "navPersonal", texts: [["📋 ", "tasks"], ["📓 ", "journal"]] },
] as const;

export default function WelcomeGuide() {
    const { lang, user, guideOpen, setGuideOpen } = useApp();
    const t = T[lang];
    const g = GUIDE_T[lang];
    // Kept while the card fades out after closing, so it doesn't change on the way out.
    const mode = React.useRef(guideOpen);
    if (guideOpen) mode.current = guideOpen;
    const withTips = mode.current === "menu";
    const [openPage, setOpenPage] = React.useState<string | null>(null);   // the page whose tips show
    const close = () => {
        // Opened from the menu: back to the menu, still open.
        if (guideOpen === "menu") reopenMenuNow();
        setGuideOpen(null);
        setOpenPage(null);
    };

    return (
        <Modal visible={!!user && !!guideOpen} transparent animationType="fade" onRequestClose={close}>
            <View style={s.overlay}>
                {/* Tapping anywhere outside the card closes it. */}
                <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityRole="button" accessibilityLabel={g.gotIt} />
                <View style={s.card}>
                    <Text style={s.title}>{g.title}</Text>
                    <Text style={s.intro}>{g.intro}</Text>

                    <ScrollView style={s.list} contentContainerStyle={s.listContent}>
                        {ITEMS.map((item) => (
                            <View key={item.id} style={s.row}>
                                <View style={s.emojiBox}>
                                    <Text style={s.emoji}>{item.emoji}</Text>
                                </View>
                                <View style={s.rowText}>
                                    <Text style={s.name}>{t[item.nameKey]}</Text>
                                    {item.texts.map(([prefix, key]) => (
                                        <Text key={key} style={s.desc}>{prefix}{g[key]}</Text>
                                    ))}
                                    {withTips && openPage === item.id &&
                                        item.texts.flatMap(([, key]) => GUIDE_DETAILS[lang][key]).map((tip, i) => (
                                            <View key={i} style={s.tipRow}>
                                                <Text style={s.tipDot}>•</Text>
                                                <Text style={s.tipText}>{tip}</Text>
                                            </View>
                                        ))}
                                    {withTips && (
                                        <Pressable
                                            onPress={() => setOpenPage(openPage === item.id ? null : item.id)}
                                            hitSlop={6}
                                            accessibilityRole="button"
                                            aria-expanded={openPage === item.id}
                                        >
                                            <Text style={s.more}>{openPage === item.id ? g.less : g.more}</Text>
                                        </Pressable>
                                    )}
                                </View>
                            </View>
                        ))}
                    </ScrollView>

                    <Pressable style={s.btn} onPress={close} accessibilityRole="button">
                        <Text style={s.btnText}>{g.gotIt}</Text>
                    </Pressable>
                </View>
            </View>
        </Modal>
    );
}

const s = themedStyles({
    overlay: {
        flex: 1,
        backgroundColor: "rgba(7,30,39,0.45)",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
    },
    card: {
        width: "100%",
        maxWidth: 440,
        maxHeight: "90%",
        backgroundColor: Color.white,
        borderRadius: 16,
        padding: 20,
        gap: 8,
    },
    title: { fontSize: 20, fontWeight: "700", color: Color.blackPearl, textAlign: "center" },
    intro: { fontSize: 14, color: Color.mako, textAlign: "center", marginBottom: 4 },
    list: { flexGrow: 0 },
    listContent: { gap: 10, paddingVertical: 4 },
    row: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
    emojiBox: {
        width: 40,
        height: 40,
        borderRadius: 12,
        backgroundColor: Color.aliceBlue,
        borderWidth: 1,
        borderColor: Color.linkWater,
        alignItems: "center",
        justifyContent: "center",
    },
    emoji: { fontSize: 20 },
    rowText: { flex: 1, gap: 2 },
    name: { fontSize: 15, fontWeight: "700", color: Color.endeavour },
    desc: { fontSize: 13, lineHeight: 18, color: Color.mako },
    tipRow: { flexDirection: "row", gap: 6, marginTop: 4 },
    tipDot: { fontSize: 13, lineHeight: 18, color: Color.endeavour },
    tipText: { flex: 1, fontSize: 13, lineHeight: 18, color: Color.blackPearl },
    more: { fontSize: 13, fontWeight: "700", color: Color.endeavour, marginTop: 2 },
    btn: {
        marginTop: 8,
        backgroundColor: Color.endeavour,
        borderRadius: 12,
        paddingVertical: 12,
        alignItems: "center",
    },
    btnText: { color: Color.white, fontSize: 16, fontWeight: "700" },
});
