const labReferenceRanges = require('../utils/labReferenceRanges');

/**
 * Normalizes a text string for comparison (trim, lowercase, remove extra spaces).
 */
const normalizeText = (text) => {
  if (!text || typeof text !== 'string') return '';
  return text.toLowerCase().replace(/[^a-z0-9]/g, '');
};

/**
 * Normalizes patient gender string to 'male', 'female', or 'other'.
 */
const normalizeGender = (gender) => {
  if (!gender || typeof gender !== 'string') return 'any';
  const g = gender.trim().toLowerCase();
  if (g === 'm' || g === 'male') return 'male';
  if (g === 'f' || g === 'female') return 'female';
  return 'any';
};

/**
 * Parses numeric value from string or number.
 * Handles strings with commas (e.g., "220,000" -> 220000).
 * Returns NaN if string is non-numeric (e.g. "trace", "nil", "positive").
 */
const parseCleanNumber = (val) => {
  if (val === null || val === undefined) return NaN;
  if (typeof val === 'number') return isNaN(val) ? NaN : val;
  const str = String(val).trim().replace(/,/g, '');
  if (!/^-?\d+(\.\d+)?$/.test(str)) {
    return NaN;
  }
  const parsed = parseFloat(str);
  return isNaN(parsed) ? NaN : parsed;
};

/**
 * Finds matching reference definition for a given test name.
 */
const findReferenceEntry = (testName, rangesTable) => {
  if (!testName || !Array.isArray(rangesTable)) return null;
  const targetNorm = normalizeText(testName);
  if (!targetNorm) return null;

  for (const item of rangesTable) {
    if (!item || !item.testName) continue;
    if (normalizeText(item.testName) === targetNorm) {
      return item;
    }
    if (Array.isArray(item.aliases)) {
      for (const alias of item.aliases) {
        if (normalizeText(alias) === targetNorm) {
          return item;
        }
      }
    }
  }
  return null;
};

/**
 * Selects the most applicable range sub-entry based on gender and age.
 * Falls back gracefully to the widest/adult range if age is unknown.
 */
const selectApplicableRange = (ranges, gender, age) => {
  if (!Array.isArray(ranges) || ranges.length === 0) return null;

  const normGender = normalizeGender(gender);
  const hasValidAge = typeof age === 'number' && !isNaN(age) && age >= 0;

  // 1. If valid age and gender: match both
  if (hasValidAge) {
    const exactMatch = ranges.find(r => 
      (r.gender === normGender || r.gender === 'any') &&
      age >= (r.minAge ?? 0) &&
      age <= (r.maxAge ?? 150)
    );
    if (exactMatch) return exactMatch;
  }

  // 2. Fallback when age is unknown or not matched: match gender first
  const genderMatch = ranges.find(r => r.gender === normGender);
  if (genderMatch) return genderMatch;

  // 3. Match 'any' gender
  const anyMatch = ranges.find(r => r.gender === 'any');
  if (anyMatch) return anyMatch;

  // 4. Widest fallback: return first range
  return ranges[0];
};

/**
 * Checks lab values against static reference ranges.
 * 
 * @param {Array} labValues - Array of extracted lab values
 * @param {string|null} patientGender - Patient gender ('M', 'F', 'male', 'female', etc.)
 * @param {number|null} patientAge - Patient age in years
 * @returns {Array} - labValues array with isAbnormal and note updated
 */
const checkAbnormalValues = (labValues, patientGender, patientAge) => {
  try {
    if (!Array.isArray(labValues)) {
      return [];
    }

    // Defensive check: verify reference ranges table structure
    if (!Array.isArray(labReferenceRanges)) {
      console.warn('[Abnormal Value Warning] labReferenceRanges table is not an array, skipping evaluation');
      return labValues.map(lv => ({
        ...lv,
        isAbnormal: null,
        note: 'Reference range configuration unavailable'
      }));
    }

    // Check if demographic data is completely missing
    const isDemographicsUnavailable = (patientGender === undefined && patientAge === undefined) ||
                                      (patientGender === null && patientAge === null);

    return labValues.map(item => {
      if (!item || typeof item !== 'object') return item;

      const testName = item.testName;

      // Demographics completely unavailable
      if (isDemographicsUnavailable) {
        return {
          ...item,
          isAbnormal: null,
          note: 'Patient demographic data unavailable for evaluation'
        };
      }

      // Match test in static table
      const refEntry = findReferenceEntry(testName, labReferenceRanges);
      if (!refEntry) {
        return {
          ...item,
          isAbnormal: null,
          note: 'No reference range available for this test'
        };
      }

      const rawVal = item.value;

      // Handle composite Blood Pressure format like "120/80" or "130 / 85"
      const bpMatch = typeof rawVal === 'string' ? rawVal.trim().match(/^(\d{2,3})\s*\/\s*(\d{2,3})$/) : null;
      if (bpMatch && (normalizeText(refEntry.testName).includes('bloodpressure') || normalizeText(testName).includes('bp'))) {
        const systolic = parseFloat(bpMatch[1]);
        const diastolic = parseFloat(bpMatch[2]);
        const isAbnormal = (systolic < 90 || systolic > 120 || diastolic < 60 || diastolic > 80);
        return {
          ...item,
          referenceRange: item.referenceRange || '90-120 / 60-80 mmHg',
          isAbnormal,
          note: null
        };
      }

      // Parse numeric value
      const numValue = parseCleanNumber(rawVal);
      if (isNaN(numValue)) {
        return {
          ...item,
          isAbnormal: null,
          note: 'Value could not be evaluated numerically'
        };
      }

      // Age warning/fallback
      if (patientAge === null || patientAge === undefined || isNaN(patientAge)) {
        console.warn(`[Abnormal Value Warning] Age unknown/invalid for test '${testName}', using widest applicable range`);
      }

      const selectedRange = selectApplicableRange(refEntry.ranges, patientGender, patientAge);
      if (!selectedRange || (selectedRange.min === undefined && selectedRange.max === undefined)) {
        return {
          ...item,
          isAbnormal: null,
          note: 'No suitable reference range found for patient demographic'
        };
      }

      const min = selectedRange.min ?? -Infinity;
      const max = selectedRange.max ?? Infinity;
      const isAbnormal = numValue < min || numValue > max;

      const formattedRef = item.referenceRange || (
        selectedRange.min !== undefined && selectedRange.max !== undefined
          ? `${selectedRange.min} - ${selectedRange.max} ${refEntry.unit || ''}`.trim()
          : null
      );

      return {
        ...item,
        referenceRange: formattedRef,
        isAbnormal,
        note: null
      };
    });

  } catch (error) {
    console.error('[Abnormal Value Service Error]', error);
    return Array.isArray(labValues) ? labValues : [];
  }
};

module.exports = {
  checkAbnormalValues
};
