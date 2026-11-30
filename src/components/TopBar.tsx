// ── TopBar.tsx ───────────────────────────────────────────────────────
// Shared top bar used on every screen after Login.
// Shows: hamburger menu (left) · screen title (centre) · language picker (right)
// Both the menu drawer and language dropdown render as full-screen overlays
// so they always appear above the bottom nav on every screen.

import * as React from "react";
import {
    View,
    Text,
    Pressable,
    Modal,
    TouchableWithoutFeedback,
    ScrollView,
} from "react-native";
import { useIsFocused } from "@react-navigation/native";
import { useLang } from "../AppContext";
import { LANGUAGES, T } from "../translations";
import { BOT_T } from "../botStrings";
import { MENU_T } from "../menuStrings";
import { themedColors, themedStyles } from "../theme";

const Color = themedColors({
    aliceBlue: "#f3faff",
    blackPearl: "#071e27",
    endeavour: "#005dac",
    linkWater: "#cfe6f2",
    mako: "#414752",
    white: "#fff",
    red: "#c62828",
    lightRed: "#fff0f0",
});

type Props = {
    title: string;
    navigation?: any;
};

// Coming back from what was opened from the menu (Settings, Profile, the App Guide)
// shows the menu again, so the user is where they were.
let menuOnReturn = false;
const menuListeners = new Set<() => void>();
/** Leaving a page opened from the menu: the page underneath opens its menu when it shows. */
export const reopenMenuOnReturn = () => {
    menuOnReturn = true;
};
/** The App Guide (opened from the menu) was closed: open the menu on this page again. */
export const reopenMenuNow = () => {
    menuOnReturn = true;
    menuListeners.forEach((l) => l());
};

export default function TopBar({ title, navigation }: Props) {
    const { lang, setLang, signOut, user, setGuideOpen } = useLang();
    const b = BOT_T[lang];
    // Shown in the menu so testers know which account they are using: the phone
    // and the email, when both are on the account (Menu → Profile).
    const account = user
        ? user.isDemo
            ? [`${b.demoAccount} (123)`]
            : [user.phone, user.email].filter((x): x is string => !!x)
        : [b.guestAccount];
    const [showMenu, setShowMenu] = React.useState(false);
    const [showLangs, setShowLangs] = React.useState(false);
    const [confirmLogout, setConfirmLogout] = React.useState(false);
    const m = MENU_T[lang];

    // Only the page on screen opens its menu again (see reopenMenuOnReturn).
    const focused = useIsFocused();
    React.useEffect(() => {
        if (!focused) return;
        const takeMenu = () => {
            if (!menuOnReturn) return;
            menuOnReturn = false;
            setShowMenu(true);
        };
        takeMenu();
        menuListeners.add(takeMenu);
        return () => {
            menuListeners.delete(takeMenu);
        };
    }, [focused]);

    const t = T[lang];
    const currentLang = LANGUAGES.find((l) => l.code === lang)!;

    return (
        <>
            {/* ── Bar ── */}
            <View style={s.topBar}>
                <Pressable style={s.menuBtn} onPress={() => setShowMenu(true)}>
                    <Text style={s.menuIcon}>☰</Text>
                </Pressable>
                <Text style={s.title}>{title}</Text>
                <Pressable style={s.globeBtn} onPress={() => setShowLangs(true)}>
                    <Text style={s.globeIcon}>🌐</Text>
                </Pressable>
            </View>

            {/* ── Hamburger menu modal ── */}
            <Modal
                visible={showMenu}
                transparent
                animationType="fade"
                onRequestClose={() => setShowMenu(false)}
            >
                <TouchableWithoutFeedback onPress={() => setShowMenu(false)}>
                    <View style={s.overlay}>
                        {/* Stop touch from closing when tapping inside drawer */}
                        <TouchableWithoutFeedback>
                            <View style={s.menuDrawer}>
                                {/* Header */}
                                <View style={s.menuHeader}>
                                    <Text style={s.menuTitle}>{t.menu}</Text>
                                    <Pressable onPress={() => setShowMenu(false)} style={s.closeBtn}>
                                        <Text style={s.closeIcon}>✕</Text>
                                    </Pressable>
                                </View>

                                <View style={s.accountBox}>
                                    {user && <Text style={s.accountLabel}>{b.signedInAs}</Text>}
                                    {account.map((line) => (
                                        <Text key={line} style={s.accountValue}>{line}</Text>
                                    ))}
                                </View>

                                <View style={s.menuDivider} />

                                {/* Items */}
                                <Pressable
                                    style={s.menuItem}
                                    onPress={() => {
                                        setShowMenu(false);
                                        navigation?.navigate("Settings", { fromMenu: true });
                                    }}
                                >
                                    <Text style={s.menuItemIcon}>⚙</Text>
                                    <Text style={s.menuItemText}>{t.settings}</Text>
                                </Pressable>

                                <Pressable
                                    style={s.menuItem}
                                    onPress={() => {
                                        setShowMenu(false);
                                        navigation?.navigate("Profile", { fromMenu: true });
                                    }}
                                >
                                    <Text style={s.menuItemIcon}>👤</Text>
                                    <Text style={s.menuItemText}>{t.profile}</Text>
                                </Pressable>

                                <Pressable
                                    style={s.menuItem}
                                    onPress={() => {
                                        setShowMenu(false);
                                        // The guide to the bottom-nav buttons, with "More" tips for each page.
                                        setGuideOpen("menu");
                                    }}
                                >
                                    <Text style={s.menuItemIcon}>❓</Text>
                                    <Text style={s.menuItemText}>{t.appGuide}</Text>
                                </Pressable>

                                <View style={s.menuDivider} />

                                <Pressable
                                    style={s.menuItem}
                                    onPress={async () => {
                                        setShowMenu(false);
                                        // Signed in: ask first. (App.tsx shows the login screen after signing out.)
                                        if (user) setConfirmLogout(true);
                                        else await signOut();
                                    }}
                                >
                                    <Text style={[s.menuItemIcon, s.logoutIcon]}>↩</Text>
                                    <Text style={[s.menuItemText, s.logoutText]}>{user ? t.logout : b.signInMenu}</Text>
                                </Pressable>
                            </View>
                        </TouchableWithoutFeedback>
                    </View>
                </TouchableWithoutFeedback>
            </Modal>

            {/* ── "Log out?" ── */}
            <Modal visible={confirmLogout} transparent animationType="fade" onRequestClose={() => setConfirmLogout(false)}>
                <TouchableWithoutFeedback onPress={() => { setConfirmLogout(false); setShowMenu(true); }}>
                    <View style={[s.overlay, s.centered]}>
                        <TouchableWithoutFeedback>
                            <View style={s.confirmCard}>
                                <Text style={s.confirmTitle}>{m.logoutTitle}</Text>
                                <Text style={s.confirmText}>{m.logoutText}</Text>
                                <View style={s.confirmButtons}>
                                    <Pressable
                                        style={s.confirmCancel}
                                        onPress={() => { setConfirmLogout(false); setShowMenu(true); }}
                                        accessibilityRole="button"
                                    >
                                        <Text style={s.confirmCancelText}>{b.cancel}</Text>
                                    </Pressable>
                                    <Pressable
                                        style={s.confirmYes}
                                        onPress={async () => { setConfirmLogout(false); await signOut(); }}
                                        accessibilityRole="button"
                                    >
                                        <Text style={s.confirmYesText}>{m.logoutYes}</Text>
                                    </Pressable>
                                </View>
                            </View>
                        </TouchableWithoutFeedback>
                    </View>
                </TouchableWithoutFeedback>
            </Modal>

            {/* ── Language picker modal ── */}
            <Modal
                visible={showLangs}
                transparent
                animationType="fade"
                onRequestClose={() => setShowLangs(false)}
            >
                <TouchableWithoutFeedback onPress={() => setShowLangs(false)}>
                    <View style={s.overlay}>
                        <TouchableWithoutFeedback>
                            <View style={s.langPanel}>
                                <Text style={s.langPanelTitle}>Languages</Text>
                                <View style={s.langDivider} />
                                {LANGUAGES.map((l) => (
                                    <Pressable
                                        key={l.code}
                                        style={[
                                            s.langOption,
                                            l.code === lang && s.langOptionActive,
                                        ]}
                                        onPress={() => {
                                            setLang(l.code);
                                            setShowLangs(false);
                                        }}
                                    >
                                        <Text style={s.langGlobe}>🌐</Text>
                                        <Text
                                            style={[
                                                s.langOptionText,
                                                l.code === lang && s.langOptionTextActive,
                                            ]}
                                        >
                                            {l.nativeLabel}
                                        </Text>
                                    </Pressable>
                                ))}
                            </View>
                        </TouchableWithoutFeedback>
                    </View>
                </TouchableWithoutFeedback>
            </Modal>
        </>
    );
}

// ════════════════════════════════════════════════════════════════════
const s = themedStyles({
    topBar: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: 16,
        paddingVertical: 12,
        backgroundColor: Color.aliceBlue,
        borderBottomWidth: 1,
        borderBottomColor: Color.linkWater,
    },
    menuBtn: { padding: 4 },
    menuIcon: { fontSize: 20, color: Color.blackPearl },
    title: { fontSize: 18, fontWeight: "700", color: Color.endeavour },
    globeBtn: { padding: 4 },
    globeIcon: { fontSize: 20 },

    // ── Shared overlay ──
    overlay: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.35)",
        justifyContent: "center",
        alignItems: "center",
    },

    // ── Hamburger menu drawer ──
    menuDrawer: {
        width: 260,
        backgroundColor: Color.white,
        borderRadius: 16,
        paddingVertical: 8,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.2,
        shadowRadius: 16,
        elevation: 16,
    },
    menuHeader: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: 20,
        paddingVertical: 14,
    },
    menuTitle: { fontSize: 18, fontWeight: "700", color: Color.endeavour },
    // "Log out?"
    centered: { alignItems: "center", justifyContent: "center", padding: 24 },
    confirmCard: { width: "100%", maxWidth: 360, backgroundColor: Color.white, borderRadius: 16, padding: 20, gap: 10 },
    confirmTitle: { fontSize: 18, fontWeight: "700", color: Color.blackPearl },
    confirmText: { fontSize: 14, color: Color.mako, lineHeight: 20 },
    confirmButtons: { flexDirection: "row", justifyContent: "flex-end", gap: 10, marginTop: 6 },
    confirmCancel: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10 },
    confirmCancelText: { fontSize: 15, fontWeight: "600", color: Color.mako },
    confirmYes: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 10, backgroundColor: Color.red },
    confirmYesText: { fontSize: 15, fontWeight: "700", color: Color.white },
    closeBtn: { padding: 4 },
    closeIcon: { fontSize: 16, color: Color.mako },
    menuDivider: {
        height: 1,
        backgroundColor: Color.linkWater,
        marginHorizontal: 0,
        marginVertical: 4,
    },
    menuItem: {
        flexDirection: "row",
        alignItems: "center",
        gap: 14,
        paddingHorizontal: 20,
        paddingVertical: 14,
    },
    menuItemIcon: { fontSize: 18, width: 22, textAlign: "center" },
    menuItemText: { fontSize: 15, color: Color.blackPearl },
    logoutIcon: { color: Color.red },
    logoutText: { color: Color.red },

    // ── Language panel ──
    langPanel: {
        width: 240,
        backgroundColor: Color.white,
        borderRadius: 16,
        paddingVertical: 8,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.2,
        shadowRadius: 16,
        elevation: 16,
    },
    langPanelTitle: {
        fontSize: 16,
        fontWeight: "700",
        color: Color.blackPearl,
        paddingHorizontal: 20,
        paddingVertical: 12,
    },
    langDivider: {
        height: 1,
        backgroundColor: Color.linkWater,
        marginBottom: 4,
    },
    langOption: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        paddingHorizontal: 20,
        paddingVertical: 14,
        borderRadius: 0,
        borderWidth: 0,
    },
    langOptionActive: {
        borderWidth: 1.5,
        borderColor: Color.endeavour,
        borderRadius: 10,
        marginHorizontal: 8,
        paddingHorizontal: 12,
        backgroundColor: Color.aliceBlue,
    },
    langGlobe: { fontSize: 18 },
    langOptionText: { fontSize: 15, color: Color.blackPearl },
    langOptionTextActive: { color: Color.endeavour, fontWeight: "700" },
    accountBox: { paddingHorizontal: 16, paddingVertical: 10, gap: 2 },
    accountLabel: { fontSize: 11, color: Color.mako },
    accountValue: { fontSize: 14, color: Color.blackPearl, fontWeight: "600" },
});
