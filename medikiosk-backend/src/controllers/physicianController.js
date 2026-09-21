const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const Physician = require('../models/Physician');
const Visit = require('../models/Visit');
const Patient = require('../models/Patient');
const Conversation = require('../models/Conversation');
const Summary = require('../models/Summary');
const { getFullRecordByVisitId } = require('../services/physicianRecordService');
const { sendSuccess } = require('../utils/apiResponse');
const AppError = require('../utils/AppError');

/**
 * Core seeding function for demo physician account.
 */
const seedDemoPhysicianAccount = async () => {
  const staffId = 'DEMO001';
  const password = 'demo1234';
  const passwordHash = await bcrypt.hash(password, 10);

  let physician = await Physician.findOne({ staffId });
  if (physician) {
    physician.name = 'Dr. Demo Physician';
    physician.passwordHash = passwordHash;
    physician.department = 'all';
    await physician.save();
  } else {
    physician = await Physician.create({
      staffId,
      passwordHash,
      name: 'Dr. Demo Physician',
      department: 'all'
    });
  }
  return physician;
};

exports.seedDemoPhysicianAccount = seedDemoPhysicianAccount;

/**
 * Seed demo physician account (DEV/DEMO convenience only).
 * Creates or resets staffId "DEMO001", password "demo1234".
 */
exports.seedDemoAccount = async (req, res, next) => {
  try {
    const physician = await seedDemoPhysicianAccount();
    return sendSuccess(res, {
      staffId: physician.staffId
    }, 'Demo physician account ready', 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Physician login.
 * Validates staffId and password, returns JWT with role: "physician".
 */
exports.login = async (req, res, next) => {
  try {
    const { staffId, password } = req.body;

    if (!staffId || !password || typeof staffId !== 'string' || typeof password !== 'string' || !staffId.trim() || !password.trim()) {
      throw new AppError('MISSING_CREDENTIALS', 400, 'staffId and password are required');
    }

    const cleanStaffId = staffId.trim();
    const physician = await Physician.findOne({ staffId: cleanStaffId });

    if (!physician) {
      throw new AppError('INVALID_CREDENTIALS', 401, 'Invalid staffId or password');
    }

    const isMatch = await bcrypt.compare(password, physician.passwordHash);
    if (!isMatch) {
      throw new AppError('INVALID_CREDENTIALS', 401, 'Invalid staffId or password');
    }

    const token = jwt.sign(
      {
        id: physician._id,
        staffId: physician.staffId,
        role: 'physician'
      },
      process.env.JWT_SECRET || 'fallback_secret',
      { expiresIn: '30d' }
    );

    return sendSuccess(res, {
      token,
      physician: {
        id: physician._id,
        name: physician.name,
        staffId: physician.staffId,
        department: physician.department
      }
    }, 'Login successful', 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Physician Visit Queue GET /api/physician/queue.
 * Filters by department and status, surfaces urgent red flag cases to top.
 */
exports.getQueue = async (req, res, next) => {
  try {
    const physicianDept = req.physician?.department || 'all';
    const queryDept = req.query.department;
    const statusQuery = req.query.status || 'completed';

    // Build department filter
    let targetDepartment = null;
    if (queryDept && queryDept !== 'all') {
      targetDepartment = queryDept;
    } else if (physicianDept !== 'all' && !queryDept) {
      targetDepartment = physicianDept;
    }

    const visitFilter = {};
    if (targetDepartment) {
      visitFilter.department = targetDepartment;
    }

    if (statusQuery === 'completed') {
      visitFilter.status = 'completed';
    } else if (statusQuery === 'in-progress') {
      visitFilter.status = 'in-progress';
    } else if (statusQuery === 'all') {
      visitFilter.status = { $in: ['in-progress', 'completed'] };
    }

    const visits = await Visit.find(visitFilter).lean();

    if (!visits || visits.length === 0) {
      return sendSuccess(res, { queue: [] }, 'Queue retrieved', 200);
    }

    const visitIds = visits.map(v => v._id);
    const patientIds = visits.map(v => v.patientId);

    // Parallel lookup of Patients, Conversations, and Summaries
    const [patients, conversations, summaries] = await Promise.all([
      Patient.find({ _id: { $in: patientIds } }).lean().catch(() => []),
      Conversation.find({ visitId: { $in: visitIds } }).lean().catch(() => []),
      Summary.find({ visitId: { $in: visitIds } }).lean().catch(() => [])
    ]);

    const patientMap = new Map(patients.map(p => [p._id.toString(), p]));
    const convMap = new Map(conversations.map(c => [c.visitId.toString(), c]));
    const summaryMap = new Map(summaries.map(s => [s.visitId.toString(), s]));

    const queue = visits.map(v => {
      const p = patientMap.get(v.patientId.toString());
      const c = convMap.get(v._id.toString());
      const s = summaryMap.get(v._id.toString());

      const hasRedFlag = Boolean(c && Array.isArray(c.redFlags) && c.redFlags.length > 0);

      return {
        visitId: v._id,
        patientId: v.patientId,
        patientName: p ? p.name : 'Unknown Patient',
        department: v.department,
        chiefComplaint: c ? c.chiefComplaint : null,
        hasRedFlag,
        conversationStatus: c ? c.status : 'none',
        summaryStatus: s ? s.status : 'none',
        startedAt: v.createdAt,
        completedAt: s && s.generatedAt ? s.generatedAt : (v.updatedAt || v.createdAt)
      };
    });

    // Triage sorting: Red flags first (by startedAt ascending), then normal visits (by startedAt ascending)
    queue.sort((a, b) => {
      if (a.hasRedFlag && !b.hasRedFlag) return -1;
      if (!a.hasRedFlag && b.hasRedFlag) return 1;
      return new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime();
    });

    return sendSuccess(res, { queue }, 'Queue retrieved', 200);
  } catch (error) {
    next(error);
  }
};

/**
 * Combined Patient Full-Record View GET /api/physician/visit/:visitId/full-record.
 */
exports.getFullRecord = async (req, res, next) => {
  try {
    const { visitId } = req.params;
    const record = await getFullRecordByVisitId(visitId);
    return sendSuccess(res, record, 'Full record retrieved', 200);
  } catch (error) {
    if (error.code === 'INVALID_ID_FORMAT') {
      return next(new AppError('INVALID_ID_FORMAT', 400, error.message));
    }
    if (error.code === 'VISIT_NOT_FOUND') {
      return next(new AppError('VISIT_NOT_FOUND', 404, error.message));
    }
    next(error);
  }
};
