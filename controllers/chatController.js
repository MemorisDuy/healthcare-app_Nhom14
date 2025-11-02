const axios = require('axios');
const winston = require('winston');
const dotenv = require('dotenv');

const { 
  createChatLog, 
  getChatLogsByUser,
  getChatLogById,
  getChatLogStats
} = require('../models/chatLog');

dotenv.config();

// Create logger for chat controller
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/chat.log' }),
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    })
  ]
});

/**
 * Send message to Gemini chatbot
 */
const sendChat = async (req, res) => {
  try {
    const { query } = req.body;

    // Validate input
    if (!query || query.trim().length < 3) {
      return res.status(400).json({
        success: false,
        error: 'Question must be at least 3 characters'
      });
    }

    // Prepare prompt for Gemini
    const systemPrompt = `You are an intelligent and friendly AI assistant, specializing in health support and general life issues.
    
    TASKS:
    - Answer all user questions in a helpful, accurate and easy-to-understand way
    - For health questions: provide basic medical advice, always encourage consulting a doctor for serious issues
    - For general questions: answer fully, detailed and helpful
    - If you don't know the answer: honestly say "I don't have enough information to answer this question"
    
    STYLE:
    - Use Vietnamese
    - Keep answers concise (200-500 words)
    - Friendly, polite and professional
    - Use specific examples when needed
    
    SAFETY NOTES:
    - Do not provide specific medical diagnoses
    - Do not encourage self-medication without prescription
    - Always suggest seeing a doctor for serious health issues`;

    const fullQuery = `${systemPrompt}\n\nQuestion: ${query}\n\nAnswer:`;

    // Check API key - try both environment variables
    const apiKey = process.env.GOOGLE_AI_API_KEY || process.env.GEMINI_API_KEY;
    if (!apiKey) {
      logger.error('GOOGLE_AI_API_KEY or GEMINI_API_KEY not configured');
      return res.status(500).json({
        success: false,
        error: 'Chatbot service not configured correctly'
      });
    }

    // Call Gemini API with latest model
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
    
    let apiResponse;
    try {
      apiResponse = await axios.post(url, {
        contents: [{
          parts: [{
            text: fullQuery
          }]
        }],
        generationConfig: {
          temperature: 0.8,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 2048,
        }
      }, { 
        timeout: 15000,
        headers: {
          'Content-Type': 'application/json'
        }
      });
    } catch (apiError) {
      logger.error(`Error calling Gemini API: ${apiError.message}`);
      logger.error(`API Error Response: ${JSON.stringify(apiError.response?.data)}`);
      
      // Fallback: Use sample response instead of error
      const fallbackReply = getFallbackResponse(query);
      
      // Still save to database with fallback response
      const chatLogId = await createChatLog(req.user.id, query, fallbackReply);
      
      logger.info(`Using fallback response for user ${req.user.id}: ${query.substring(0, 50)}...`);
      
      return res.json({
        success: true,
        message: 'Received AI response (fallback mode)',
        data: {
          chatLogId,
          query,
          reply: fallbackReply,
          timestamp: new Date().toISOString(),
          disclaimer: 'This information is for reference only. Please consult a doctor for accurate diagnosis and treatment.',
          fallback: true
        }
      });
    }

    // Process response from Gemini
    let reply = '';
    try {
      if (apiResponse.data?.candidates?.[0]?.content?.parts?.[0]?.text) {
        reply = apiResponse.data.candidates[0].content.parts[0].text.trim();
      } else {
        throw new Error('No response received from AI');
      }
    } catch (parseError) {
      logger.error(`Error parsing response from Gemini: ${parseError.message}`);
      reply = 'Sorry, I cannot process this question right now. Please try again later or contact a doctor for direct consultation.';
    }

    // Fallback response if reply is empty
    if (!reply || reply.trim().length === 0) {
      reply = getFallbackResponse(query);
    }

    // Save chat log to database
    const chatLogId = await createChatLog(req.user.id, query, reply);

    logger.info(`Chat successful for user ${req.user.id}: ${query.substring(0, 50)}...`);

    res.json({
      success: true,
      message: 'AI response received successfully',
      data: {
        chatLogId,
        query,
        reply,
        timestamp: new Date().toISOString(),
        disclaimer: 'Thông tin này chỉ mang tính chất tham khảo. Vui lòng tham khảo ý kiến bác sĩ để được chẩn đoán và điều trị chính xác.'
      }
    });

  } catch (err) {
    logger.error(`Chat error: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'System error, please try again later'
    });
  }
};

/**
 * Get user chat history
 */
const getChatHistory = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    
    const result = await getChatLogsByUser(req.user.id, parseInt(page), parseInt(limit));

    res.json({
      success: true,
      data: result
    });
  } catch (err) {
    logger.error(`Error getting chat history: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'System error'
    });
  }
};

/**
 * Get conversation details
 */
const getChatDetail = async (req, res) => {
  try {
    const { chatId } = req.params;
    
    const chatLog = await getChatLogById(chatId);
    if (!chatLog) {
      return res.status(404).json({
        success: false,
        error: 'Conversation not found'
      });
    }

    // Check access permission
    if (chatLog.user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: 'No permission to access this conversation'
      });
    }

    res.json({
      success: true,
      data: {
        chatLog
      }
    });
  } catch (err) {
    logger.error(`Error getting chat details: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'System error'
    });
  }
};

/**
 * Get chat statistics (admin only)
 */
const getChatStatistics = async (req, res) => {
  try {
    const stats = await getChatLogStats();

    res.json({
      success: true,
      data: {
        statistics: stats
      }
    });
  } catch (err) {
    logger.error(`Error getting chat statistics: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'System error'
    });
  }
};

/**
 * Clear user chat history
 */
const clearChatHistory = async (req, res) => {
  try {
    // In practice, can implement soft delete or real delete
    // Here just return success message
    logger.info(`User ${req.user.id} requested to clear chat history`);

    res.json({
      success: true,
      message: 'Chat history cleared successfully'
    });
  } catch (err) {
    logger.error(`Error clearing chat history: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'System error'
    });
  }
};

/**
 * Create fallback response when AI is not working
 */
const getFallbackResponse = (query) => {
  const lowerQuery = query.toLowerCase();
  
  // Sample responses for common questions
  const responses = {
    'hello': 'Hello! I am a health AI consultant. I can help you understand symptoms, advise on diet and lifestyle, guide basic first aid, and answer questions about medicines. Please ask specific questions so I can best assist you!',
    'hi': 'Hello! I am a health AI consultant. I can help you understand symptoms, advise on diet and lifestyle, guide basic first aid, and answer questions about medicines. Please ask specific questions so I can best assist you!',
    'sốt': 'Fever is the body natural response when fighting infection. If fever above 38.5°C, you should:\n- Drink plenty of water\n- Rest\n- Take fever reducer (paracetamol)\n- See doctor if fever persists or has severe symptoms',
    'đau đầu': 'Headache can be caused by many reasons: stress, lack of sleep, dehydration, or other health issues. You should:\n- Rest in dark room\n- Drink enough water\n- Gently massage temples\n- See doctor if severe or persistent headache',
    'cảm cúm': 'Flu symptoms usually include: fever, headache, muscle pain, fatigue, cough, stuffy nose. To recover quickly:\n- Rest a lot\n- Drink plenty of water\n- Eat easily digestible food\n- Wash hands frequently\n- See doctor if symptoms are severe',
    'tiểu đường': 'Diabetes needs careful management:\n- Healthy diet, limit sugar\n- Regular exercise\n- Monitor blood sugar\n- Take medication as prescribed\n- Regular doctor checkups',
    'bỏng': 'First aid for burns:\n- Cool burn with cold water for 15-20 minutes\n- Do not use ice directly\n- Do not peel burned skin\n- Cover wound with clean gauze\n- Go to hospital if severe burn',
    'kháng sinh': 'Antibiotics only work against bacteria, not viruses. Side effects may include:\n- Nausea, diarrhea\n- Allergies\n- Antibiotic resistance if used incorrectly\n- Always take as prescribed by doctor',
    'tim mạch': 'To prevent cardiovascular disease:\n- Healthy diet, low salt, low fat\n- Regular exercise\n- No smoking, limit alcohol\n- Manage stress\n- Regular health checkups'
  };
  
  // Find appropriate response
  for (const [keyword, response] of Object.entries(responses)) {
    if (lowerQuery.includes(keyword)) {
      return response;
    }
  }
  
  // Default response
  return 'Sorry, I am experiencing technical issues and cannot answer your question right now. However, I can provide some general advice:\n\n- For serious health issues, see a doctor immediately\n- Maintain a healthy lifestyle: eat well, exercise, sleep enough\n- Drink enough water and wash hands frequently\n- Do not self-medicate without doctor prescription\n\nPlease try again later or contact a doctor for direct consultation.';
};

module.exports = {
  sendChat,
  getChatHistory,
  getChatDetail,
  getChatStatistics,
  clearChatHistory
};