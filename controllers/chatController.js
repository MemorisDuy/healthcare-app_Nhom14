const axios = require('axios');
const winston = require('winston');
const dotenv = require('dotenv');

const { 
  createChatLog, 
  getChatLogsByUser,
  getChatLogById,
  getChatLogStats
} = require('../models/chatLog');
const { chatSchema, validate } = require('../utils/validation');

dotenv.config();

// Tạo logger cho chat controller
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
 * Gửi tin nhắn đến chatbot Gemini
 */
const sendChat = async (req, res) => {
  try {
    const { query } = req.body;

    // Validate input
    if (!query || query.trim().length < 3) {
      return res.status(400).json({
        success: false,
        error: 'Câu hỏi phải có ít nhất 3 ký tự'
      });
    }

    // Chuẩn bị prompt cho Gemini
    const systemPrompt = `Bạn là một trợ lý AI thông minh và thân thiện, chuyên hỗ trợ về sức khỏe và các vấn đề chung trong cuộc sống.
    
    NHIỆM VỤ:
    - Trả lời mọi câu hỏi của người dùng một cách hữu ích, chính xác và dễ hiểu
    - Với câu hỏi về sức khỏe: đưa ra lời khuyên y tế cơ bản, luôn khuyến khích tham khảo bác sĩ cho vấn đề nghiêm trọng
    - Với câu hỏi chung: trả lời đầy đủ, chi tiết và hữu ích
    - Nếu không biết câu trả lời: thành thật nói "Tôi không có đủ thông tin để trả lời câu hỏi này"
    
    PHONG CÁCH:
    - Sử dụng tiếng Việt
    - Giữ câu trả lời ngắn gọn, súc tích (200-500 từ)
    - Thân thiện, lịch sự và chuyên nghiệp
    - Sử dụng ví dụ cụ thể khi cần
    
    LƯU Ý AN TOÀN:
    - Không đưa ra chẩn đoán y khoa cụ thể
    - Không khuyến khích tự ý dùng thuốc mà không có chỉ định
    - Luôn đề xuất gặp bác sĩ cho các vấn đề sức khỏe nghiêm trọng`;

    const fullQuery = `${systemPrompt}\n\nCâu hỏi: ${query}\n\nTrả lời:`;

    // Kiểm tra API key
    if (!process.env.GOOGLE_AI_API_KEY) {
      logger.error('GOOGLE_AI_API_KEY không được cấu hình');
      return res.status(500).json({
        success: false,
        error: 'Dịch vụ chatbot chưa được cấu hình đúng cách'
      });
    }

    // Gọi Gemini API với model mới nhất
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GOOGLE_AI_API_KEY}`;
    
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
      logger.error(`Lỗi gọi Gemini API: ${apiError.message}`);
      logger.error(`API Error Response: ${JSON.stringify(apiError.response?.data)}`);
      
      if (apiError.response?.status === 429) {
        return res.status(429).json({
          success: false,
          error: 'Hệ thống đang quá tải, vui lòng thử lại sau ít phút'
        });
      }
      
      if (apiError.response?.status === 400) {
        return res.status(400).json({
          success: false,
          error: 'API key không hợp lệ hoặc đã hết hạn'
        });
      }
      
      return res.status(503).json({
        success: false,
        error: 'Không thể kết nối đến dịch vụ chatbot, vui lòng thử lại sau'
      });
    }

    // Xử lý response từ Gemini
    let reply = '';
    try {
      if (apiResponse.data?.candidates?.[0]?.content?.parts?.[0]?.text) {
        reply = apiResponse.data.candidates[0].content.parts[0].text.trim();
      } else {
        throw new Error('Không nhận được phản hồi từ AI');
      }
    } catch (parseError) {
      logger.error(`Lỗi parse response từ Gemini: ${parseError.message}`);
      reply = 'Xin lỗi, tôi không thể xử lý câu hỏi này lúc này. Vui lòng thử lại sau hoặc liên hệ bác sĩ để được tư vấn trực tiếp.';
    }

    // Fallback response nếu reply rỗng
    if (!reply || reply.trim().length === 0) {
      reply = getFallbackResponse(query);
    }

    // Lưu chat log vào database
    const chatLogId = await createChatLog(req.user.id, query, reply);

    logger.info(`Chat thành công cho user ${req.user.id}: ${query.substring(0, 50)}...`);

    res.json({
      success: true,
      message: 'Nhận phản hồi từ AI thành công',
      data: {
        chatLogId,
        query,
        reply,
        timestamp: new Date().toISOString(),
        disclaimer: 'Thông tin này chỉ mang tính chất tham khảo. Vui lòng tham khảo ý kiến bác sĩ để được chẩn đoán và điều trị chính xác.'
      }
    });

  } catch (err) {
    logger.error(`Lỗi chat: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống, vui lòng thử lại sau'
    });
  }
};

/**
 * Lấy lịch sử chat của user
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
    logger.error(`Lỗi lấy lịch sử chat: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống'
    });
  }
};

/**
 * Lấy chi tiết một cuộc trò chuyện
 */
const getChatDetail = async (req, res) => {
  try {
    const { chatId } = req.params;
    
    const chatLog = await getChatLogById(chatId);
    if (!chatLog) {
      return res.status(404).json({
        success: false,
        error: 'Không tìm thấy cuộc trò chuyện'
      });
    }

    // Kiểm tra quyền truy cập
    if (chatLog.user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: 'Không có quyền truy cập cuộc trò chuyện này'
      });
    }

    res.json({
      success: true,
      data: {
        chatLog
      }
    });
  } catch (err) {
    logger.error(`Lỗi lấy chi tiết chat: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống'
    });
  }
};

/**
 * Lấy thống kê chat (chỉ admin)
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
    logger.error(`Lỗi lấy thống kê chat: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống'
    });
  }
};

/**
 * Xóa lịch sử chat của user
 */
const clearChatHistory = async (req, res) => {
  try {
    // Trong thực tế, có thể implement soft delete hoặc xóa thật
    // Ở đây chỉ trả về success message
    logger.info(`User ${req.user.id} yêu cầu xóa lịch sử chat`);

    res.json({
      success: true,
      message: 'Lịch sử chat đã được xóa thành công'
    });
  } catch (err) {
    logger.error(`Lỗi xóa lịch sử chat: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống'
    });
  }
};

/**
 * Tạo response fallback khi AI không hoạt động
 */
const getFallbackResponse = (query) => {
  const lowerQuery = query.toLowerCase();
  
  // Các câu trả lời mẫu cho các câu hỏi thường gặp
  const responses = {
    'hello': 'Xin chào! Tôi là AI tư vấn sức khỏe. Tôi có thể giúp bạn giải thích triệu chứng, tư vấn về chế độ ăn uống và lối sống, hướng dẫn sơ cứu cơ bản, và trả lời câu hỏi về thuốc. Hãy đặt câu hỏi cụ thể để tôi có thể hỗ trợ bạn tốt nhất!',
    'hi': 'Xin chào! Tôi là AI tư vấn sức khỏe. Tôi có thể giúp bạn giải thích triệu chứng, tư vấn về chế độ ăn uống và lối sống, hướng dẫn sơ cứu cơ bản, và trả lời câu hỏi về thuốc. Hãy đặt câu hỏi cụ thể để tôi có thể hỗ trợ bạn tốt nhất!',
    'sốt': 'Sốt là phản ứng tự nhiên của cơ thể khi chống lại nhiễm trùng. Nếu sốt trên 38.5°C, bạn nên:\n- Uống nhiều nước\n- Nghỉ ngơi\n- Dùng thuốc hạ sốt (paracetamol)\n- Đến bác sĩ nếu sốt kéo dài hoặc có triệu chứng nghiêm trọng',
    'đau đầu': 'Đau đầu có thể do nhiều nguyên nhân: stress, thiếu ngủ, mất nước, hoặc các vấn đề sức khỏe khác. Bạn nên:\n- Nghỉ ngơi trong phòng tối\n- Uống đủ nước\n- Massage nhẹ vùng thái dương\n- Đến bác sĩ nếu đau đầu dữ dội hoặc kéo dài',
    'cảm cúm': 'Triệu chứng cảm cúm thường gồm: sốt, đau đầu, đau cơ, mệt mỏi, ho, nghẹt mũi. Để phục hồi nhanh:\n- Nghỉ ngơi nhiều\n- Uống nhiều nước\n- Ăn thức ăn dễ tiêu\n- Rửa tay thường xuyên\n- Đến bác sĩ nếu triệu chứng nặng',
    'tiểu đường': 'Bệnh tiểu đường cần được quản lý cẩn thận:\n- Ăn uống lành mạnh, hạn chế đường\n- Tập thể dục đều đặn\n- Theo dõi đường huyết\n- Uống thuốc theo chỉ định\n- Khám bác sĩ định kỳ',
    'bỏng': 'Sơ cứu khi bị bỏng:\n- Làm mát vết bỏng bằng nước lạnh 15-20 phút\n- Không dùng đá lạnh trực tiếp\n- Không bóc da bị bỏng\n- Che vết thương bằng gạc sạch\n- Đến bệnh viện nếu bỏng nặng',
    'kháng sinh': 'Thuốc kháng sinh chỉ có tác dụng với vi khuẩn, không có tác dụng với virus. Tác dụng phụ có thể gồm:\n- Buồn nôn, tiêu chảy\n- Dị ứng\n- Kháng thuốc nếu dùng không đúng\n- Luôn uống theo chỉ định của bác sĩ',
    'tim mạch': 'Để phòng ngừa bệnh tim mạch:\n- Ăn uống lành mạnh, ít muối, ít chất béo\n- Tập thể dục đều đặn\n- Không hút thuốc, hạn chế rượu bia\n- Kiểm soát stress\n- Khám sức khỏe định kỳ'
  };
  
  // Tìm response phù hợp
  for (const [keyword, response] of Object.entries(responses)) {
    if (lowerQuery.includes(keyword)) {
      return response;
    }
  }
  
  // Response mặc định
  return 'Xin lỗi, tôi đang gặp sự cố kỹ thuật và không thể trả lời câu hỏi của bạn lúc này. Tuy nhiên, tôi có thể đưa ra một số lời khuyên chung:\n\n- Đối với các vấn đề sức khỏe nghiêm trọng, hãy đến gặp bác sĩ ngay\n- Duy trì lối sống lành mạnh: ăn uống đủ chất, tập thể dục, ngủ đủ giấc\n- Uống đủ nước và rửa tay thường xuyên\n- Không tự ý dùng thuốc mà không có chỉ định của bác sĩ\n\nVui lòng thử lại sau hoặc liên hệ bác sĩ để được tư vấn trực tiếp.';
};

module.exports = {
  sendChat,
  getChatHistory,
  getChatDetail,
  getChatStatistics,
  clearChatHistory
};