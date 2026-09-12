/**
 * Static clinical lab test reference-range table for MediKiosk.
 * Supports gender- and age-group-specific standard clinical reference ranges
 * (aligned with standard Indian clinical biochemistry guidelines).
 */

const labReferenceRanges = [
  {
    testName: "Hemoglobin",
    aliases: ["Hb", "Haemoglobin", "HGB", "Hemoglobin (Hb)", "Haemoglobin (Hb)"],
    unit: "g/dL",
    ranges: [
      { gender: "male", minAge: 18, maxAge: 120, min: 13.5, max: 17.5 },
      { gender: "female", minAge: 18, maxAge: 120, min: 12.0, max: 15.5 },
      { gender: "any", minAge: 0, maxAge: 17, min: 11.0, max: 14.0 }
    ]
  },
  {
    testName: "Blood Glucose (Fasting)",
    aliases: [
      "Fasting Blood Sugar",
      "FBS",
      "Fasting Glucose",
      "Glucose (Fasting)",
      "Blood Sugar Fasting",
      "Fasting Blood Glucose"
    ],
    unit: "mg/dL",
    ranges: [
      { gender: "any", minAge: 0, maxAge: 120, min: 70, max: 100 }
    ]
  },
  {
    testName: "Blood Glucose (Postprandial)",
    aliases: [
      "Postprandial Blood Sugar",
      "PPBS",
      "Post Prandial Blood Glucose",
      "Post Prandial Blood Sugar",
      "PP Blood Glucose",
      "PP Blood Sugar",
      "Glucose (Postprandial)",
      "Postprandial Blood Glucose"
    ],
    unit: "mg/dL",
    ranges: [
      { gender: "any", minAge: 0, maxAge: 120, min: 70, max: 140 }
    ]
  },
  {
    testName: "Total Cholesterol",
    aliases: [
      "Cholesterol",
      "Serum Cholesterol",
      "Total Serum Cholesterol"
    ],
    unit: "mg/dL",
    ranges: [
      { gender: "any", minAge: 0, maxAge: 120, min: 125, max: 200 }
    ]
  },
  {
    testName: "Blood Pressure (Systolic)",
    aliases: [
      "Systolic Blood Pressure",
      "Systolic BP",
      "BP (Systolic)",
      "Systolic"
    ],
    unit: "mmHg",
    ranges: [
      { gender: "any", minAge: 18, maxAge: 120, min: 90, max: 120 }
    ]
  },
  {
    testName: "Blood Pressure (Diastolic)",
    aliases: [
      "Diastolic Blood Pressure",
      "Diastolic BP",
      "BP (Diastolic)",
      "Diastolic"
    ],
    unit: "mmHg",
    ranges: [
      { gender: "any", minAge: 18, maxAge: 120, min: 60, max: 80 }
    ]
  },
  {
    testName: "Blood Pressure",
    aliases: [
      "BP",
      "Blood Pressure (Systolic/Diastolic)",
      "Blood Pressure Systolic/Diastolic",
      "BP (Systolic/Diastolic)"
    ],
    unit: "mmHg",
    ranges: [
      { gender: "any", minAge: 18, maxAge: 120, systolicMin: 90, systolicMax: 120, diastolicMin: 60, diastolicMax: 80 }
    ]
  },
  {
    testName: "WBC Count",
    aliases: [
      "White Blood Cell Count",
      "Total Leukocyte Count",
      "TLC",
      "White Blood Cells",
      "WBC",
      "Total WBC",
      "Total White Blood Cells"
    ],
    unit: "/mcL",
    ranges: [
      { gender: "any", minAge: 0, maxAge: 120, min: 4000, max: 11000 }
    ]
  },
  {
    testName: "Platelet Count",
    aliases: [
      "Platelets",
      "Total Platelet Count",
      "PLT",
      "Platelet"
    ],
    unit: "/mcL",
    ranges: [
      { gender: "any", minAge: 0, maxAge: 120, min: 150000, max: 450000 }
    ]
  },
  {
    testName: "Creatinine",
    aliases: [
      "Serum Creatinine",
      "Serum Creatinine Level",
      "Creatinine (Serum)",
      "S. Creatinine"
    ],
    unit: "mg/dL",
    ranges: [
      { gender: "male", minAge: 18, maxAge: 120, min: 0.7, max: 1.3 },
      { gender: "female", minAge: 18, maxAge: 120, min: 0.5, max: 1.1 },
      { gender: "any", minAge: 0, maxAge: 17, min: 0.3, max: 0.7 }
    ]
  },
  {
    testName: "TSH",
    aliases: [
      "Thyroid Stimulating Hormone",
      "Thyroid-Stimulating Hormone",
      "Serum TSH",
      "Thyroid (TSH)"
    ],
    unit: "uIU/mL",
    ranges: [
      { gender: "any", minAge: 0, maxAge: 120, min: 0.4, max: 4.5 }
    ]
  },
  {
    testName: "HbA1c",
    aliases: [
      "Glycated Hemoglobin",
      "Glycosylated Hemoglobin",
      "A1c",
      "Hb A1c"
    ],
    unit: "%",
    ranges: [
      { gender: "any", minAge: 0, maxAge: 120, min: 4.0, max: 5.6 }
    ]
  },
  {
    testName: "Uric Acid",
    aliases: [
      "Serum Uric Acid",
      "Uric Acid (Serum)",
      "S. Uric Acid"
    ],
    unit: "mg/dL",
    ranges: [
      { gender: "male", minAge: 18, maxAge: 120, min: 3.5, max: 7.2 },
      { gender: "female", minAge: 18, maxAge: 120, min: 2.6, max: 6.0 },
      { gender: "any", minAge: 0, maxAge: 17, min: 2.0, max: 5.5 }
    ]
  },
  {
    testName: "SGPT (ALT)",
    aliases: [
      "SGPT",
      "ALT",
      "Alanine Aminotransferase",
      "Serum Glutamic Pyruvic Transaminase"
    ],
    unit: "U/L",
    ranges: [
      { gender: "male", minAge: 0, maxAge: 120, min: 0, max: 50 },
      { gender: "female", minAge: 0, maxAge: 120, min: 0, max: 35 }
    ]
  },
  {
    testName: "SGOT (AST)",
    aliases: [
      "SGOT",
      "AST",
      "Aspartate Aminotransferase",
      "Serum Glutamic Oxaloacetic Transaminase"
    ],
    unit: "U/L",
    ranges: [
      { gender: "male", minAge: 0, maxAge: 120, min: 0, max: 50 },
      { gender: "female", minAge: 0, maxAge: 120, min: 0, max: 35 }
    ]
  },
  {
    testName: "Total Bilirubin",
    aliases: [
      "Serum Bilirubin",
      "Bilirubin (Total)",
      "Bilirubin Total"
    ],
    unit: "mg/dL",
    ranges: [
      { gender: "any", minAge: 0, maxAge: 120, min: 0.2, max: 1.2 }
    ]
  }
];

module.exports = labReferenceRanges;
