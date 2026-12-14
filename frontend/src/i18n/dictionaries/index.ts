import type { LanguageCode } from '../languages'

export type Dictionary = {
  listen: string
  stopListening: string
  voiceUnavailable: string
  password: string
  passwordPrivacy: string
  urlScanner: string
  analyze: string
  emergency: string
  nextSteps: string
  language: string
}

const english: Dictionary = {
  listen: 'Listen',
  stopListening: 'Stop listening',
  voiceUnavailable: 'This device does not have a voice for the selected language.',
  password: 'Password audit',
  passwordPrivacy: 'Your password stays on this device. Only a short hash prefix is sent for the optional breach check.',
  urlScanner: 'URL scanner',
  analyze: 'Analyze',
  emergency: 'Emergency help',
  nextSteps: 'Safer next steps',
  language: 'Language',
}

const dictionaries: Record<LanguageCode, Dictionary> = {
  en: english,
  as: { listen: 'শুনক', stopListening: 'শুনা বন্ধ কৰক', voiceUnavailable: 'এই ডিভাইচত নিৰ্বাচিত ভাষাৰ কণ্ঠ নাই।', password: 'পাছৱৰ্ড পৰীক্ষা', passwordPrivacy: 'আপোনাৰ পাছৱৰ্ড এই ডিভাইচতে থাকে।', urlScanner: 'URL পৰীক্ষক', analyze: 'বিশ্লেষণ কৰক', emergency: 'জৰুৰী সহায়', nextSteps: 'নিৰাপদ পৰৱৰ্তী পদক্ষেপ', language: 'ভাষা' },
  bn: { listen: 'শুনুন', stopListening: 'শোনা বন্ধ করুন', voiceUnavailable: 'এই ডিভাইসে নির্বাচিত ভাষার কণ্ঠস্বর নেই।', password: 'পাসওয়ার্ড পরীক্ষা', passwordPrivacy: 'আপনার পাসওয়ার্ড এই ডিভাইসেই থাকে।', urlScanner: 'URL পরীক্ষা', analyze: 'বিশ্লেষণ করুন', emergency: 'জরুরি সহায়তা', nextSteps: 'নিরাপদ পরবর্তী পদক্ষেপ', language: 'ভাষা' },
  brx: { listen: 'सुन', stopListening: 'सुननाय बन्द खालाम', voiceUnavailable: 'बे डिभाइसआव सायख’ जानाय रावनि आवाज गैया।', password: 'पासवर्ड नायबिजिर', passwordPrivacy: 'नोंथांनि पासवर्ड बे डिभाइसआव थायो।', urlScanner: 'URL नायबिजिर', analyze: 'बिजिर', emergency: 'जरुरी मदद', nextSteps: 'सुरक्षित उननि थाखो', language: 'राव' },
  doi: { listen: 'सुनो', stopListening: 'सुनना बंद करो', voiceUnavailable: 'इस डिवाइस च चुनी दी भाषा दी आवाज़ नेईं।', password: 'पासवर्ड जांच', passwordPrivacy: 'तुंदा पासवर्ड इस डिवाइस पर गै।', urlScanner: 'URL जांच', analyze: 'जांच करो', emergency: 'आपातकालीन मदद', nextSteps: 'सुरक्षित अगले कदम', language: 'भाषा' },
  gu: { listen: 'સાંભળો', stopListening: 'સાંભળવાનું બંધ કરો', voiceUnavailable: 'આ ઉપકરણમાં પસંદ કરેલી ભાષાનો અવાજ ઉપલબ્ધ નથી.', password: 'પાસવર્ડ તપાસ', passwordPrivacy: 'તમારો પાસવર્ડ આ ઉપકરણ પર જ રહે છે.', urlScanner: 'URL તપાસક', analyze: 'વિશ્લેષણ કરો', emergency: 'તાત્કાલિક સહાય', nextSteps: 'સુરક્ષિત આગળનાં પગલાં', language: 'ભાષા' },
  hi: { listen: 'सुनें', stopListening: 'सुनना बंद करें', voiceUnavailable: 'इस डिवाइस में चुनी गई भाषा की आवाज़ उपलब्ध नहीं है।', password: 'पासवर्ड जाँच', passwordPrivacy: 'आपका पासवर्ड इसी डिवाइस पर रहता है।', urlScanner: 'URL जाँच', analyze: 'विश्लेषण करें', emergency: 'आपातकालीन सहायता', nextSteps: 'सुरक्षित अगले कदम', language: 'भाषा' },
  kn: { listen: 'ಆಲಿಸಿ', stopListening: 'ಆಲಿಸುವುದನ್ನು ನಿಲ್ಲಿಸಿ', voiceUnavailable: 'ಈ ಸಾಧನದಲ್ಲಿ ಆಯ್ಕೆಮಾಡಿದ ಭಾಷೆಯ ಧ್ವನಿ ಲಭ್ಯವಿಲ್ಲ.', password: 'ಪಾಸ್‌ವರ್ಡ್ ಪರಿಶೀಲನೆ', passwordPrivacy: 'ನಿಮ್ಮ ಪಾಸ್‌ವರ್ಡ್ ಈ ಸಾಧನದಲ್ಲೇ ಇರುತ್ತದೆ.', urlScanner: 'URL ಪರಿಶೀಲನೆ', analyze: 'ವಿಶ್ಲೇಷಿಸಿ', emergency: 'ತುರ್ತು ಸಹಾಯ', nextSteps: 'ಸುರಕ್ಷಿತ ಮುಂದಿನ ಕ್ರಮಗಳು', language: 'ಭಾಷೆ' },
  ks: { listen: 'وُچھِو', stopListening: 'وُچھُن بند کٔرِو', voiceUnavailable: 'یِمِس ڈیوایسَس پیٹھ چُنیٛت زَبانُک آواز چھُ نہٕ۔', password: 'پاس ورڈ جانچ', passwordPrivacy: 'تُہند پاس ورڈ اِمِس ڈیوایسَس پیٹھ چھُ۔', urlScanner: 'URL جانچ', analyze: 'تجزیہ کٔرِو', emergency: 'ہنگامی مدد', nextSteps: 'محفوظ اگلے قدم', language: 'زَبان' },
  kok: { listen: 'आयकात', stopListening: 'आयकप बंद करात', voiceUnavailable: 'ह्या साधनांत निवडिल्ल्या भाशेचो आवाज उपलब्ध ना.', password: 'पासवर्ड तपासणी', passwordPrivacy: 'तुमचो पासवर्ड ह्या साधनाचेरच उरता.', urlScanner: 'URL तपासणी', analyze: 'विश्लेषण करात', emergency: 'तातडीची मदत', nextSteps: 'सुरक्षित फुडले पांवडें', language: 'भास' },
  mai: { listen: 'सुनू', stopListening: 'सुनब बंद करू', voiceUnavailable: 'एहि उपकरण पर चुनल भाषा के आवाज उपलब्ध नहि अछि।', password: 'पासवर्ड जाँच', passwordPrivacy: 'अहाँक पासवर्ड एहि उपकरण पर रहैत अछि।', urlScanner: 'URL जाँच', analyze: 'विश्लेषण करू', emergency: 'आपातकालीन सहायता', nextSteps: 'सुरक्षित अगिला कदम', language: 'भाषा' },
  ml: { listen: 'കേൾക്കുക', stopListening: 'കേൾക്കുന്നത് നിർത്തുക', voiceUnavailable: 'ഈ ഉപകരണത്തിൽ തിരഞ്ഞെടുത്ത ഭാഷയ്ക്കുള്ള ശബ്ദം ലഭ്യമല്ല.', password: 'പാസ്‌വേഡ് പരിശോധന', passwordPrivacy: 'നിങ്ങളുടെ പാസ്‌വേഡ് ഈ ഉപകരണത്തിൽ തന്നെ തുടരും.', urlScanner: 'URL പരിശോധന', analyze: 'വിശകലനം ചെയ്യുക', emergency: 'അടിയന്തര സഹായം', nextSteps: 'സുരക്ഷിതമായ അടുത്ത നടപടികൾ', language: 'ഭാഷ' },
  mni: { listen: 'তাবিয়ু', stopListening: 'তাবা লেপ্পা লোইশিনবিযু', voiceUnavailable: 'মসিগী ডিভাইসতা খনগৎলবা লোলগী ভয়েস লৈতে।', password: 'পাসৱার্ড য়েংশিনবা', passwordPrivacy: 'অদোমগী পাসৱার্ড অসি ডিভাইস অসিদা লৈ।', urlScanner: 'URL য়েংশিনবা', analyze: 'এনালাইস তৌ', emergency: 'ইমার্জেন্সি মতমদা মতেং', nextSteps: 'সেফগী মথংগী স্টেপশিং', language: 'লোল' },
  mr: { listen: 'ऐका', stopListening: 'ऐकणे थांबवा', voiceUnavailable: 'या उपकरणावर निवडलेल्या भाषेचा आवाज उपलब्ध नाही.', password: 'पासवर्ड तपासणी', passwordPrivacy: 'तुमचा पासवर्ड याच उपकरणावर राहतो.', urlScanner: 'URL तपासणी', analyze: 'विश्लेषण करा', emergency: 'तातडीची मदत', nextSteps: 'सुरक्षित पुढील पावले', language: 'भाषा' },
  ne: { listen: 'सुन्नुहोस्', stopListening: 'सुन्न रोक्नुहोस्', voiceUnavailable: 'यस उपकरणमा छानिएको भाषाको आवाज उपलब्ध छैन।', password: 'पासवर्ड जाँच', passwordPrivacy: 'तपाईंको पासवर्ड यही उपकरणमा रहन्छ।', urlScanner: 'URL जाँच', analyze: 'विश्लेषण गर्नुहोस्', emergency: 'आपत्कालीन सहायता', nextSteps: 'सुरक्षित अर्को कदम', language: 'भाषा' },
  or: { listen: 'ଶୁଣନ୍ତୁ', stopListening: 'ଶୁଣିବା ବନ୍ଦ କରନ୍ତୁ', voiceUnavailable: 'ଏହି ଡିଭାଇସରେ ବଛାଯାଇଥିବା ଭାଷାର ସ୍ୱର ନାହିଁ।', password: 'ପାସୱାର୍ଡ ଯାଞ୍ଚ', passwordPrivacy: 'ଆପଣଙ୍କ ପାସୱାର୍ଡ ଏହି ଡିଭାଇସରେ ରହେ।', urlScanner: 'URL ଯାଞ୍ଚ', analyze: 'ବିଶ୍ଳେଷଣ କରନ୍ତୁ', emergency: 'ଜରୁରୀ ସହାୟତା', nextSteps: 'ସୁରକ୍ଷିତ ପରବର୍ତ୍ତୀ ପଦକ୍ଷେପ', language: 'ଭାଷା' },
  pa: { listen: 'ਸੁਣੋ', stopListening: 'ਸੁਣਨਾ ਬੰਦ ਕਰੋ', voiceUnavailable: 'ਇਸ ਡਿਵਾਈਸ ਉੱਤੇ ਚੁਣੀ ਭਾਸ਼ਾ ਦੀ ਆਵਾਜ਼ ਉਪਲਬਧ ਨਹੀਂ ਹੈ।', password: 'ਪਾਸਵਰਡ ਜਾਂਚ', passwordPrivacy: 'ਤੁਹਾਡਾ ਪਾਸਵਰਡ ਇਸ ਡਿਵਾਈਸ ਉੱਤੇ ਹੀ ਰਹਿੰਦਾ ਹੈ।', urlScanner: 'URL ਜਾਂਚ', analyze: 'ਵਿਸ਼ਲੇਸ਼ਣ ਕਰੋ', emergency: 'ਐਮਰਜੈਂਸੀ ਮਦਦ', nextSteps: 'ਸੁਰੱਖਿਅਤ ਅਗਲੇ ਕਦਮ', language: 'ਭਾਸ਼ਾ' },
  sa: { listen: 'शृणुत', stopListening: 'श्रवणं स्थगयत', voiceUnavailable: 'अस्मिन् उपकरणे चयनितभाषायाः स्वरः नास्ति।', password: 'गुप्तशब्दपरीक्षा', passwordPrivacy: 'भवतः गुप्तशब्दः अस्मिन्नेव उपकरणे तिष्ठति।', urlScanner: 'URL परीक्षणम्', analyze: 'विश्लेषयत', emergency: 'आपत्सहाय्यम्', nextSteps: 'सुरक्षिताः अग्रिमाः उपायाः', language: 'भाषा' },
  sat: { listen: 'ᱟᱧᱢᱟᱹᱞᱢᱮ', stopListening: 'ᱟᱧᱢᱟᱹᱞ ᱵᱚᱱᱫ ᱢᱮ', voiceUnavailable: 'ᱱᱚᱶᱟ ᱰᱤᱵᱷᱟᱭᱤᱥ ᱨᱮ ᱵᱟᱪᱷᱟᱣ ᱠᱟᱱ ᱯᱟᱹᱨᱥᱤ ᱨᱮᱭᱟᱜ ᱥᱟᱰᱮ ᱵᱟᱹᱱᱩᱜᱼᱟ।', password: 'ᱯᱟᱥᱣᱟᱨᱰ ᱧᱮᱞ', passwordPrivacy: 'ᱟᱢᱟᱜ ᱯᱟᱥᱣᱟᱨᱰ ᱱᱚᱶᱟ ᱰᱤᱵᱷᱟᱭᱤᱥ ᱨᱮᱜᱮ ᱛᱟᱦᱮᱱᱟ।', urlScanner: 'URL ᱧᱮᱞ', analyze: 'ᱵᱤᱥᱞᱮᱥᱚᱱ ᱢᱮ', emergency: 'ᱵᱷᱟᱹᱜᱤ ᱜᱚᱲᱚ', nextSteps: 'ᱵᱷᱟᱹᱜᱤ ᱛᱟᱭᱚᱢ ᱯᱟᱹᱦᱴᱟ', language: 'ᱯᱟᱹᱨᱥᱤ' },
  sd: { listen: 'ٻُڌو', stopListening: 'ٻُڌڻ بند ڪريو', voiceUnavailable: 'هن ڊوائيس تي چونڊيل ٻوليءَ جو آواز موجود ناهي.', password: 'پاسورڊ جاچ', passwordPrivacy: 'توهان جو پاسورڊ هن ڊوائيس تي ئي رهي ٿو.', urlScanner: 'URL جاچ', analyze: 'تجزيو ڪريو', emergency: 'هنگامي مدد', nextSteps: 'محفوظ ايندڙ قدم', language: 'ٻولي' },
  ta: { listen: 'கேளுங்கள்', stopListening: 'கேட்பதை நிறுத்து', voiceUnavailable: 'இந்தச் சாதனத்தில் தேர்ந்தெடுத்த மொழிக்கான குரல் இல்லை.', password: 'கடவுச்சொல் தணிக்கை', passwordPrivacy: 'உங்கள் கடவுச்சொல் இந்தச் சாதனத்திலேயே இருக்கும்.', urlScanner: 'URL சரிபார்ப்பு', analyze: 'பகுப்பாய்வு செய்', emergency: 'அவசர உதவி', nextSteps: 'பாதுகாப்பான அடுத்த படிகள்', language: 'மொழி' },
  te: { listen: 'వినండి', stopListening: 'వినడం ఆపండి', voiceUnavailable: 'ఈ పరికరంలో ఎంచుకున్న భాషకు వాయిస్ లేదు.', password: 'పాస్‌వర్డ్ తనిఖీ', passwordPrivacy: 'మీ పాస్‌వర్డ్ ఈ పరికరంలోనే ఉంటుంది.', urlScanner: 'URL తనిఖీ', analyze: 'విశ్లేషించండి', emergency: 'అత్యవసర సహాయం', nextSteps: 'సురక్షిత తదుపరి చర్యలు', language: 'భాష' },
  ur: { listen: 'سنیں', stopListening: 'سننا بند کریں', voiceUnavailable: 'اس آلے پر منتخب زبان کی آواز دستیاب نہیں۔', password: 'پاس ورڈ کی جانچ', passwordPrivacy: 'آپ کا پاس ورڈ اسی آلے پر رہتا ہے۔', urlScanner: 'URL کی جانچ', analyze: 'تجزیہ کریں', emergency: 'ہنگامی مدد', nextSteps: 'محفوظ اگلے اقدامات', language: 'زبان' },
}

export function getDictionary(language: LanguageCode): Dictionary {
  return dictionaries[language]
}
