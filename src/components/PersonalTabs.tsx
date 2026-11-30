// ── PersonalTabs.tsx ─────────────────────────────────────────────────
// The top of the Personal page: choose Tasks or Journal. They are two screens
// ("Tasks", "Journal") shown as one page: switching replaces one with the
// other, without an animation (App.tsx), and the bottom bar's Personal button
// opens the one used last.
import * as React from "react";
import { View, Text, Pressable } from "react-native";
import { useLang } from "../AppContext";
import { T } from "../translations";
import { rememberPersonal } from "./BottomNav";
import { themedColors, themedStyles } from "../theme";

const Color = themedColors({
    aliceBlue: "#f3faff",
    white: "#fff",
    linkWater: "#cfe6f2",
    endeavour: "#005dac",
    mako: "#414752",
});

type Subject = "Tasks" | "Journal";

export default function PersonalTabs({ current, navigation }: { current: Subject; navigation: any }) {
    const { lang } = useLang();
    const t = T[lang];
    React.useEffect(() => rememberPersonal(current), [current]);

    const tab = (subject: Subject, emoji: string, label: string) => {
        const on = subject === current;
        return (
            <Pressable
                key={subject}
                style={[s.tab, on && s.tabOn]}
                onPress={() => !on && navigation.replace(subject)}
                accessibilityRole="tab"
                aria-selected={on}
            >
                <Text style={[s.tabText, on && s.tabTextOn]}>
                    {emoji} {label}
                </Text>
            </Pressable>
        );
    };

    return (
        <View style={s.bar}>
            <View style={s.tabs} accessibilityRole="tablist">
                {tab("Tasks", "📋", t.navTasks)}
                {tab("Journal", "📓", t.navJournal)}
            </View>
        </View>
    );
}

const s = themedStyles({
    bar: { width: "100%", maxWidth: 720, alignSelf: "center", paddingHorizontal: 16, paddingTop: 10, paddingBottom: 6 },
    tabs: {
        flexDirection: "row",
        backgroundColor: Color.white,
        borderWidth: 1,
        borderColor: Color.linkWater,
        borderRadius: 999,
        padding: 4,
        gap: 4,
    },
    tab: { flex: 1, alignItems: "center", paddingVertical: 9, borderRadius: 999 },
    tabOn: { backgroundColor: Color.endeavour },
    tabText: { fontSize: 15, fontWeight: "600", color: Color.mako },
    tabTextOn: { color: Color.white, fontWeight: "700" },
});
