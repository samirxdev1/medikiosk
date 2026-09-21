const mongoose = require('mongoose');
const Conversation = require('../models/Conversation');
const Visit = require('../models/Visit');
const { DEPARTMENTS } = require('../utils/constants');
const { sendSuccess } = require('../utils/apiResponse');
const AppError = require('../utils/AppError');
const { generateNextQuestion } = require('../services/conversationEngine');
const { checkRedFlags } = require('../services/redFlagService');

exports.startConversation = async (req, res, next) => {
  try {
    const { visitId, chiefComplaint, languageCode } = req.body;
    const cleanComplaint = typeof chiefComplaint === 'string' ? chiefComplaint.trim() : chiefComplaint;
    const rawLang = (languageCode || 'en').toLowerCase().split('-')[0];
    const validLanguageCode = ['en', 'hi', 'gu', 'mr'].includes(rawLang) ? rawLang : 'en';
    
    if (!visitId || !cleanComplaint) {
      throw new AppError('MISSING_REQUIRED_FIELD', 400, 'visitId and chiefComplaint are required');
    }
    
    if (!mongoose.Types.ObjectId.isValid(visitId)) {
      throw new AppError('INVALID_ID_FORMAT', 400, 'Invalid visitId format');
    }
    
    const visit = await Visit.findById(visitId);
    if (!visit) {
      throw new AppError('VISIT_NOT_FOUND', 404, 'Visit not found');
    }
    
    const deptInfo = DEPARTMENTS.find(d => d.name === visit.department || d.code === visit.department);
    const isAyushMode = deptInfo ? deptInfo.isAyush : false;
    
    const conversation = new Conversation({
      visitId,
      patientId: visit.patientId,
      chiefComplaint: cleanComplaint,
      languageCode: validLanguageCode,
      isAyushMode,
      messages: [],
      redFlags: [],
      status: 'in-progress'
    });
    
    // Generate first question
    const aiResponse = await generateNextQuestion([], cleanComplaint, isAyushMode, validLanguageCode);
    
    conversation.messages.push({
      role: 'assistant',
      text: aiResponse.question,
      inputMode: 'system'
    });
    
    await conversation.save();
    
    sendSuccess(res, {
      conversationId: conversation._id,
      question: aiResponse.question,
      questionType: aiResponse.questionType || 'open_ended',
      touchOptions: aiResponse.touchOptions || null,
      isRedFlag: false
    }, 'Conversation started', 201);
    
  } catch (error) {
    next(error);
  }
};

exports.nextQuestion = async (req, res, next) => {
  try {
    const { conversationId, answer, inputMode } = req.body;
    const cleanAnswer = typeof answer === 'string' ? answer.trim() : answer;
    
    if (!conversationId || !cleanAnswer) {
      throw new AppError('MISSING_REQUIRED_FIELD', 400, 'conversationId and answer are required');
    }
    
    if (!mongoose.Types.ObjectId.isValid(conversationId)) {
      throw new AppError('INVALID_ID_FORMAT', 400, 'Invalid conversationId format');
    }
    
    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      throw new AppError('CONVERSATION_NOT_FOUND', 404, 'Conversation not found');
    }
    
    if (conversation.status === 'completed') {
      throw new AppError('CONVERSATION_ALREADY_COMPLETED', 400, 'Conversation is already completed');
    }
    
    // Add patient answer FIRST
    conversation.messages.push({
      role: 'patient',
      text: cleanAnswer,
      inputMode: inputMode || 'voice'
    });
    
    await conversation.save();
    
    // Red flag check
    const redFlagResult = await checkRedFlags(cleanAnswer, conversation.chiefComplaint);
    if (redFlagResult.isRedFlag) {
      conversation.redFlags.push({
        symptom: redFlagResult.redFlagSymptom,
        flaggedAt: new Date()
      });
      await conversation.save();
    }
    
    // Generate next question
    const historyForAI = conversation.messages.map(m => ({
      role: m.role,
      text: m.text
    }));
    
    let aiResponse;
    try {
      aiResponse = await generateNextQuestion(historyForAI, conversation.chiefComplaint, conversation.isAyushMode, conversation.languageCode);
    } catch (error) {
      throw error;
    }
    
    conversation.messages.push({
      role: 'assistant',
      text: aiResponse.question,
      inputMode: 'system'
    });
    
    await conversation.save();
    
    sendSuccess(res, {
      conversationId: conversation._id,
      question: aiResponse.question,
      questionType: aiResponse.questionType || 'open_ended',
      touchOptions: aiResponse.touchOptions || null,
      isRedFlag: redFlagResult.isRedFlag,
      redFlagSymptom: redFlagResult.redFlagSymptom,
      isReadyToComplete: !!aiResponse.isReadyToComplete
    }, 'Next question generated');
    
  } catch (error) {
    next(error);
  }
};

exports.getConversation = async (req, res, next) => {
  try {
    const { id } = req.params;
    
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new AppError('INVALID_ID_FORMAT', 400, 'Invalid conversationId format');
    }
    
    const conversation = await Conversation.findById(id);
    if (!conversation) {
      throw new AppError('CONVERSATION_NOT_FOUND', 404, 'Conversation not found');
    }
    
    sendSuccess(res, { conversation }, 'Conversation retrieved');
  } catch (error) {
    next(error);
  }
};

exports.completeConversation = async (req, res, next) => {
  try {
    const { id } = req.params;
    
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new AppError('INVALID_ID_FORMAT', 400, 'Invalid conversationId format');
    }
    
    const conversation = await Conversation.findById(id);
    if (!conversation) {
      throw new AppError('CONVERSATION_NOT_FOUND', 404, 'Conversation not found');
    }
    
    if (conversation.status !== 'completed') {
      conversation.status = 'completed';
      await conversation.save();
    }
    
    sendSuccess(res, {
      conversationId: conversation._id,
      status: 'completed'
    }, 'Conversation marked complete');
  } catch (error) {
    next(error);
  }
};
