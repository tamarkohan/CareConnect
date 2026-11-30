// ── AreaPlaces.tsx ───────────────────────────────────────────────────
// Under the community map: a list of the real places of the chosen category –
// clinics, taxis, ATMs and banks, or churches / temples / mosques – in the city
// or neighborhood chosen in "Where are you now?", nearest to its middle first,
// like the list in the Google Maps app. From OpenStreetMap through our server
// (GET /api/community/area-places), with Call, Map and Website buttons.
import * as React from "react";
import { View, Text, Pressable, ActivityIndicator, Linking } from "react-native";
import { useLang } from "../AppContext";
import { getAreaPlaces, AreaPlace } from "../api/client";
import { AREA_T, PlaceKind } from "../communityStrings";
import { UserLocation, ANYWHERE } from "./LocationPicker";
import { mapsSearchUrl } from "./CommunityMap";
import { themedColors, themedStyles } from "../theme";

const Color = themedColors({
    ink: "#071e27",
    muted: "#414752",
    blue: "#005dac",
    line: "#cfe6f2",
    white: "#fff",
    red: "#c62828",
    chip: "#dcebf7",
});

const KIND_EMOJI: Record<PlaceKind, string> = {
    hospital: "🏥", clinic: "🩺", doctors: "👩‍⚕️", taxi: "🚕", atm: "🏧", bank: "🏦",
    church: "⛪", mosque: "🕌", hindu: "🛕", buddhist: "☸️", sikh: "🪯", worship: "🙏", other: "📍",
};

type Category = "clinics" | "taxis" | "atms" | "religious";
// Lists already loaded, so going back to a category (or area) shows it at once.
const loaded = new Map<string, { area: string; places: AreaPlace[] }>();
const STILL_SEARCHING_AFTER_MS = 10000;
const fill = (text: string, values: Record<string, string>) => text.replace(/\{(\w+)\}/g, (_, k) => values[k] ?? "");

export default function AreaPlaces({ category, categoryLabel, location }: { category: Category; categoryLabel: string; location: UserLocation | null }) {
    const { lang } = useLang();
    const a = AREA_T[lang];
    const city = location?.city && location.city !== ANYWHERE ? location.city : "";
    const neighborhood = city ? location?.neighborhood ?? "" : "";
    // failed: why, when known (shown small, to help find the cause).
    const [state, setState] = React.useState<"loading" | { failed: string } | { area: string; places: AreaPlace[] }>("loading");
    const [attempt, setAttempt] = React.useState(0);
    const [slow, setSlow] = React.useState(false);

    React.useEffect(() => {
        if (!city) return;
        const key = `${category}|${city}|${neighborhood}`;
        const known = loaded.get(key);
        if (known) {
            setState(known);
            return;
        }
        let current = true;
        setState("loading");
        setSlow(false);
        const timer = setTimeout(() => current && setSlow(true), STILL_SEARCHING_AFTER_MS);
        getAreaPlaces(category, city, neighborhood)
            .then((r) => {
                loaded.set(key, r);
                if (current) setState(r);
            })
            .catch((err) => current && setState({ failed: err?.detail || (err?.status ? `${err.status} ${err.message}` : String(err?.message || "")) }));
        return () => {
            current = false;
            clearTimeout(timer);
        };
    }, [category, city, neighborhood, attempt]);

    if (!city) return <Text style={s.note}>{a.chooseCity}</Text>;
    if (state === "loading") {
        return (
            <View style={s.center}>
                <ActivityIndicator color={Color.blue} />
                <Text style={s.note}>{a.loading}</Text>
                {/* Say how long it may take – and, after a while, that it's still on it. */}
                <Text style={s.why}>{slow ? `⏳ ${a.stillSearching}` : a.firstTime}</Text>
            </View>
        );
    }
    if ("failed" in state) {
        return (
            <View style={s.center}>
                <Text style={s.note}>{a.failed}</Text>
                {state.failed ? <Text style={s.why}>({state.failed})</Text> : null}
                <Pressable style={s.btn} onPress={() => setAttempt((n) => n + 1)} accessibilityRole="button">
                    <Text style={s.btnText}>↻</Text>
                </Pressable>
            </View>
        );
    }

    const title = category === "religious"
        ? fill(a.religiousTitle, { area: state.area })
        : fill(a.listTitle, { what: categoryLabel, area: state.area });
    return (
        <View style={s.wrap}>
            <Text style={s.title}>
                {title} ({state.places.length})
            </Text>
            {state.places.length === 0 ? (
                <Text style={s.note}>{a.none}</Text>
            ) : (
                state.places.map((p) => (
                    <View key={p.id} style={s.card}>
                        <View style={s.headRow}>
                            <Text style={s.emoji}>{KIND_EMOJI[p.kind] ?? "📍"}</Text>
                            <View style={{ flex: 1 }}>
                                <Text style={s.name}>{p.name}</Text>
                                {p.localName ? <Text style={s.local}>{p.localName}</Text> : null}
                                <Text style={s.kind}>
                                    {a.kinds[p.kind] ?? a.kinds.other}
                                    {p.denomination ? ` · ${p.denomination.replace(/_/g, " ")}` : ""}
                                </Text>
                            </View>
                        </View>
                        {p.address ? <Text style={s.detail}>📍 {p.address}</Text> : null}
                        {p.openingHours ? <Text style={s.detail}>🕒 {p.openingHours}</Text> : null}
                        <View style={s.actions}>
                            {p.phone ? (
                                <Pressable style={s.btn} onPress={() => Linking.openURL(`tel:${p.phone!.replace(/[^\d+]/g, "")}`)} accessibilityRole="link">
                                    <Text style={s.btnText}>📞 {a.call}</Text>
                                </Pressable>
                            ) : null}
                            <Pressable
                                style={s.btn}
                                onPress={() => Linking.openURL(mapsSearchUrl(`${p.name}${p.address ? `, ${p.address}` : ""}, ${city}, Israel`))}
                                accessibilityRole="link"
                            >
                                <Text style={s.btnText}>🗺 {a.map}</Text>
                            </Pressable>
                            {p.website ? (
                                <Pressable style={s.btn} onPress={() => Linking.openURL(/^https?:/.test(p.website!) ? p.website! : `https://${p.website}`)} accessibilityRole="link">
                                    <Text style={s.btnText}>🌐 {a.website}</Text>
                                </Pressable>
                            ) : null}
                        </View>
                    </View>
                ))
            )}
            {/* OpenStreetMap's licence asks for this line. */}
            <Text style={s.source} onPress={() => Linking.openURL("https://www.openstreetmap.org/copyright")}>
                {a.source}
            </Text>
        </View>
    );
}

const s = themedStyles({
    wrap: { gap: 10 },
    center: { alignItems: "center", gap: 8, paddingVertical: 12 },
    title: { fontSize: 16, fontWeight: "700", color: Color.ink },
    note: { fontSize: 13, color: Color.muted, lineHeight: 18 },
    why: { fontSize: 11, color: Color.muted, textAlign: "center" },
    card: { backgroundColor: Color.white, borderRadius: 12, borderWidth: 1, borderColor: Color.line, padding: 12, gap: 6 },
    headRow: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
    emoji: { fontSize: 22 },
    name: { fontSize: 15, fontWeight: "700", color: Color.ink },
    local: { fontSize: 13, color: Color.muted },
    kind: { fontSize: 12, color: Color.blue, fontWeight: "600", marginTop: 2 },
    detail: { fontSize: 13, color: Color.muted, lineHeight: 18 },
    actions: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 2 },
    btn: { borderWidth: 1, borderColor: Color.line, backgroundColor: Color.chip, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
    btnText: { fontSize: 13, fontWeight: "600", color: Color.blue },
    source: { fontSize: 11, color: Color.muted, textAlign: "right", textDecorationLine: "underline" },
});
