// ── BottomNav.tsx ────────────────────────────────────────────────────
// The bar at the bottom of the main pages, the same on every one of them:
// Translator, Assistant, Home (in the middle, bigger), Community, Personal.
// Personal is Tasks and Journal together; it opens the one used last.
import * as React from "react";
import { View, Text, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLang } from "../AppContext";
import { T } from "../translations";
import { themedColors, themedStyles } from "../theme";

const Color = themedColors({
    aliceBlue: "#f3faff",
    linkWater: "#cfe6f2",
    endeavour: "#005dac",
    mako: "#414752",
    selected: "#dcebf7",
});

export type NavPage = "Home" | "Translator" | "Assistant" | "Community" | "Personal";

// The Personal subject used last ("Tasks" or "Journal"), so Personal opens it again.
let lastPersonal: "Tasks" | "Journal" = "Tasks";
export const rememberPersonal = (page: "Tasks" | "Journal") => {
    lastPersonal = page;
};

const ITEMS = [
    { page: "Translator", emoji: "🔤", labelKey: "navTranslator" },
    { page: "Assistant", emoji: "⚖️", labelKey: "navAssistant" },
    { page: "Home", emoji: "🏠", labelKey: "navHome" },
    { page: "Community", emoji: "👥", labelKey: "navCommunity" },
    { page: "Personal", emoji: "🗂️", labelKey: "navPersonal" },
] as const;

export default function BottomNav({ active, navigation }: { active: NavPage; navigation: any }) {
    const insets = useSafeAreaInsets();
    const { lang } = useLang();
    const t = T[lang];

    const go = (page: NavPage) => {
        if (page === active) return;
        navigation?.navigate(page === "Personal" ? lastPersonal : page);
    };

    return (
        <View style={[s.bar, { paddingBottom: 10 + insets.bottom }]}>
            {ITEMS.map((item) => {
                const isActive = item.page === active;
                const label = t[item.labelKey];
                if (item.page === "Home") {
                    return (
                        <Pressable
                            key={item.page}
                            style={s.homeItem}
                            onPress={() => go("Home")}
                            accessibilityRole="button"
                            accessibilityLabel={label}
                            aria-current={isActive ? "page" : undefined}
                        >
                            <View style={[s.homeCircle, isActive && s.homeCircleActive]}>
                                <Text style={s.homeEmoji}>{item.emoji}</Text>
                            </View>
                            <Text style={[s.label, s.homeLabel, isActive && s.labelActive]} numberOfLines={1}>
                                {label}
                            </Text>
                        </Pressable>
                    );
                }
                return (
                    <Pressable
                        key={item.page}
                        style={[s.item, isActive && s.itemActive]}
                        onPress={() => go(item.page)}
                        accessibilityRole="button"
                        accessibilityLabel={label}
                        aria-current={isActive ? "page" : undefined}
                    >
                        <Text style={s.emoji}>{item.emoji}</Text>
                        <Text
                            style={[s.label, isActive && s.labelActive]}
                            numberOfLines={1}
                            adjustsFontSizeToFit
                            minimumFontScale={0.75}
                        >
                            {label}
                        </Text>
                    </Pressable>
                );
            })}
        </View>
    );
}

const HOME_SIZE = 60;

const s = themedStyles({
    bar: {
        flexDirection: "row",
        alignItems: "flex-end",
        backgroundColor: Color.aliceBlue,
        borderTopWidth: 1,
        borderTopColor: Color.linkWater,
        paddingTop: 8,
        paddingHorizontal: 4,
        zIndex: 10,
        overflow: "visible",
    },
    item: { flex: 1, alignItems: "center", gap: 2, paddingVertical: 4, marginHorizontal: 2 },
    // The current page gets a shaded pill, so it's clear where you are.
    itemActive: { backgroundColor: Color.selected, borderRadius: 12 },
    emoji: { fontSize: 20 },
    label: { fontSize: 10, color: Color.mako },
    labelActive: { color: Color.endeavour, fontWeight: "700" },
    // Home: a bigger round button in the middle, raised above the bar.
    homeItem: { flex: 1.2, alignItems: "center", gap: 2, paddingBottom: 4 },
    homeCircle: {
        width: HOME_SIZE,
        height: HOME_SIZE,
        borderRadius: HOME_SIZE / 2,
        marginTop: -30,
        backgroundColor: Color.endeavour,
        borderWidth: 4,
        borderColor: Color.aliceBlue,
        alignItems: "center",
        justifyContent: "center",
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.18,
        shadowRadius: 6,
        elevation: 6,
    },
    homeCircleActive: { borderColor: Color.selected },
    homeEmoji: { fontSize: 28 },
    homeLabel: { fontSize: 11, fontWeight: "600" },
});
