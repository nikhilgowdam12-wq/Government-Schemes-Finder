import type { Language, Scheme } from '../types/scheme.ts';

function containsKannada(text: string): boolean {
  return /[\u0C80-\u0CFF]/.test(text);
}

function containsDevanagari(text: string): boolean {
  return /[\u0900-\u097F]/.test(text);
}

export function formatLocaleDate(
  raw: string | Date | undefined,
  language: Language,
): string | null {
  if (!raw) return null;
  const dateObj = raw instanceof Date ? raw : new Date(raw);
  if (Number.isNaN(dateObj.getTime())) return null;
  const locale =
    language === 'kn' ? 'kn-IN' : language === 'hi' ? 'hi-IN' : 'en-IN';
  try {
    return dateObj.toLocaleDateString(locale, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return null;
  }
}
export function localizeStateName(
  state: string | null | undefined,
  language: Language,
): string {
  const safeState = typeof state === 'string' ? state : '';
  const trimmed = safeState.trim();
  if (!trimmed || language === 'en') return safeState;
  if (language === 'kn' && containsKannada(trimmed)) return safeState;
  if (language === 'hi' && containsDevanagari(trimmed)) return safeState;

  const lower = trimmed.toLowerCase();
  if (lower === 'karnataka') {
    return language === 'kn' ? 'ಕರ್ನಾಟಕ' : 'कर्नाटक';
  }
  if (
    lower === 'all' ||
    lower === 'all india' ||
    lower === 'all states' ||
    lower === 'pan india' ||
    lower === 'pan-india' ||
    lower === 'india'
  ) {
    return language === 'kn' ? 'ಅಖಿಲ ಭಾರತ' : 'अखिल भारतीय';
  }
  return safeState;
}
export function localizeDivisionName(
  division: string | null | undefined,
  divisionLabels: Record<string, string>,
): string {
  const safeDivision = typeof division === 'string' ? division : '';
  const trimmed = safeDivision.trim();
  if (!trimmed) return safeDivision;
  if (divisionLabels[trimmed]) return divisionLabels[trimmed];

  const normalized = trimmed.toLowerCase();
  for (const [k, v] of Object.entries(divisionLabels)) {
    if (k.toLowerCase() === normalized) return v;
  }

  for (const rule of DIVISION_ALIAS_MAP) {
    if (rule.pattern.test(trimmed) && divisionLabels[rule.key]) {
      return divisionLabels[rule.key];
    }
  }

  return safeDivision;
}

const DIVISION_ALIAS_MAP: Array<{ pattern: RegExp; key: string }> = [
  { pattern: /\bhealth\b|\bmedical\b|\bcardiac\b/i, key: 'Health' },
  { pattern: /\bdisabilit|\bpwd\b|\budid\b/i, key: 'Disability' },
  { pattern: /\bwomen\b|\bchild\b|\bmaternity\b/i, key: 'Women & Child Welfare' },
  {
    pattern: /\bagri|\bfarmer|\brural\b|\birrigation\b/i,
    key: 'Agriculture & Rural Development',
  },
  {
    pattern: /\beducation\b|\bscholarship|\bstudent/i,
    key: 'Education & Scholarships',
  },
  {
    pattern: /\bmsme\b|\bentrepreneur|\benterprise|\bartisan|\bindustr/i,
    key: 'MSME/Entrepreneurship',
  },
];

interface BilingualText {
  kn: string;
  hi: string;
}

const DOCUMENT_RULES: Array<{ test: RegExp; labels: BilingualText }> = [
  {
    test: /^(?:caste\s*(?:&|and)\s*income|income\s*(?:&|and)\s*caste)\s*certificate/i,
    labels: {
      kn: 'ಆದಾಯ ಮತ್ತು ಜಾತಿ ಪ್ರಮಾಣಪತ್ರ',
      hi: 'आय एवं जाति प्रमाणपत्र',
    },
  },
  {
    test: /\bhusband\b.*\baadhaar\b/i,
    labels: {
      kn: 'ಪತಿಯ ಆಧಾರ್ ಕಾರ್ಡ್ (ಅನ್ವಯಿಸಿದರೆ)',
      hi: 'पति का आधार कार्ड (यदि लागू हो)',
    },
  },
  {
    test: /\baadhaar\b.*\blinked\b.*\bbank\b|\baadhaar[-\s]*(?:linked|seeded)\s*bank/i,
    labels: {
      kn: 'ಬ್ಯಾಂಕ್ ಖಾತೆಗೆ ಜೋಡಣೆಯಾದ ಆಧಾರ್ ಕಾರ್ಡ್',
      hi: 'बैंक खाते से लिंक आधार कार्ड',
    },
  },
  {
    test: /^aadhaar\s*(?:card)?(?:\s*\(.*\))?$/i,
    labels: {
      kn: 'ಆಧಾರ್ ಕಾರ್ಡ್',
      hi: 'आधार कार्ड',
    },
  },
  {
    test: /\bbpl\s*\/\s*apl\s*\/\s*antyodaya\s*ration\s*card\b/i,
    labels: {
      kn: 'ಬಿಪಿಎಲ್ / ಎಪಿಎಲ್ / ಅಂತ್ಯೋದಯ ಪಡಿತರ ಚೀಟಿ',
      hi: 'बीपीएल / एपीएल / अंत्योदय राशन कार्ड',
    },
  },
  {
    test: /\bration\s*card\s*\(\s*bpl\s*\/\s*apl\s*\)/i,
    labels: {
      kn: 'ಪಡಿತರ ಚೀಟಿ (ಬಿಪಿಎಲ್ / ಎಪಿಎಲ್)',
      hi: 'राशन कार्ड (बीपीएल / एपीएल)',
    },
  },
  {
    test: /\bration\s*card\b/i,
    labels: {
      kn: 'ಪಡಿತರ ಚೀಟಿ',
      hi: 'राशन कार्ड',
    },
  },
  {
    test: /\bincome\s*certificate\b/i,
    labels: {
      kn: 'ಆದಾಯ ಪ್ರಮಾಣಪತ್ರ',
      hi: 'आय प्रमाणपत्र',
    },
  },
  {
    test: /\bcaste\s*certificate\b/i,
    labels: {
      kn: 'ಜಾತಿ ಪ್ರಮಾಣಪತ್ರ',
      hi: 'जाति प्रमाणपत्र',
    },
  },
  {
    test: /\bbank\s*passbook\b.*\b(?:npci|aadhaar)/i,
    labels: {
      kn: 'ಬ್ಯಾಂಕ್ ಪಾಸ್‌ಬುಕ್ (NPCI / ಆಧಾರ್-ಲಿಂಕ್)',
      hi: 'बैंक पासबुक (NPCI / आधार-लिंक्ड)',
    },
  },
  {
    test: /\bbank\s*(?:passbook|account\s*details|account|details)\b/i,
    labels: {
      kn: 'ಬ್ಯಾಂಕ್ ಪಾಸ್‌ಬುಕ್ / ಖಾತೆ ವಿವರಗಳು',
      hi: 'बैंक पासबुक / खाता विवरण',
    },
  },
  {
    test: /\bpassport[-\s]*(?:size\s*)?photo(?:graph)?\b/i,
    labels: {
      kn: 'ಪಾಸ್‌ಪೋರ್ಟ್ ಅಳತೆಯ ಭಾವಚಿತ್ರ',
      hi: 'पासपोर्ट आकार का फोटो',
    },
  },
  {
    test: /\b(?:land\s*(?:ownership\s*)?records?|rtc\s*\/\s*pahani|pahani|khata)\b/i,
    labels: {
      kn: 'ಭೂ ದಾಖಲೆಗಳು (RTC / ಪಹಣಿ)',
      hi: 'भूमि रिकॉर्ड (RTC / पहनी)',
    },
  },
  {
    test: /\budid\b|\bdisability\s*certificate\b/i,
    labels: {
      kn: 'ಯುಡಿಐಡಿ (UDID) / ವೈದ್ಯಕೀಯ ವಿಕಲಚೇತನ ಪ್ರಮಾಣಪತ್ರ',
      hi: 'यूडीआईडी (UDID) / चिकित्सा दिव्यांगता प्रमाणपत्र',
    },
  },
  {
    test: /\bmother\s*(?:&|and)\s*child\s*protection|\bmcp\s*card\b/i,
    labels: {
      kn: 'ತಾಯಿ ಮತ್ತು ಮಗು ರಕ್ಷಣಾ ಕಾರ್ಡ್ (MCP)',
      hi: 'मातृ एवं शिशु सुरक्षा कार्ड (MCP)',
    },
  },
  {
    test: /\b(?:domicile|residence|address)\s*(?:certificate|proof)\b/i,
    labels: {
      kn: 'ನಿವಾಸ ದೃಢೀಕರಣ ಪತ್ರ',
      hi: 'निवास प्रमाणपत्र',
    },
  },
  {
    test: /\b(?:bonafide|college\s*admission)\b.*\bcertificate\b/i,
    labels: {
      kn: 'ವಿದ್ಯಾರ್ಥಿ ದೃಢೀಕರಣ (Bonafide) ಪ್ರಮಾಣಪತ್ರ',
      hi: 'संस्थान / बोनाफाइड छात्र प्रमाणपत्र',
    },
  },
  {
    test: /\bmarks?\s*(?:card|sheet)\b/i,
    labels: {
      kn: 'ಹಿಂದಿನ ವರ್ಷದ ಅಂಕಪಟ್ಟಿ',
      hi: 'पिछली कक्षा की अंकतालिका',
    },
  },
  {
    test: /\budyam\s*registration\b/i,
    labels: {
      kn: 'ಉದ್ಯಮ್ ನೋಂದಣಿ ಪ್ರಮಾಣಪತ್ರ',
      hi: 'उद्यम पंजीकरण प्रमाणपत्र',
    },
  },
  {
    test: /\bdetailed\s*project\s*report|\bdpr\b/i,
    labels: {
      kn: 'ವಿವರವಾದ ಯೋಜನಾ ವರದಿ (DPR)',
      hi: 'विस्तृत परियोजना रिपोर्ट (DPR)',
    },
  },
  {
    test: /\bfruits\b.*\bfarmer\s*id\b/i,
    labels: {
      kn: 'ಫ್ರೂಟ್ಸ್ (FRUITS) ರೈತ ಗುರುತಿನ ಸಂಖ್ಯೆ (FID)',
      hi: 'फ्रूट्स (FRUITS) किसान पहचान संख्या (FID)',
    },
  },
  {
    test: /\bsowing\b|\bcrop\s*survey\b/i,
    labels: {
      kn: 'ಬಿತ್ತನೆ / ಬೆಳೆ ಸಮೀಕ್ಷೆ ಘೋಷಣೆ',
      hi: 'बुवाई / फसल सर्वेक्षण घोषणा',
    },
  },
  {
    test: /\bpan\s*card\b/i,
    labels: {
      kn: 'ಪ್ಯಾನ್ (PAN) ಕಾರ್ಡ್',
      hi: 'पैन (PAN) कार्ड',
    },
  },
  {
    test: /\bvoter\s*id\b/i,
    labels: {
      kn: 'ಮತದಾರರ ಗುರುತಿನ ಚೀಟಿ',
      hi: 'मतदाता पहचान पत्र',
    },
  },
  {
    test: /\bbirth\s*certificate\b/i,
    labels: {
      kn: 'ಜನನ ಪ್ರಮಾಣಪತ್ರ',
      hi: 'जन्म प्रमाणपत्र',
    },
  },
  {
    test: /\bmarriage\s*certificate\b/i,
    labels: {
      kn: 'ವಿವಾಹ ಪ್ರಮಾಣಪತ್ರ',
      hi: 'विवाह प्रमाणपत्र',
    },
  },
  {
    test: /\bmedical\b.*\brecord\b|\bemergency\s*case\b/i,
    labels: {
      kn: 'ವೈದ್ಯಕೀಯ / ತುರ್ತು ಚಿಕಿತ್ಸೆ ದಾಖಲೆ',
      hi: 'चिकित्सा / आपातकालीन उपचार रिकॉर्ड',
    },
  },
  {
    test: /\bfee\s*receipt\b/i,
    labels: {
      kn: 'ಶುಲ್ಕ ರಸೀದಿ',
      hi: 'शुल्क रसीद',
    },
  },
  {
    test: /\bbusiness\s*\/\s*project\s*proposal\b/i,
    labels: {
      kn: 'ವ್ಯಾಪಾರ / ಯೋಜನಾ ಪ್ರಸ್ತಾವನೆ',
      hi: 'व्यवसाय / परियोजना प्रस्ताव',
    },
  },
  {
    test: /\bbusiness\s*plan\b.*\bshop\s*proof\b|\bshop\s*proof\b/i,
    labels: {
      kn: 'ವ್ಯಾಪಾರ ಯೋಜನೆ / ಅಂಗಡಿ ಪುರಾವೆ',
      hi: 'व्यवसाय योजना / दुकान प्रमाण',
    },
  },
  {
    test: /\bproof\s*of\s*karnataka\s*domicile\b|\bsmart\s*card\b/i,
    labels: {
      kn: 'ಕರ್ನಾಟಕ ನಿವಾಸ ದೃಢೀಕರಣ / ಸ್ಮಾರ್ಟ್ ಕಾರ್ಡ್',
      hi: 'कर्नाटक निवास प्रमाण / स्मार्ट कार्ड',
    },
  },
  {
    test: /\bgovernment\s*photo\s*id\b|\bphoto\s*id\b/i,
    labels: {
      kn: 'ಸರ್ಕಾರಿ ಭಾವಚಿತ್ರ ಗುರುತಿನ ಚೀಟಿ',
      hi: 'सरकारी फोटो पहचान पत्र',
    },
  },
  {
    test: /^mobile\s*number\b/i,
    labels: {
      kn: 'ಮೊಬೈಲ್ ಸಂಖ್ಯೆ (ಆಧಾರ್ ಲಿಂಕ್)',
      hi: 'मोबाइल नंबर (आधार लिंक्ड)',
    },
  },
  {
    test: /\bartisan\s*\/\s*trade\s*verification\b/i,
    labels: {
      kn: 'ಕುಶಲಕರ್ಮಿ / ವೃತ್ತಿ ಪರಿಶೀಲನೆ',
      hi: 'कारीगर / व्यवसाय सत्यापन',
    },
  },
  {
    test: /\bab[-\s]*ark\b|\bayushman\s*card\b/i,
    labels: {
      kn: 'ಎಬಿ-ಆರ್ಕೆ (AB-ArK) / ಆಯುಷ್ಮಾನ್ ಕಾರ್ಡ್',
      hi: 'एबी-एआरके (AB-ArK) / आयुष्मान कार्ड',
    },
  },
  {
    test: /\bguardian\s*details\b/i,
    labels: {
      kn: 'ಪೋಷಕರ / ಸಂರಕ್ಷಕರ ವಿವರಗಳು',
      hi: 'अभिभावक विवरण',
    },
  },
  {
    test: /\bsmall\s*\/\s*marginal\s*farmer\s*certificate\b/i,
    labels: {
      kn: 'ಸಣ್ಣ / ಅತಿಸಣ್ಣ ರೈತ ಪ್ರಮಾಣಪತ್ರ',
      hi: 'लघु / सीमांत किसान प्रमाणपत्र',
    },
  },
  {
    test: /\bcollege\s*admission\b/i,
    labels: {
      kn: 'ಕಾಲೇಜು ಪ್ರವೇಶ ರಸೀದಿ / ದಾಖಲಾತಿ ಪುರಾವೆ',
      hi: 'कॉलेज प्रवेश रसीद / प्रमाण',
    },
  },
  {
    test: /\bstudent\s*aadhaar\s*card\b/i,
    labels: {
      kn: 'ವಿದ್ಯಾರ್ಥಿ ಆಧಾರ್ ಕಾರ್ಡ್',
      hi: 'छात्र आधार कार्ड',
    },
  },
  {
    test: /\bfarmer\s*parent\s*details\b/i,
    labels: {
      kn: 'ರೈತ ಪೋಷಕರ ವಿವರ / ಫ್ರೂಟ್ಸ್ (FRUITS) ID',
      hi: 'किसान अभिभावक विवरण / फ्रूट्स (FRUITS) ID',
    },
  },
];

export function localizeDocumentLabel(
  rawDoc: string | null | undefined,
  language: Language,
): string {
  const safeDoc = typeof rawDoc === 'string' ? rawDoc : '';
  const trimmed = safeDoc.trim();
  if (!trimmed || language === 'en') return safeDoc;
  if (language === 'kn' && containsKannada(trimmed)) return safeDoc;
  if (language === 'hi' && containsDevanagari(trimmed)) return safeDoc;

  for (const rule of DOCUMENT_RULES) {
    if (rule.test.test(trimmed)) {
      return rule.labels[language];
    }
  }
  return safeDoc;
}

const CLAUSE_PHRASE_REPLACEMENTS: Array<{
  pattern: RegExp;
  kn: string;
  hi: string;
}> = [
  {
    pattern: /\(Karnataka domicile\)/gi,
    kn: '(ಕರ್ನಾಟಕ ನಿವಾಸಿ)',
    hi: '(कर्नाटक निवासी)',
  },
  {
    pattern: /\(Karnataka resident farmer\)/gi,
    kn: '(ಕರ್ನಾಟಕ ನಿವಾಸಿ ರೈತರು)',
    hi: '(कर्नाटक निवासी किसान)',
  },
  {
    pattern: /\(Karnataka resident\)/gi,
    kn: '(ಕರ್ನಾಟಕ ನಿವಾಸಿ)',
    hi: '(कर्नाटक निवासी)',
  },
  {
    pattern: /\(All-India eligibility\)/gi,
    kn: '(ಅಖಿಲ ಭಾರತ ಅರ್ಹತೆ)',
    hi: '(अखिल भारतीय पात्रता)',
  },
  {
    pattern: /\(All-India\)/gi,
    kn: '(ಅಖಿಲ ಭಾರತ)',
    hi: '(अखिल भारतीय)',
  },
  {
    pattern: /\(Woman head of household\)/gi,
    kn: '(ಕುಟುಂಬದ ಯಜಮಾನಿ ಮಹಿಳೆ)',
    hi: '(परिवार की महिला मुखिया)',
  },
  {
    pattern: /\(Adult applicant >= 18 yrs\)/gi,
    kn: '(ವಯಸ್ಕ ಅರ್ಜಿದಾರರು >= 18 ವರ್ಷ)',
    hi: '(वयस्क आवेदक >= 18 वर्ष)',
  },
  {
    pattern: /\(Non-income-tax \/ <= ₹2,00,000\)/gi,
    kn: '(ಆದಾಯ ತೆರಿಗೆ ಪಾವತಿಸದವರು / <= ₹2,00,000)',
    hi: '(गैर-आयकरदाता / <= ₹2,00,000)',
  },
  {
    pattern: /\(Active agricultural occupation\)/gi,
    kn: '(ಸಕ್ರಿಯ ಕೃಷಿ ವೃತ್ತಿ)',
    hi: '(सक्रिय कृषि व्यवसाय)',
  },
  {
    pattern: /\(Cultivable holding > 0 acres\)/gi,
    kn: '(ಕೃಷಿ ಯೋಗ್ಯ ಭೂಮಿ > 0 ಎಕರೆ)',
    hi: '(कृषि योग्य भूमि > 0 एकड़)',
  },
  {
    pattern: /\(BPL \/ low-income household\)/gi,
    kn: '(ಬಿಪಿಎಲ್ / ಕಡಿಮೆ ಆದಾಯದ ಕುಟುಂಬ)',
    hi: '(बीपीएल / कम आय वाला परिवार)',
  },
  {
    pattern: /\(Certified Person with Disability >= 40%\)/gi,
    kn: '(ಪ್ರಮಾಣೀಕೃತ ವಿಕಲಚೇತನರು >= 40%)',
    hi: '(प्रमाणित दिव्यांगजन >= 40%)',
  },
  {
    pattern: /\(Post-matric student\)/gi,
    kn: '(ಮೆಟ್ರಿಕ್ ನಂತರದ ವಿದ್ಯಾರ್ಥಿ)',
    hi: '(पोस्ट-मैट्रिक छात्र)',
  },
  {
    pattern: /\(Micro\/Small enterprise or artisan promoter\)/gi,
    kn: '(ಸೂಕ್ಷ್ಮ / ಸಣ್ಣ ಉದ್ಯಮಿ ಅಥವಾ ಕುಶಲಕರ್ಮಿ)',
    hi: '(सूक्ष्म/लघु उद्यमी या कारीगर)',
  },
  {
    pattern: /\(Pregnant or lactating woman\)/gi,
    kn: '(ಗರ್ಭಿಣಿ ಅಥವಾ ಬಾಣಂತಿ ಮಹಿಳೆ)',
    hi: '(गर्भवती या स्तनपान कराने वाली महिला)',
  },
  {
    pattern: /\(Women applicant\)/gi,
    kn: '(ಮಹಿಳಾ ಅರ್ಜಿದಾರರು)',
    hi: '(महिला आवेदक)',
  },
  {
    pattern: /\(Age threshold\)/gi,
    kn: '(ವಯೋಮಿತಿ ಮಾನದಂಡ)',
    hi: '(आयु सीमा मानदंड)',
  },
  {
    pattern: /\(Income ceiling\)/gi,
    kn: '(ಆದಾಯ ಮಿತಿ)',
    hi: '(आय सीमा)',
  },
];

export function localizeClauseReference(
  clauseRef: string | null | undefined,
  language: Language,
): string {
  const safeClause = typeof clauseRef === 'string' ? clauseRef : '';
  const trimmed = safeClause.trim();
  if (!trimmed || language === 'en') return safeClause;
  if (language === 'kn' && containsKannada(trimmed)) return safeClause;
  if (language === 'hi' && containsDevanagari(trimmed)) return safeClause;

  let out = safeClause;
  for (const rep of CLAUSE_PHRASE_REPLACEMENTS) {
    out = out.replace(rep.pattern, language === 'kn' ? rep.kn : rep.hi);
  }
  return out;
}

interface KnownSchemeTranslationEntry {
  match: RegExp;
  kn: { name: string; summary: string };
  hi: { name: string; summary: string };
}

const KNOWN_SCHEME_FALLBACKS: KnownSchemeTranslationEntry[] = [
  {
    match: /\bmission\s*shakti\b/i,
    kn: {
      name: 'ಮಿಷನ್ ಶಕ್ತಿ (ಸಮಗ್ರ ಮಹಿಳಾ ಸಬಲೀಕರಣ ಕಾರ್ಯಕ್ರಮ)',
      summary:
        'ಸಂಕಷ್ಟದಲ್ಲಿರುವ ಮಹಿಳೆಯರಿಗೆ ಸುರಕ್ಷತೆ, ಆಶ್ರಯ, ಕಾನೂನು ನೆರವು, ಕೌಶಲ್ಯ ತರಬೇತಿ ಮತ್ತು ಸಬಲೀಕರಣ ಸೇವೆಗಳನ್ನು ಒದಗಿಸುವ ಕೇಂದ್ರ ಸರ್ಕಾರದ ಯೋಜನೆ.',
    },
    hi: {
      name: 'मिशन शक्ति (एकीकृत महिला सशक्तिकरण कार्यक्रम)',
      summary:
        'संकटग्रस्त महिलाओं को सुरक्षा, आश्रय, कानूनी सहायता, कौशल प्रशिक्षण और सशक्तिकरण सेवाएं प्रदान करने वाली केंद्रीय योजना।',
    },
  },
  {
    match: /\bpmmvy\b|matru\s*vandana/i,
    kn: {
      name: 'ಪ್ರಧಾನ ಮಂತ್ರಿ ಮಾತೃ ವಂದನಾ ಯೋಜನೆ (PMMVY)',
      summary:
        'ಗರ್ಭಿಣಿಯರು ಮತ್ತು ಬಾಣಂತಿಯರಿಗೆ ಪೌಷ್ಟಿಕಾಂಶ ಮತ್ತು ವೇತನ ನಷ್ಟ ಪರಿಹಾರಕ್ಕಾಗಿ ಡಿಬಿಟಿ ಮೂಲಕ ₹5,000 ವರೆಗೆ ನಗದು ನೆರವು ನೀಡುವ ಕೇಂದ್ರ ಮಾತೃತ್ವ ಯೋಜನೆ.',
    },
    hi: {
      name: 'प्रधानमंत्री मातृ वंदना योजना (PMMVY)',
      summary:
        'गर्भवती महिलाओं और स्तनपान कराने वाली माताओं को पोषण और मजदूरी हानि की भरपाई के लिए डीबीटी के माध्यम से ₹5,000 तक की सहायता।',
    },
  },
  {
    match: /\bhrudaya\s*jyothi\b|puneeth\s*rajkumar/i,
    kn: {
      name: 'ಡಾ. ಪುನೀತ್ ರಾಜ್‌ಕುಮಾರ್ ಹೃದಯ ಜ್ಯೋತಿ ಯೋಜನೆ',
      summary:
        'ಕರ್ನಾಟಕದ ಸಾರ್ವಜನಿಕ ಆಸ್ಪತ್ರೆಗಳಲ್ಲಿ ಹೃದಯಾಘಾತ ತುರ್ತು ಚಿಕಿತ್ಸೆ, ಉಚಿತ ಟೆನೆಕ್ಟೆಪ್ಲೇಸ್ (Tenecteplase) ಚುಚ್ಚುಮದ್ದು ಮತ್ತು ಸ್ಟೆಂಟ್/ಆಂಜಿಯೋಗ್ರಾಮ್ ಆರೈಕೆ ಒದಗಿಸುವ ರಾಜ್ಯ ಯೋಜನೆ.',
    },
    hi: {
      name: 'डॉ. पुनीत राजकुमार हृदय ज्योति योजना',
      summary:
        'कर्नाटक के सार्वजनिक अस्पतालों में आपातकालीन हृदय देखभाल, निःशुल्क जीवन रक्षक इंजेक्शन और एंजियोग्राम उपचार प्रदान करने वाली राज्य योजना।',
    },
  },
  {
    match: /\badip\b|aids\s*(?:&|and)\s*appliances/i,
    kn: {
      name: 'ವಿಕಲಚೇತನರಿಗೆ ಸಹಾಯಕ ಸಾಧನಗಳ ಖರೀದಿ ನೆರವು (ADIP ಯೋಜನೆ)',
      summary:
        'ಪ್ರಮಾಣೀಕೃತ ವಿಕಲಚೇತನ ನಾಗರಿಕರಿಗೆ ಉಚಿತ ಅಥವಾ ರಿಯಾಯಿತಿ ದರದಲ್ಲಿ ತ್ರಿಚಕ್ರ ವಾಹನ, ಶ್ರವಣ ಯಂತ್ರ, ವೀಲ್‌ಚೇರ್ ಮತ್ತು ಕೃತಕ ಅಂಗಗಳನ್ನು ಒದಗಿಸುವ ಕೇಂದ್ರ ಯೋಜನೆ.',
    },
    hi: {
      name: 'दिव्यांगजनों को सहायक उपकरण सहायता योजना (ADIP)',
      summary:
        'प्रमाणित दिव्यांग नागरिकों को निःशुल्क या रियायती दर पर ट्राईसाइकिल, व्हीलचेयर, श्रवण यंत्र और कृत्रिम अंग प्रदान करने वाली केंद्रीय योजना।',
    },
  },
  {
    match: /\bgruha\s*jyothi\b/i,
    kn: {
      name: 'ಗೃಹ ಜ್ಯೋತಿ ಯೋಜನೆ',
      summary:
        'ಕರ್ನಾಟಕದ ಗೃಹ ವಿದ್ಯುತ್ ಗ್ರಾಹಕರಿಗೆ ತಿಂಗಳಿಗೆ 200 ಯೂನಿಟ್‌ಗಳವರೆಗೆ ಉಚಿತ ವಿದ್ಯುತ್ ಸೌಲಭ್ಯ ನೀಡುವ ರಾಜ್ಯ ಸರ್ಕಾರದ ಖಾತರಿ ಯೋಜನೆ.',
    },
    hi: {
      name: 'गृह ज्योति योजना',
      summary:
        'कर्नाटक के घरेलू बिजली उपभोक्ताओं को प्रति माह 200 यूनिट तक निःशुल्क बिजली प्रदान करने वाली राज्य गारंटी योजना।',
    },
  },
  {
    match: /\banna\s*bhagya\b/i,
    kn: {
      name: 'ಅನ್ನ ಭಾಗ್ಯ ಯೋಜನೆ',
      summary:
        'ಕರ್ನಾಟಕದ ಅಂತ್ಯೋದಯ ಮತ್ತು ಬಿಪಿಎಲ್ ಪಡಿತರ ಚೀಟಿ ಕುಟುಂಬಗಳ ಪ್ರತಿ ಸದಸ್ಯರಿಗೆ ಉಚಿತ ಆಹಾರ ಧಾನ್ಯ ಮತ್ತು ಡಿಬಿಟಿ ಆಹಾರ ನೆರವು ಒದಗಿಸುವ ಯೋಜನೆ.',
    },
    hi: {
      name: 'अन्न भाग्य योजना',
      summary:
        'कर्नाटक के अंत्योदय और बीपीएल राशन कार्ड परिवारों के प्रत्येक सदस्य को निःशुल्क खाद्यान्न और खाद्य सहायता प्रदान करने वाली योजना।',
    },
  },
  {
    match: /\bshakti\s*scheme\b|\bfree\s*bus\s*travel\b/i,
    kn: {
      name: 'ಶಕ್ತಿ ಯೋಜನೆ (ಮಹಿಳೆಯರಿಗೆ ಉಚಿತ ಬಸ್ ಪ್ರಯಾಣ)',
      summary:
        'ಕರ್ನಾಟಕ ನಿವಾಸಿ ಮಹಿಳೆಯರಿಗೆ ರಾಜ್ಯ ರಸ್ತೆ ಸಾರಿಗೆ ಸಂಸ್ಥೆಯ (KSRTC, BMTC, NWKRTC, KKRTC) ಸಾಮಾನ್ಯ ಮತ್ತು ವೇಗದೂತ ಬಸ್‌ಗಳಲ್ಲಿ ಉಚಿತ ಪ್ರಯಾಣ.',
    },
    hi: {
      name: 'शक्ति योजना (महिलाओं के लिए निःशुल्क बस यात्रा)',
      summary:
        'कर्नाटक निवासी महिलाओं के लिए राज्य सड़क परिवहन निगम की साधारण और एक्सप्रेस बसों में निःशुल्क यात्रा।',
    },
  },
  {
    match: /\byuva\s*nidhi\b/i,
    kn: {
      name: 'ಯುವ ನಿಧಿ ಯೋಜನೆ',
      summary:
        'ಕರ್ನಾಟಕದ ನಿರುದ್ಯೋಗಿ ಪದವೀಧರರಿಗೆ ತಿಂಗಳಿಗೆ ₹3,000 ಮತ್ತು ಡಿಪ್ಲೊಮಾ ಪದವೀಧರರಿಗೆ ತಿಂಗಳಿಗೆ ₹1,500 ನಿರುದ್ಯೋಗ ಭತ್ಯೆ.',
    },
    hi: {
      name: 'युवा निधि योजना',
      summary:
        'कर्नाटक के बेरोजगार स्नातकों को ₹3,000 प्रति माह और डिप्लोमा धारकों को ₹1,500 प्रति माह बेरोजगारी सहायता।',
    },
  },
  {
    match: /\bsandhya\s*suraksha\b/i,
    kn: {
      name: 'ಸಂಧ್ಯಾ ಸುರಕ್ಷಾ ಯೋಜನೆ',
      summary:
        'ಕರ್ನಾಟಕದ ಕಡಿಮೆ ಆದಾಯದ ಹಿರಿಯ ನಾಗರಿಕರಿಗೆ ಮಾಸಿಕ ಸಾಮಾಜಿಕ ಭದ್ರತಾ ಪಿಂಚಣಿ ನೆರವು.',
    },
    hi: {
      name: 'संध्या सुरक्षा योजना',
      summary:
        'कर्नाटक के कम आय वाले वरिष्ठ नागरिकों को मासिक सामाजिक सुरक्षा पेंशन सहायता।',
    },
  },
  {
    match: /\budyogini\b/i,
    kn: {
      name: 'ಉದ್ಯೋಗಿನಿ ಯೋಜನೆ',
      summary:
        'ಮಹಿಳಾ ಉದ್ಯಮಿಗಳಿಗೆ ಸ್ವಂತ ವ್ಯಾಪಾರ ಮತ್ತು ಸೂಕ್ಷ್ಮ ಉದ್ಯಮ ಪ್ರಾರಂಭಿಸಲು ಬ್ಯಾಂಕ್ ಸಾಲ ಮತ್ತು ಸಬ್ಸಿಡಿ ನೆರವು.',
    },
    hi: {
      name: 'उद्योगिनी योजना',
      summary:
        'महिला उद्यमियों को अपना व्यवसाय और सूक्ष्म उद्यम शुरू करने के लिए बैंक ऋण और सब्सिडी सहायता।',
    },
  },
  {
    match: /\bganga\s*kalyana\b/i,
    kn: {
      name: 'ಗಂಗಾ ಕಲ್ಯಾಣ ಯೋಜನೆ',
      summary:
        'ಸಣ್ಣ ಮತ್ತು ಅತಿಸಣ್ಣ ರೈತರ ಕೃಷಿ ಭೂಮಿಗೆ ಕೊಳವೆಬಾವಿ ಕೊರೆಸಲು ಮತ್ತು ಪಂಪ್‌ಸೆಟ್ ಅಳವಡಿಕೆಗೆ ರಾಜ್ಯ ಸರ್ಕಾರದ ನೀರಾವರಿ ಸಹಾಯಧನ.',
    },
    hi: {
      name: 'गंगा कल्याण योजना',
      summary:
        'लघु एवं सीमांत किसानों की कृषि भूमि पर बोरवेल और पंपसेट सिंचाई के लिए राज्य सरकार की सब्सिडी सहायता।',
    },
  },
  {
    match: /\bvidyasiri\b/i,
    kn: {
      name: 'ವಿದ್ಯಾಸಿರಿ (ಆಹಾರ ಮತ್ತು ವಸತಿ ವಿದ್ಯಾರ್ಥಿವೇತನ)',
      summary:
        'ಹಾಸ್ಟೆಲ್ ಸೌಲಭ್ಯ ದೊರೆಯದ ಹಿಂದುಳಿದ ಮತ್ತು ಮೆಟ್ರಿಕ್ ನಂತರದ ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ಮಾಸಿಕ ₹1,500 ಊಟ ಮತ್ತು ವಸತಿ ಭತ್ಯೆ.',
    },
    hi: {
      name: 'विद्यासिरी (भोजन एवं आवास छात्रवृत्ति)',
      summary:
        'हॉस्टल सुविधा से वंचित पोस्ट-मैट्रिक छात्रों को ₹1,500 प्रति माह भोजन और आवास भत्ता सहायता।',
    },
  },
  {
    match: /\braitha\s*vidya\s*nidhi\b/i,
    kn: {
      name: 'ಮುಖ್ಯಮಂತ್ರಿ ರೈತ ವಿದ್ಯಾ ನಿಧಿ ವಿದ್ಯಾರ್ಥಿವೇತನ',
      summary:
        'ಕರ್ನಾಟಕದ ರೈತರ ಮಕ್ಕಳ ಉನ್ನತ ಶಿಕ್ಷಣಕ್ಕಾಗಿ ವಾರ್ಷಿಕ ವಿದ್ಯಾರ್ಥಿವೇತನ ಪ್ರೋತ್ಸಾಹಧನ.',
    },
    hi: {
      name: 'मुख्यमंत्री रैत विद्या निधि छात्रवृत्ति',
      summary:
        'कर्नाटक के किसान परिवारों के छात्रों की उच्च शिक्षा के लिए वार्षिक छात्रवृत्ति सहायता।',
    },
  },
  {
    match: /\bpm[-\s]*svanidhi\b/i,
    kn: {
      name: 'ಪಿಎಂ ಸ್ವನಿಧಿ (PM SVANidhi) ಬೀದಿ ಬದಿ ವ್ಯಾಪಾರಿಗಳ ಸಾಲ ಯೋಜನೆ',
      summary:
        'ಬೀದಿ ಬದಿ ವ್ಯಾಪಾರಿಗಳಿಗೆ ಯಾವುದೇ ಭದ್ರತೆ ಇಲ್ಲದೆ ಕೈಗೆಟಕುವ ದುಡಿಯುವ ಬಂಡವಾಳ ಸಾಲ ಮತ್ತು ಬಡ್ಡಿ ಸಹಾಯಧನ.',
    },
    hi: {
      name: 'पीएम स्वनिधि (स्ट्रीट वेंडर कार्यशील पूंजी ऋण योजना)',
      summary:
        'रेहड़ी-पटरी विक्रेताओं के लिए बिना गारंटी कार्यशील पूंजी ऋण और ब्याज सब्सिडी।',
    },
  },
  {
    match: /\bsukanya\s*samriddhi\b/i,
    kn: {
      name: 'ಸುಕನ್ಯಾ ಸಮೃದ್ಧಿ ಯೋಜನೆ',
      summary:
        'ಹೆಣ್ಣು ಮಕ್ಕಳ ಶಿಕ್ಷಣ ಮತ್ತು ಭವಿಷ್ಯಕ್ಕಾಗಿ ಹೆಚ್ಚಿನ ಬಡ್ಡಿದರ ಮತ್ತು ತೆರಿಗೆ ವಿನಾಯಿತಿ ಹೊಂದಿರುವ ಕೇಂದ್ರ ಉಳಿತಾಯ ಯೋಜನೆ.',
    },
    hi: {
      name: 'सुकन्या समृद्धि योजना',
      summary:
        'बालिकाओं की शिक्षा और भविष्य के लिए उच्च ब्याज दर और कर लाभ वाली केंद्रीय बचत योजना।',
    },
  },
];

export function localizeSchemeContent(
  scheme: Scheme,
  language: Language,
): { name: string; summary: string; required_documents: string[] } {
  const baseDocs = scheme.required_documents || [];
  if (language === 'en') {
    return {
      name: scheme.name,
      summary: scheme.summary,
      required_documents: baseDocs,
    };
  }

  const stored = scheme.translations?.[language];
  const fallbackMatch = KNOWN_SCHEME_FALLBACKS.find(
    (entry) => entry.match.test(scheme.name) || entry.match.test(scheme.id),
  );

  const name = stored?.name?.trim()
    ? stored.name
    : fallbackMatch
      ? fallbackMatch[language].name
      : scheme.name;

  const summary = stored?.summary?.trim()
    ? stored.summary
    : fallbackMatch
      ? fallbackMatch[language].summary
      : scheme.summary;

  const rawDocs =
    stored?.required_documents && stored.required_documents.length > 0
      ? stored.required_documents
      : baseDocs;

  return {
    name,
    summary,
    required_documents: rawDocs.map((doc) => localizeDocumentLabel(doc, language)),
  };
}
