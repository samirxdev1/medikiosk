const { LANGUAGES, DEPARTMENTS } = require('../utils/constants');

const getLanguages = (req, res, next) => {
  try {
    return res.status(200).json({
      success: true,
      data: { languages: LANGUAGES },
      message: "Languages retrieved"
    });
  } catch (error) {
    next(error);
  }
};

const getDepartments = (req, res, next) => {
  try {
    const ayushOnly = req.query.ayushOnly === 'true';
    let filteredDepartments = DEPARTMENTS;

    if (ayushOnly) {
      filteredDepartments = DEPARTMENTS.filter(dep => dep.isAyush === true);
    }

    return res.status(200).json({
      success: true,
      data: { departments: filteredDepartments },
      message: "Departments retrieved"
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getLanguages,
  getDepartments
};
