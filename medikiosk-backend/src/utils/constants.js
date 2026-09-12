const ALLOWED_DEPARTMENTS = [
  "General Medicine",
  "Ayurveda",
  "Pediatrics",
  "Orthopedics",
  "Cardiology",
  "Dermatology",
  "Gynecology",
  "Neurology",
  "Oncology",
  "Ophthalmology",
  "Psychiatry",
  "Urology"
];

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
  { code: "ayurveda-general", name: "Ayurveda - General (Kayachikitsa)", isAyush: true },
  { code: "ayurveda-panchakarma", name: "Ayurveda - Panchakarma", isAyush: true },
  { code: "ayurveda-shalya", name: "Ayurveda - Shalya Tantra (Surgery)", isAyush: true },
  { code: "ayurveda-prasuti", name: "Ayurveda - Prasuti Tantra (Gynecology)", isAyush: true }
];

module.exports = {
  ALLOWED_DEPARTMENTS,
  LANGUAGES,
  DEPARTMENTS
};
