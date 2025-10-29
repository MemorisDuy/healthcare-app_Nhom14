const axios = require('axios');
const winston = require('winston');
const dotenv = require('dotenv');

dotenv.config();

// Tạo logger cho drug controller
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/drug.log' }),
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    })
  ]
});

/**
 * Tìm kiếm thông tin thuốc qua OpenFDA API
 */
const searchDrug = async (req, res) => {
  try {
    const { drugName } = req.params;

    if (!drugName || drugName.trim().length < 2) {
      return res.status(400).json({
        success: false,
        error: 'Tên thuốc phải có ít nhất 2 ký tự'
      });
    }

    // Gọi OpenFDA API để tìm kiếm thuốc
    const searchUrl = `https://api.fda.gov/drug/label.json?search=openfda.brand_name:"${encodeURIComponent(drugName)}"&limit=10`;
    
    let apiResponse;
    try {
      apiResponse = await axios.get(searchUrl, { 
        timeout: 10000,
        headers: {
          'User-Agent': 'Healthcare-App/1.0'
        }
      });
    } catch (apiError) {
      logger.error(`Lỗi gọi OpenFDA API: ${apiError.message}`);
      
      if (apiError.response?.status === 404) {
        return res.json({
          success: true,
          message: 'Không tìm thấy thông tin thuốc',
          data: {
            drugName,
            results: [],
            suggestions: [
              'Kiểm tra lại tên thuốc',
              'Thử tìm kiếm với tên gốc (generic name)',
              'Liên hệ bác sĩ để được tư vấn'
            ]
          }
        });
      }
      
      return res.status(503).json({
        success: false,
        error: 'Không thể kết nối đến cơ sở dữ liệu thuốc, vui lòng thử lại sau'
      });
    }

    const results = apiResponse.data.results || [];
    
    if (results.length === 0) {
      return res.json({
        success: true,
        message: 'Không tìm thấy thông tin thuốc',
        data: {
          drugName,
          results: [],
          suggestions: [
            'Kiểm tra lại tên thuốc',
            'Thử tìm kiếm với tên gốc (generic name)',
            'Liên hệ bác sĩ để được tư vấn'
            ]
        }
      });
    }

    // Xử lý kết quả từ API
    const processedResults = results.map((drug, index) => {
      const openfda = drug.openfda || {};
      const brandNames = openfda.brand_name || [];
      const genericNames = openfda.generic_name || [];
      const manufacturers = openfda.manufacturer_name || [];
      
      return {
        id: index + 1,
        brandName: brandNames[0] || 'N/A',
        genericName: genericNames[0] || 'N/A',
        manufacturer: manufacturers[0] || 'N/A',
        purpose: drug.purpose ? drug.purpose.join(', ') : 'N/A',
        indications: drug.indications_and_usage ? drug.indications_and_usage.join(', ') : 'N/A',
        dosage: drug.dosage_and_administration ? drug.dosage_and_administration.join(', ') : 'N/A',
        warnings: drug.warnings ? drug.warnings.join(', ') : 'N/A',
        adverseReactions: drug.adverse_reactions ? drug.adverse_reactions.join(', ') : 'N/A',
        contraindications: drug.contraindications ? drug.contraindications.join(', ') : 'N/A',
        pregnancyCategory: drug.pregnancy_category || 'N/A',
        nursingMothers: drug.nursing_mothers || 'N/A',
        pediatricUse: drug.pediatric_use || 'N/A',
        geriatricUse: drug.geriatric_use || 'N/A',
        overdosage: drug.overdosage ? drug.overdosage.join(', ') : 'N/A'
      };
    });

    logger.info(`Tìm kiếm thuốc thành công: "${drugName}" -> ${processedResults.length} kết quả`);

    res.json({
      success: true,
      message: 'Tìm kiếm thông tin thuốc thành công',
      data: {
        drugName,
        results: processedResults,
        totalResults: processedResults.length,
        disclaimer: 'Thông tin này chỉ mang tính chất tham khảo. Vui lòng tham khảo ý kiến bác sĩ hoặc dược sĩ trước khi sử dụng thuốc.'
      }
    });

  } catch (err) {
    logger.error(`Lỗi tìm kiếm thuốc: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống, vui lòng thử lại sau'
    });
  }
};

/**
 * Tìm kiếm tác dụng phụ của thuốc
 */
const searchDrugAdverseEvents = async (req, res) => {
  try {
    const { drugName } = req.params;

    if (!drugName || drugName.trim().length < 2) {
      return res.status(400).json({
        success: false,
        error: 'Tên thuốc phải có ít nhất 2 ký tự'
      });
    }

    // Gọi OpenFDA API để tìm kiếm adverse events
    const searchUrl = `https://api.fda.gov/drug/event.json?search=patient.drug.medicinalproduct:"${encodeURIComponent(drugName)}"&limit=20`;
    
    let apiResponse;
    try {
      apiResponse = await axios.get(searchUrl, { 
        timeout: 10000,
        headers: {
          'User-Agent': 'Healthcare-App/1.0'
        }
      });
    } catch (apiError) {
      logger.error(`Lỗi gọi OpenFDA Adverse Events API: ${apiError.message}`);
      
      if (apiError.response?.status === 404) {
        return res.json({
          success: true,
          message: 'Không tìm thấy báo cáo tác dụng phụ',
          data: {
            drugName,
            adverseEvents: [],
            summary: {
              totalReports: 0,
              commonReactions: []
            }
          }
        });
      }
      
      return res.status(503).json({
        success: false,
        error: 'Không thể kết nối đến cơ sở dữ liệu tác dụng phụ, vui lòng thử lại sau'
      });
    }

    const results = apiResponse.data.results || [];
    
    if (results.length === 0) {
      return res.json({
        success: true,
        message: 'Không tìm thấy báo cáo tác dụng phụ',
        data: {
          drugName,
          adverseEvents: [],
          summary: {
            totalReports: 0,
            commonReactions: []
          }
        }
      });
    }

    // Xử lý kết quả adverse events
    const adverseEvents = [];
    const reactionCounts = {};

    results.forEach((event, index) => {
      const patient = event.patient || {};
      const drugs = patient.drug || [];
      const reactions = patient.reaction || [];
      
      // Đếm các phản ứng phổ biến
      reactions.forEach(reaction => {
        reactionCounts[reaction] = (reactionCounts[reaction] || 0) + 1;
      });

      adverseEvents.push({
        id: index + 1,
        drug: drugs[0]?.medicinalproduct || 'N/A',
        reactions: reactions,
        outcome: patient.outcome ? patient.outcome.join(', ') : 'N/A',
        seriousness: event.seriousness || 'N/A',
        reportDate: event.receivedate || 'N/A'
      });
    });

    // Sắp xếp các phản ứng phổ biến
    const commonReactions = Object.entries(reactionCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 10)
      .map(([reaction, count]) => ({
        reaction,
        count,
        percentage: ((count / results.length) * 100).toFixed(1)
      }));

    logger.info(`Tìm kiếm tác dụng phụ thành công: "${drugName}" -> ${results.length} báo cáo`);

    res.json({
      success: true,
      message: 'Tìm kiếm tác dụng phụ thành công',
      data: {
        drugName,
        adverseEvents: adverseEvents.slice(0, 10), // Chỉ trả về 10 kết quả đầu
        summary: {
          totalReports: results.length,
          commonReactions
        },
        disclaimer: 'Thông tin này dựa trên báo cáo tự nguyện và chỉ mang tính chất tham khảo. Không phải tất cả tác dụng phụ đều được báo cáo.'
      }
    });

  } catch (err) {
    logger.error(`Lỗi tìm kiếm tác dụng phụ: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống, vui lòng thử lại sau'
    });
  }
};

/**
 * Tìm kiếm thuốc theo tương tác
 */
const searchDrugInteractions = async (req, res) => {
  try {
    const { drugName } = req.params;

    if (!drugName || drugName.trim().length < 2) {
      return res.status(400).json({
        success: false,
        error: 'Tên thuốc phải có ít nhất 2 ký tự'
      });
    }

    // Gọi OpenFDA API để tìm kiếm drug interactions
    const searchUrl = `https://api.fda.gov/drug/label.json?search=openfda.brand_name:"${encodeURIComponent(drugName)}"&limit=5`;
    
    let apiResponse;
    try {
      apiResponse = await axios.get(searchUrl, { 
        timeout: 10000,
        headers: {
          'User-Agent': 'Healthcare-App/1.0'
        }
      });
    } catch (apiError) {
      logger.error(`Lỗi gọi OpenFDA Interactions API: ${apiError.message}`);
      return res.status(503).json({
        success: false,
        error: 'Không thể kết nối đến cơ sở dữ liệu tương tác thuốc, vui lòng thử lại sau'
      });
    }

    const results = apiResponse.data.results || [];
    
    if (results.length === 0) {
      return res.json({
        success: true,
        message: 'Không tìm thấy thông tin tương tác thuốc',
        data: {
          drugName,
          interactions: [],
          warnings: []
        }
      });
    }

    // Xử lý kết quả interactions
    const interactions = [];
    const warnings = [];

    results.forEach((drug, index) => {
      const openfda = drug.openfda || {};
      const brandName = openfda.brand_name?.[0] || 'N/A';
      
      // Lấy thông tin tương tác
      if (drug.drug_interactions) {
        drug.drug_interactions.forEach(interaction => {
          interactions.push({
            drug: brandName,
            interaction: interaction,
            severity: 'Unknown'
          });
        });
      }

      // Lấy cảnh báo
      if (drug.warnings) {
        drug.warnings.forEach(warning => {
          warnings.push({
            drug: brandName,
            warning: warning
          });
        });
      }
    });

    logger.info(`Tìm kiếm tương tác thuốc thành công: "${drugName}" -> ${interactions.length} tương tác`);

    res.json({
      success: true,
      message: 'Tìm kiếm tương tác thuốc thành công',
      data: {
        drugName,
        interactions: interactions.slice(0, 10), // Chỉ trả về 10 tương tác đầu
        warnings: warnings.slice(0, 5), // Chỉ trả về 5 cảnh báo đầu
        disclaimer: 'Thông tin tương tác thuốc chỉ mang tính chất tham khảo. Luôn tham khảo ý kiến bác sĩ hoặc dược sĩ trước khi kết hợp các loại thuốc.'
      }
    });

  } catch (err) {
    logger.error(`Lỗi tìm kiếm tương tác thuốc: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống, vui lòng thử lại sau'
    });
  }
};

/**
 * Lấy thông tin thuốc phổ biến
 */
const getPopularDrugs = async (req, res) => {
  try {
    // Danh sách thuốc phổ biến (có thể lưu trong database)
    const popularDrugs = [
      { name: 'Aspirin', category: 'Pain Relief', description: 'Thuốc giảm đau, hạ sốt, chống viêm' },
      { name: 'Paracetamol', category: 'Pain Relief', description: 'Thuốc giảm đau, hạ sốt' },
      { name: 'Ibuprofen', category: 'Pain Relief', description: 'Thuốc giảm đau, chống viêm' },
      { name: 'Amoxicillin', category: 'Antibiotic', description: 'Kháng sinh điều trị nhiễm khuẩn' },
      { name: 'Omeprazole', category: 'Gastrointestinal', description: 'Thuốc điều trị dạ dày' },
      { name: 'Metformin', category: 'Diabetes', description: 'Thuốc điều trị tiểu đường' },
      { name: 'Atorvastatin', category: 'Cardiovascular', description: 'Thuốc hạ cholesterol' },
      { name: 'Lisinopril', category: 'Cardiovascular', description: 'Thuốc điều trị huyết áp cao' }
    ];

    res.json({
      success: true,
      data: {
        popularDrugs,
        total: popularDrugs.length
      }
    });
  } catch (err) {
    logger.error(`Lỗi lấy danh sách thuốc phổ biến: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'Lỗi hệ thống'
    });
  }
};

module.exports = {
  searchDrug,
  searchDrugAdverseEvents,
  searchDrugInteractions,
  getPopularDrugs
};