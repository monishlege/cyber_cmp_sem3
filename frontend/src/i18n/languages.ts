export type LanguageCode =
  | 'en' | 'as' | 'bn' | 'brx' | 'doi' | 'gu' | 'hi' | 'kn' | 'ks' | 'kok'
  | 'mai' | 'ml' | 'mni' | 'mr' | 'ne' | 'or' | 'pa' | 'sa' | 'sat' | 'sd'
  | 'ta' | 'te' | 'ur'

export type Language = {
  code: LanguageCode
  name: string
  nativeName: string
  tag: string
  dir: 'ltr' | 'rtl'
}

export const languages: Language[] = [
  { code: 'en', name: 'English', nativeName: 'English', tag: 'en-IN', dir: 'ltr' },
  { code: 'as', name: 'Assamese', nativeName: 'অসমীয়া', tag: 'as-IN', dir: 'ltr' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', tag: 'bn-IN', dir: 'ltr' },
  { code: 'brx', name: 'Bodo', nativeName: 'बड़ो', tag: 'brx-IN', dir: 'ltr' },
  { code: 'doi', name: 'Dogri', nativeName: 'डोगरी', tag: 'doi-IN', dir: 'ltr' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', tag: 'gu-IN', dir: 'ltr' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', tag: 'hi-IN', dir: 'ltr' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', tag: 'kn-IN', dir: 'ltr' },
  { code: 'ks', name: 'Kashmiri', nativeName: 'کٲشُر', tag: 'ks-IN', dir: 'rtl' },
  { code: 'kok', name: 'Konkani', nativeName: 'कोंकणी', tag: 'kok-IN', dir: 'ltr' },
  { code: 'mai', name: 'Maithili', nativeName: 'मैथिली', tag: 'mai-IN', dir: 'ltr' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', tag: 'ml-IN', dir: 'ltr' },
  { code: 'mni', name: 'Manipuri / Meitei', nativeName: 'মৈতৈলোন্', tag: 'mni-IN', dir: 'ltr' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', tag: 'mr-IN', dir: 'ltr' },
  { code: 'ne', name: 'Nepali', nativeName: 'नेपाली', tag: 'ne-IN', dir: 'ltr' },
  { code: 'or', name: 'Odia', nativeName: 'ଓଡ଼ିଆ', tag: 'or-IN', dir: 'ltr' },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', tag: 'pa-IN', dir: 'ltr' },
  { code: 'sa', name: 'Sanskrit', nativeName: 'संस्कृतम्', tag: 'sa-IN', dir: 'ltr' },
  { code: 'sat', name: 'Santali', nativeName: 'ᱥᱟᱱᱛᱟᱲᱤ', tag: 'sat-IN', dir: 'ltr' },
  { code: 'sd', name: 'Sindhi', nativeName: 'سنڌي', tag: 'sd-IN', dir: 'rtl' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', tag: 'ta-IN', dir: 'ltr' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', tag: 'te-IN', dir: 'ltr' },
  { code: 'ur', name: 'Urdu', nativeName: 'اردو', tag: 'ur-IN', dir: 'rtl' },
]
