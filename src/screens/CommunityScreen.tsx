import * as React from "react";
import {
    View,
    Text,
    Pressable,
    ScrollView,
    TextInput,
    Linking,
    Image,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import TopBar from "../components/TopBar";
import LocationPicker, { useSavedLocation, ANYWHERE } from "../components/LocationPicker";
import CommunityMap, { mapsSearchUrl, mapsDirectionsUrl } from "../components/CommunityMap";
import CaregiversPanel from "../components/CaregiversPanel";
import PlacePhoto from "../components/PlacePhoto";
import PlaceInterest from "../components/PlaceInterest";
import AreaPlaces from "../components/AreaPlaces";
import { getPlaceSummary } from "../api/client";
import { COMMUNITY_T } from "../communityStrings";
import { showAlert } from "../api/platform";
import { getItem, setItem, removeItem } from "../api/storage";
import { useLang } from "../AppContext";
import {
    T,
    MapFilterId,
    SUPPORT_NETWORKS,
    INFLUENCERS,
    RELIGIOUS_PLACES,
    CardThumb,
} from "../translations";
import BottomNav from "../components/BottomNav";
import { tc, themedColors, themedStyles } from "../theme";

// ── Tokens ───────────────────────────────────────────────────────────
const Color = themedColors({
    aliceBlue: "#f3faff",
    blackPearl: "#071e27",
    endeavour: "#005dac",
    linkWater: "#cfe6f2",
    mako: "#414752",
    white: "#fff",
    silver: "rgba(193,198,212,0.3)",
    green: "#4caf50",
    lightGreen: "#e8f5e9",
    greenText: "#2e7d32",
    yellow: "#ffd600",
    lightYellow: "#fff8e1",
});


// ── Categories ("Find:") ──────────────────────────────────────────────
// Every category but "social" shows the map; "social" shows support groups and
// videos instead (examples until there are real links).
type Category = MapFilterId | "religious" | "social";
const CATEGORIES: { id: Category; emoji: string }[] = [
    { id: "caregivers", emoji: "👥" },
    { id: "clinics", emoji: "🏥" },
    { id: "taxis", emoji: "🚕" },
    { id: "atms", emoji: "🏧" },
    { id: "religious", emoji: "🙏" },
    { id: "social", emoji: "💬" },
];

// ════════════════════════════════════════════════════════════════════
type Props = { navigation?: any };

export default function CommunityScreen({ navigation }: Props) {
    const insets = useSafeAreaInsets();
    const { lang, user } = useLang();
    const t = T[lang];
    const [activeFilter, setActiveFilter] = React.useState<Category>("caregivers");
    const [searchText, setSearchText] = React.useState("");
    const [location, setLocation, locationLoaded] = useSavedLocation();

    const c = COMMUNITY_T[lang];

    // What the map shows: the chosen place, or e.g. "ATM near Ahuza, Haifa".
    const where = location?.city === ANYWHERE ? "Israel"
        : location?.city ? `${location.neighborhood ? `${location.neighborhood}, ` : ""}${location.city}, Israel` : "";
    const showsMap = activeFilter !== "social";
    const mapQuery = !where || !showsMap ? null
        : activeFilter === "caregivers" ? where
        : `${c.mapCategory[activeFilter]} near ${where}`;
    const categoryLabel = (id: Category) => (id === "religious" || id === "social" ? c[id] : t[id]);
    const searchMap = () => {
        const q = searchText.trim();
        if (q) Linking.openURL(mapsSearchUrl(where ? `${q} near ${where}` : `${q}, Israel`));
    };
    const demo = () => showAlert(c.demo, c.demoNoLink);
    // A card with its real link opens it; one without is still an example.
    const openOrDemo = (url?: string) => (url ? Linking.openURL(url) : demo());

    // "I want to go" counts per place (one request for all places).
    const [places, setPlaces] = React.useState<{ counts: Record<string, number>; mine: string[] }>({ counts: {}, mine: [] });
    const loadPlaces = React.useCallback(() => {
        getPlaceSummary().then(setPlaces).catch(() => {});
    }, []);
    React.useEffect(loadPlaces, [loadPlaces]);
    // Requests and connections (phone numbers) are in the Caregivers tab at the top.
    const scrollRef = React.useRef<ScrollView>(null);
    const goCaregivers = () => {
        setActiveFilter("caregivers");
        scrollRef.current?.scrollTo({ y: 0, animated: true });
    };
    // Bumped when an invitation is sent or answered on a place, so the Caregivers tab reloads.
    const [requestsVersion, setRequestsVersion] = React.useState(0);
    // "Open connection" on a place: the Caregivers tab opens that connection and we scroll to it.
    const [focus, setFocus] = React.useState<{ id: string } | null>(null);
    const panelY = React.useRef(0);
    const openConnection = (requestId: string) => {
        setActiveFilter("caregivers");
        setFocus({ id: requestId });
        // Up to the Caregivers tab right away; the panel then scrolls to the connection itself.
        scrollRef.current?.scrollTo({ y: Math.max(0, panelY.current - 12), animated: true });
    };

    // Bookmarked places, kept on this device for each account.
    const savedKey = `careconnect.savedPlaces.${user?.id}`;
    const [saved, setSaved] = React.useState<string[]>([]);
    React.useEffect(() => {
        setSaved([]);
        removeItem("careconnect.savedPlaces");   // was shared by every account on the device
        getItem(savedKey).then((v) => { try { if (v) setSaved(JSON.parse(v)); } catch { /* ignore */ } });
    }, [savedKey]);
    const toggleSaved = (id: string) => {
        const next = saved.includes(id) ? saved.filter((x) => x !== id) : [...saved, id];
        setSaved(next);
        setItem(savedKey, JSON.stringify(next));
    };

    return (
        <View style={[s.root, { paddingTop: insets.top }]}>

            {/* ── Top bar Real Conectada ── */}
            <TopBar title={t.navCommunity} navigation={navigation} />

            <ScrollView
                ref={scrollRef}
                style={s.scroll}
                contentContainerStyle={s.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {/* "Find:", the search (opens the map with what you typed) and the categories –
                    first on the page, the same in every category. The categories wrap, so all of them show. */}
                <View style={s.findHeader}>
                    <Text style={s.sectionTitle}>{c.findTitle}</Text>
                    <View style={s.searchRow}>
                        <TextInput
                            style={s.searchInput}
                            placeholder={t.communitySearch}
                            placeholderTextColor={Color.mako}
                            value={searchText}
                            onChangeText={setSearchText}
                            onSubmitEditing={searchMap}
                            returnKeyType="search"
                        />
                        <Pressable style={s.searchBtn} onPress={searchMap} accessibilityLabel={c.searchOnMap}>
                            <Text style={s.searchIcon}>🔍</Text>
                        </Pressable>
                    </View>
                    <View style={s.filterRow}>
                        {CATEGORIES.map(({ id, emoji }) => (
                            <Pressable
                                key={id}
                                style={[s.filterChip, activeFilter === id && s.filterChipActive]}
                                onPress={() => setActiveFilter(id)}
                                accessibilityRole="tab"
                                aria-selected={activeFilter === id}
                            >
                                <Text style={[s.filterChipText, activeFilter === id && s.filterChipTextActive]} numberOfLines={1}>
                                    {emoji} {categoryLabel(id)}
                                </Text>
                            </Pressable>
                        ))}
                    </View>
                </View>

                {/* Real map (free Google Maps embed) + where the user is */}
                {showsMap && (
                    <View style={s.mapContainer}>
                        <CommunityMap query={mapQuery} emptyText={c.pickCityFirst} openLabel={c.openMap} />
                        <LocationPicker value={location} onChange={setLocation} />
                    </View>
                )}

                {/* Clinics, taxis, ATMs, religious places: the real places of the chosen area (OpenStreetMap) */}
                {(activeFilter === "clinics" || activeFilter === "taxis" || activeFilter === "atms" || activeFilter === "religious") && (
                    <AreaPlaces category={activeFilter} categoryLabel={categoryLabel(activeFilter)} location={location} />
                )}

                {/* Caregivers: join the list, contact requests (no chat, no location) */}
                {activeFilter === "caregivers" && (
                    <View onLayout={(e) => { panelY.current = e.nativeEvent.layout.y; }}>
                        <CaregiversPanel
                            key={requestsVersion}
                            location={location}
                            // Nothing chosen on this device yet: start from the city on the caregivers list.
                            onProfileLocation={locationLoaded && !location ? setLocation : undefined}
                            focus={focus}
                            onFocusY={(y) => {
                                scrollRef.current?.scrollTo({ y: Math.max(0, panelY.current + y - 12), animated: true });
                                setFocus(null);
                            }}
                        />
                    </View>
                )}

                {/* Religious places: popular places to visit, alone or together */}
                {activeFilter === "religious" && (
                    <>
                        <Text style={s.sectionTitle}>{t.popularReligious}</Text>
                        <View style={s.religiousList}>
                            {RELIGIOUS_PLACES.map((place) => (
                                <View key={place.id} style={s.religiousCard}>
                                    {/* Image placeholder */}
                                    <PlacePhoto wiki={place.wiki} name={place.name} />
                                    <View style={s.religiousBody}>
                                        <View style={s.religiousTagRow}>
                                            <View style={[s.religiousTag, { backgroundColor: Color.lightYellow }]}>
                                                <Text style={[s.religiousTagText, { color: tc("#b45309") }]}>
                                                    {t.religiousSiteTag}
                                                </Text>
                                            </View>
                                            <Text style={s.religiousDistrict} numberOfLines={1}>
                                                {t[place.districtKey]}
                                            </Text>
                                            <Pressable style={s.bookmarkBtn} onPress={() => toggleSaved(place.id)} accessibilityLabel={saved.includes(place.id) ? c.saved : c.save}>
                                                <Text style={[s.bookmarkIcon, !saved.includes(place.id) && { opacity: 0.35 }]}>🔖</Text>
                                            </Pressable>
                                        </View>
                                        <Text style={s.religiousName}>{place.name}</Text>
                                        <Text style={s.religiousDesc}>{place.desc[lang]}</Text>
                                        <PlaceInterest
                                            placeKey={place.key}
                                            placeName={place.name.replace(/\s*\(.*\)$/, "")}
                                            count={places.counts[place.key] || 0}
                                            mine={places.mine.includes(place.key)}
                                            location={location}
                                            onChanged={loadPlaces}
                                            onRequestsChanged={() => setRequestsVersion((v) => v + 1)}
                                            onOpenConnection={openConnection}
                                            onChooseCity={goCaregivers}
                                        />
                                        <Pressable style={s.moovitBtn} onPress={() => Linking.openURL(mapsDirectionsUrl(place.name.replace(/\s*\(.*\)$/, "") + ", Israel"))}>
                                            <Text style={s.moovitIcon}>🚌</Text>
                                            <Text style={s.moovitText}>{c.directions}</Text>
                                        </Pressable>
                                    </View>
                                </View>
                            ))}
                        </View>
                    </>
                )}

                {/* Social networks: support groups and video channels (real links) */}
                {activeFilter === "social" && (
                    <>
                        <Text style={s.sectionTitle}>{t.localNetworks}</Text>
                        <View style={s.networkRow}>
                            {SUPPORT_NETWORKS.map((n) => (
                                <Pressable
                                    key={n.id}
                                    style={[s.networkCard, !n.url && s.demoCard, { backgroundColor: tc(n.bg) }]}
                                    onPress={() => openOrDemo(n.url)}
                                    accessibilityRole={n.url ? "link" : "button"}
                                >
                                    {!n.url && <Text style={s.demoBadge}>{c.demo}</Text>}
                                    {n.thumb ? (
                                        <View style={[s.networkThumb, n.thumb.bg ? { backgroundColor: n.thumb.bg } : null]}>
                                            <CardPicture thumb={n.thumb} />
                                        </View>
                                    ) : (
                                        <Text style={s.networkEmoji}>{n.emoji}</Text>
                                    )}
                                    <Text style={s.networkName}>{n.name}</Text>
                                    {n.about ? <Text style={s.networkAbout}>{n.about[lang]}</Text> : null}
                                    <Text style={s.networkType} numberOfLines={2}>{t[n.typeKey]}</Text>
                                </Pressable>
                            ))}
                        </View>

                        <Text style={s.sectionTitle}>{t.learnVideos}</Text>
                        <View style={s.influencerRow}>
                            {INFLUENCERS.map((item) => (
                                <Pressable
                                    key={item.id}
                                    style={[s.influencerCard, !item.url && s.demoCard]}
                                    onPress={() => openOrDemo(item.url)}
                                    accessibilityRole={item.url ? "link" : "button"}
                                >
                                    {!item.url && <Text style={s.demoBadge}>{c.demo}</Text>}
                                    <View style={[s.influencerThumb, item.thumb?.bg ? { backgroundColor: item.thumb.bg } : null]}>
                                        {item.thumb ? <CardPicture thumb={item.thumb} /> : null}
                                        <View style={item.thumb ? s.playBadge : s.playCircle}>
                                            <Text style={item.thumb ? s.playBadgeIcon : s.playIcon}>▶</Text>
                                        </View>
                                    </View>
                                    <Text style={s.influencerTitle}>{item.title[lang]}</Text>
                                    {item.about ? <Text style={s.influencerAbout}>{item.about[lang]}</Text> : null}
                                    <Text style={s.influencerAuthor} numberOfLines={2}>
                                        {item.author} • {item.platform}
                                    </Text>
                                </Pressable>
                            ))}
                        </View>
                    </>
                )}
            </ScrollView>

            {/* ── Bottom navigation (the same on every main page) ── */}
            <BottomNav active="Community" navigation={navigation} />
        </View>
    );
}

/** A card's picture, filling its box (see CardThumb). */
function CardPicture({ thumb }: { thumb: CardThumb }) {
    return (
        <View style={[s.thumbFill, { padding: thumb.pad ?? 0 }]}>
            <Image source={thumb.src} resizeMode={thumb.fit} style={s.thumbImg} accessibilityIgnoresInvertColors />
        </View>
    );
}

// ════════════════════════════════════════════════════════════════════
const s = themedStyles({
    root: { flex: 1, backgroundColor: Color.aliceBlue },
    scroll: { flex: 1 },
    scrollContent: { width: "100%", maxWidth: 720, alignSelf: "center", paddingHorizontal: 16, paddingTop: 12, paddingBottom: 40, gap: 12 },
    subheading: { fontSize: 13, color: Color.mako },
    searchRow: { flexDirection: "row", gap: 8, alignItems: "center" },
    searchInput: {
        flex: 1,
        backgroundColor: Color.white,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: Color.linkWater,
        paddingHorizontal: 14,
        paddingVertical: 10,
        fontSize: 13,
        color: Color.blackPearl,
    },
    searchBtn: {
        width: 42,
        height: 42,
        backgroundColor: Color.endeavour,
        borderRadius: 10,
        alignItems: "center",
        justifyContent: "center",
    },
    searchIcon: { fontSize: 18 },
    sectionTitle: { fontSize: 16, fontWeight: "700", color: Color.blackPearl, marginTop: 4 },
    // Two cards a line, like the videos below
    networkRow: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
    networkCard: { flexBasis: "40%", flexGrow: 1, borderRadius: 12, padding: 14, gap: 6, borderWidth: 1, borderColor: Color.linkWater },
    networkEmoji: { fontSize: 22 },
    networkThumb: { aspectRatio: 1.6, borderRadius: 8, overflow: "hidden", backgroundColor: Color.linkWater, marginBottom: 2 },
    networkName: { fontSize: 13, fontWeight: "700", color: Color.blackPearl, lineHeight: 18 },
    networkAbout: { fontSize: 12, color: Color.mako, lineHeight: 16 },
    networkType: { fontSize: 11, color: Color.mako },
    seeMoreCenter: { fontSize: 13, color: Color.endeavour, fontWeight: "600", textAlign: "center", paddingVertical: 8 },
    influencerRow: { flexDirection: "row", flexWrap: "wrap", rowGap: 18, columnGap: 12 },
    influencerCard: { flexBasis: "40%", flexGrow: 1, gap: 6 },
    influencerThumb: { height: 90, backgroundColor: Color.linkWater, borderRadius: 10, alignItems: "center", justifyContent: "center", overflow: "hidden" },
    thumbFill: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
    thumbImg: { width: "100%", height: "100%" },
    playCircle: { width: 36, height: 36, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.8)", alignItems: "center", justifyContent: "center" },
    playIcon: { fontSize: 14, color: Color.endeavour },
    // A small red play sign in the corner of a channel picture: it opens videos
    playBadge: { position: "absolute", right: 6, bottom: 6, width: 26, height: 18, borderRadius: 5, backgroundColor: "#e62117", alignItems: "center", justifyContent: "center" },
    playBadgeIcon: { fontSize: 9, color: "#fff" },
    influencerTitle: { fontSize: 13, fontWeight: "700", color: Color.blackPearl, lineHeight: 17 },
    influencerAbout: { fontSize: 12, color: Color.mako, lineHeight: 16 },
    influencerAuthor: { fontSize: 11, color: Color.mako },
    findHeader: { gap: 8 },
    filterRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
    filterChip: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: 20, borderWidth: 1, borderColor: Color.linkWater, backgroundColor: Color.white },
    filterChipActive: { backgroundColor: Color.endeavour, borderColor: Color.endeavour },
    filterChipText: { fontSize: 12, color: Color.mako, fontWeight: "500" },
    filterChipTextActive: { color: Color.white, fontWeight: "700" },
    mapContainer: { borderRadius: 12, overflow: "hidden", borderWidth: 1, borderColor: Color.linkWater, backgroundColor: Color.white },
    // Example cards without a real link yet.
    demoCard: { opacity: 0.75 },
    demoBadge: {
        alignSelf: "flex-start", fontSize: 10, fontWeight: "700", color: "#b45309", backgroundColor: "#fff8e1",
        borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2, overflow: "hidden", textTransform: "uppercase",
    },
    mapPlaceholder: { height: 160, backgroundColor: "#d4e8c2", alignItems: "center", justifyContent: "center", gap: 8 },
    mapEmoji: { fontSize: 40 },
    mapLabel: { fontSize: 14, color: Color.mako },
    locationBadge: { backgroundColor: Color.lightGreen, paddingHorizontal: 12, paddingVertical: 8, flexDirection: "row", gap: 6, alignItems: "flex-start" },
    locationDot: { fontSize: 10, color: Color.green, marginTop: 3 },
    locationText: { fontSize: 12, color: Color.greenText, flex: 1 },
    resultsList: { backgroundColor: Color.white, borderRadius: 12, borderWidth: 1, borderColor: Color.linkWater, overflow: "hidden" },
    resultItem: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: Color.linkWater },
    resultAvatar: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
    resultAvatarText: { fontSize: 16, color: Color.white, fontWeight: "700" },
    resultInfo: { flex: 1 },
    resultName: { fontSize: 14, fontWeight: "600", color: Color.blackPearl },
    resultDistance: { fontSize: 12, color: Color.mako },
    resultActionBtn: { backgroundColor: Color.endeavour, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 7, maxWidth: 130 },
    resultActionText: { fontSize: 12, color: Color.white, fontWeight: "600" },
    religiousList: { gap: 16 },
    religiousCard: { backgroundColor: Color.white, borderRadius: 12, borderWidth: 1, borderColor: Color.linkWater, overflow: "hidden" },
    religiousImage: { height: 120, backgroundColor: "#c8dfc8", alignItems: "center", justifyContent: "center" },
    religiousImageEmoji: { fontSize: 40 },
    religiousBody: { padding: 14, gap: 8 },
    religiousTagRow: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
    religiousTag: { borderRadius: 6, paddingHorizontal: 10, paddingVertical: 4 },
    religiousTagText: { fontSize: 11, fontWeight: "600" },
    religiousDistrict: { fontSize: 11, color: Color.mako, flex: 1 },
    bookmarkBtn: { padding: 4 },
    bookmarkIcon: { fontSize: 14 },
    religiousName: { fontSize: 16, fontWeight: "700", color: Color.blackPearl },
    religiousDesc: { fontSize: 13, color: Color.mako, lineHeight: 18 },
    moovitBtn: { backgroundColor: Color.endeavour, borderRadius: 8, paddingVertical: 10, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
    moovitIcon: { fontSize: 16 },
    moovitText: { fontSize: 14, color: Color.white, fontWeight: "600" },
}, {
    // Stays red with a white arrow in the dark look too, like the sign on YouTube
    playBadge: { backgroundColor: "#e62117" },
    playBadgeIcon: { color: "#fff" },
});