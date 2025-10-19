const axios = require('axios');
const winston = require('winston');

const { 
  createPrediction, 
  getPredictionsByPatient,
  getPredictionById,
  getPredictionStats
} = require('../models/prediction');
const { getPatientByUserId } = require('../models/patient');
const { findDiseasesByName, createDisease } = require('../models/disease');
const { predictionSchema, validate } = require('../utils/validation');

// Tạo logger cho predict controller
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/predict.log' }),
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    })
  ]
});

/**
 * Dự đoán bệnh từ triệu chứng
 */
const predictDisease = async (req, res) => {
  try {
    const { symptoms } = req.body;

    // Validate input
    if (!symptoms || symptoms.trim().length < 3) {
      return res.status(400).json({
        success: false,
        error: 'Triệu chứng phải có ít nhất 3 ký tự'
      });
    }

    // Lấy thông tin patient
    const patient = await getPatientByUserId(req.user.id);
    if (!patient) {
      return res.status(404).json({
        success: false,
        error: 'Không tìm thấy hồ sơ bệnh nhân'
      });
    }

    // Gọi Clinical Tables API
    const url = `https://clinicaltables.nlm.nih.gov/api/conditions/v3/search?terms=${encodeURIComponent(symptoms)}&maxList=10&df=primary_name,icd10cm_codes`;
    
    let apiResponse;
    try {
      apiResponse = await axios.get(url, { timeout: 10000 });
    } catch (apiError) {
      logger.error(`Lỗi gọi Clinical Tables API: ${apiError.message}`);
      return res.status(503).json({
        success: false,
        error: 'Không thể kết nối đến dịch vụ dự đoán bệnh, vui lòng thử lại sau'
      });
    }

    const predictions = apiResponse.data;
    
    if (!predictions || predictions.length === 0) {
      return res.json({
        success: true,
        message: 'Không tìm thấy bệnh phù hợp với triệu chứng',
        data: {
          symptoms,
          predictions: [],
          suggestions: [
            'Hãy mô tả triệu chứng chi tiết hơn',
            'Thử sử dụng từ khóa y khoa tiếng Anh',
            'Liên hệ bác sĩ để được tư vấn trực tiếp'
          ]
        }
      });
    }

    // Xử lý kết quả từ API
    const processedPredictions = [];
    let predictedDiseaseId = null;

    for (let i = 0; i < Math.min(predictions.length, 5); i++) {
      const prediction = predictions[i];
      if (prediction && prediction.length >= 2) {
        const [icdCode, diseaseName] = prediction;
        
        // Tìm hoặc tạo disease trong database
        let disease = await findDiseasesByName(diseaseName);
        if (disease.length === 0) {
          // Tạo disease mới nếu chưa có
          const newDiseaseId = await createDisease(
            diseaseName,
            `Bệnh được dự đoán từ triệu chứng: ${symptoms}`,
            icdCode,
            'Vui lòng tham khảo ý kiến bác sĩ để được điều trị phù hợp'
          );
          disease = [{ disease_id: newDiseaseId, name: diseaseName, icd_code: icdCode }];
        }

        processedPredictions.push({
          diseaseName,
          icdCode,
          confidence: Math.max(0.8 - (i * 0.1), 0.3), // Giảm dần confidence
          diseaseId: disease[0].disease_id
        });

        // Lưu disease đầu tiên làm dự đoán chính
        if (i === 0) {
          predictedDiseaseId = disease[0].disease_id;
        }
      }
    }

    // Lưu prediction vào database
    const predictionId = await createPrediction(patient.patient_id, symptoms, predictedDiseaseId);

    logger.info(`Dự đoán thành công cho patient ${patient.patient_id}: ${symptoms} -> ${processedPredictions.length} kết quả`);

    res.json({
      success: true,
      message: 'Dự đoán bệnh thành công',
      data: {
        predictionId,
        symptoms,
        predictions: processedPredictions,
        disclaimer: 'Kết quả dự đoán chỉ mang tính chất tham khảo. Vui lòng tham khảo ý kiến bác sĩ để được chẩn đoán chính xác.'
      }
    });

  } catch (err) {
    logger.error(`Lỗi dự đoán bệnh: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống, vui lòng thử lại sau'
    });
  }
};

/**
 * Lấy lịch sử dự đoán của patient
 */
const getPredictionHistory = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    
    // Lấy thông tin patient
    const patient = await getPatientByUserId(req.user.id);
    if (!patient) {
      return res.status(404).json({
        success: false,
        error: 'Không tìm thấy hồ sơ bệnh nhân'
      });
    }

    const result = await getPredictionsByPatient(patient.patient_id, parseInt(page), parseInt(limit));

    res.json({
      success: true,
      data: result
    });
  } catch (err) {
    logger.error(`Lỗi lấy lịch sử dự đoán: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống'
    });
  }
};

/**
 * Lấy chi tiết một dự đoán
 */
const getPredictionDetail = async (req, res) => {
  try {
    const { predictionId } = req.params;
    
    const prediction = await getPredictionById(predictionId);
    if (!prediction) {
      return res.status(404).json({
        success: false,
        error: 'Không tìm thấy dự đoán'
      });
    }

    // Kiểm tra quyền truy cập
    const patient = await getPatientByUserId(req.user.id);
    if (!patient || prediction.patient_id !== patient.patient_id) {
      return res.status(403).json({
        success: false,
        error: 'Không có quyền truy cập dự đoán này'
      });
    }

    res.json({
      success: true,
      data: {
        prediction
      }
    });
  } catch (err) {
    logger.error(`Lỗi lấy chi tiết dự đoán: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống'
    });
  }
};

/**
 * Lấy danh sách bệnh
 */
const getDiseases = async (req, res) => {
  try {
    const { getAllDiseasesList } = require('../models/disease');
    const diseases = await getAllDiseasesList();

    res.json({
      success: true,
      data: {
        diseases: diseases
      }
    });
  } catch (err) {
    logger.error(`Lỗi lấy danh sách bệnh: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống'
    });
  }
};

/**
 * Lấy thống kê dự đoán (chỉ admin)
 */
const getPredictionStatistics = async (req, res) => {
  try {
    const stats = await getPredictionStats();

    res.json({
      success: true,
      data: {
        statistics: stats
      }
    });
  } catch (err) {
    logger.error(`Lỗi lấy thống kê dự đoán: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống'
    });
  }
};

module.exports = {
  predictDisease,
  getPredictionHistory,
  getPredictionDetail,
  getDiseases,
  getPredictionStatistics
};