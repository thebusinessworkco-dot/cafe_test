export const CATEGORY_HI_BY_SLUG: Record<string, string> = {
  soup: "सूप",
  "anti-pasto": "एंटी-पास्टो (गार्लिक ब्रेड)",
  bruschetta: "ब्रुशेटा",
  "fries-types": "फ्राइज़",
  baos: "बाओ",
  wings: "विंग्स",
  "grilled-chicken-seafood": "ग्रिल्ड चिकन और सीफ़ूड",
  fondue: "फ़ॉन्ड्यू",
  "mezze-platter": "मेज़े प्लैटर",
  lasagna: "लज़ान्या",
  pasta: "पास्ता",
  "veg-pizza": "वेज पिज़्ज़ा",
  "non-veg-pizza": "नॉन-वेज पिज़्ज़ा",
  "extra-pizza-toppings": "एक्स्ट्रा पिज़्ज़ा टॉपिंग्स",
  mexican: "मेक्सिकन",
  salads: "सलाद",
  momos: "मोमोज़",
  "veg-starters": "वेज स्टार्टर्स",
  "non-veg-seafood-starters": "नॉन-वेज और सीफ़ूड स्टार्टर्स",
  sizzlers: "सिज़लर्स",
  "pot-rice": "पॉट राइस",
  "main-course-gravy": "मेन कोर्स (ग्रेवी)",
  "rice-noodles-from-the-wok": "वोक राइस और नूडल्स",
  desserts: "डेज़र्ट्स (मिठाई)",
  "flavored-ice-tea": "फ़्लेवर्ड आइस टी",
  shakes: "शेक्स",
  mojito: "मोहितो",
  mocktail: "मॉकटेल",
};

export const ADDON_HI_BY_SLUG: Record<string, string> = {
  "extra-cheese": "एक्स्ट्रा चीज़",
  "extra-paneer": "एक्स्ट्रा पनीर",
  "extra-exotic-veggies": "एक्स्ट्रा एग्ज़ॉटिक सब्ज़ियां",
  "extra-chicken": "एक्स्ट्रा चिकन",
  "extra-prawns": "एक्स्ट्रा प्रॉन्स",
  "upgrade-11-inch": '11" लार्ज साइज़',
  "upgrade-11-inch-classic": '11" लार्ज साइज़',
  "upgrade-11-inch-tandoori": '11" लार्ज साइज़',
  "protein-chicken-20": "नॉन-वेज (चिकन)",
  "protein-chicken-30": "नॉन-वेज (चिकन)",
  "protein-seafood-50": "सीफ़ूड (प्रॉन्स)",
  "protein-seafood-60": "सीफ़ूड (प्रॉन्स)",
  "protein-seafood-70": "सीफ़ूड (प्रॉन्स)",
  "cheese-dip": "एक्स्ट्रा चीज़ डिप",
  "spicy-dip": "स्पाइसी डिप / शेज़वान सॉस",
  "espresso-shot": "एक्स्ट्रा कॉफ़ी शॉट",
  "whipped-cream": "व्हिप्ड क्रीम / आइसक्रीम स्कूप",
  "caramel-drizzle": "चॉकलेट / कैरामेल सॉस",
};

export const TASTING_TAG_HI: Record<string, string> = {
  hot: "गरम",
  warm: "गुनगुना",
  cold: "ठंडा",
  chilled: "चिल्ड",
  "not spicy": "कम तीखा",
  spicy: "तीखा",
  cheesy: "चीज़ी",
  sweet: "मीठा",
  "6 pcs": "6 पीस",
  '8" / 11"': '8" / 11"',
  "8 inches pizza / 11 inches pizza": '8" / 11" पिज़्ज़ा',
};

export interface DishHiEntry {
  name: string;
  description: string;
}

export const DISH_HI_BY_SLUG: Record<string, DishHiEntry> = {
  // 1. Soup
  "rustic-fresh-tomato": {
    name: "रस्टिक फ्रेश टोमैटो सूप",
    description: "ताज़ी हर्ब्स के स्वाद के साथ इटालियन स्टाइल में खुशबूदार ताज़ा टमाटर का सूप",
  },
  "cream-of-soup": {
    name: "क्रीम ऑफ़ सूप",
    description: "अपनी पसंद की सामग्री चुनें: मशरूम / कॉर्न / चिकन",
  },
  "minestrone-soup-tomato-based": {
    name: "मिनेस्ट्रोने सूप (टोमैटो बेस्ड)",
    description: "टमाटर पेस्ट और क्रश्ड टमाटर के स्वाद वाला स्वादिष्ट टोमैटो सूप",
  },
  "minestrone-soup-pesto-based": {
    name: "मिनेस्ट्रोने सूप (पेस्टो बेस्ड)",
    description: "क्रीम, मिक्स सब्ज़ियों और कटे पास्ता के साथ गाढ़ा पेस्टो बेस्ड सूप",
  },
  "five-treasure": {
    name: "फाइव ट्रेज़र सूप",
    description: "पांच तरह की सब्ज़ियों से बना क्लासिक सूप",
  },
  "sweet-corn-soup": {
    name: "स्वीट कॉर्न सूप",
    description: "कॉर्न और सब्ज़ियों से बना गाढ़ा और हल्का मीठा सूप",
  },
  "manchow-soup": {
    name: "मनचाऊ सूप",
    description: "सब्ज़ियों की गार्निश और क्रिस्पी तले नूडल्स के साथ गाढ़ा सूप",
  },
  "tom-yum": {
    name: "टॉम यम सूप",
    description: "सुगंधित मसालों और हर्ब्स से भरपूर खट्टा-तीखा थाई सूप",
  },
  "lemon-coriander": {
    name: "लेमन कोरिएंडर सूप",
    description: "अपनी पसंद की सामग्री चुनें: मशरूम / कॉर्न / चिकन",
  },
  "hot-and-sour": {
    name: "हॉट एंड सॉर सूप",
    description: "सोया सॉस, अदरक, लहसुन, मशरूम/चिकन, सिरका, काली मिर्च और चिली सॉस से बना सूप",
  },
  "tom-kha": {
    name: "टॉम खा सूप",
    description: "कोकोनट मिल्क से बना क्रीमी, खट्टा-तीखा थाई सूप",
  },
  "tibetan-thukpa": {
    name: "तिब्बती थुकपा",
    description: "एग्ज़ॉटिक सब्ज़ियों और स्टीम नूडल्स के साथ हल्का वेज सूप",
  },

  // 2. Anti-Pasto
  "plain-garlic-bread": {
    name: "प्लेन गार्लिक ब्रेड",
    description: "घर के बने गार्लिक स्प्रेड के साथ ताज़ी बेक की हुई ब्रेड स्लाइस",
  },
  "cheese-garlic-bread": {
    name: "चीज़ गार्लिक ब्रेड",
    description: "गार्लिक स्प्रेड और मोज़रेला चीज़ से सजी ताज़ी बेक ब्रेड स्लाइस",
  },
  "cheese-chilli-garlic-bread": {
    name: "चीज़ चिली गार्लिक ब्रेड",
    description: "गार्लिक स्प्रेड, चीज़ और हरी मिर्च के साथ बेक की गई ब्रेड स्लाइस",
  },
  "garlic-bread-delight": {
    name: "गार्लिक ब्रेड डिलाइट",
    description: "टमाटर, शिमला मिर्च, प्याज़ और विनेग्रेट ड्रेसिंग वाली चीज़ गार्लिक ब्रेड",
  },
  "garlic-bread-with-corn-jalepenos": {
    name: "कॉर्न और जैलापीनो गार्लिक ब्रेड",
    description: "चीज़, ताज़ा कॉर्न और जैलापीनो के साथ ग्रैटिनेटेड ताज़ी ब्रेड",
  },
  "garlic-bread-supreme": {
    name: "गार्लिक ब्रेड सुप्रीम",
    description: "चीज़-चिली गार्लिक ब्रेड, गार्लिक ब्रेड डिलाइट और सन-ड्राइड टोमैटो गार्लिक ब्रेड का मिक्स प्लैटर",
  },

  // 3. Bruschetta
  "tom-chetta": {
    name: "टॉम चेटा",
    description: "कटे टमाटर, बेसिल और ऑलिव ऑयल ड्रेसिंग वाली प्लेन गार्लिक ब्रेड",
  },
  "mix-veg-bruschetta": {
    name: "मिक्स वेज ब्रुशेटा",
    description: "लहसुन लगी क्रिस्पी टोस्टेड ब्रेड पर स्वादिष्ट सब्ज़ियों की टॉपिंग",
  },
  "creamy-mushroom-corn": {
    name: "क्रीमी मशरूम और कॉर्न ब्रुशेटा",
    description: "सॉटे किए हुए मशरूम और कॉर्न के साथ प्लेन गार्लिक ब्रेड",
  },
  "spicy-chicken-bruschetta": {
    name: "स्पाइसी चिकन ब्रुशेटा",
    description: "तीखे बारबेक्यू सॉस में सॉटे चिकन के टुकड़ों के साथ गार्लिक ब्रेड",
  },
  "basil-chicken": {
    name: "बेसिल चिकन ब्रुशेटा",
    description: "ताज़ी बेसिल के साथ पकाया गया चिकन, टोस्टेड गार्लिक ब्रेड पर",
  },
  "stuff-cheese-chicken-bruschetta": {
    name: "स्टफ़ चीज़ चिकन ब्रुशेटा",
    description: "BBQ या पेरी-पेरी मैरिनेटेड चिकन और चीज़ टॉपिंग वाली गार्लिक ब्रेड",
  },
  "cheesy-chicken-bruschetta": {
    name: "चीज़ी चिकन ब्रुशेटा",
    description: "क्रीमी चीज़ी व्हाइट सॉस में पके चिकन के साथ प्लेन गार्लिक ब्रेड",
  },
  "mexican-bruschetta": {
    name: "मेक्सिकन ब्रुशेटा",
    description: "स्वीट कॉर्न/चिकन, प्याज़, शिमला मिर्च, जैलापीनो और होममेड साल्सा वाली गार्लिक ब्रेड",
  },

  // 4. Fries
  "classic-fries": {
    name: "क्लासिक फ्राइज़",
    description: "डिप के साथ परोसे जाने वाले क्रिस्पी क्लासिक फ्रेंच फ्राइज़",
  },
  "cheesy-fries": {
    name: "चीज़ी फ्राइज़",
    description: "खूब सारे चीज़ और मसालेदार स्वाद वाले लोडेड फ्राइज़",
  },
  "peri-peri-fries": {
    name: "पेरी-पेरी फ्राइज़",
    description: "पेरी-पेरी सॉस और मसाले में टॉस किए गए क्लासिक फ्राइज़",
  },
  "nyk-style-fries": {
    name: "एनवाईके स्टाइल फ्राइज़",
    description: "स्पाइसी सॉस और ग्रिल्ड चिकन के साथ फ्राइज़",
  },
  "butter-chicken-fries": {
    name: "बटर चिकन फ्राइज़",
    description: "बटर चिकन सॉस के साथ परोसे जाने वाले फ्राइज़",
  },

  // 5. Baos
  "bbq-paneer": {
    name: "बीबीक्यू पनीर बाओ",
    description: "BBQ सॉस में स्टर-फ्राइड कटा पनीर, नरम चाइनीज़ बन में",
  },
  "thai-basil-bao": {
    name: "थाई बेसिल बाओ",
    description: "थाई मसालों में टॉस की गई क्रिस्पी सब्ज़ियां / चिकन, नरम और फूले हुए बाओ में",
  },
  "bbq-chicken": {
    name: "बीबीक्यू चिकन बाओ",
    description: "BBQ सॉस में स्टर-फ्राइड कटा चिकन, नरम चाइनीज़ बन में",
  },
  "devils-bao": {
    name: "डेविल्स बाओ",
    description: "शेज़वान सॉस में स्टर-फ्राइड चिकन या पनीर के साथ फूला हुआ चाइनीज़ बाओ",
  },
  "korean-fried-bao": {
    name: "कोरियन फ्राइड बाओ",
    description: "गोचुजैंग मसालों में टॉस कोरियन फ्राइड पनीर / चिकन, नरम बाओ में",
  },
  "prawns-chilly-basil": {
    name: "प्रॉन्स चिली बेसिल बाओ",
    description: "चिली बेसिल सॉस में स्टर-फ्राइड प्रॉन्स के साथ नरम चाइनीज़ बाओ",
  },

  // 6. Wings
  "bbq-chicken-wings": {
    name: "बीबीक्यू चिकन विंग्स",
    description: "BBQ सॉस में टॉस किए हुए चिकन विंग्स, फ्राइज़ के साथ",
  },
  "peri-peri-chicken-wings": {
    name: "पेरी-पेरी चिकन विंग्स",
    description: "पेरी-पेरी सॉस में टॉस किए हुए चिकन विंग्स, फ्राइज़ के साथ",
  },
  "jamaican-jerk-chicken-wings": {
    name: "जमैकन जर्क चिकन विंग्स",
    description: "जमैकन जर्क स्पाइस सॉस में टॉस चिकन विंग्स, फ्राइज़ के साथ",
  },
  "korean-fried-chicken-wings": {
    name: "कोरियन फ्राइड चिकन विंग्स",
    description: "सिलैंट्रो जर्क स्पाइस सॉस में टॉस क्रिस्पी चिकन विंग्स",
  },

  // 7. Grilled Chicken & Seafood
  "bbq-chicken-grilled": {
    name: "बीबीक्यू ग्रिल्ड चिकन",
    description: "स्मोकी BBQ सॉस में ग्लेज़ किया हुआ ग्रिल्ड चिकन",
  },
  "jerk-spice-grilled": {
    name: "जर्क स्पाइस ग्रिल्ड चिकन",
    description: "जमैकन जर्क मसालों में मैरिनेट किया हुआ ग्रिल्ड चिकन",
  },
  "peri-peri-grilled": {
    name: "पेरी-पेरी ग्रिल्ड चिकन",
    description: "तीखी पेरी-पेरी सॉस में मैरिनेट किया हुआ ग्रिल्ड चिकन",
  },
  "butterflied-grilled-drumsticks": {
    name: "बटरफ्लाइड ग्रिल्ड ड्रमस्टिक्स",
    description: "हर्ब्स और मसालों के साथ चार-ग्रिल्ड जूसी चिकन ड्रमस्टिक्स",
  },
  "peri-peri-grilled-prawns": {
    name: "पेरी-पेरी ग्रिल्ड प्रॉन्स",
    description: "पेरी-पेरी मसालों में मैरिनेट और चार-ग्रिल किए गए रसीले प्रॉन्स",
  },

  // 8. Fondue
  "classic-cheese-fondue-add-on-chicken": {
    name: "क्लासिक चीज़ फ़ॉन्ड्यू (चिकन विकल्प)",
    description: "हल्की आंच पर गरम चीज़ बाउल, सॉटे सब्ज़ियों, पोटैटो वेजेज़ और ब्रेड क्रूटॉन्स के साथ",
  },

  // 9. Mezze Platter
  "arab-mezze-platter": {
    name: "अरब मेज़े प्लैटर",
    description: "क्लासिक हम्मस, पेस्टो हम्मस, पेरी-पेरी हम्मस, फलाफल / चिकन स्क्यूअर्स, पिटा ब्रेड, लवाश और पिकल्ड सब्ज़ियां",
  },

  // 10. Lasagna
  "veg-lasagna": {
    name: "वेज लज़ान्या",
    description: "बारीक सब्ज़ियों, व्हाइट सॉस और चीज़ की परतों के साथ ओवन में बेक पास्ता शीट",
  },
  "non-veg-lasagna": {
    name: "नॉन-वेज लज़ान्या",
    description: "बारीक चिकन, सब्ज़ियों और अरेबियाटा सॉस की परतों वाला बेक्ड लज़ान्या",
  },

  // 11. Pasta
  arabiatta: {
    name: "अरेबियाटा पास्ता",
    description: "प्याज़, शिमला मिर्च और मशरूम के साथ तीखी टमाटर-लहसुन सॉस वाला पास्ता",
  },
  "pink-tango-baked-pasta": {
    name: "पिंक टैंगो बेक्ड पास्ता",
    description: "पिंक सॉस पास्ता जिसे ऊपर सुनहरी चीज़ परत के साथ ओवन में बेक किया गया है",
  },
  alfredo: {
    name: "अल्फ्रेडो पास्ता",
    description: "लहसुन के स्वाद वाली रिच और क्रीमी व्हाइट सॉस पास्ता",
  },
  "aglio-olio-alla-mirch": {
    name: "आलियो ओलियो आला मिर्च",
    description: "ऑलिव ऑयल, लहसुन, मिर्च और हर्ब्स में टॉस किया हुआ पास्ता",
  },
  "creamy-pesto": {
    name: "क्रीमी पेस्टो पास्ता",
    description: "बेसिल पेस्टो के साथ क्रीम और चीज़ बेस्ड पास्ता",
  },
  "pink-tango": {
    name: "पिंक टैंगो पास्ता",
    description: "अरेबियाटा और अल्फ्रेडो सॉस का मेल, प्याज़, शिमला मिर्च और मशरूम के साथ",
  },
  "creamy-stroganoff": {
    name: "क्रीमी स्ट्रोगनॉफ़ पास्ता",
    description: "काली मिर्च, प्याज़, शिमला मिर्च और मशरूम के साथ क्रीम व चीज़ सॉस पास्ता",
  },
  "bolognese-pasta": {
    name: "बोलोनीज़ पास्ता",
    description: "मसालेदार मिंस्ड चिकन रागू के साथ टॉस किया हुआ स्पेगेटी पास्ता",
  },
  "alfredo-baked-pasta": {
    name: "अल्फ्रेडो बेक्ड पास्ता",
    description: "क्रीमी सॉस पास्ता जिसे ऊपर सुनहरी चीज़ परत के साथ ओवन में बेक किया गया है",
  },

  // 12. Veg Pizza
  "blistered-margherita-verde": {
    name: "मार्गेरीटा फ्रेश बेसिल पिज़्ज़ा",
    description: "मोज़रेला चीज़ और ताज़ी बेसिल पत्तियों वाला क्लासिक पिज़्ज़ा",
  },
  "cheese-corn-paradise": {
    name: "चीज़ कॉर्न पैराडाइज़ पिज़्ज़ा",
    description: "स्वीट कॉर्न, प्याज़, कटे टमाटर, शिमला मिर्च और चीज़ का स्वादिष्ट मेल",
  },
  "pizza-rossa": {
    name: "पिज़्ज़ा रोसा",
    description: "प्याज़, शिमला मिर्च, मशरूम, बेल पेपर्स, ऑलिव्स और बेबी कॉर्न",
  },
  "spicy-italiana": {
    name: "स्पाइसी इटालियाना पिज़्ज़ा",
    description: "टमाटर, शिमला मिर्च, प्याज़, जैलापीनो, बेल पेपर्स, हरी मिर्च और कॉर्न",
  },
  "pizza-verdure": {
    name: "पिज़्ज़ा वेर्ड्यूरे",
    description: "ब्रोकली, पनीर, बेल पेपर, मशरूम, प्याज़ और जैलापीनो",
  },
  "pizza-farmhouse": {
    name: "पिज़्ज़ा फ़ार्महाउस",
    description: "पेस्टो सॉस बेस पर प्याज़, शिमला मिर्च, मशरूम, बेबी कॉर्न, ब्रोकली और ज़ुकीनी",
  },
  "pizza-ortolana": {
    name: "पिज़्ज़ा ऑर्टोलाना",
    description: "ब्लैक और ग्रीन ऑलिव्स, मशरूम, सन-ड्राइड टमाटर, बेल पेपर्स और अमेरिकन कॉर्न",
  },
  "mexican-pizza-veg": {
    name: "मेक्सिकन वेज पिज़्ज़ा",
    description: "साल्सा सॉस में मैरिनेटेड पनीर, शिमला मिर्च, प्याज़, अमेरिकन कॉर्न, जैलापीनो और बेल पेपर्स",
  },
  "tandoori-paneer-pizza": {
    name: "तंदूरी पनीर पिज़्ज़ा",
    description: "तंदूरी सॉस में पनीर, हरी शिमला मिर्च और बेल पेपर्स",
  },
  "amritsari-paneer-pizza": {
    name: "अमृतसरी पनीर पिज़्ज़ा",
    description: "अमृतसरी स्पेशल सॉस में पनीर, प्याज़, शिमला मिर्च और बेल पेपर्स",
  },
  "peri-peri-paneer": {
    name: "पेरी-पेरी पनीर पिज़्ज़ा",
    description: "पेरी-पेरी सॉस में पनीर, प्याज़, शिमला मिर्च और बेल पेपर्स",
  },
  "b-b-q-paneer": {
    name: "बीबीक्यू पनीर पिज़्ज़ा",
    description: "BBQ सॉस में पनीर, प्याज़, शिमला मिर्च, मशरूम और बेल पेपर्स",
  },

  // 13. Non-Veg Pizza
  "mexican-pizza-non-veg": {
    name: "मेक्सिकन नॉन-वेज पिज़्ज़ा",
    description: "शिमला मिर्च, प्याज़, चिकन, जैलापीनो, टमाटर, लाल-पीली बेल पेपर्स और साल्सा सॉस",
  },
  "herb-marinated": {
    name: "हर्ब मैरिनेटेड चिकन पिज़्ज़ा",
    description: "हर्ब्स और प्याज़ के साथ मैरिनेट किया हुआ चिकन",
  },
  "jerk-spiced": {
    name: "जर्क स्पाइस्ड चिकन पिज़्ज़ा",
    description: "प्याज़, शिमला मिर्च, लहसुन और रोस्टेड चिकन",
  },
  "peri-peri-chicken-pizza": {
    name: "पेरी-पेरी चिकन पिज़्ज़ा",
    description: "पेरी-पेरी चिकन, लाल प्याज़ और बेल पेपर्स",
  },
  "meat-feast-pizza": {
    name: "मीट फ़ीस्ट पिज़्ज़ा",
    description: "सलामी, सॉसेज, रोस्टेड चिकन, कैपर्स और जैलापीनो",
  },
  "b-b-q-chicken": {
    name: "बीबीक्यू चिकन पिज़्ज़ा",
    description: "BBQ सॉस में मैरिनेटेड चिकन, प्याज़, शिमला मिर्च और बेल पेपर्स",
  },
  "fresh-basil-chicken-pizza": {
    name: "फ्रेश बेसिल चिकन पिज़्ज़ा",
    description: "होममेड पेस्टो मैरिनेटेड चिकन और लाल-पीली बेल पेपर्स",
  },
  "tandoori-chicken-pizza": {
    name: "तंदूरी चिकन पिज़्ज़ा",
    description: "तंदूरी चिकन, प्याज़ और शिमला मिर्च से सजा क्लासिक पिज़्ज़ा",
  },
  "butter-chicken-pizza": {
    name: "बटर चिकन पिज़्ज़ा",
    description: "बटर चिकन सॉस, चिकन, शिमला मिर्च और प्याज़ वाला क्लासिक पिज़्ज़ा",
  },

  // 14. Extra Pizza Toppings
  "extra-cheese": {
    name: "एक्स्ट्रा चीज़ टॉपिंग",
    description: "पिज़्ज़ा के लिए एक्स्ट्रा मोज़रेला चीज़ टॉपिंग",
  },
  "extra-paneer": {
    name: "एक्स्ट्रा पनीर टॉपिंग",
    description: "पिज़्ज़ा के लिए एक्स्ट्रा पनीर क्यूब्स टॉपिंग",
  },
  "extra-chicken": {
    name: "एक्स्ट्रा चिकन टॉपिंग",
    description: "पिज़्ज़ा के लिए एक्स्ट्रा रोस्टेड/मैरिनेटेड चिकन टॉपिंग",
  },
  "extra-exotic-veggies": {
    name: "एक्स्ट्रा एग्ज़ॉटिक सब्ज़ियां",
    description: "पिज़्ज़ा के लिए एक्स्ट्रा ताज़ा एग्ज़ॉटिक सब्ज़ियों की टॉपिंग",
  },
  prawns: {
    name: "प्रॉन्स टॉपिंग",
    description: "पिज़्ज़ा के लिए एक्स्ट्रा प्रॉन्स टॉपिंग",
  },
  chicken: {
    name: "चिकन टॉपिंग",
    description: "पिज़्ज़ा के लिए एक्स्ट्रा चिकन टॉपिंग",
  },

  // 15. Mexican
  tacos: {
    name: "टाकोज़",
    description: "साल्सा, चीज़, क्रीम और पत्तागोभी से सजे कुरकुरे टॉर्टिला चिप्स",
  },
  nachos: {
    name: "नाचोज़",
    description: "चीज़ सॉस और साल्सा से सजे क्रिस्पी टॉर्टिला चिप्स (सब्ज़ियां या चिकन)",
  },
  "butter-chicken-nachos": {
    name: "बटर चिकन नाचोज़",
    description: "चीज़, बटर चिकन सॉस और चिकन के साथ क्रिस्पी नाचोज़",
  },
  quesadilla: {
    name: "केसाडिया",
    description: "कॉर्न, प्याज़, ऑलिव्स, जैलापीनो, बेल पेपर्स/चिकन और चीज़ से भरा ओवन-बेक्ड टॉर्टिला",
  },

  // 16. Salads
  "classic-caesar-salad": {
    name: "क्लासिक सीज़र सलाद",
    description: "सीज़र ड्रेसिंग में बेल पेपर्स, ब्लैक ऑलिव्स, लेट्यूस और गार्लिक क्रूटॉन्स",
  },
  "roasted-chicken-pasta-salad": {
    name: "रोस्टेड चिकन पास्ता सलाद",
    description: "हनी मस्टर्ड ड्रेसिंग में स्लो-रोस्टेड चिकन, लेट्यूस, प्याज़, टमाटर, ऑलिव्स और फुसिली पास्ता",
  },
  "insalata-mista-salad": {
    name: "इन्सालाटा मिस्टा सलाद",
    description: "बाल्समिक ड्रेसिंग के साथ हरी सब्ज़ियां, गाजर, टमाटर, प्याज़ और बेल पेपर वाला इटालियन सलाद",
  },

  // 17. Momos
  "veg-cheese-momo": {
    name: "वेज चीज़ मोमो",
    description: "सब्ज़ियों और चीज़ से भरे स्टीम्ड मोमोज़, तीखी डिपिंग सॉस के साथ",
  },
  "veg-tibetan-momo": {
    name: "वेज तिब्बती मोमो",
    description: "सब्ज़ियों, हर्ब्स और मसालों से भरे स्टीम्ड तिब्बती मोमोज़",
  },
  "paneer-chilli-momo": {
    name: "पनीर चिली मोमो",
    description: "पनीर, सब्ज़ियों और मसालों से भरे मोमोज़, स्पाइसी चिली सॉस के साथ",
  },
  "chicken-cheese-momo": {
    name: "चिकन चीज़ मोमो",
    description: "चीज़, हर्ब्स और मसालों के साथ जूसी और नरम चिकन मोमोज़",
  },
  "chicken-tibetan-momo": {
    name: "चिकन तिब्बती मोमो",
    description: "चिकन, हर्ब्स और मसालों से भरे क्लासिक स्टीम्ड मोमोज़",
  },
  "chicken-chili-momo": {
    name: "चिकन चिली मोमो",
    description: "चिकन, सब्ज़ियों और मसालों से भरे मोमोज़, तीखी चिली सॉस के साथ",
  },

  // 18. Veg Starters
  "exotic-pan-toasted-vegetable": {
    name: "एग्ज़ॉटिक पैन टोस्टेड सब्ज़ियां",
    description: "ऑलिव ऑयल और इटालियन हर्ब्स में टॉस ताज़ा फ़ार्म सब्ज़ियां",
  },
  "crispy-chili-corn": {
    name: "क्रिस्पी चिली कॉर्न",
    description: "असली चिली स्टाइल में तले हुए कुरकुरे स्वीट कॉर्न",
  },
  "thai-crispy-vegetable": {
    name: "थाई क्रिस्पी वेजिटेबल",
    description: "थाई सॉस में टॉस की गई कुरकुरी एग्ज़ॉटिक सब्ज़ियां",
  },
  "crispy-chili-potato": {
    name: "क्रिस्पी चिली पोटैटो",
    description: "स्वीट चिली सॉस में टॉस पतले और कुरकुरे फ्राइड आलू",
  },
  "vegetable-manchurian-dry": {
    name: "वेज मंचूरियन ड्राई",
    description: "चिली गार्लिक सोया सॉस में टॉस की गई सब्ज़ियों की बॉल्स",
  },
  "vegetables-spring-roll": {
    name: "वेज स्प्रिंग रोल",
    description: "सब्ज़ियों से भरे कुरकुरे डीप-फ्राइड स्प्रिंग रोल, तीखी डिप के साथ",
  },
  "dragon-roll": {
    name: "ड्रैगन रोल",
    description: "ताज़ा और कुरकुरी सब्ज़ियों वाला स्पेशल चाइनीज़ ड्रैगन रोल",
  },
  "cheese-corn-nuggets": {
    name: "चीज़ कॉर्न नगेट्स",
    description: "पिघले हुए चीज़ और स्वीट कॉर्न से भरे सुनहरे क्रिस्पी नगेट्स",
  },
  "dynamite-peri-peri-or-jerk-spice-veg": {
    name: "डायनामाइट (पेरी-पेरी या जर्क स्पाइस) वेज",
    description: "पेरी-पेरी या जर्क स्पाइस सॉस में पकाया गया, हॉट प्लेट पर परोसा गया",
  },
  "mexican-chilli-paneer": {
    name: "मेक्सिकन चिली पनीर",
    description: "मेक्सिकन साल्सा सॉस, प्याज़ और बेल पेपर के साथ टॉस पनीर",
  },
  "volcano-paneer": {
    name: "वॉल्केनो पनीर",
    description: "ओरिएंटल सॉस के ज़ायके के साथ क्रिस्पी पनीर",
  },
  "mumbai-style-paneer-chilly": {
    name: "मुंबई स्टाइल पनीर चिली",
    description: "सोया चिली सॉस में बना स्वादिष्ट और चटपटा मुंबई स्टाइल पनीर",
  },
  "lemon-cilantro-paneer": {
    name: "लेमन सिलैंट्रो पनीर",
    description: "धनिया-नींबू सॉस में टॉस पनीर क्यूब्स, बेल पेपर और प्याज़ के साथ",
  },
  "kung-pao-paneer": {
    name: "कुंग पाओ पनीर",
    description: "सब्ज़ियों, मूंगफली और सूखी लाल मिर्च के साथ खट्टी-मीठी-तीखी सॉस में पनीर",
  },
  "mangolian-paneer": {
    name: "मंगोलियन पनीर",
    description: "होइसिन स्टाइल मंगोलियन सॉस में टॉस किया गया क्रिस्पी पनीर",
  },

  // 19. Non-Veg & Seafood Starters
  "american-crispy-fried-chicken": {
    name: "अमेरिकन क्रिस्पी फ्राइड चिकन",
    description: "अमेरिकन स्टाइल में तला और परोसा गया कुरकुरा चिकन",
  },
  "blasted-chicken": {
    name: "ब्लास्टेड चिकन",
    description: "आपकी पसंद की सॉस में टॉस चिकन, हॉट प्लेट पर परोसा गया",
  },
  "mexican-chilli-chicken": {
    name: "मेक्सिकन चिली चिकन",
    description: "मेक्सिकन साल्सा सॉस, प्याज़ और बेल पेपर के साथ टॉस चिकन",
  },
  "lemon-cilantro-chicken": {
    name: "लेमन सिलैंट्रो चिकन",
    description: "सिलैंट्रो सॉस में टॉस चिकन, क्रश्ड नट्स की गार्निश के साथ",
  },
  "chicken-supreme": {
    name: "चिकन सुप्रीम",
    description: "स्पाइसी मेयो के साथ परोसा जाने वाला क्रम्ब-फ्राइड चिकन",
  },
  "cheesy-garlic-chicken": {
    name: "चीज़ी गार्लिक चिकन",
    description: "क्रीमी और खुशबूदार गार्लिक सॉस में धीमी आंच पर पका जूसी चिकन",
  },
  "chicken-lollypop": {
    name: "चिकन लॉलीपॉप",
    description: "सबका पसंदीदा क्रिस्पी चिकन विंग्स लॉलीपॉप",
  },
  "chicken-popcorn": {
    name: "चिकन पॉपकॉर्न",
    description: "ब्रेडक्रम्ब में कोट कर तले हुए छोटे और कुरकुरे चिकन बाइट्स",
  },
  "smoked-chilli-chicken": {
    name: "स्मोक्ड चिली चिकन",
    description: "बेसिल और सिचुआन सॉस में टॉस स्मोकी स्वाद वाला चिकन",
  },
  "dynamite-peri-peri-or-jerk-spice-non-veg": {
    name: "डायनामाइट (पेरी-पेरी या जर्क स्पाइस) नॉन-वेज",
    description: "पेरी-पेरी या जर्क स्पाइस सॉस में पका चिकन, हॉट प्लेट पर परोसा गया",
  },
  "mangolian-chicken": {
    name: "मंगोलियन चिकन",
    description: "होइसिन स्टाइल मंगोलियन सॉस में टॉस फ्राइड चिकन",
  },
  "kung-pao-chicken": {
    name: "कुंग पाओ चिकन",
    description: "तीखी चिली पेपर सॉस में पैन-फ्राइड चिकन",
  },
  "sichuan-chicken-with-smoked-chilies": {
    name: "सिचुआन चिकन (स्मोक्ड मिर्च)",
    description: "तीखी सॉस और सूखी मिर्च के साथ टॉस पतले चिकन स्लाइस",
  },
  "chicken-spring-roll": {
    name: "चिकन स्प्रिंग रोल",
    description: "चिकन और सब्ज़ियों से भरे कुरकुरे स्प्रिंग रोल, तीखी डिप के साथ",
  },
  "chicken-crispy": {
    name: "चिकन क्रिस्पी",
    description: "शेफ़ स्पेशल सॉस में टॉस किया हुआ कुरकुरा फ्राइड चिकन",
  },
  "masala-chicken-lollypop": {
    name: "मसाला चिकन लॉलीपॉप",
    description: "सिचुआन सॉस में टॉस किया हुआ मसालेदार चिकन लॉलीपॉप",
  },
  "crispy-fried-chilli-fish": {
    name: "क्रिस्पी फ्राइड चिली फ़िश",
    description: "सोया चिली सॉस में टॉस की गई कुरकुरी बासा फ़िश",
  },
  "butter-garlic-prawns": {
    name: "बटर गार्लिक प्रॉन्स",
    description: "मक्खन, लहसुन और मिर्च में टॉस किए गए किंग प्रॉन्स",
  },
  "peri-peri-prawns": {
    name: "पेरी-पेरी प्रॉन्स",
    description: "तीखी पेरी-पेरी सॉस में टॉस किए गए प्रॉन्स",
  },

  // 20. Sizzlers
  "b-b-q-sizzler": {
    name: "बीबीक्यू सिज़लर",
    description: "BBQ सॉस में पैटी के साथ फ्राइज़, सब्ज़ियां और बटर राइस",
  },
  "stone-oven-special-sizzler": {
    name: "स्टोन ओवन स्पेशल सिज़लर",
    description: "ब्राउन सॉस में वेज पैटी व पनीर या ग्रिल्ड चिकन व सॉसेज, फ्राइज़, सब्ज़ियां और बटर राइस के साथ",
  },
  "italian-sizzler": {
    name: "इटालियन सिज़लर",
    description: "सॉटे सब्ज़ियां, पास्ता, क्रीम ऑफ़ कॉर्न या पैन-फ्राइड चिकन और फ्राइज़ का लाजवाब मेल",
  },
  "mexican-sizzler": {
    name: "मेक्सिकन सिज़लर",
    description: "मेक्सिकन साल्सा सॉस में वेज पैटी या चिकन स्टेक, मेक्सिकन चिली राइस, सब्ज़ियों और फ्राइज़ के साथ",
  },
  "continental-sizzler": {
    name: "कॉन्टिनेंटल सिज़लर",
    description: "पेपरकॉर्न सॉस में पैटी या ग्रिल्ड चिकन, फ्राइज़, सब्ज़ियों और बटर राइस के साथ",
  },
  "peri-peri-sizzler": {
    name: "पेरी-पेरी सिज़लर",
    description: "पेरी-पेरी सॉस में वेज पैटी या चिकन स्टेक, हर्ब राइस, सॉटे सब्ज़ियों और फ्राइज़ के साथ",
  },
  "honey-mustard-sizzler": {
    name: "हनी मस्टर्ड सिज़लर",
    description: "हनी मस्टर्ड सॉस में वेज पैटी या चिकन स्टेक, हर्ब राइस, सब्ज़ियों और फ्राइज़ के साथ",
  },
  "jerk-spiced-sizzler": {
    name: "जर्क स्पाइस्ड सिज़लर",
    description: "जर्क सॉस में वेज पैटी या चिकन स्टेक, हर्ब राइस, सॉटे सब्ज़ियों और फ्राइज़ के साथ",
  },
  "creamy-stroganoff-sizzler": {
    name: "क्रीमी स्ट्रोगनॉफ़ सिज़लर",
    description: "स्ट्रोगनॉफ़ सॉस में वेज पैटी या चिकन स्टेक, हर्ब राइस, सब्ज़ियों और फ्राइज़ के साथ",
  },
  "thai-chilly-fish-with-lemon-and-butter-sauce": {
    name: "थाई चिली फ़िश सिज़लर (लेमन बटर सॉस)",
    description: "बर्न्ट गार्लिक राइस और लेमन बटर सॉस के साथ ग्रिल्ड थाई फ़िश स्टेक",
  },
  "sichuan-chicken-with-noodles": {
    name: "सिचुआन चिकन विद नूडल्स सिज़लर",
    description: "गार्लिक नूडल्स और चाइनीज़ सब्ज़ियों के साथ स्मोक्ड सिचुआन बेसिल चिकन",
  },
  "sizzling-paneer-chilly-chicken-chilly": {
    name: "सिज़लिंग पनीर चिली / चिकन चिली",
    description: "फ्राइड राइस के साथ परोसा जाने वाला सबका पसंदीदा क्लासिक सिज़लर",
  },
  "chef-special-oriental-sizzler": {
    name: "शेफ़ स्पेशल ओरिएंटल सिज़लर",
    description: "ब्लैक बीन या मंचूरियन सॉस में पनीर व सब्ज़ियां, स्टर-फ्राई सब्ज़ियों और राइस-नूडल्स के साथ",
  },

  // 21. Pot Rice
  "pot-rice": {
    name: "पॉट राइस",
    description: "मिट्टी की हांडी में सब्ज़ियों और ग्रेवी के साथ पकाया गया स्वादिष्ट राइस",
  },
  "thai-pot-rice": {
    name: "थाई पॉट राइस",
    description: "थाई हर्ब्स में पकी सब्ज़ियों के साथ स्टर-फ्राइड बटर राइस",
  },
  "malaysian-pot-rice": {
    name: "मलेशियन पॉट राइस",
    description: "फाइव स्पाइस पाउडर वाले चावल और सोया बेस्ड सॉस में वेज / चिकन / प्रॉन्स",
  },
  "mangolian-pot-rice": {
    name: "मंगोलियन पॉट राइस",
    description: "वेज / चिकन / प्रॉन्स, चाइनीज़ मसालों और मंगोलियन सॉस के साथ टॉस राइस",
  },
  "burmese-khowsuey": {
    name: "बर्मीज़ खाओ सुए",
    description: "नूडल्स और साइड टॉपिंग्स के साथ परोसा जाने वाला पारंपरिक बर्मीज़ सूप बाउल",
  },

  // 22. Main Course (Gravy)
  "paneer-chicken-prawns-chilly": {
    name: "पनीर / चिकन / प्रॉन्स चिली ग्रेवी",
    description: "सोया चिली सॉस में प्याज़ और शिमला मिर्च के साथ पनीर / चिकन / प्रॉन्स",
  },
  "assorted-vegetables-chicken-prawns-in-devil-sauce": {
    name: "वेज / चिकन / प्रॉन्स (डेविल सॉस)",
    description: "तीखी और चटपटी डेविल सॉस में मिक्स सब्ज़ियां / चिकन / प्रॉन्स",
  },
  "vegetable-chicken-prawns-in-schezwen-sauce": {
    name: "वेज / चिकन / प्रॉन्स (शेज़वान सॉस)",
    description: "स्पाइसी शेज़वान ग्रेवी में टॉस सब्ज़ियां / चिकन / प्रॉन्स",
  },
  "veg-balls-chicken-prawns-in-manchurian-sauce": {
    name: "वेज बॉल्स / चिकन / प्रॉन्स (मंचूरियन सॉस)",
    description: "क्लासिक मंचूरियन ग्रेवी में पके वेज बॉल्स / चिकन / प्रॉन्स",
  },

  // 23. Rice & Noodles From The Wok
  "fried-rice": {
    name: "फ्राइड राइस",
    description: "वोक में तेज़ आंच पर स्टर-फ्राई किए हुए उबले चावल",
  },
  "sichuan-rice-noodles": {
    name: "सिचुआन राइस / नूडल्स",
    description: "तीखी सिचुआन सॉस में सब्ज़ियों के साथ पके राइस / नूडल्स",
  },
  "burn-garlic-rice-noodles": {
    name: "बर्न्ट गार्लिक राइस / नूडल्स",
    description: "भुने हुए लहसुन और सब्ज़ियों के साथ वोक में टॉस राइस / नूडल्स",
  },
  "wok-tossed-hakka-noodles": {
    name: "वोक टॉस्ड हक्का नूडल्स",
    description: "ताज़ी सब्ज़ियों के साथ वोक में बने क्लासिक हक्का नूडल्स",
  },
  "fortune-rice": {
    name: "फ़ॉर्च्यून राइस",
    description: "फाइव स्पाइस और हरे प्याज़ के साथ वोक में टॉस किए हुए चावल",
  },
  "singapore-rice-noodles": {
    name: "सिंगापुर राइस / नूडल्स",
    description: "करी पाउडर, सूखी लाल मिर्च, तले काजू और वेज/चिकन/प्रॉन्स के साथ टॉस",
  },
  "hong-kong-rice-noodles": {
    name: "हांगकांग राइस / नूडल्स",
    description: "स्टार अनीस और सोया सॉस के स्वाद में वेज / चिकन / प्रॉन्स के साथ टॉस",
  },
  "thai-chili-basil-rice-noodles": {
    name: "थाई चिली बेसिल राइस / नूडल्स",
    description: "थाई मसालों, सॉस और हर्ब्स के साथ वेज / चिकन / प्रॉन्स राइस या नूडल्स",
  },
  "chilly-garlic-fried-rice-noodles": {
    name: "चिली गार्लिक फ्राइड राइस / नूडल्स",
    description: "चिली गार्लिक सॉस और चाइनीज़ मसालों के साथ टॉस राइस / नूडल्स",
  },
  "mangolian-fried-rice-noodles": {
    name: "मंगोलियन फ्राइड राइस / नूडल्स",
    description: "मंगोलियन सॉस और चाइनीज़ सीज़निंग में टॉस राइस / नूडल्स",
  },
  "triple-sichuan-rice": {
    name: "ट्रिपल सिचुआन राइस",
    description: "सिचुआन सॉस में टॉस राइस, ऊपर से तीखी सिचुआन ग्रेवी के साथ",
  },
  "thai-curry-red-green": {
    name: "थाई करी (रेड और ग्रीन)",
    description: "करी पेस्ट, नारियल के दूध और थाई हर्ब्स से बनी खुशबूदार करी",
  },

  // 24. Desserts
  "choco-lava-cake": {
    name: "चोको लावा केक",
    description: "अंदर से नरम और पिघली हुई गरम चॉकलेट से भरा चॉकलेट केक",
  },
  "sizzling-brownie": {
    name: "सिज़लिंग ब्राउनी",
    description: "आइसक्रीम स्कूप और ऊपर से पिघली हुई चॉकलेट सॉस के साथ गरमागरम ब्राउनी",
  },
  "baked-cheese-cake": {
    name: "बेक्ड चीज़केक",
    description: "क्रिस्पी क्रस्ट पर नरम और क्रीमी चीज़ फिलिंग वाला बेक्ड डेज़र्ट केक",
  },

  // 25. Flavored Ice Tea
  "lemon-ice-tea": {
    name: "लेमन आइस टी",
    description: "ताज़ा नींबू के स्वाद वाली ठंडी और रिफ्रेशिंग आइस टी",
  },
  "peach-ice-tea": {
    name: "पीच आइस टी",
    description: "पके हुए आड़ू के मीठे स्वाद वाली ठंडी आइस टी",
  },
  "strawberry-ice-tea": {
    name: "स्ट्रॉबेरी आइस टी",
    description: "मीठी स्ट्रॉबेरी के स्वाद वाली ठंडी रिफ्रेशिंग आइस टी",
  },

  // 26. Shakes
  "chocolate-shake": {
    name: "चॉकलेट शेक",
    description: "रिच और क्रीमी गाढ़ा चॉकलेट मिल्कशेक",
  },
  "oreo-shake": {
    name: "ओरियो शेक",
    description: "क्रश्ड ओरियो कुकीज़ के साथ बना गाढ़ा क्रीमी मिल्कशेक",
  },
  "kit-kat-shake": {
    name: "किट-कैट शेक",
    description: "क्रंची किट-कैट चॉकलेट के साथ बना क्रीमी मिल्कशेक",
  },
  "brownie-shake": {
    name: "ब्राउनी शेक",
    description: "फ़जी चॉकलेट ब्राउनी के साथ ब्लेंड किया हुआ गाढ़ा मिल्कशेक",
  },

  // 27. Mojito
  "virgin-mojito": {
    name: "वर्जिन मोहितो",
    description: "पुदीना और नींबू के ताज़ा स्वाद वाला क्लासिक स्पार्कलिंग मॉकटेल",
  },
  "green-apple-mojito": {
    name: "ग्रीन एप्पल मोहितो",
    description: "ताज़े हरे सेब, पुदीना और नींबू के स्वाद वाला स्पार्कलिंग मोहितो",
  },
  "cranberry-mojito": {
    name: "क्रैनबेरी मोहितो",
    description: "खट्टे-मीठे क्रैनबेरी, पुदीना और नींबू वाला स्पार्कलिंग मोहितो",
  },
  "mango-mojito": {
    name: "मैंगो मोहितो",
    description: "मीठे आम, पुदीने की पत्तियों और नींबू के साथ स्पार्कलिंग मोहितो",
  },
  "watermelon-mojito": {
    name: "वॉटरमेलन मोहितो",
    description: "क्रश्ड आइस और पुदीने के साथ ताज़ा तरबूज़ का स्पार्कलिंग मोहितो",
  },
  "orange-mojito": {
    name: "ऑरेंज मोहितो",
    description: "ताज़ा संतरे, पुदीना और नींबू के स्वाद वाला स्पार्कलिंग मोहितो",
  },

  // 28. Mocktail
  "mango-tango": {
    name: "मैंगो टैंगो",
    description: "ट्रॉपिकल मैंगो फ़्यूज़न मॉकटेल",
  },
  "guava-delight": {
    name: "गुआवा डिलाइट",
    description: "चटपटे ट्विस्ट के साथ रिफ्रेशिंग पिंक अमरूद मॉकटेल",
  },
  "pina-colada": {
    name: "पीना कोलाडा",
    description: "पाइनएप्पल जूस और कोकोनट क्रीम का क्रीमी ट्रॉपिकल ड्रिंक",
  },
  "italian-chocolate": {
    name: "इटालियन चॉकलेट",
    description: "ठंडा और रिच इटालियन स्टाइल चॉकलेट बेवरेज",
  },
  "cranberry-citrus": {
    name: "क्रैनबेरी सिट्रस",
    description: "क्रैनबेरी और खट्टे फलों का ताज़ा फ्रूट मॉकटेल",
  },
  "peppery-crush": {
    name: "पेपरी क्रश",
    description: "हल्के तीखे ट्विस्ट के साथ रिफ्रेशिंग फ्रूटी मॉकटेल",
  },
  "fruit-punch": {
    name: "फ्रूट पंच",
    description: "क्लासिक क्रीमी मिक्स्ड फ्रूट जूस मॉकटेल",
  },
  "april-lady": {
    name: "अप्रैल लेडी",
    description: "मीठे और फ्लोरल स्वाद वाला सिग्नेचर मॉकटेल",
  },
  "rosy-lips": {
    name: "रोज़ी लिप्स",
    description: "गुलाब और बेरी के स्वाद वाला रिफ्रेशिंग पिंक मॉकटेल",
  },
  sunshine: {
    name: "सनशाइन",
    description: "सिट्रस और ट्रॉपिकल फलों के स्वाद वाला सुनहरा मॉकटेल",
  },
  "virgin-sunset": {
    name: "वर्जिन सनसेट",
    description: "ऑरेंज और ग्रेनेडाइन की लेयर वाला रंगीन मॉकटेल",
  },
  "blue-tropical": {
    name: "ब्लू ट्रॉपिकल",
    description: "ब्लू कुरासाओ और ट्रॉपिकल सिट्रस स्वाद वाला मॉकटेल",
  },
  "black-current-margerita": {
    name: "ब्लैक करंट मार्गरिटा",
    description: "नमक लगी रिम के साथ खट्टा-मीठा ब्लैक करंट फ्रोज़न मॉकटेल",
  },
  "mango-margerita": {
    name: "मैंगो मार्गरिटा",
    description: "नींबू की गार्निश के साथ खट्टा-मीठा मैंगो मार्गरिटा मॉकटेल",
  },
  "stone-oven-special": {
    name: "स्टोन ओवन स्पेशल",
    description: "हाउस सिग्नेचर लेयर्ड स्पेशल मॉकटेल",
  },
  "watermelon-chatpata": {
    name: "वॉटरमेलन चटपटा",
    description: "भारतीय चाट मसाले के चटपटे स्वाद के साथ ताज़ा तरबूज़ मॉकटेल",
  },
  "pineapple-chatpata": {
    name: "पाइनएप्पल चटपटा",
    description: "चटपटे मसाले के साथ खट्टा-मीठा अनानास मॉकटेल",
  },
  "fruit-sangria": {
    name: "फ्रूट सांगरिया",
    description: "ताज़ा कटे हुए फलों से भरपूर नॉन-अल्कोहलिक फ्रूट सांगरिया",
  },
  "mango-bite": {
    name: "मैंगो बाइट",
    description: "कच्चे और पके आम के खट्टे-मीठे स्वाद वाला मॉकटेल",
  },
  "blue-russian": {
    name: "ब्लू रशियन",
    description: "ठंडा और फ़िज़ी वाइब्रेंट ब्लू सिट्रस मॉकटेल",
  },
  "kaccha-mango": {
    name: "कच्चा मैंगो",
    description: "पुदीने और मसालों के साथ चटपटा कच्चा आम कूलर मॉकटेल",
  },
  "fresh-lime-soda": {
    name: "फ्रेश लाइम सोडा",
    description: "क्लासिक ठंडा और ताज़ा नींबू सोडा",
  },
  "classic-cold-coffee": {
    name: "क्लासिक कोल्ड कॉफ़ी",
    description: "ठंडी, क्रीमी और झागदार क्लासिक कैफे कोल्ड कॉफ़ी",
  },
};

const DISH_HI_BY_ENG_NAME = new Map<string, string>();
for (const entry of Object.values(DISH_HI_BY_SLUG)) {
  // Also allow reverse lookup if needed via slug matching
  void entry;
}

export function localizeCategoryName(
  slug: string,
  englishName: string,
  lang: "en" | "hi"
): string {
  if (lang === "en") return englishName;
  return CATEGORY_HI_BY_SLUG[slug] ?? englishName;
}

export function localizeAddonName(
  slug: string,
  englishName: string,
  lang: "en" | "hi"
): string {
  if (lang === "en") return englishName;
  return ADDON_HI_BY_SLUG[slug] ?? englishName;
}

export function localizeDishName(
  slug: string,
  englishName: string,
  lang: "en" | "hi"
): string {
  if (lang === "en") return englishName;
  return DISH_HI_BY_SLUG[slug]?.name ?? englishName;
}

export function localizeDishDescription(
  slug: string,
  englishDescription: string,
  lang: "en" | "hi"
): string {
  if (lang === "en") return englishDescription;
  return DISH_HI_BY_SLUG[slug]?.description ?? englishDescription;
}

export function localizeTastingNote(
  tastingNote: string | undefined,
  lang: "en" | "hi"
): string {
  if (!tastingNote) return "";
  if (lang === "en") return tastingNote;
  return tastingNote
    .split("·")
    .map((part) => {
      const trimmed = part.trim();
      return TASTING_TAG_HI[trimmed.toLowerCase()] ?? trimmed;
    })
    .join(" · ");
}

export function localizeOrderItemName(
  englishName: string,
  itemsByName: Map<string, string>,
  lang: "en" | "hi"
): string {
  if (lang === "en") return englishName;
  const slug = itemsByName.get(englishName.toLowerCase());
  if (slug && DISH_HI_BY_SLUG[slug]) {
    return DISH_HI_BY_SLUG[slug].name;
  }
  return DISH_HI_BY_ENG_NAME.get(englishName.toLowerCase()) ?? englishName;
}
