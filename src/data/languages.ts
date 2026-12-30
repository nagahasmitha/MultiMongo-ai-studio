import type { DatabaseId, LanguageCode, LanguageOption } from '../types';

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'auto', label: 'Auto Detect', nativeLabel: 'Auto', ttsLanguage: 'en-IN' },
  { code: 'ta-IN', label: 'Tamil', nativeLabel: 'தமிழ்', ttsLanguage: 'ta-IN' },
  { code: 'hi-IN', label: 'Hindi', nativeLabel: 'हिन्दी', ttsLanguage: 'hi-IN' },
  { code: 'te-IN', label: 'Telugu', nativeLabel: 'తెలుగు', ttsLanguage: 'te-IN' },
  { code: 'ml-IN', label: 'Malayalam', nativeLabel: 'മലയാളം', ttsLanguage: 'ml-IN' },
  { code: 'en-IN', label: 'English', nativeLabel: 'English', ttsLanguage: 'en-IN' },
];

export interface MultilingualSamplePrompt {
  id: string;
  languageCode: Exclude<LanguageCode, 'auto'>;
  languageName: string;
  nativeLabel: string;
  nativeText: string;
  englishHint: string;
  database: DatabaseId | 'all';
}

export const MULTILINGUAL_SAMPLE_PROMPTS: MultilingualSamplePrompt[] = [
  {
    id: 'ml_ta_patients',
    languageCode: 'ta-IN',
    languageName: 'Tamil',
    nativeLabel: 'தமிழ்',
    nativeText: 'கார்டியாலஜி பிரிவில் உள்ள நோயாளிகளின் பட்டியலைக் காட்டு',
    englishHint: 'Show patients in the Cardiology department',
    database: 'healthcare_records',
  },
  {
    id: 'ml_ta_orders',
    languageCode: 'ta-IN',
    languageName: 'Tamil',
    nativeLabel: 'தமிழ்',
    nativeText: 'ஒவ்வொரு பகுதியின் மொத்த ஆர்டர் வருவாயைக் கணக்கிடு',
    englishHint: 'Calculate total order revenue by region',
    database: 'ecommerce_prod',
  },
  {
    id: 'ml_hi_fraud',
    languageCode: 'hi-IN',
    languageName: 'Hindi',
    nativeLabel: 'हिन्दी',
    nativeText: 'सबसे ज़्यादा जोखिम वाले फ्लैग किए गए लेनदेन दिखाओ',
    englishHint: 'Show flagged transactions with highest risk',
    database: 'fintech_ledger',
  },
  {
    id: 'ml_hi_stock',
    languageCode: 'hi-IN',
    languageName: 'Hindi',
    nativeLabel: 'हिन्दी',
    nativeText: 'कम स्टॉक वाले सभी उत्पाद दिखाओ',
    englishHint: 'Show products with low stock',
    database: 'ecommerce_prod',
  },
  {
    id: 'ml_te_customers',
    languageCode: 'te-IN',
    languageName: 'Telugu',
    nativeLabel: 'తెలుగు',
    nativeText: 'అత్యధికంగా ఖర్చు చేసిన టాప్ కస్టమర్లను చూపించు',
    englishHint: 'Show top customers by lifetime spend',
    database: 'ecommerce_prod',
  },
  {
    id: 'ml_te_dept',
    languageCode: 'te-IN',
    languageName: 'Telugu',
    nativeLabel: 'తెలుగు',
    nativeText: 'వార్షిక బడ్జెట్ ప్రకారం అన్ని విభాగాలను చూపించు',
    englishHint: 'Show departments ordered by annual budget',
    database: 'hr_directory',
  },
  {
    id: 'ml_ml_tickets',
    languageCode: 'ml-IN',
    languageName: 'Malayalam',
    nativeLabel: 'മലയാളം',
    nativeText: 'തുറന്നിരിക്കുന്ന ഉയർന്ന മുൻഗണനയുള്ള സപ്പോർట్ ടിക്കറ്റുകൾ കാണിക്കുക',
    englishHint: 'Show open high-priority support tickets',
    database: 'support_archive',
  },
  {
    id: 'ml_ml_employees',
    languageCode: 'ml-IN',
    languageName: 'Malayalam',
    nativeLabel: 'മലയാളം',
    nativeText: 'ഡാറ്റാ പ്ലാറ്റ്‌ഫോം വിഭാഗത്തിലെ ജീവനക്കാരെ കാണിക്കുക',
    englishHint: 'Show employees in the Data Platform department',
    database: 'hr_directory',
  },
  {
    id: 'ml_en_revenue',
    languageCode: 'en-IN',
    languageName: 'English',
    nativeLabel: 'English',
    nativeText: 'Calculate total order revenue and average order value by region',
    englishHint: 'Group orders by region and sum revenue',
    database: 'ecommerce_prod',
  },
];
