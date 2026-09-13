const redFlagSymptoms = [
  { keywords: ["severe chest pain", "chest tightness", "crushing chest pain", "chhati mein dard", "seene mein dard", "heavy chest"], flagLabel: "Severe Chest Pain" },
  { keywords: ["difficulty breathing", "shortness of breath", "can't breathe", "saans lene mein takleef", "saans phulna"], flagLabel: "Breathing Difficulty" },
  { keywords: ["sudden weakness one side", "paralysis", "lakwa", "ek taraf kamzori", "face drooping"], flagLabel: "Sudden Weakness/Paralysis" },
  { keywords: ["slurred speech", "can't speak", "bolne mein dikkat", "zubaan ladkhadana"], flagLabel: "Slurred Speech" },
  { keywords: ["severe bleeding", "heavy bleeding", "khoon nikalna", "bahut khoon"], flagLabel: "Severe Bleeding" },
  { keywords: ["unconscious", "passed out", "fainted", "behosh", "chakkar kha ke gir"], flagLabel: "Unconsciousness" },
  { keywords: ["severe abdominal pain", "stomach pain severe", "pet mein tez dard", "bhari pet dard"], flagLabel: "Severe Abdominal Pain" },
  { keywords: ["high fever with stiff neck", "neck stiffness", "gardan akadna", "tez bukhar aur gardan akadna"], flagLabel: "Stiff Neck with Fever" },
  { keywords: ["suicidal thoughts", "want to die", "marne ka man", "khudkushi", "suicide"], flagLabel: "Suicidal Thoughts" }
];

module.exports = redFlagSymptoms;
