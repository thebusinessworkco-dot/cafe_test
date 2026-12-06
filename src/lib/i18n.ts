import type { OrderStatus } from "@/types/cafe";

export type CafeLanguage = "en" | "hi";

export const CAFE_LANGUAGE_STORAGE_KEY = "cafe_language";
export const CAFE_LANGUAGE_COOKIE_NAME = "cafe_lang";

export function persistLanguagePreference(lang: CafeLanguage): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CAFE_LANGUAGE_STORAGE_KEY, lang);
  } catch {
    // Ignore storage errors in restricted contexts
  }
  document.cookie = `${CAFE_LANGUAGE_COOKIE_NAME}=${lang}; path=/; max-age=86400; SameSite=Lax`;
}

export function getStoredLanguagePreference(): CafeLanguage | null {
  if (typeof window === "undefined") return null;
  try {
    const stored = window.localStorage.getItem(CAFE_LANGUAGE_STORAGE_KEY);
    if (stored === "en" || stored === "hi") return stored;
  } catch {
    // Ignore storage errors
  }
  return null;
}

export const TABLE_GATE_COPY: Record<
  CafeLanguage,
  {
    tableStand: string;
    tableLabel: string;
    chooseLanguageBadge: string;
    chooseLanguageTitle: string;
    chooseLanguageSubtitle: string;
    englishLabel: string;
    englishSub: string;
    hindiLabel: string;
    hindiSub: string;
    tableLocked: string;
    tablePin: string;
    triesLeft: (remaining: number) => string;
    lockedMessage: string;
    enterPinMessage: (tableCode: string) => string;
    wrongPinMessage: (remaining: number) => string;
    pinVerifiedMessage: string;
    networkErrorMessage: string;
    lockedHeading: (tableCode: string) => string;
    lockedBody: string;
    checkUnlocked: string;
    clear: string;
    unlockTable: string;
    checkingPin: string;
    changeLanguage: string;
    footerNote: (tableCode: string) => string;
  }
> = {
  en: {
    tableStand: "Table Stand",
    tableLabel: "Table",
    chooseLanguageBadge: "Language",
    chooseLanguageTitle: "Choose your language",
    chooseLanguageSubtitle: "Select a language to continue to the 4-digit table PIN.",
    englishLabel: "English",
    englishSub: "Continue in English",
    hindiLabel: "हिंदी (Hindi)",
    hindiSub: "हिंदी में जारी रखें",
    tableLocked: "Table Locked",
    tablePin: "Table PIN",
    triesLeft: (remaining) => `${remaining} of 5 tries left`,
    lockedMessage: "Too many wrong tries. Ask the counter for a new PIN.",
    enterPinMessage: (tableCode) => `Enter the 4-digit PIN for Table ${tableCode}.`,
    wrongPinMessage: (remaining) =>
      `Wrong PIN. ${remaining} ${remaining === 1 ? "try" : "tries"} left.`,
    pinVerifiedMessage: "PIN verified! Opening your table menu...",
    networkErrorMessage:
      "Signal dipped for a moment. Check Wi-Fi and try those 4 digits again.",
    lockedHeading: (tableCode) => `Ask the counter to unlock ${tableCode}`,
    lockedBody:
      'Once they tap "New PIN" on the register, refresh this page and enter the fresh 4 digits.',
    checkUnlocked: "Check if unlocked",
    clear: "Clear",
    unlockTable: "Open table menu",
    checkingPin: "Checking with counter...",
    changeLanguage: "Language",
    footerNote: (tableCode) =>
      `Everyone seated at ${tableCode} shares one live cart once unlocked.`,
  },
  hi: {
    tableStand: "टेबल स्टैंड",
    tableLabel: "टेबल",
    chooseLanguageBadge: "भाषा / Language",
    chooseLanguageTitle: "अपनी भाषा चुनें",
    chooseLanguageSubtitle: "4-अंकों का टेबल पिन दर्ज करने के लिए भाषा चुनें।",
    englishLabel: "English",
    englishSub: "Continue in English",
    hindiLabel: "हिंदी",
    hindiSub: "हिंदी में जारी रखें",
    tableLocked: "टेबल लॉक है",
    tablePin: "टेबल पिन",
    triesLeft: (remaining) => `5 में से ${remaining} प्रयास शेष`,
    lockedMessage: "बहुत अधिक गलत प्रयास। कृपया काउंटर से नया पिन मांगें।",
    enterPinMessage: (tableCode) => `टेबल ${tableCode} के लिए 4-अंकों का पिन दर्ज करें।`,
    wrongPinMessage: (remaining) => `गलत पिन। ${remaining} प्रयास शेष हैं।`,
    pinVerifiedMessage: "पिन सही है! आपका टेबल मेनू खुल रहा है...",
    networkErrorMessage:
      "नेटवर्क थोड़ा धीमा है। कृपया वाई-फाई जांचें और फिर से 4 अंक दर्ज करें।",
    lockedHeading: (tableCode) => `${tableCode} अनलॉक करने के लिए काउंटर से पूछें`,
    lockedBody:
      'जैसे ही काउंटर से नया पिन बने, इस पेज को रिफ्रेश करें और नए 4 अंक दर्ज करें।',
    checkUnlocked: "जांचें कि अनलॉक हुआ या नहीं",
    clear: "साफ़ करें",
    unlockTable: "टेबल मेनू खोलें",
    checkingPin: "काउंटर से जांच हो रही है...",
    changeLanguage: "भाषा बदलें",
    footerNote: (tableCode) =>
      `${tableCode} पर बैठे सभी लोग अनलॉक होने के बाद एक ही लाइव कार्ट में ऑर्डर कर सकते हैं।`,
  },
};

export interface CustomerUiCopy {
  liveTable: string;
  orders: string;
  allCategory: string;
  searchPlaceholder: string;
  searchAriaLabel: string;
  clearSearch: string;
  vegLabel: string;
  vegOnlyAria: string;
  topPick: string;
  chefSpecial: string;
  notAvailableToday: string;
  outOfStock: string;
  add: string;
  minutesShort: (mins: number) => string;
  minutesApprox: (mins: number) => string;
  noDishesTitle: string;
  noDishesBody: string;
  showMoreDishes: (remaining: number) => string;
  itemCount: (count: number) => string;
  orderNow: string;
  ordersActiveCount: (count: number) => string;
  viewOrder: string;
  settledTitle: (tableCode: string) => string;
  settledBody: (cafeName: string) => string;
  inThisDish: string;
  chooseSize: string;
  sizeRegular: string;
  sizeLarge: string;
  chooseVegNonVeg: string;
  chooseVegNonVegSeafood: string;
  vegOption: string;
  chickenOption: string;
  seafoodOption: string;
  extraToppingsHeading: string;
  specialNoteLabel: string;
  specialNotePlaceholder: string;
  addToOrder: string;
  adding: string;
  added: string;
  couldNotAddItem: string;
  yourOrderEyebrow: (tableCode: string) => string;
  cartTitle: string;
  cartEmptyTitle: string;
  cartEmptyBody: string;
  outOfStockRemove: string;
  remove: string;
  cookingNoteLabel: string;
  cookingNotePlaceholder: string;
  subtotalBeforeGst: string;
  confirmOrder: string;
  sending: string;
  orderFailed: string;
  networkHiccup: string;
  liveStatusEyebrow: (tableCode: string) => string;
  yourOrdersTitle: string;
  noOrdersTitle: string;
  noOrdersBody: string;
  orderNumberPrefix: (num: number) => string;
  statusLabels: Record<OrderStatus, string>;
  readyExclamation: string;
  itemsSubtotal: string;
  gstLabel: (rate: number) => string;
  totalBill: string;
  orderMore: string;
  requestBill: string;
  billRequested: string;
  orderConfirmedBadge: (num: number) => string;
  orderPreparingTitle: string;
  orderPreparingBody: string;
  trackLiveStatus: string;
  backToMenu: string;
  langSwitchLabel: string;
}

export const CUSTOMER_UI_COPY: Record<CafeLanguage, CustomerUiCopy> = {
  en: {
    liveTable: "Live table",
    orders: "Orders",
    allCategory: "All",
    searchPlaceholder: "Search rice, pizza, momos, pasta, drinks...",
    searchAriaLabel: "Search menu",
    clearSearch: "Clear search",
    vegLabel: "Veg",
    vegOnlyAria: "Veg only filter",
    topPick: "Top Pick",
    chefSpecial: "Chef Special",
    notAvailableToday: "Not available today",
    outOfStock: "Out of stock",
    add: "Add",
    minutesShort: (mins) => `${mins}m`,
    minutesApprox: (mins) => `~${mins} min`,
    noDishesTitle: "No dishes in this category right now.",
    noDishesBody: "Switch back to All to see the full menu.",
    showMoreDishes: (remaining) => `Show more dishes (${remaining} remaining)`,
    itemCount: (count) => `${count} ${count === 1 ? "item" : "items"}`,
    orderNow: "Order Now",
    ordersActiveCount: (count) =>
      `${count} ${count === 1 ? "order" : "orders"} active`,
    viewOrder: "View Order",
    settledTitle: (tableCode) => `Table ${tableCode} is settled.`,
    settledBody: (cafeName) =>
      `Thank you for spending time at ${cafeName}. Refreshing your table card...`,
    inThisDish: "In this dish: ",
    chooseSize: "Choose Size",
    sizeRegular: '8" Regular',
    sizeLarge: '11" Large',
    chooseVegNonVeg: "Choose Veg / Non-Veg",
    chooseVegNonVegSeafood: "Choose Veg / Non-Veg / Seafood",
    vegOption: "Veg",
    chickenOption: "Chicken",
    seafoodOption: "Seafood / Prawns",
    extraToppingsHeading: "Extra Toppings & Add-ons",
    specialNoteLabel: "Special note (optional)",
    specialNotePlaceholder: "e.g., less spicy, extra cheese, less sugar...",
    addToOrder: "Add to Order ·",
    adding: "Adding...",
    added: "Added!",
    couldNotAddItem: "Could not add item. Please try again.",
    yourOrderEyebrow: (tableCode) => `Table ${tableCode} · Your Order`,
    cartTitle: "Order Now",
    cartEmptyTitle: "Your order is empty.",
    cartEmptyBody: "Tap Customize on any dish to add it here.",
    outOfStockRemove: "Out of stock — please remove",
    remove: "Remove",
    cookingNoteLabel: "Cooking note (optional)",
    cookingNotePlaceholder: "e.g., less spicy, bring coffee first...",
    subtotalBeforeGst: "Subtotal (before GST)",
    confirmOrder: "Confirm Order",
    sending: "Sending...",
    orderFailed: "Order failed.",
    networkHiccup: "Network hiccup—please try again.",
    liveStatusEyebrow: (tableCode) => `Table ${tableCode} · Live Status`,
    yourOrdersTitle: "Your Orders",
    noOrdersTitle: "No orders yet.",
    noOrdersBody: "Your live kitchen status will show here once you order.",
    orderNumberPrefix: (num) => `Order #${num}`,
    statusLabels: {
      received: "Received",
      preparing: "Preparing",
      ready: "Ready",
      served: "Served",
    },
    readyExclamation: "Ready!",
    itemsSubtotal: "Items subtotal",
    gstLabel: (rate) => `GST (${rate}%)`,
    totalBill: "Total Bill",
    orderMore: "+ Order More",
    requestBill: "Request Bill",
    billRequested: "Bill Requested ✓",
    orderConfirmedBadge: (num) => `Order #${num} Confirmed`,
    orderPreparingTitle: "Your order is preparing!",
    orderPreparingBody:
      "Sent straight to the kitchen. Sit back and relax — we're firing it up fresh.",
    trackLiveStatus: "Track Live Status",
    backToMenu: "Back to Menu",
    langSwitchLabel: "हिंदी",
  },
  hi: {
    liveTable: "लाइव टेबल",
    orders: "ऑर्डर",
    allCategory: "सभी",
    searchPlaceholder: "राइस, पिज़्ज़ा, मोमोज़, पास्ता, ड्रिंक्स खोजें...",
    searchAriaLabel: "मेनू खोजें",
    clearSearch: "खोज साफ़ करें",
    vegLabel: "वेज",
    vegOnlyAria: "केवल वेज फ़िल्टर",
    topPick: "खास पसंद",
    chefSpecial: "शेफ़ स्पेशल",
    notAvailableToday: "आज उपलब्ध नहीं",
    outOfStock: "स्टॉक ख़त्म",
    add: "जोड़ें",
    minutesShort: (mins) => `${mins} मिनट`,
    minutesApprox: (mins) => `~${mins} मिनट`,
    noDishesTitle: "इस श्रेणी में अभी कोई व्यंजन नहीं है।",
    noDishesBody: "पूरा मेनू देखने के लिए 'सभी' पर वापस जाएं।",
    showMoreDishes: (remaining) => `और व्यंजन देखें (${remaining} बाकी)`,
    itemCount: (count) => `${count} आइटम`,
    orderNow: "अभी ऑर्डर करें",
    ordersActiveCount: (count) => `${count} सक्रिय ऑर्डर`,
    viewOrder: "ऑर्डर देखें",
    settledTitle: (tableCode) => `टेबल ${tableCode} का बिल पूरा हो गया है।`,
    settledBody: (cafeName) =>
      `${cafeName} में समय बिताने के लिए धन्यवाद। आपका टेबल कार्ड रिफ्रेश हो रहा है...`,
    inThisDish: "सामग्री और विवरण: ",
    chooseSize: "साइज़ चुनें",
    sizeRegular: '8" रेगुलर',
    sizeLarge: '11" लार्ज',
    chooseVegNonVeg: "वेज / नॉन-वेज चुनें",
    chooseVegNonVegSeafood: "वेज / नॉन-वेज / सीफ़ूड चुनें",
    vegOption: "वेज",
    chickenOption: "चिकन",
    seafoodOption: "सीफ़ूड / प्रॉन्स",
    extraToppingsHeading: "एक्स्ट्रा टॉपिंग्स और ऐड-ऑन",
    specialNoteLabel: "खास निर्देश (वैकल्पिक)",
    specialNotePlaceholder: "जैसे: कम तीखा, एक्स्ट्रा चीज़, कम चीनी...",
    addToOrder: "ऑर्डर में जोड़ें ·",
    adding: "जोड़ा जा रहा है...",
    added: "जोड़ा गया!",
    couldNotAddItem: "आइटम जोड़ा नहीं जा सका। कृपया फिर प्रयास करें।",
    yourOrderEyebrow: (tableCode) => `टेबल ${tableCode} · आपका ऑर्डर`,
    cartTitle: "अभी ऑर्डर करें",
    cartEmptyTitle: "आपका ऑर्डर खाली है।",
    cartEmptyBody: "इसे जोड़ने के लिए किसी भी डिश पर 'जोड़ें' दबाएं।",
    outOfStockRemove: "स्टॉक ख़त्म — कृपया हटाएं",
    remove: "हटाएं",
    cookingNoteLabel: "पकाने के निर्देश (वैकल्पिक)",
    cookingNotePlaceholder: "जैसे: कम तीखा, कॉफी पहले लाएं...",
    subtotalBeforeGst: "कुल योग (GST से पहले)",
    confirmOrder: "ऑर्डर कन्फर्म करें",
    sending: "भेजा जा रहा है...",
    orderFailed: "ऑर्डर असफल रहा।",
    networkHiccup: "नेटवर्क की समस्या — कृपया फिर से प्रयास करें।",
    liveStatusEyebrow: (tableCode) => `टेबल ${tableCode} · लाइव स्थिति`,
    yourOrdersTitle: "आपके ऑर्डर",
    noOrdersTitle: "अभी तक कोई ऑर्डर नहीं है।",
    noOrdersBody: "ऑर्डर करने के बाद आपकी किचन की लाइव स्थिति यहाँ दिखेगी।",
    orderNumberPrefix: (num) => `ऑर्डर #${num}`,
    statusLabels: {
      received: "प्राप्त",
      preparing: "बन रहा है",
      ready: "तैयार",
      served: "परोसा गया",
    },
    readyExclamation: "तैयार है!",
    itemsSubtotal: "आइटम कुल",
    gstLabel: (rate) => `GST (${rate}%)`,
    totalBill: "कुल बिल",
    orderMore: "+ और ऑर्डर करें",
    requestBill: "बिल मांगें",
    billRequested: "बिल मंगाया गया ✓",
    orderConfirmedBadge: (num) => `ऑर्डर #${num} कन्फर्म हो गया`,
    orderPreparingTitle: "आपका ऑर्डर तैयार हो रहा है!",
    orderPreparingBody:
      "सीधे किचन में भेज दिया गया है। आराम से बैठें — हम इसे ताज़ा बना रहे हैं।",
    trackLiveStatus: "लाइव स्थिति देखें",
    backToMenu: "मेनू पर वापस जाएं",
    langSwitchLabel: "EN",
  },
};
