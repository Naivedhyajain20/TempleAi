export type SiteLanguage = 0 | 1 | 2;

export const LANGUAGE_LABELS: readonly { id: SiteLanguage; code: string; name: string }[] = [
  { id: 0, code: "EN", name: "English" },
  { id: 1, code: "हि", name: "हिन्दी" },
  { id: 2, code: "ગુ", name: "ગુજરાતી" },
];

export const SITE_COPY = [
  {
    heroEyebrow: "AI-Powered Pilgrimage Management",
    heroTitlePrefix: "Transforming Temple",
    heroTitleAccent: "Pilgrimages",
    heroTitleSuffix: " with AI",
    heroSubtitle:
      "SomPath helps temple teams spot crowded areas and manage queues so devotees can plan a smoother darshan.",
    ctaQueue: "Queue Pass",
    ctaMap: "Campus Map",
    queueHeading: "Check the queue & follow your digital darshan token",
    queueSubtitle:
      "Try a demo pass and follow your turn while exploring SomPath. This pass does not reserve temple entry.",
    timingsSummary: "Simulated Virtual Queue",
    nav: {
      queue: "Queue System",
      guide: "Visitor Guide",
      map: "Temple Map",
      traffic: "Traffic",
      assistance: "Assistance",
      contact: "Contact",
      adminOverview: "Place Crowd & Alerts",
      staffMap: "Zone Map",
      safetyAlerts: "Safety Alerts",
      analyzer: "CCTV Analyzer",
    },
  },
  {
    heroEyebrow: "AI-संचालित तीर्थ प्रबंधन",
    heroTitlePrefix: "AI के साथ मंदिर",
    heroTitleAccent: "तीर्थ दर्शन",
    heroTitleSuffix: " का रूपांतरण",
    heroSubtitle:
      "SomPath मंदिर टीमों को भीड़भाड़ वाले क्षेत्रों की पहचान करने और कतारों को प्रबंधित करने में मदद करता है ताकि भक्त सहज दर्शन की योजना बना सकें।",
    ctaQueue: "कतार पास",
    ctaMap: "परिसर मानचित्र",
    queueHeading: "कतार की स्थिति और डिजिटल दर्शन टोकन देखें",
    queueSubtitle:
      "SomPath देखते समय एक डेमो पास आज़माएँ और अपनी बारी का अनुसरण करें। यह पास मंदिर प्रवेश आरक्षित नहीं करता।",
    timingsSummary: "सिम्युलेटेड वर्चुअल कतार",
    nav: {
      queue: "कतार प्रणाली",
      guide: "यात्री गाइड",
      map: "मंदिर मानचित्र",
      traffic: "यातायात व पार्किंग",
      assistance: "विशेष सहायता",
      contact: "संपर्क",
      adminOverview: "भीड़ व अलर्ट",
      staffMap: "ज़ोन मानचित्र",
      safetyAlerts: "सुरक्षा अलर्ट",
      analyzer: "CCTV विश्लेषक",
    },
  },
  {
    heroEyebrow: "AI-સંચાલિત યાત્રાધામ વ્યવસ્થાપન",
    heroTitlePrefix: "AI સાથે મંદિર",
    heroTitleAccent: "તીર્થ દર્શન",
    heroTitleSuffix: "નું રૂપાંતરણ",
    heroSubtitle:
      "SomPath મંદિરની ટીમોને ભીડવાળા વિસ્તારો ઓળખવા અને કતારોનું સંચાલન કરવામાં મદદ કરે છે જેથી ભક્તો સરળ દર્શનનું આયોજન કરી શકે.",
    ctaQueue: "કતાર પાસ",
    ctaMap: "મંદિર નકશો",
    queueHeading: "કતાર તપાસો અને ડિજિટલ દર્શન ટોકન અનુસરો",
    queueSubtitle:
      "SomPath એક્સપ્લોર કરતી વખતે ડેમો પાસ અજમાવો અને તમારો વારો જુઓ. આ પાસ મંદિર પ્રવેશ અનામત રાખતો નથી.",
    timingsSummary: "સિમ્યુલેટેડ વર્ચ્યુઅલ કતાર",
    nav: {
      queue: "કતાર સિસ્ટમ",
      guide: "મુલાકાતી ગાઇડ",
      map: "મંદિર નકશો",
      traffic: "ટ્રાફિક અને પાર્કિંગ",
      assistance: "ખાસ સહાય",
      contact: "સંપર્ક",
      adminOverview: "સ્થળ ભીડ અને એલર્ટ",
      staffMap: "ઝોન નકશો",
      safetyAlerts: "સુરક્ષા એલર્ટ",
      analyzer: "CCTV વિશ્લેષક",
    },
  },
] as const;

export const STORY_COPY = [
  {
    intro: "We plan to connect SomPath to the temple’s existing CCTV cameras. AI will estimate how many people are waiting at each gate so staff can spot a growing queue and decide when to open another lane. In the demo, staff upload a snapshot and review the count before it appears on the dashboard.",
    before: "Before", after: "With SomPath",
  },
  {
    intro: "हम SomPath को मंदिर के मौजूदा CCTV कैमरों से जोड़ने की योजना बना रहे हैं। AI हर द्वार पर प्रतीक्षा कर रहे लोगों की संख्या का अनुमान लगाएगा, ताकि कर्मचारी तय कर सकें कि दूसरी कतार कब खोलनी है। डेमो में कर्मचारी तस्वीर अपलोड करते हैं और डैशबोर्ड पर संख्या दिखाने से पहले उसकी जाँच करते हैं।",
    before: "पहले", after: "SomPath के साथ",
    gates: { title: "द्वार पर भीड़", before: "त्योहारों पर मुख्य द्वार पर भीड़ लग जाती है जबकि दूसरे रास्ते खाली रहते हैं।", after: "कर्मचारी अलग-अलग द्वारों की तस्वीरों में भीड़ का अनुमान देखकर लोगों को कम भीड़ वाले रास्ते पर भेज सकते हैं।", caption: "प्रांगण में प्रवेश" },
    queues: { title: "दर्शन की बारी कब आएगी?", before: "लंबी कतारों में परिवारों को पता नहीं होता कि कितना इंतज़ार बाकी है।", after: "डिजिटल टोकन पर मौजूदा नंबर, आगे के समूह और अपनी बारी की स्थिति देखें।", caption: "कतार की स्थिति" },
    zones: { title: "CCTV से भीड़ का अनुमान", before: "कई कैमरों की तस्वीरें देखकर लोगों की गिनती करना मुश्किल होता है।", after: "कर्मचारी क्षेत्र और तस्वीर का समय चुनते हैं और नक्शा अपडेट करने से पहले अनुमान जाँचते हैं।", caption: "विश्लेषण का उदाहरण" },
    access: { title: "सुलभ रास्ते", before: "बुज़ुर्गों और व्हीलचेयर उपयोगकर्ताओं को रैंप और विश्राम स्थल ढूँढने में मुश्किल होती है।", after: "यात्रा से पहले सुविधाओं की जानकारी और तैयारी की सूची देखें।", caption: "बिना सीढ़ियों के रास्ते और सहायता केंद्र" },
  },
  {
    intro: "અમે SomPath ને મંદિરના હાલના CCTV કેમેરા સાથે જોડવાનું આયોજન કરી રહ્યા છીએ. AI દરેક દ્વાર પર રાહ જોતા લોકોની સંખ્યાનો અંદાજ આપશે જેથી કર્મચારીઓ નક્કી કરી શકે કે બીજી કતાર ક્યારે ખોલવી. ડેમોમાં કર્મચારીઓ તસવીર અપલોડ કરે છે અને ડૅશબોર્ડ પર સંખ્યા બતાવતાં પહેલાં તેની ચકાસણી કરે છે.",
    before: "પહેલાં", after: "SomPath સાથે",
    gates: { title: "દ્વાર પર ભીડ", before: "તહેવારોમાં મુખ્ય દ્વાર પર ભીડ થાય છે જ્યારે બીજા માર્ગો ખાલી રહે છે.", after: "કર્મચારીઓ વિવિધ દ્વારની તસવીરો પરથી ભીડની સરખામણી કરીને લોકોને ઓછા વ્યસ્ત માર્ગે મોકલી શકે છે.", caption: "પ્રાંગણમાં પ્રવેશ" },
    queues: { title: "દર્શનનો વારો ક્યારે આવશે?", before: "લાંબી કતારમાં પરિવારોને ખબર હોતી નથી કે હજી કેટલી રાહ જોવી પડશે.", after: "ડિજિટલ ટોકનમાં હાલનો નંબર, આગળનાં જૂથો અને તમારા વારાની સ્થિતિ જુઓ.", caption: "કતારની સ્થિતિ" },
    zones: { title: "CCTV પરથી ભીડનો અંદાજ", before: "ઘણા કેમેરાની તસવીરો જોઈને રાહ જોતા લોકોની ગણતરી કરવી મુશ્કેલ છે.", after: "કર્મચારીઓ વિસ્તાર અને તસવીરનો સમય પસંદ કરીને નકશો બદલતાં પહેલાં અંદાજ ચકાસે છે.", caption: "વિશ્લેષણનું ઉદાહરણ" },
    access: { title: "સુગમ માર્ગો", before: "વડીલો અને વ્હીલચેર વાપરતા લોકોને રૅમ્પ અને આરામની જગ્યા શોધવામાં મુશ્કેલી પડે છે.", after: "મુલાકાત પહેલાં સુવિધાઓની માહિતી અને તૈયારીની યાદી જુઓ.", caption: "પગથિયાં વિનાના માર્ગો અને સહાય કેન્દ્રો" },
  },
] as const;
