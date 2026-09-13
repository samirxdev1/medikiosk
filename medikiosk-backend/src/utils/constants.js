const LANGUAGES = [
  { code: "en", name: "English", nativeName: "English" },
  { code: "hi", name: "Hindi", nativeName: "हिन्दी" },
  { code: "gu", name: "Gujarati", nativeName: "ગુજરાતી" },
  { code: "mr", name: "Marathi", nativeName: "मराठी" }
];

const DEPARTMENTS = [
  { code: "general-medicine", name: "General Medicine", isAyush: false },
  { code: "pediatrics", name: "Pediatrics", isAyush: false },
  { code: "orthopedics", name: "Orthopedics", isAyush: false },
  { code: "cardiology", name: "Cardiology", isAyush: false },
  { code: "dermatology", name: "Dermatology", isAyush: false },
  { code: "gynecology", name: "Gynecology", isAyush: false },
  { code: "neurology", name: "Neurology", isAyush: false },
  { code: "oncology", name: "Oncology", isAyush: false },
  { code: "ophthalmology", name: "Ophthalmology", isAyush: false },
  { code: "psychiatry", name: "Psychiatry", isAyush: false },
  { code: "urology", name: "Urology", isAyush: false },
  { code: "ayurveda-general", name: "Ayurveda - General (Kayachikitsa)", isAyush: true },
  { code: "ayurveda-panchakarma", name: "Ayurveda - Panchakarma", isAyush: true },
  { code: "ayurveda-shalya", name: "Ayurveda - Shalya Tantra (Surgery)", isAyush: true },
  { code: "ayurveda-prasuti", name: "Ayurveda - Prasuti Tantra (Gynecology)", isAyush: true }
];

const ALLOWED_DEPARTMENT_CODES = DEPARTMENTS.map(d => d.code);

module.exports = {
  LANGUAGES,
  DEPARTMENTS,
  ALLOWED_DEPARTMENT_CODES
};
