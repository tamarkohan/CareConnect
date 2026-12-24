// ── HealthGoals.tsx ──────────────────────────────────────────────────
// "Health goals today" at the top of the Tasks page: glasses of water, steps and
// minutes of exercise, each with a daily goal the user chooses (or turns off),
// and the week at a glance.
//
// Kept on the device, for each account (like the reminder setting): a counter of
// today needs no server, works without a connection, and stays private. Steps are
// typed in (or added 1,000 at a time): a web page can't read the phone's step counter.
import * as React from "react";
import { View, Text, Pressable, TextInput } from "react-native";
import { LangCode, WEEKDAYS_SHORT } from "../translations";
import { HEALTH_T } from "../healthStrings";
import { fill } from "../pageStrings";
import { getItem, setItem } from "../api/storage";
import { themedColors, themedStyles } from "../theme";

const Color = themedColors({
    white: "#fff",
    blackPearl: "#071e27",
    endeavour: "#005dac",
    linkWater: "#cfe6f2",
    mako: "#414752",
    lightBlue: "#e8f4ff",
    track: "#e6eef5",
    water: "#1e88e5",
    steps: "#2e7d32",
    exercise: "#ef6c00",
    done: "#2e7d32",
    doneBg: "#e8f5e9",
    partial: "#f0b429",
});

type Kind = "water" | "steps" | "exercise";
type Goals = Record<Kind, number>;          // 0 = off
type Day = Record<Kind, number>;
type Saved = { goals: Goals; days: Record<string, Day> };

const KINDS: Kind[] = ["water", "steps", "exercise"];
const ICON: Record<Kind, string> = { water: "💧", steps: "🚶", exercise: "🏃" };
const DEFAULT_GOALS: Goals = { water: 8, steps: 6000, exercise: 30 };
const CHOICES: Record<Kind, number[]> = {
    water: [6, 8, 10, 12],
    steps: [4000, 6000, 8000, 10000],
    exercise: [15, 30, 45, 60],
};
const STEP_ADD = 1000;
const MINUTES_ADD = 10;
const MAX: Record<Kind, number> = { water: 30, steps: 100_000, exercise: 600 };
const DAYS_KEPT = 21;
const EMPTY_DAY: Day = { water: 0, steps: 0, exercise: 0 };
const storageKey = (userId: string) => `careconnect.health.${userId}`;

/** "YYYY-MM-DD" in the user's own day (as the tasks use). */
const dayOf = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

const LOCALE: Record<LangCode, string> = { en: "en-US", tl: "en-US", ml: "en-IN", ru: "ru-RU", hi: "en-IN", ta: "en-IN", es: "es-ES" };
/** 6000 → "6,000" / "6.000" / "6 000", as the language writes it. */
function num(n: number, lang: LangCode) {
    try {
        return new Intl.NumberFormat(LOCALE[lang], { useGrouping: true }).format(n);
    } catch {
        return String(n);
    }
}

function parse(raw: string | null): Saved {
    try {
        const s = raw ? JSON.parse(raw) : null;
        const goals = { ...DEFAULT_GOALS };
        for (const k of KINDS) if (typeof s?.goals?.[k] === "number" && s.goals[k] >= 0) goals[k] = s.goals[k];
        return { goals, days: s?.days && typeof s.days === "object" ? s.days : {} };
    } catch {
        return { goals: { ...DEFAULT_GOALS }, days: {} };
    }
}

/** Every goal that is on was reached that day (none on: no). */
const allReached = (day: Day | undefined, goals: Goals) =>
    KINDS.some((k) => goals[k] > 0) && KINDS.every((k) => !goals[k] || (day?.[k] ?? 0) >= goals[k]);

type Props = { lang: LangCode; userId: string; now: Date };

export default function HealthGoals({ lang, userId, now }: Props) {
    const h = HEALTH_T[lang] ?? HEALTH_T.en;
    const [saved, setSaved] = React.useState<Saved | null>(null);   // null = loading
    const [editingGoals, setEditingGoals] = React.useState(false);
    const [typingSteps, setTypingSteps] = React.useState<string | null>(null);   // null = not typing
    const key = storageKey(userId);

    React.useEffect(() => {
        let live = true;
        setSaved(null);
        getItem(key)
            .then((raw) => live && setSaved(parse(raw)))
            .catch(() => live && setSaved(parse(null)));
        return () => {
            live = false;
        };
    }, [key]);

    const today = dayOf(now);
    const change = (next: Saved) => {
        // Only the last three weeks are kept.
        const oldest = dayOf(addDays(now, -DAYS_KEPT));
        const days = Object.fromEntries(Object.entries(next.days).filter(([d]) => d >= oldest));
        const value = { goals: next.goals, days };
        setSaved(value);
        setItem(key, JSON.stringify(value)).catch(() => {});
    };
    if (!saved) return null;

    const { goals } = saved;
    const day: Day = { ...EMPTY_DAY, ...saved.days[today] };
    const setCount = (kind: Kind, value: number) =>
        change({ ...saved, days: { ...saved.days, [today]: { ...day, [kind]: Math.max(0, Math.min(MAX[kind], Math.round(value))) } } });
    const setGoal = (kind: Kind, value: number) => change({ ...saved, goals: { ...goals, [kind]: value } });

    const anyOn = KINDS.some((k) => goals[k] > 0);
    const doneToday = allReached(day, goals);
    // Days in a row with every goal reached, up to today (or yesterday, while today is still going).
    let streak = 0;
    for (let i = doneToday ? 0 : 1; i < DAYS_KEPT; i++) {
        if (!allReached(saved.days[dayOf(addDays(now, -i))], goals)) break;
        streak++;
    }

    const saveTypedSteps = () => {
        const n = Number((typingSteps ?? "").replace(/\D/g, ""));
        if (typingSteps !== null && typingSteps.trim() !== "" && Number.isFinite(n)) setCount("steps", n);
        setTypingSteps(null);
    };

    const valueText = (kind: Kind) => {
        const n = day[kind];
        const goal = goals[kind];
        if (kind === "water") return fill(h.glassesOf, { n: String(n), goal: String(goal) });
        if (kind === "exercise") return fill(h.minutesOf, { n: String(n), goal: String(goal) });
        return `${num(n, lang)} / ${num(goal, lang)}`;
    };
    const name: Record<Kind, string> = { water: h.water, steps: h.steps, exercise: h.exercise };
    const unit: Record<Kind, string> = { water: h.glassesUnit, steps: h.steps, exercise: h.minutesUnit };

    // ── Choosing the goals ──
    if (editingGoals) {
        return (
            <View style={s.card}>
                <Text style={s.title}>{h.settingsTitle}</Text>
                {KINDS.map((kind) => (
                    <View key={kind} style={s.settingRow}>
                        <Text style={s.settingName}>
                            {ICON[kind]} {name[kind]}
                            {kind !== "steps" ? <Text style={s.settingUnit}> ({unit[kind]})</Text> : null}
                        </Text>
                        <View style={s.chips}>
                            {[0, ...CHOICES[kind]].map((value) => {
                                const on = goals[kind] === value;
                                return (
                                    <Pressable
                                        key={value}
                                        style={[s.chip, on && s.chipOn]}
                                        onPress={() => setGoal(kind, value)}
                                        accessibilityRole="radio"
                                        aria-checked={on}
                                        accessibilityLabel={`${name[kind]}: ${value ? `${num(value, lang)} ${unit[kind]}` : h.off}`}
                                    >
                                        <Text style={[s.chipText, on && s.chipTextOn]}>{value ? num(value, lang) : h.off}</Text>
                                    </Pressable>
                                );
                            })}
                        </View>
                        {kind === "water" ? <Text style={s.tip}>{h.waterTip}</Text> : null}
                        {kind === "steps" ? <Text style={s.tip}>{h.stepsHint}</Text> : null}
                    </View>
                ))}
                <View style={s.settingFoot}>
                    <Text style={s.tip}>🔒 {h.savedHere}</Text>
                    <Pressable style={s.primaryBtn} onPress={() => setEditingGoals(false)} accessibilityRole="button">
                        <Text style={s.primaryBtnText}>{h.close}</Text>
                    </Pressable>
                </View>
            </View>
        );
    }

    // ── Today ──
    return (
        <View style={s.card}>
            <View style={s.head}>
                <Text style={s.title}>💪 {h.title}</Text>
                <Pressable onPress={() => setEditingGoals(true)} hitSlop={8} accessibilityRole="button">
                    <Text style={s.link}>{h.goals}</Text>
                </Pressable>
            </View>

            {!anyOn ? <Text style={s.tip}>{h.noGoals}</Text> : null}
            {doneToday ? (
                <Text style={s.allDone}>{h.allDone}</Text>
            ) : streak >= 2 ? (
                <Text style={s.streak}>{fill(h.streak, { n: String(streak) })}</Text>
            ) : null}

            {KINDS.filter((k) => goals[k] > 0).map((kind) => {
                const reached = day[kind] >= goals[kind];
                const part = Math.min(1, day[kind] / goals[kind]);
                return (
                    <View key={kind} style={s.goalRow}>
                        <Text style={s.goalIcon}>{ICON[kind]}</Text>
                        <View style={s.goalMain}>
                            <View style={s.goalHead}>
                                <Text style={s.goalName}>{name[kind]}</Text>
                                <Text style={[s.goalValue, reached && s.goalValueDone]}>
                                    {reached ? "✓ " : ""}{valueText(kind)}
                                </Text>
                            </View>
                            {kind === "water" && goals.water <= 12 ? (
                                // One drop per glass.
                                <View style={s.drops}>
                                    {Array.from({ length: goals.water }, (_, i) => (
                                        <View key={i} style={[s.drop, i < day.water && s.dropFull]} />
                                    ))}
                                </View>
                            ) : (
                                <View style={s.track}>
                                    <View style={[s.bar, { width: `${part * 100}%`, backgroundColor: reached ? Color.done : Color[kind] }]} />
                                </View>
                            )}
                            {kind === "steps" && typingSteps !== null ? (
                                <View style={s.typeRow}>
                                    <TextInput
                                        style={s.input}
                                        value={typingSteps}
                                        onChangeText={(v) => setTypingSteps(v.replace(/\D/g, "").slice(0, 6))}
                                        placeholder={h.stepsPlaceholder}
                                        keyboardType="number-pad"
                                        inputMode="numeric"
                                        onSubmitEditing={saveTypedSteps}
                                        autoFocus
                                        accessibilityLabel={h.typeSteps}
                                    />
                                    <Pressable style={s.primaryBtn} onPress={saveTypedSteps} accessibilityRole="button">
                                        <Text style={s.primaryBtnText}>{h.save}</Text>
                                    </Pressable>
                                    <Pressable onPress={() => setTypingSteps(null)} hitSlop={6} accessibilityRole="button">
                                        <Text style={s.link}>{h.cancel}</Text>
                                    </Pressable>
                                </View>
                            ) : null}
                        </View>
                        <View style={s.btns}>
                            {kind === "steps" ? (
                                <Pressable
                                    style={s.smallBtn}
                                    onPress={() => setTypingSteps(day.steps ? String(day.steps) : "")}
                                    accessibilityRole="button"
                                    accessibilityLabel={h.typeSteps}
                                >
                                    <Text style={s.smallBtnText}>✏️</Text>
                                </Pressable>
                            ) : (
                                <Pressable
                                    style={[s.smallBtn, !day[kind] && s.btnOff]}
                                    disabled={!day[kind]}
                                    onPress={() => setCount(kind, day[kind] - (kind === "water" ? 1 : MINUTES_ADD))}
                                    accessibilityRole="button"
                                    accessibilityLabel={kind === "water" ? h.lessGlass : h.lessMinutes}
                                >
                                    <Text style={s.smallBtnText}>−</Text>
                                </Pressable>
                            )}
                            <Pressable
                                style={s.addBtn}
                                onPress={() => setCount(kind, day[kind] + (kind === "water" ? 1 : kind === "steps" ? STEP_ADD : MINUTES_ADD))}
                                accessibilityRole="button"
                                accessibilityLabel={kind === "water" ? h.addGlass : kind === "steps" ? fill(h.addSteps, { n: num(STEP_ADD, lang) }) : h.addMinutes}
                            >
                                <Text style={s.addBtnText}>
                                    {kind === "water" ? "+1" : kind === "steps" ? `+${num(STEP_ADD, lang)}` : `+${MINUTES_ADD}`}
                                </Text>
                            </Pressable>
                        </View>
                    </View>
                );
            })}

            {/* This week, Sunday to Saturday: ✓ every goal reached, • some, ○ none */}
            {anyOn ? (
                <View style={s.week}>
                    <Text style={s.weekTitle}>{h.week}</Text>
                    <View style={s.weekDays}>
                        {Array.from({ length: 7 }, (_, i) => {
                            const date = addDays(now, i - now.getDay());
                            const key = dayOf(date);
                            const future = key > today;
                            const d = saved.days[key];
                            const all = !future && allReached(d, goals);
                            const some = !future && !all && KINDS.some((k) => goals[k] > 0 && (d?.[k] ?? 0) > 0);
                            return (
                                <View key={key} style={s.weekDay}>
                                    <Text style={[s.weekName, key === today && s.weekNameToday]} numberOfLines={1}>
                                        {WEEKDAYS_SHORT[lang][date.getDay()]}
                                    </Text>
                                    <View style={[s.dot, all && s.dotAll, some && s.dotSome, future && s.dotFuture, key === today && s.dotToday]}>
                                        {all ? <Text style={s.dotCheck}>✓</Text> : null}
                                    </View>
                                </View>
                            );
                        })}
                    </View>
                </View>
            ) : null}
        </View>
    );
}

const s = themedStyles({
    card: {
        backgroundColor: Color.white,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: Color.linkWater,
        padding: 14,
        gap: 12,
    },
    head: { flexDirection: "row", alignItems: "center", gap: 8 },
    title: { flex: 1, fontSize: 16, fontWeight: "700", color: Color.blackPearl },
    link: { fontSize: 13, fontWeight: "700", color: Color.endeavour },
    allDone: { fontSize: 13, fontWeight: "700", color: Color.done, backgroundColor: Color.doneBg, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, overflow: "hidden" },
    streak: { fontSize: 13, fontWeight: "700", color: "#a35200" },
    goalRow: { flexDirection: "row", alignItems: "center", gap: 10 },
    goalIcon: { fontSize: 22, width: 28, textAlign: "center" },
    goalMain: { flex: 1, gap: 6 },
    goalHead: { flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", columnGap: 8, rowGap: 2 },
    goalName: { fontSize: 14, fontWeight: "700", color: Color.blackPearl },
    goalValue: { marginLeft: "auto", fontSize: 13, fontWeight: "600", color: Color.mako },
    goalValueDone: { color: Color.done, fontWeight: "800" },
    drops: { flexDirection: "row", flexWrap: "wrap", gap: 4 },
    drop: { width: 12, height: 12, borderRadius: 6, borderWidth: 1.5, borderColor: Color.water, backgroundColor: Color.white },
    dropFull: { backgroundColor: Color.water },
    track: { height: 8, borderRadius: 4, backgroundColor: Color.track, overflow: "hidden" },
    bar: { height: 8, borderRadius: 4 },
    btns: { flexDirection: "row", gap: 6 },
    smallBtn: { minWidth: 38, height: 38, borderRadius: 19, backgroundColor: Color.lightBlue, alignItems: "center", justifyContent: "center", paddingHorizontal: 8 },
    smallBtnText: { fontSize: 17, fontWeight: "800", color: Color.endeavour },
    btnOff: { opacity: 0.4 },
    addBtn: { minWidth: 52, height: 38, borderRadius: 19, backgroundColor: Color.endeavour, alignItems: "center", justifyContent: "center", paddingHorizontal: 10 },
    addBtnText: { fontSize: 15, fontWeight: "800", color: Color.white },
    typeRow: { flexDirection: "row", alignItems: "center", gap: 8 },
    input: {
        flex: 1,
        minWidth: 0,
        borderWidth: 1,
        borderColor: Color.linkWater,
        borderRadius: 8,
        paddingHorizontal: 10,
        paddingVertical: 8,
        fontSize: 15,
        color: Color.blackPearl,
        backgroundColor: Color.white,
    },
    primaryBtn: { backgroundColor: Color.endeavour, borderRadius: 8, paddingHorizontal: 14, paddingVertical: 9 },
    primaryBtnText: { fontSize: 14, fontWeight: "700", color: Color.white },
    week: { borderTopWidth: 1, borderTopColor: Color.linkWater, paddingTop: 10, gap: 6 },
    weekTitle: { fontSize: 12, fontWeight: "700", color: Color.mako },
    weekDays: { flexDirection: "row", justifyContent: "space-between" },
    weekDay: { flex: 1, alignItems: "center", gap: 4 },
    weekName: { fontSize: 10, color: Color.mako, maxWidth: "95%" },
    weekNameToday: { fontWeight: "800", color: Color.endeavour },
    dot: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: Color.linkWater, alignItems: "center", justifyContent: "center" },
    dotAll: { backgroundColor: Color.done, borderColor: Color.done },
    dotSome: { backgroundColor: Color.partial, borderColor: Color.partial },
    dotFuture: { borderStyle: "dashed", opacity: 0.6 },
    dotToday: { borderWidth: 2.5, borderColor: Color.endeavour },
    dotCheck: { fontSize: 12, fontWeight: "800", color: Color.white },
    settingRow: { gap: 6 },
    settingName: { fontSize: 14, fontWeight: "700", color: Color.blackPearl },
    settingUnit: { fontSize: 13, fontWeight: "400", color: Color.mako },
    chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
    chip: { borderWidth: 1, borderColor: Color.linkWater, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6, backgroundColor: Color.white },
    chipOn: { backgroundColor: Color.endeavour, borderColor: Color.endeavour },
    chipText: { fontSize: 13, fontWeight: "600", color: Color.blackPearl },
    chipTextOn: { color: Color.white },
    tip: { fontSize: 12, color: Color.mako, lineHeight: 17 },
    settingFoot: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
});
