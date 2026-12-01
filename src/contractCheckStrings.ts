// ── contractCheckStrings.ts ──────────────────────────────────────────
// Texts about the contract check that opens the Community's people features
// (backend/services/contractCheck.js): the locked Community card, "I want to go",
// and the Assistant's messages after a contract is added. {name}, {contractName}.
import { LangCode } from "./translations";

export type AccessReason = "noContract" | "notCaregiverContract" | "noName" | "nameMismatch";

type Strings = {
    lock: Record<AccessReason, string>;
    addContract: string;
    changeName: string;
    placeLock: string;
    uploadOpensCommunity: string;     // on the Assistant's upload card
    checking: string;                 // a saved contract being checked (Community lock)
    // After a contract is added (Assistant)
    open: string;
    nameSet: string;
    notContract: string;
    nameMismatch: string;
    noName: string;
};

export const CHECK_T: Record<LangCode, Strings> = {
    en: {
        lock: {
            noContract: "🔒 Meeting other caregivers is for caregivers who added their work contract. Add yours in the Assistant: we check that it's a real caregiver contract with your name. Your contract stays private – nobody else sees it.",
            notCaregiverContract: "🔒 Your contract couldn't be confirmed as a caregiver work contract, so meeting other caregivers isn't open yet. Add your contract again in the Assistant – all pages, clearly readable.",
            noName: "🔒 Add your name – the one on your contract – to meet other caregivers.",
            nameMismatch: "🔒 Your name ({name}) isn't the name on your contract ({contractName}). Change your name to the one on your contract to meet other caregivers.",
        },
        addContract: "📄 Add my contract",
        changeName: "✎ Change my name",
        placeLock: "🔒 Add your work contract in the Assistant to plan visits with other caregivers.",
        uploadOpensCommunity: "🤝 Adding your contract also opens the Community: meet other caregivers near you.",
        checking: "⏳ Checking your contract…",
        open: "🤝 Your contract was checked – the Community is open to you: join the caregivers list and meet others near you.",
        nameSet: "Your name was set to {name}, from your contract. You can change it in Profile – it has to stay the name on your contract.",
        notContract: "⚠ We couldn't confirm this is a caregiver work contract, so the Community stays closed. You can still ask about it here.",
        nameMismatch: "⚠ The name on your contract ({contractName}) is different from your name ({name}). Change your name in Profile to the one on your contract to open the Community.",
        noName: "⚠ Add your name (the one on your contract) in Profile to open the Community.",
    },
    tl: {
        lock: {
            noContract: "🔒 Ang pakikipagkilala sa ibang caregiver ay para sa mga nagdagdag ng kanilang kontrata sa trabaho. Idagdag ang sa iyo sa Assistant: titingnan namin na totoong kontrata ito ng caregiver na may pangalan mo. Pribado ang iyong kontrata – walang ibang makakakita nito.",
            notCaregiverContract: "🔒 Hindi makumpirma na kontrata ng caregiver ang iyong kontrata, kaya hindi pa bukas ang pakikipagkilala sa ibang caregiver. Idagdag ulit ang kontrata sa Assistant – lahat ng pahina, malinaw na mababasa.",
            noName: "🔒 Idagdag ang iyong pangalan – ang nasa kontrata mo – para makilala ang ibang caregiver.",
            nameMismatch: "🔒 Ang pangalan mo ({name}) ay hindi ang pangalan sa iyong kontrata ({contractName}). Palitan ang pangalan mo sa nasa kontrata para makilala ang ibang caregiver.",
        },
        addContract: "📄 Idagdag ang kontrata ko",
        changeName: "✎ Palitan ang pangalan ko",
        placeLock: "🔒 Idagdag ang iyong kontrata sa trabaho sa Assistant para makapagplano ng pagbisita kasama ang ibang caregiver.",
        uploadOpensCommunity: "🤝 Ang pagdagdag ng kontrata ay nagbubukas din ng Community: makilala ang ibang caregiver malapit sa iyo.",
        checking: "⏳ Sinusuri ang kontrata mo…",
        open: "🤝 Natingnan na ang iyong kontrata – bukas na sa iyo ang Community: sumali sa listahan ng mga caregiver at makilala ang iba malapit sa iyo.",
        nameSet: "Ang pangalan mo ay itinakda bilang {name}, mula sa iyong kontrata. Puwede mo itong palitan sa Profile – kailangang ito pa rin ang pangalan sa kontrata mo.",
        notContract: "⚠ Hindi namin makumpirma na kontrata ito ng caregiver, kaya sarado pa ang Community. Puwede ka pa ring magtanong tungkol dito.",
        nameMismatch: "⚠ Iba ang pangalan sa iyong kontrata ({contractName}) sa pangalan mo ({name}). Palitan ang pangalan mo sa Profile sa nasa kontrata para mabuksan ang Community.",
        noName: "⚠ Idagdag ang iyong pangalan (ang nasa kontrata mo) sa Profile para mabuksan ang Community.",
    },
    ml: {
        lock: {
            noContract: "🔒 മറ്റ് കെയർഗിവർമാരെ പരിചയപ്പെടാനുള്ള സൗകര്യം ജോലി കരാർ ചേർത്തവർക്കാണ്. അസിസ്റ്റന്റിൽ നിങ്ങളുടേത് ചേർക്കുക: ഇത് നിങ്ങളുടെ പേരുള്ള യഥാർത്ഥ കെയർഗിവർ കരാറാണോ എന്ന് ഞങ്ങൾ പരിശോധിക്കും. നിങ്ങളുടെ കരാർ സ്വകാര്യമാണ് – മറ്റാരും കാണില്ല.",
            notCaregiverContract: "🔒 നിങ്ങളുടെ കരാർ ഒരു കെയർഗിവർ ജോലി കരാറാണെന്ന് സ്ഥിരീകരിക്കാനായില്ല, അതിനാൽ മറ്റ് കെയർഗിവർമാരെ പരിചയപ്പെടാനുള്ള സൗകര്യം ഇതുവരെ തുറന്നിട്ടില്ല. എല്ലാ പേജുകളും വ്യക്തമായി വായിക്കാവുന്ന രീതിയിൽ കരാർ വീണ്ടും അസിസ്റ്റന്റിൽ ചേർക്കുക.",
            noName: "🔒 മറ്റ് കെയർഗിവർമാരെ പരിചയപ്പെടാൻ നിങ്ങളുടെ പേര് – കരാറിലുള്ളത് – ചേർക്കുക.",
            nameMismatch: "🔒 നിങ്ങളുടെ പേര് ({name}) നിങ്ങളുടെ കരാറിലെ പേരല്ല ({contractName}). മറ്റ് കെയർഗിവർമാരെ പരിചയപ്പെടാൻ പേര് കരാറിലുള്ളതാക്കി മാറ്റുക.",
        },
        addContract: "📄 എന്റെ കരാർ ചേർക്കുക",
        changeName: "✎ എന്റെ പേര് മാറ്റുക",
        placeLock: "🔒 മറ്റ് കെയർഗിവർമാരുമായി സന്ദർശനം പ്ലാൻ ചെയ്യാൻ അസിസ്റ്റന്റിൽ നിങ്ങളുടെ ജോലി കരാർ ചേർക്കുക.",
        uploadOpensCommunity: "🤝 കരാർ ചേർക്കുന്നത് കമ്മ്യൂണിറ്റിയും തുറക്കും: സമീപത്തുള്ള മറ്റ് കെയർഗിവർമാരെ പരിചയപ്പെടുക.",
        checking: "⏳ നിങ്ങളുടെ കരാർ പരിശോധിക്കുന്നു…",
        open: "🤝 നിങ്ങളുടെ കരാർ പരിശോധിച്ചു – കമ്മ്യൂണിറ്റി ഇപ്പോൾ നിങ്ങൾക്ക് തുറന്നിരിക്കുന്നു: കെയർഗിവർ പട്ടികയിൽ ചേർന്ന് സമീപത്തുള്ളവരെ പരിചയപ്പെടുക.",
        nameSet: "നിങ്ങളുടെ കരാറിൽ നിന്ന് നിങ്ങളുടെ പേര് {name} എന്ന് സജ്ജമാക്കി. പ്രൊഫൈലിൽ മാറ്റാം – പക്ഷേ അത് കരാറിലെ പേര് തന്നെയായിരിക്കണം.",
        notContract: "⚠ ഇതൊരു കെയർഗിവർ ജോലി കരാറാണെന്ന് സ്ഥിരീകരിക്കാനായില്ല, അതിനാൽ കമ്മ്യൂണിറ്റി അടഞ്ഞുകിടക്കുന്നു. എങ്കിലും ഇതിനെക്കുറിച്ച് ഇവിടെ ചോദിക്കാം.",
        nameMismatch: "⚠ നിങ്ങളുടെ കരാറിലെ പേര് ({contractName}) നിങ്ങളുടെ പേരിൽ ({name}) നിന്ന് വ്യത്യസ്തമാണ്. കമ്മ്യൂണിറ്റി തുറക്കാൻ പ്രൊഫൈലിൽ പേര് കരാറിലുള്ളതാക്കി മാറ്റുക.",
        noName: "⚠ കമ്മ്യൂണിറ്റി തുറക്കാൻ പ്രൊഫൈലിൽ നിങ്ങളുടെ പേര് (കരാറിലുള്ളത്) ചേർക്കുക.",
    },
    ru: {
        lock: {
            noContract: "🔒 Знакомства с другими сиделками – для тех, кто добавил свой трудовой договор. Добавьте его в Помощнике: мы проверим, что это настоящий договор сиделки на ваше имя. Ваш договор остаётся личным – его никто не видит.",
            notCaregiverContract: "🔒 Не удалось подтвердить, что это трудовой договор сиделки, поэтому знакомства пока закрыты. Добавьте договор ещё раз в Помощнике – все страницы, чётко читаемые.",
            noName: "🔒 Укажите своё имя – как в договоре, – чтобы знакомиться с другими сиделками.",
            nameMismatch: "🔒 Ваше имя ({name}) не совпадает с именем в договоре ({contractName}). Измените имя на указанное в договоре, чтобы знакомиться с другими сиделками.",
        },
        addContract: "📄 Добавить договор",
        changeName: "✎ Изменить имя",
        placeLock: "🔒 Добавьте трудовой договор в Помощнике, чтобы планировать поездки с другими сиделками.",
        uploadOpensCommunity: "🤝 Добавив договор, вы также откроете Сообщество: знакомьтесь с другими сиделками рядом.",
        checking: "⏳ Проверяем ваш договор…",
        open: "🤝 Ваш договор проверен – Сообщество для вас открыто: присоединяйтесь к списку и знакомьтесь с теми, кто рядом.",
        nameSet: "Ваше имя установлено как {name} – по договору. Его можно изменить в Профиле, но оно должно совпадать с именем в договоре.",
        notContract: "⚠ Не удалось подтвердить, что это трудовой договор сиделки, поэтому Сообщество закрыто. Задавать вопросы о нём здесь всё равно можно.",
        nameMismatch: "⚠ Имя в договоре ({contractName}) отличается от вашего ({name}). Измените имя в Профиле на указанное в договоре, чтобы открыть Сообщество.",
        noName: "⚠ Укажите в Профиле своё имя (как в договоре), чтобы открыть Сообщество.",
    },
    hi: {
        lock: {
            noContract: "🔒 दूसरे केयरगिवर से मिलना उनके लिए है जिन्होंने अपना काम का अनुबंध जोड़ा है। असिस्टेंट में अपना जोड़ें: हम जाँचेंगे कि यह आपके नाम का असली केयरगिवर अनुबंध है। आपका अनुबंध निजी रहता है – कोई और उसे नहीं देखता।",
            notCaregiverContract: "🔒 आपके अनुबंध की केयरगिवर काम के अनुबंध के रूप में पुष्टि नहीं हो सकी, इसलिए दूसरे केयरगिवर से मिलना अभी खुला नहीं है। असिस्टेंट में अनुबंध फिर से जोड़ें – सभी पन्ने, साफ़ पढ़ने लायक।",
            noName: "🔒 दूसरे केयरगिवर से मिलने के लिए अपना नाम जोड़ें – जो आपके अनुबंध में है।",
            nameMismatch: "🔒 आपका नाम ({name}) आपके अनुबंध वाला नाम ({contractName}) नहीं है। दूसरे केयरगिवर से मिलने के लिए नाम अनुबंध वाला कर दें।",
        },
        addContract: "📄 मेरा अनुबंध जोड़ें",
        changeName: "✎ मेरा नाम बदलें",
        placeLock: "🔒 दूसरे केयरगिवर के साथ घूमने की योजना बनाने के लिए असिस्टेंट में अपना काम का अनुबंध जोड़ें।",
        uploadOpensCommunity: "🤝 अनुबंध जोड़ने से कम्युनिटी भी खुलती है: आस-पास के दूसरे केयरगिवर से मिलें।",
        checking: "⏳ आपका कॉन्ट्रैक्ट जाँचा जा रहा है…",
        open: "🤝 आपका अनुबंध जाँच लिया गया – कम्युनिटी अब आपके लिए खुली है: केयरगिवर की सूची में जुड़ें और आस-पास के लोगों से मिलें।",
        nameSet: "आपके अनुबंध से आपका नाम {name} रखा गया है। आप इसे प्रोफ़ाइल में बदल सकते हैं – पर यह अनुबंध वाला नाम ही रहना चाहिए।",
        notContract: "⚠ हम पुष्टि नहीं कर सके कि यह केयरगिवर काम का अनुबंध है, इसलिए कम्युनिटी बंद है। आप फिर भी इसके बारे में यहाँ पूछ सकते हैं।",
        nameMismatch: "⚠ आपके अनुबंध का नाम ({contractName}) आपके नाम ({name}) से अलग है। कम्युनिटी खोलने के लिए प्रोफ़ाइल में नाम अनुबंध वाला कर दें।",
        noName: "⚠ कम्युनिटी खोलने के लिए प्रोफ़ाइल में अपना नाम (जो अनुबंध में है) जोड़ें।",
    },
    ta: {
        lock: {
            noContract: "🔒 மற்ற பராமரிப்பாளர்களைச் சந்திப்பது தங்கள் வேலை ஒப்பந்தத்தைச் சேர்த்தவர்களுக்கானது. உதவியாளரில் உங்களுடையதைச் சேர்க்கவும்: இது உங்கள் பெயருடன் கூடிய உண்மையான பராமரிப்பாளர் ஒப்பந்தமா என்று சரிபார்ப்போம். உங்கள் ஒப்பந்தம் தனிப்பட்டது – வேறு யாரும் பார்க்க மாட்டார்கள்.",
            notCaregiverContract: "🔒 உங்கள் ஒப்பந்தத்தைப் பராமரிப்பாளர் வேலை ஒப்பந்தமாக உறுதிப்படுத்த முடியவில்லை, எனவே மற்ற பராமரிப்பாளர்களைச் சந்திப்பது இன்னும் திறக்கப்படவில்லை. எல்லாப் பக்கங்களும் தெளிவாகப் படிக்கும்படி, ஒப்பந்தத்தை மீண்டும் உதவியாளரில் சேர்க்கவும்.",
            noName: "🔒 மற்ற பராமரிப்பாளர்களைச் சந்திக்க உங்கள் பெயரைச் – ஒப்பந்தத்தில் உள்ளதைச் – சேர்க்கவும்.",
            nameMismatch: "🔒 உங்கள் பெயர் ({name}) உங்கள் ஒப்பந்தத்தில் உள்ள பெயர் ({contractName}) அல்ல. மற்ற பராமரிப்பாளர்களைச் சந்திக்க, பெயரை ஒப்பந்தத்தில் உள்ளதாக மாற்றவும்.",
        },
        addContract: "📄 என் ஒப்பந்தத்தைச் சேர்",
        changeName: "✎ என் பெயரை மாற்று",
        placeLock: "🔒 மற்ற பராமரிப்பாளர்களுடன் பயணம் திட்டமிட, உதவியாளரில் உங்கள் வேலை ஒப்பந்தத்தைச் சேர்க்கவும்.",
        uploadOpensCommunity: "🤝 ஒப்பந்தத்தைச் சேர்ப்பது சமூகத்தையும் திறக்கும்: அருகில் உள்ள மற்ற பராமரிப்பாளர்களைச் சந்தியுங்கள்.",
        checking: "⏳ உங்கள் ஒப்பந்தம் சரிபார்க்கப்படுகிறது…",
        open: "🤝 உங்கள் ஒப்பந்தம் சரிபார்க்கப்பட்டது – சமூகம் இப்போது உங்களுக்குத் திறந்துள்ளது: பராமரிப்பாளர் பட்டியலில் சேர்ந்து அருகில் உள்ளவர்களைச் சந்தியுங்கள்.",
        nameSet: "உங்கள் ஒப்பந்தத்தில் இருந்து உங்கள் பெயர் {name} என அமைக்கப்பட்டது. சுயவிவரத்தில் மாற்றலாம் – ஆனால் அது ஒப்பந்தத்தில் உள்ள பெயராகவே இருக்க வேண்டும்.",
        notContract: "⚠ இது பராமரிப்பாளர் வேலை ஒப்பந்தம் என்று உறுதிப்படுத்த முடியவில்லை, எனவே சமூகம் மூடியுள்ளது. இதைப் பற்றி இங்கே இன்னும் கேட்கலாம்.",
        nameMismatch: "⚠ உங்கள் ஒப்பந்தத்தில் உள்ள பெயர் ({contractName}) உங்கள் பெயரிலிருந்து ({name}) வேறுபட்டது. சமூகத்தைத் திறக்க, சுயவிவரத்தில் பெயரை ஒப்பந்தத்தில் உள்ளதாக மாற்றவும்.",
        noName: "⚠ சமூகத்தைத் திறக்க, சுயவிவரத்தில் உங்கள் பெயரை (ஒப்பந்தத்தில் உள்ளதை) சேர்க்கவும்.",
    },
    es: {
        lock: {
            noContract: "🔒 Conocer a otras cuidadoras es para quienes agregaron su contrato de trabajo. Agrega el tuyo en el Asistente: verificamos que sea un contrato real de cuidadora a tu nombre. Tu contrato se mantiene privado – nadie más lo ve.",
            notCaregiverContract: "🔒 No se pudo confirmar que tu contrato sea un contrato de trabajo de cuidadora, así que todavía no puedes conocer a otras cuidadoras. Vuelve a agregar tu contrato en el Asistente – todas las páginas, que se lean bien.",
            noName: "🔒 Agrega tu nombre – el que aparece en tu contrato – para conocer a otras cuidadoras.",
            nameMismatch: "🔒 Tu nombre ({name}) no es el nombre de tu contrato ({contractName}). Cambia tu nombre por el que aparece en tu contrato para conocer a otras cuidadoras.",
        },
        addContract: "📄 Agregar mi contrato",
        changeName: "✎ Cambiar mi nombre",
        placeLock: "🔒 Agrega tu contrato de trabajo en el Asistente para planear visitas a lugares con otras cuidadoras.",
        uploadOpensCommunity: "🤝 Al agregar tu contrato también se abre la Comunidad: conoce a otras cuidadoras cerca de ti.",
        checking: "⏳ Revisando tu contrato…",
        open: "🤝 Revisamos tu contrato – la Comunidad ya está abierta para ti: únete a la lista de cuidadoras y conoce a quienes están cerca de ti.",
        nameSet: "Tu nombre quedó como {name}, según tu contrato. Puedes cambiarlo en Perfil – tiene que seguir siendo el nombre de tu contrato.",
        notContract: "⚠ No pudimos confirmar que este sea un contrato de trabajo de cuidadora, así que la Comunidad sigue cerrada. Aun así, puedes hacer preguntas sobre él aquí.",
        nameMismatch: "⚠ El nombre de tu contrato ({contractName}) es diferente de tu nombre ({name}). Cambia tu nombre en Perfil por el de tu contrato para abrir la Comunidad.",
        noName: "⚠ Agrega tu nombre (el que aparece en tu contrato) en Perfil para abrir la Comunidad.",
    },
};

export const fillCheck = (text: string, values: Record<string, string | null | undefined>) =>
    text.replace(/\{(\w+)\}/g, (_, k) => values[k] ?? "");
