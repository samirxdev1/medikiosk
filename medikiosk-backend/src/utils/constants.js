const LANGUAGES = [
  { code: "en", name: "English", nativeName: "English" },
  { code: "hi", name: "Hindi", nativeName: "हिन्दी" },
  { code: "gu", name: "Gujarati", nativeName: "ગુજરાતી" },
  { code: "mr", name: "Marathi", nativeName: "मराठी" }
];

const DEPARTMENTS = [
  { code: "general-medicine", name: { en: "General Medicine", hi: "सामान्य चिकित्सा", gu: "સામાન્ય દવા", mr: "सामान्य औषध" }, isAyush: false },
  { code: "pediatrics", name: { en: "Pediatrics", hi: "बाल रोग", gu: "બાળરોગ", mr: "बालरोग" }, isAyush: false },
  { code: "orthopedics", name: { en: "Orthopedics", hi: "हड्डी रोग", gu: "ઓર્થોપેડિક્સ", mr: "अस्थिरोग" }, isAyush: false },
  { code: "cardiology", name: { en: "Cardiology", hi: "हृदय रोग", gu: "કાર્ડિયોલોજી", mr: "हृदयरोग" }, isAyush: false },
  { code: "dermatology", name: { en: "Dermatology", hi: "त्वचा रोग", gu: "ત્વચા રોગ", mr: "त्वचारोग" }, isAyush: false },
  { code: "gynecology", name: { en: "Gynecology", hi: "स्त्री रोग", gu: "સ્ત્રી રોગ", mr: "स्त्रीरोग" }, isAyush: false },
  { code: "neurology", name: { en: "Neurology", hi: "स्नायु रोग", gu: "ન્યુરોલોજી", mr: "मज्जासंस्था" }, isAyush: false },
  { code: "oncology", name: { en: "Oncology", hi: "कैंसर रोग", gu: "ઓન્કોલોજી", mr: "कर्करोग" }, isAyush: false },
  { code: "ophthalmology", name: { en: "Ophthalmology", hi: "नेत्र रोग", gu: "નેત્ર રોગ", mr: "नेत्ररोग" }, isAyush: false },
  { code: "psychiatry", name: { en: "Psychiatry", hi: "मनोरोग", gu: "મનોચિકિત્સા", mr: "मनोरोग" }, isAyush: false },
  { code: "urology", name: { en: "Urology", hi: "मूत्र रोग", gu: "યુરોલોજી", mr: "मूत्ररोग" }, isAyush: false },
  { code: "ayurveda-general", name: { en: "Ayurveda - General (Kayachikitsa)", hi: "आयुर्वेद - सामान्य", gu: "આયુર્વેદ - સામાન્ય", mr: "आयुर्वेद - सामान्य" }, isAyush: true },
  { code: "ayurveda-panchakarma", name: { en: "Ayurveda - Panchakarma", hi: "आयुर्वेद - पंचकर्म", gu: "આયુર્વેદ - પંચકર્મ", mr: "आयुर्वेद - पंचकर्म" }, isAyush: true },
  { code: "ayurveda-shalya", name: { en: "Ayurveda - Shalya Tantra (Surgery)", hi: "आयुर्वेद - शल्य चिकित्सा", gu: "આયુર્વેદ - શલ્ય ચિકિત્સા", mr: "आयुर्वेद - शल्य तंत्र" }, isAyush: true },
  { code: "ayurveda-prasuti", name: { en: "Ayurveda - Prasuti Tantra (Gynecology)", hi: "आयुर्वेद - प्रसूति तंत्र", gu: "આયુર્વેદ - પ્રસુતિ તંત્ર", mr: "आयुर्वेद - प्रसूती तंत्र" }, isAyush: true }
];

const ALLOWED_DEPARTMENT_CODES = DEPARTMENTS.map(d => d.code);

module.exports = {
  LANGUAGES,
  DEPARTMENTS,
  ALLOWED_DEPARTMENT_CODES
};
