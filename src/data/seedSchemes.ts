import type { Scheme } from '../types/scheme.ts';

export const STANDARD_DIVISIONS = [
  'Health',
  'Disability',
  'Women & Child Welfare',
  'Agriculture & Rural Development',
  'Education & Scholarships',
  'MSME/Entrepreneurship',
] as const;

export const SEED_SCHEMES: Scheme[] = [
  {
    id: 'gruha-lakshmi',
    name: 'Gruha Lakshmi Scheme',
    level: 'state',
    state: 'Karnataka',
    domain: 'Women & Child Welfare',
    summary:
      'Monthly financial assistance of ₹2,000 transferred directly via DBT to the woman head of the household in Karnataka holding an Antyodaya, BPL, or APL ration card.',
    official_url: 'https://sevasindhugs.karnataka.gov.in/',
    required_documents: [
      'Aadhaar Card linked to bank account',
      'BPL / APL / Antyodaya Ration Card',
      'Bank passbook (NPCI seeded)',
      'Husband Aadhaar Card (if applicable)',
    ],
    criteria: [
      {
        criterion_id: 'gl-state',
        field: 'state',
        operator: 'eq',
        value: 'Karnataka',
        clause_ref: 'GO WCD-2023 §2.1 (Karnataka domicile)',
      },
      {
        criterion_id: 'gl-gender',
        field: 'gender',
        operator: 'eq',
        value: 'female',
        clause_ref: 'GO WCD-2023 §2.2 (Woman head of household)',
      },
      {
        criterion_id: 'gl-age',
        field: 'age',
        operator: 'gte',
        value: 18,
        clause_ref: 'GO WCD-2023 §2.3 (Adult applicant >= 18 yrs)',
      },
      {
        criterion_id: 'gl-income',
        field: 'annual_income',
        operator: 'lte',
        value: 200000,
        clause_ref: 'GO WCD-2023 §3.1 (Non-income-tax / <= ₹2,00,000)',
      },
    ],
    translations: {
      kn: {
        name: 'ಗೃಹ ಲಕ್ಷ್ಮಿ ಯೋಜನೆ',
        summary:
          'ಕರ್ನಾಟಕದಲ್ಲಿ ಅಂತ್ಯೋದಯ, ಬಿಪಿಎಲ್ ಅಥವಾ ಎಪಿಎಲ್ ಪಡಿತರ ಚೀಟಿ ಹೊಂದಿರುವ ಕುಟುಂಬದ ಯಜಮಾನಿ ಮಹಿಳೆಗೆ ಡಿಬಿಟಿ ಮೂಲಕ ತಿಂಗಳಿಗೆ ₹2,000 ಆರ್ಥಿಕ ನೆರವು.',
        required_documents: [
          'ಬ್ಯಾಂಕ್ ಖಾತೆಗೆ ಜೋಡಣೆಯಾದ ಆಧಾರ್ ಕಾರ್ಡ್',
          'ಬಿಪಿಎಲ್ / ಎಪಿಎಲ್ / ಅಂತ್ಯೋದಯ ಪಡಿತರ ಚೀಟಿ',
          'ಬ್ಯಾಂಕ್ ಪಾಸ್‌ಬುಕ್ (NPCI ಸೀಡೆಡ್)',
          'ಪತಿಯ ಆಧಾರ್ ಕಾರ್ಡ್ (ಅನ್ವಯಿಸಿದರೆ)',
        ],
      },
      hi: {
        name: 'गृह लक्ष्मी योजना',
        summary:
          'कर्नाटक में अंत्योदय, बीपीएल या एपीएल राशन कार्ड धारक परिवार की महिला मुखिया को डीबीटी के माध्यम से ₹2,000 प्रति माह की वित्तीय सहायता।',
        required_documents: [
          'बैंक खाते से लिंक आधार कार्ड',
          'बीपीएल / एपीएल / अंत्योदय राशन कार्ड',
          'बैंक पासबुक (NPCI सीडेड)',
          'पति का आधार कार्ड (यदि लागू हो)',
        ],
      },
    },
    updated_at: '2026-01-15T09:00:00.000Z',
  },
  {
    id: 'karnataka-farmer-input-support',
    name: 'Karnataka Farmer Input Support (Raitha Siri / Krishi)',
    level: 'state',
    state: 'Karnataka',
    domain: 'Agriculture & Rural Development',
    summary:
      'Direct cultivation input and millet/crop support subsidy per hectare via FRUITS portal for small and marginal farmers in Karnataka.',
    official_url: 'https://raitamitra.karnataka.gov.in/',
    required_documents: [
      'FRUITS Farmer ID (FID)',
      'RTC / Pahani land record',
      'Aadhaar-linked Bank Account',
      'Sowing / Crop Survey declaration',
    ],
    criteria: [
      {
        criterion_id: 'kfis-state',
        field: 'state',
        operator: 'eq',
        value: 'Karnataka',
        clause_ref: 'KSDA Circular 2024 §1.1 (Karnataka resident farmer)',
      },
      {
        criterion_id: 'kfis-occ',
        field: 'occupation',
        operator: 'in',
        value: ['farmer', 'cultivator', 'agricultural laborer'],
        clause_ref: 'KSDA Circular 2024 §1.2 (Active agricultural occupation)',
      },
      {
        criterion_id: 'kfis-land-min',
        field: 'land_acres',
        operator: 'gt',
        value: 0,
        clause_ref: 'KSDA Circular 2024 §2.1 (Cultivable holding > 0 acres)',
      },
      {
        criterion_id: 'kfis-land-max',
        field: 'land_acres',
        operator: 'lte',
        value: 5,
        clause_ref: 'KSDA Circular 2024 §2.2 (Small/marginal holding <= 5 acres)',
      },
    ],
    translations: {
      kn: {
        name: 'ಕರ್ನಾಟಕ ರೈತ ಕೃಷಿ ಪರಿಕರ ನೆರವು (ರೈತ ಸಿರಿ)',
        summary:
          'ಕರ್ನಾಟಕದ ಸಣ್ಣ ಮತ್ತು ಅತಿ ಸಣ್ಣ ರೈತರಿಗೆ FRUITS ಪೋರ್ಟಲ್ ಮೂಲಕ ಕೃಷಿ ಪರಿಕರ ಮತ್ತು ಸಿರಿಧಾನ್ಯ ಬೆಳೆ ಸಹಾಯಧನ.',
        required_documents: [
          'FRUITS ರೈತ ಗುರುತಿನ ಸಂಖ್ಯೆ (FID)',
          'ಆರ್‌ಟಿಸಿ / ಪಹಣಿ ಭೂ ದಾಖಲೆ',
          'ಆಧಾರ್ ಜೋಡಿತ ಬ್ಯಾಂಕ್ ಖಾತೆ',
          'ಬೆಳೆ ಸಮೀಕ್ಷೆ / ಬಿತ್ತನೆ ದೃಢೀಕರಣ',
        ],
      },
      hi: {
        name: 'कर्नाटक किसान इनपुट सहायता (रैत सिरी)',
        summary:
          'कर्नाटक के छोटे और सीमांत किसानों को FRUITS पोर्टल के माध्यम से खेती इनपुट और मोटे अनाज की फसल के लिए प्रत्यक्ष सहायता।',
        required_documents: [
          'FRUITS किसान आईडी (FID)',
          'आरटीसी / पहनी भूमि अभिलेख',
          'आधार से जुड़ा बैंक खाता',
          'बुवाई / फसल सर्वेक्षण घोषणा',
        ],
      },
    },
    updated_at: '2026-01-15T09:00:00.000Z',
  },
  {
    id: 'post-matric-scholarship-ka',
    name: 'Post-Matric Scholarship Support (SSP Karnataka)',
    level: 'state',
    state: 'Karnataka',
    domain: 'Education & Scholarships',
    summary:
      'State Scholarship Portal (SSP) tuition fee reimbursement and maintenance allowance for eligible post-matric students enrolled in Karnataka institutions.',
    official_url: 'https://ssp.postmatric.karnataka.gov.in/',
    required_documents: [
      'SATS / College Registration Number',
      'Valid Caste & Income Certificate (RD Number)',
      'Previous year marks card',
      'Aadhaar-seeded bank account',
    ],
    criteria: [
      {
        criterion_id: 'pms-state',
        field: 'state',
        operator: 'eq',
        value: 'Karnataka',
        clause_ref: 'SSP Guidelines §2.1 (Karnataka domicile student)',
      },
      {
        criterion_id: 'pms-student',
        field: 'is_student',
        operator: 'eq',
        value: true,
        clause_ref: 'SSP Guidelines §2.2 (Enrolled in post-matric course)',
      },
      {
        criterion_id: 'pms-age-min',
        field: 'age',
        operator: 'gte',
        value: 15,
        clause_ref: 'SSP Guidelines §2.4 (Post-matric age >= 15)',
      },
      {
        criterion_id: 'pms-income',
        field: 'annual_income',
        operator: 'lte',
        value: 250000,
        clause_ref: 'SSP Guidelines §3.1 (Family income <= ₹2,50,000)',
      },
    ],
    translations: {
      kn: {
        name: 'ಮೆಟ್ರಿಕ್ ನಂತರದ ವಿದ್ಯಾರ್ಥಿವೇತನ ನೆರವು (SSP ಕರ್ನಾಟಕ)',
        summary:
          'ಕರ್ನಾಟಕದ ಮಾನ್ಯತೆ ಪಡೆದ ಕಾಲೇಜುಗಳಲ್ಲಿ ವ್ಯಾಸಂಗ ಮಾಡುತ್ತಿರುವ ಅರ್ಹ ವಿದ್ಯಾರ್ಥಿಗಳಿಗೆ ಶುಲ್ಕ ಮರುಪಾವತಿ ಮತ್ತು ನಿರ್ವಹಣಾ ಭತ್ಯೆ.',
        required_documents: [
          'SATS / ಕಾಲೇಜು ನೋಂದಣಿ ಸಂಖ್ಯೆ',
          'ಜಾತಿ ಮತ್ತು ಆದಾಯ ಪ್ರಮಾಣ ಪತ್ರ (RD ಸಂಖ್ಯೆ)',
          'ಹಿಂದಿನ ವರ್ಷದ ಅಂಕಪಟ್ಟಿ',
          'ಆಧಾರ್ ಜೋಡಿತ ಬ್ಯಾಂಕ್ ಖಾತೆ',
        ],
      },
      hi: {
        name: 'पोस्ट-मैट्रिक छात्रवृत्ति सहायता (SSP कर्नाटक)',
        summary:
          'कर्नाटक के मान्यता प्राप्त संस्थानों में नामांकित पात्र छात्रों के लिए राज्य छात्रवृत्ति पोर्टल के माध्यम से शुल्क प्रतिपूर्ति और भत्ता।',
        required_documents: [
          'SATS / कॉलेज पंजीकरण संख्या',
          'वैध जाति एवं आय प्रमाण पत्र (RD संख्या)',
          'पिछले वर्ष की अंकतालिका',
          'आधार से जुड़ा बैंक खाता',
        ],
      },
    },
    updated_at: '2026-01-15T09:00:00.000Z',
  },
  {
    id: 'ayushman-bharat-arogya-karnataka',
    name: 'Ayushman Bharat Arogya Karnataka (AB-ArK)',
    level: 'central',
    state: 'Karnataka',
    domain: 'Health',
    summary:
      'Cashless secondary and tertiary hospitalization coverage up to ₹5,00,000 per family per year across empaneled public and private hospitals in Karnataka and India.',
    official_url: 'https://arogya.karnataka.gov.in/',
    required_documents: [
      'Aadhaar Card',
      'Ration Card (BPL / APL)',
      'AB-ArK Health Card (e-KYC)',
    ],
    criteria: [
      {
        criterion_id: 'abark-state',
        field: 'state',
        operator: 'eq',
        value: 'Karnataka',
        clause_ref: 'AB-ArK MoU §1.3 (Resident of Karnataka)',
      },
      {
        criterion_id: 'abark-income',
        field: 'annual_income',
        operator: 'lte',
        value: 500000,
        clause_ref: 'AB-ArK Scheme Rules §4.1 (Eligible household ceiling <= ₹5,00,000)',
      },
    ],
    translations: {
      kn: {
        name: 'ಆಯುಷ್ಮಾನ್ ಭಾರತ್ ಆರೋಗ್ಯ ಕರ್ನಾಟಕ (AB-ArK)',
        summary:
          'ನೋಂದಾಯಿತ ಸರ್ಕಾರಿ ಮತ್ತು ಖಾಸಗಿ ಆಸ್ಪತ್ರೆಗಳಲ್ಲಿ ಕುಟುಂಬಕ್ಕೆ ವಾರ್ಷಿಕ ₹5,00,000 ವರೆಗೆ ನಗದು ರಹಿತ ಚಿಕಿತ್ಸಾ ಸೌಲಭ್ಯ.',
        required_documents: [
          'ಆಧಾರ್ ಕಾರ್ಡ್',
          'ಪಡಿತರ ಚೀಟಿ (ಬಿಪಿಎಲ್ / ಎಪಿಎಲ್)',
          'AB-ArK ಆರೋಗ್ಯ ಕಾರ್ಡ್ (e-KYC)',
        ],
      },
      hi: {
        name: 'आयुष्मान भारत आरोग्य कर्नाटक (AB-ArK)',
        summary:
          'सूचीबद्ध सरकारी और निजी अस्पतालों में प्रति परिवार प्रति वर्ष ₹5,00,000 तक का कैशलेस माध्यमिक और तृतीयक उपचार कवरेज।',
        required_documents: [
          'आधार कार्ड',
          'राशन कार्ड (बीपीएल / एपीएल)',
          'AB-ArK स्वास्थ्य कार्ड (e-KYC)',
        ],
      },
    },
    updated_at: '2026-01-15T09:00:00.000Z',
  },
  {
    id: 'karnataka-pwd-monthly-allowance',
    name: 'Karnataka Differently Abled / PwD Monthly Allowance',
    level: 'state',
    state: 'Karnataka',
    domain: 'Disability',
    summary:
      'Monthly social security pension (₹800 to ₹1,400 based on disability percentage) for persons with certified disabilities residing in Karnataka.',
    official_url: 'https://sevasindhu.karnataka.gov.in/',
    required_documents: [
      'UDID Card / Medical Disability Certificate (>= 40%)',
      'Aadhaar Card',
      'Income Certificate',
      'Bank passbook or Post Office account',
    ],
    criteria: [
      {
        criterion_id: 'pwd-state',
        field: 'state',
        operator: 'eq',
        value: 'Karnataka',
        clause_ref: 'DWDSS Pension Order §2.1 (Karnataka resident)',
      },
      {
        criterion_id: 'pwd-flag',
        field: 'has_disability',
        operator: 'eq',
        value: true,
        clause_ref: 'DWDSS Pension Order §2.2 (Certified PwD beneficiary)',
      },
      {
        criterion_id: 'pwd-income',
        field: 'annual_income',
        operator: 'lte',
        value: 120000,
        clause_ref: 'DWDSS Pension Order §3.1 (Annual income <= ₹1,20,000)',
      },
    ],
    translations: {
      kn: {
        name: 'ಕರ್ನಾಟಕ ವಿಕಲಚೇತನರ ಮಾಸಿಕ ಪಿಂಚಣಿ ಯೋಜನೆ',
        summary:
          'ಕರ್ನಾಟಕದಲ್ಲಿ ನೆಲೆಸಿರುವ ಪ್ರಮಾಣಿತ ವಿಕಲಚೇತನ ನಾಗರಿಕರಿಗೆ ಅಂಗವೈಕಲ್ಯ ಪ್ರಮಾಣಕ್ಕೆ ಅನುಗುಣವಾಗಿ ಮಾಸಿಕ ₹800 ರಿಂದ ₹1,400 ಸಾಮಾಜಿಕ ಭದ್ರತಾ ಪಿಂಚಣಿ.',
        required_documents: [
          'UDID ಕಾರ್ಡ್ / ವೈದ್ಯಕೀಯ ಅಂಗವಿಕಲ ಪ್ರಮಾಣ ಪತ್ರ (>= 40%)',
          'ಆಧಾರ್ ಕಾರ್ಡ್',
          'ಆದಾಯ ಪ್ರಮಾಣ ಪತ್ರ',
          'ಬ್ಯಾಂಕ್ ಪಾಸ್‌ಬುಕ್ ಅಥವಾ ಅಂಚೆ ಕಚೇರಿ ಖಾತೆ',
        ],
      },
      hi: {
        name: 'कर्नाटक दिव्यांगजन मासिक पेंशन योजना',
        summary:
          'कर्नाटक में रहने वाले प्रमाणित दिव्यांग नागरिकों को दिव्यांगता प्रतिशत के आधार पर ₹800 से ₹1,400 प्रतिमाह सामाजिक सुरक्षा पेंशन।',
        required_documents: [
          'UDID कार्ड / चिकित्सा दिव्यांगता प्रमाण पत्र (>= 40%)',
          'आधार कार्ड',
          'आय प्रमाण पत्र',
          'बैंक पासबुक या डाकघर खाता',
        ],
      },
    },
    updated_at: '2026-01-15T09:00:00.000Z',
  },
  {
    id: 'niramaya-health-insurance',
    name: 'Niramaya Health Insurance Scheme',
    level: 'central',
    state: 'All',
    domain: 'Health',
    summary:
      'National Trust affordable health insurance providing up to ₹1,00,000 annual medical reimbursement (OPD, surgeries, therapies) for persons with developmental and severe disabilities across India.',
    official_url: 'https://thenationaltrust.gov.in/content/scheme/niramaya.php',
    required_documents: [
      'UDID / National Trust Disability Certificate',
      'Aadhaar Card of beneficiary',
      'Address proof & passport photograph',
    ],
    criteria: [
      {
        criterion_id: 'niramaya-pwd',
        field: 'has_disability',
        operator: 'eq',
        value: true,
        clause_ref: 'National Trust Act §14 (Eligible PwD beneficiary)',
      },
      {
        criterion_id: 'niramaya-age',
        field: 'age',
        operator: 'gte',
        value: 0,
        clause_ref: 'Niramaya Guidelines §2.1 (All age groups covered)',
      },
    ],
    translations: {
      kn: {
        name: 'ನಿರಾಮಯ ಆರೋಗ್ಯ ವಿಮಾ ಯೋಜನೆ',
        summary:
          'ವಿಶೇಷ ಚೇತನ ನಾಗರಿಕರಿಗೆ OPD, ಶಸ್ತ್ರಚಿಕಿತ್ಸೆ ಮತ್ತು ಚಿಕಿತ್ಸೆಗಳಿಗಾಗಿ ವಾರ್ಷಿಕ ₹1,00,000 ವರೆಗೆ ಆರೋಗ್ಯ ವಿಮಾ ಮರುಪಾವತಿ.',
        required_documents: [
          'UDID / ನ್ಯಾಷನಲ್ ಟ್ರಸ್ಟ್ ಅಂಗವಿಕಲ ಪ್ರಮಾಣ ಪತ್ರ',
          'ಫಲಾನುಭವಿಯ ಆಧಾರ್ ಕಾರ್ಡ್',
          'ವಿಳಾಸ ಪುರಾವೆ ಮತ್ತು ಪಾಸ್‌ಪೋರ್ಟ್ ಭಾವಚಿತ್ರ',
        ],
      },
      hi: {
        name: 'निरामया स्वास्थ्य बीमा योजना',
        summary:
          'दिव्यांगजनों के लिए ओपीडी, सर्जरी और थेरेपी सहित प्रति वर्ष ₹1,00,000 तक का किफायती स्वास्थ्य बीमा कवरेज।',
        required_documents: [
          'UDID / नेशनल ट्रस्ट दिव्यांगता प्रमाण पत्र',
          'लाभार्थी का आधार कार्ड',
          'पता प्रमाण और पासपोर्ट फोटो',
        ],
      },
    },
    updated_at: '2026-01-15T09:00:00.000Z',
  },
  {
    id: 'pm-kisan-income-support',
    name: 'PM-KISAN Income Support',
    level: 'central',
    state: 'All',
    domain: 'Agriculture & Rural Development',
    summary:
      'Central sector income support of ₹6,000 per year in three equal four-monthly installments transferred directly to landholding farmer families.',
    official_url: 'https://pmkisan.gov.in/',
    required_documents: [
      'Aadhaar Card (e-KYC completed)',
      'Landholding ownership records (RTC / Khata)',
      'Bank account linked with Aadhaar',
    ],
    criteria: [
      {
        criterion_id: 'pmk-occ',
        field: 'occupation',
        operator: 'in',
        value: ['farmer', 'cultivator', 'landholder farmer'],
        clause_ref: 'PM-KISAN Operational Guidelines §2 (Landholding farmer)',
      },
      {
        criterion_id: 'pmk-land',
        field: 'land_acres',
        operator: 'gt',
        value: 0,
        clause_ref: 'PM-KISAN Operational Guidelines §3 (Cultivable land > 0 acres)',
      },
      {
        criterion_id: 'pmk-income',
        field: 'annual_income',
        operator: 'lte',
        value: 600000,
        clause_ref: 'PM-KISAN Exclusion Clause §4 (Non-taxpayer threshold)',
      },
    ],
    translations: {
      kn: {
        name: 'ಪಿಎಂ-ಕಿಸಾನ್ ಆದಾಯ ನೆರವು ಯೋಜನೆ',
        summary:
          'ಭೂ ಹಿಡುವಳಿದಾರ ರೈತ ಕುಟುಂಬಗಳಿಗೆ ಪ್ರತಿ ವರ್ಷ ₹6,000 ಆರ್ಥಿಕ ನೆರವನ್ನು ಮೂರು ಕಂತುಗಳಲ್ಲಿ ನೇರವಾಗಿ ಬ್ಯಾಂಕ್ ಖಾತೆಗೆ ಜಮೆ ಮಾಡಲಾಗುತ್ತದೆ.',
        required_documents: [
          'ಆಧಾರ್ ಕಾರ್ಡ್ (e-KYC ಪೂರ್ಣಗೊಂಡಿರಬೇಕು)',
          'ಭೂ ಮಾಲೀಕತ್ವದ ದಾಖಲೆಗಳು (RTC / ಖಾತಾ)',
          'ಆಧಾರ್ ಜೋಡಿತ ಬ್ಯಾಂಕ್ ಖಾತೆ',
        ],
      },
      hi: {
        name: 'पीएम-किसान सम्मान निधि योजना',
        summary:
          'भूमिधारक किसान परिवारों को तीन समान किस्तों में ₹6,000 प्रति वर्ष की प्रत्यक्ष आय सहायता।',
        required_documents: [
          'आधार कार्ड (e-KYC पूर्ण)',
          'भूमि स्वामित्व अभिलेख (RTC / खतौनी)',
          'आधार से जुड़ा बैंक खाता',
        ],
      },
    },
    updated_at: '2026-01-15T09:00:00.000Z',
  },
  {
    id: 'karnataka-msme-enterprise-support',
    name: 'Karnataka MSME Enterprise Support',
    level: 'state',
    state: 'Karnataka',
    domain: 'MSME/Entrepreneurship',
    summary:
      'Capital investment subsidy, interest subvention, and Udyam registration incentives under the Karnataka Industrial Policy for micro and small entrepreneurs.',
    official_url: 'https://udyamimitra.karnataka.gov.in/',
    required_documents: [
      'Udyam Registration Certificate',
      'Detailed Project Report (DPR)',
      'Aadhaar & PAN Card',
      'Karnataka enterprise address / lease deed',
    ],
    criteria: [
      {
        criterion_id: 'msme-state',
        field: 'state',
        operator: 'eq',
        value: 'Karnataka',
        clause_ref: 'KA Industrial Policy §5.1 (Enterprise situated in Karnataka)',
      },
      {
        criterion_id: 'msme-age-min',
        field: 'age',
        operator: 'gte',
        value: 18,
        clause_ref: 'KA Industrial Policy §5.2 (Adult promoter >= 18 yrs)',
      },
      {
        criterion_id: 'msme-age-max',
        field: 'age',
        operator: 'lt',
        value: 65,
        clause_ref: 'KA Industrial Policy §5.3 (Promoter age < 65 yrs)',
      },
      {
        criterion_id: 'msme-occ',
        field: 'occupation',
        operator: 'in',
        value: ['entrepreneur', 'artisan', 'msme owner', 'business', 'self-employed'],
        clause_ref: 'KA Industrial Policy §5.4 (MSME / Artisan / Self-employed)',
      },
      {
        criterion_id: 'msme-non-student',
        field: 'is_student',
        operator: 'ne',
        value: true,
        clause_ref: 'KA Industrial Policy §5.5 (Full-time promoter, not full-time student)',
      },
    ],
    translations: {
      kn: {
        name: 'ಕರ್ನಾಟಕ ಎಂಎಸ್‌ಎಂಇ ಉದ್ಯಮ ನೆರವು ಯೋಜನೆ',
        summary:
          'ಕರ್ನಾಟಕ ಕೈಗಾರಿಕಾ ನೀತಿಯಡಿ ಸೂಕ್ಷ್ಮ ಮತ್ತು ಸಣ್ಣ ಉದ್ಯಮಿಗಳಿಗೆ ಬಂಡವಾಳ ಹೂಡಿಕೆ ಸಹಾಯಧನ ಮತ್ತು ಬಡ್ಡಿ ರಿಯಾಯಿತಿ.',
        required_documents: [
          'ಉದ್ಯಮ್ ನೋಂದಣಿ ಪ್ರಮಾಣ ಪತ್ರ',
          'ವಿವರವಾದ ಯೋಜನಾ ವರದಿ (DPR)',
          'ಆಧಾರ್ ಮತ್ತು ಪ್ಯಾನ್ ಕಾರ್ಡ್',
          'ಕರ್ನಾಟಕ ಉದ್ಯಮ ವಿಳಾಸ / ಬಾಡಿಗೆ ಕರಾರು',
        ],
      },
      hi: {
        name: 'कर्नाटक एमएसएमई उद्यम सहायता योजना',
        summary:
          'कर्नाटक औद्योगिक नीति के तहत सूक्ष्म और लघु उद्यमियों के लिए पूंजी निवेश सब्सिडी और ब्याज सहायता।',
        required_documents: [
          'उद्यम पंजीकरण प्रमाण पत्र',
          'विस्तृत परियोजना रिपोर्ट (DPR)',
          'आधार और पैन कार्ड',
          'कर्नाटक उद्यम पता / पट्टा विलेख',
        ],
      },
    },
    updated_at: '2026-01-15T09:00:00.000Z',
  },
];
