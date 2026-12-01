// ── ListenButton.tsx ─────────────────────────────────────────────────
// 🔊 – reads a text aloud (see speech.ts); while it reads, ⏹ stops it.
import * as React from "react";
import { Text, Pressable, StyleProp, ViewStyle } from "react-native";
import { useLang } from "../AppContext";
import { speak, speechText, useSpeaking, SpeechFallback } from "../speech";
import { themedColors, themedStyles } from "../theme";

const Color = themedColors({ blue: "#005dac", line: "#cfe6f2", white: "#fff", selected: "#dcebf7" });

type Props = {
    id: string;              // unique per text on the screen
    text: string;
    language: string;        // "he-IL", "en-US"…
    /** What to read when the device has no voice for `language`. */
    fallback?: SpeechFallback;
    style?: StyleProp<ViewStyle>;
};

export default function ListenButton({ id, text, language, fallback, style }: Props) {
    const { lang } = useLang();
    const speaking = useSpeaking(id);
    const st = speechText(lang);
    return (
        <Pressable
            onPress={() => speak(id, text, language, lang, fallback)}
            style={({ pressed }) => [s.btn, (pressed || speaking) && s.btnOn, style]}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={speaking ? st.stop : st.listen}
        >
            <Text style={s.icon}>{speaking ? "⏹" : "🔊"}</Text>
        </Pressable>
    );
}

const s = themedStyles({
    btn: {
        width: 34,
        height: 34,
        borderRadius: 17,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: Color.white,
        borderWidth: 1,
        borderColor: Color.line,
    },
    btnOn: { backgroundColor: Color.selected, borderColor: Color.blue },
    icon: { fontSize: 16 },
});
