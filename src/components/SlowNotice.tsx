// ── SlowNotice.tsx ───────────────────────────────────────────────────
// While an answer (a translation, the legal assistant) takes long: after a few
// seconds "Sorry for the wait – the answer will be ready in a few seconds…",
// later "Still working on it – thank you for your patience…".
import * as React from "react";
import { Text, StyleProp, TextStyle } from "react-native";
import { useLang } from "../AppContext";
import { BOT_T } from "../botStrings";
import { themedColors, themedStyles } from "../theme";

const Color = themedColors({ muted: "#414752" });

const FIRST_AFTER_MS = 6000;
const SECOND_AFTER_MS = 20000;

/** since: when the wait began (e.g. before the user left the page and came back); default now. */
export default function SlowNotice({ active, since, style }: { active: boolean; since?: number; style?: StyleProp<TextStyle> }) {
    const { lang } = useLang();
    const b = BOT_T[lang];
    const [stage, setStage] = React.useState(0);
    React.useEffect(() => {
        if (!active) {
            setStage(0);
            return;
        }
        const waited = since ? Date.now() - since : 0;
        setStage(waited >= SECOND_AFTER_MS ? 2 : waited >= FIRST_AFTER_MS ? 1 : 0);
        const timers: ReturnType<typeof setTimeout>[] = [];
        if (waited < FIRST_AFTER_MS) timers.push(setTimeout(() => setStage(1), FIRST_AFTER_MS - waited));
        if (waited < SECOND_AFTER_MS) timers.push(setTimeout(() => setStage(2), SECOND_AFTER_MS - waited));
        return () => timers.forEach(clearTimeout);
    }, [active, since]);
    if (!active || !stage) return null;
    return (
        <Text style={[s.text, style]} accessibilityLiveRegion="polite" aria-live="polite">
            ⏳ {stage === 1 ? b.slowWait1 : b.slowWait2}
        </Text>
    );
}

const s = themedStyles({
    text: { fontSize: 13, color: Color.muted, fontStyle: "italic", lineHeight: 18 },
});
