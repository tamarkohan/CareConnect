// ── ContractLock.tsx ─────────────────────────────────────────────────
// In place of the caregivers list while the Community's people features are
// closed to this user: why (no contract yet, not a caregiver contract, no name,
// a name that isn't the one on the contract) and what to do about it.
import * as React from "react";
import { View, Text, Pressable } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useLang } from "../AppContext";
import { CommunityAccess } from "../api/client";
import { CHECK_T, fillCheck } from "../contractCheckStrings";
import { nameIn } from "../nameStrings";
import NameEditor from "./NameEditor";
import { themedColors, themedStyles } from "../theme";

const Color = themedColors({ ink: "#071e27", blue: "#005dac", line: "#cfe6f2", white: "#fff", cream: "#fff8e1", brown: "#775800" });

export default function ContractLock({ access }: { access: CommunityAccess }) {
    const { lang, user } = useLang();
    const navigation: any = useNavigation();
    const ck = CHECK_T[lang];
    const [editingName, setEditingName] = React.useState(false);
    const reason = access.reason ?? "noContract";
    const byName = reason === "noName" || reason === "nameMismatch";
    return (
        <View style={s.card}>
            <Text style={s.text}>
                {fillCheck(ck.lock[reason], { name: nameIn(user, lang) || user?.displayName, contractName: access.contractName })}
            </Text>
            <Pressable
                style={s.btn}
                onPress={() => (byName ? setEditingName(true) : navigation.navigate("Assistant"))}
                accessibilityRole="button"
            >
                <Text style={s.btnText}>{byName ? ck.changeName : ck.addContract}</Text>
            </Pressable>
            <NameEditor visible={editingName} onClose={() => setEditingName(false)} />
        </View>
    );
}

const s = themedStyles({
    card: { backgroundColor: Color.cream, borderRadius: 12, borderWidth: 1, borderColor: Color.line, padding: 16, gap: 12 },
    text: { fontSize: 14, color: Color.brown, lineHeight: 20 },
    btn: { alignSelf: "flex-start", backgroundColor: Color.blue, borderRadius: 10, paddingHorizontal: 16, paddingVertical: 10 },
    btnText: { color: Color.white, fontSize: 15, fontWeight: "700" },
});
