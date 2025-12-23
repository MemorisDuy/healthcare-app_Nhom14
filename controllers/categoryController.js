const winston = require('winston');
const { searchDrugFromGemini } = require('../utils/gemini');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'logs/category.log' }),
    new winston.transports.Console(),
  ],
});

/**
 * Search drugs by category with Gemini AI
 */
const searchByCategory = async (req, res) => {
  try {
    const { category } = req.params;
    const { ai } = req.query;
    
    logger.info(`Searching drugs by category: ${category}, AI: ${ai}`);
    
    // Mapping category names
    const categoryNames = {
      'cardiovascular': 'Cardiovascular',
      'respiratory': 'Respiratory', 
      'neurological': 'Neurological',
      'musculoskeletal': 'Musculoskeletal',
      'gastrointestinal': 'Gastrointestinal',
      'endocrine': 'Endocrine',
      'dermatology': 'Dermatology',
      'ophthalmology': 'Ophthalmology',
      'ent': 'ENT',
      'gynecology': 'Gynecology',
      'pediatrics': 'Pediatrics',
      'oncology': 'Oncology',
      'psychiatry': 'Psychiatry'
    };
    
    const categoryName = categoryNames[category] || category;
    
    if (ai === 'true') {
      // Use Gemini AI to search drugs by category
      try {
        const aiResults = await searchDrugFromGemini(`drugs for treating ${categoryName}`);
        
        if (aiResults && aiResults.length > 0) {
          return res.json({
            success: true,
            data: {
              drugs: aiResults,
              category: categoryName,
              source: 'gemini'
            }
          });
        }
      } catch (aiError) {
        logger.warn('Gemini AI failed, using fallback:', aiError.message);
      }
    }
    
    // Fallback: Return sample drug list by category
    const fallbackDrugs = getFallbackDrugsByCategory(category);
    
    return res.json({
      success: true,
      data: {
        drugs: fallbackDrugs,
        category: categoryName,
        source: 'fallback'
      }
    });
    
  } catch (error) {
    logger.error('Error searching by category:', error);
    return res.status(500).json({ 
      success: false, 
      error: 'Error searching by category' 
    });
  }
};

/**
 * Get sample drug list by category
 */
function getFallbackDrugsByCategory(category) {
  const fallbackDrugs = {
    'cardiovascular': [
      {
        name: 'Amlodipine',
        brandName: 'Norvasc',
        genericName: 'Amlodipine Besylate',
        manufacturer: 'Pfizer',
        description: 'Thuốc điều trị tăng huyết áp và đau thắt ngực',
        active_ingredient: 'Amlodipine Besylate',
        dosage: '5-10mg/ngày',
        side_effects: 'Phù nề, đau đầu, mệt mỏi',
        indications: 'Tăng huyết áp, đau thắt ngực',
        contraindications: 'Suy tim nặng, hạ huyết áp',
        interactions: 'Grapefruit juice, Diltiazem',
        precautions: 'Theo dõi huyết áp thường xuyên',
        storage: 'Bảo quản ở nhiệt độ phòng',
        category: 'Tim mạch'
      },
      {
        name: 'Lisinopril',
        brandName: 'Prinivil',
        genericName: 'Lisinopril',
        manufacturer: 'Merck',
        description: 'Thuốc ức chế ACE điều trị tăng huyết áp',
        active_ingredient: 'Lisinopril',
        dosage: '10-40mg/ngày',
        side_effects: 'Ho khan, chóng mặt, mệt mỏi',
        indications: 'Tăng huyết áp, suy tim',
        contraindications: 'Mang thai, hẹp động mạch thận',
        interactions: 'NSAIDs, Potassium supplements',
        precautions: 'Theo dõi chức năng thận',
        storage: 'Bảo quản ở nhiệt độ phòng',
        category: 'Tim mạch'
      }
    ],
    'respiratory': [
      {
        name: 'Albuterol',
        brandName: 'Ventolin',
        genericName: 'Salbutamol',
        manufacturer: 'GlaxoSmithKline',
        description: 'Thuốc giãn phế quản điều trị hen suyễn',
        active_ingredient: 'Salbutamol',
        dosage: '2-4 puffs khi cần',
        side_effects: 'Run tay, tim đập nhanh, đau đầu',
        indications: 'Hen suyễn, COPD',
        contraindications: 'Dị ứng với Salbutamol',
        interactions: 'Beta-blockers, Theophylline',
        precautions: 'Không vượt quá liều khuyến cáo',
        storage: 'Bảo quản ở nhiệt độ phòng',
        category: 'Hô hấp'
      }
    ],
    'neurological': [
      {
        name: 'Donepezil',
        brandName: 'Aricept',
        genericName: 'Donepezil Hydrochloride',
        manufacturer: 'Eisai',
        description: 'Thuốc điều trị bệnh Alzheimer',
        active_ingredient: 'Donepezil Hydrochloride',
        dosage: '5-10mg/ngày',
        side_effects: 'Buồn nôn, tiêu chảy, mất ngủ',
        indications: 'Bệnh Alzheimer nhẹ đến trung bình',
        contraindications: 'Dị ứng với Donepezil',
        interactions: 'Anticholinergics, NSAIDs',
        precautions: 'Theo dõi chức năng gan',
        storage: 'Bảo quản ở nhiệt độ phòng',
        category: 'Thần kinh'
      }
    ],
    'musculoskeletal': [
      {
        name: 'Ibuprofen',
        brandName: 'Advil',
        genericName: 'Ibuprofen',
        manufacturer: 'Pfizer',
        description: 'Thuốc chống viêm không steroid',
        active_ingredient: 'Ibuprofen',
        dosage: '200-800mg/ngày',
        side_effects: 'Đau dạ dày, buồn nôn, chóng mặt',
        indications: 'Đau khớp, viêm khớp, đau đầu',
        contraindications: 'Loét dạ dày, suy thận',
        interactions: 'Warfarin, Aspirin',
        precautions: 'Uống sau khi ăn',
        storage: 'Bảo quản ở nhiệt độ phòng',
        category: 'Xương khớp'
      }
    ],
    'gastrointestinal': [
      {
        name: 'Omeprazole',
        brandName: 'Prilosec',
        genericName: 'Omeprazole',
        manufacturer: 'AstraZeneca',
        description: 'Ức chế bơm proton, giảm axit dạ dày',
        active_ingredient: 'Omeprazole',
        dosage: '20-40mg/ngày',
        side_effects: 'Đau đầu, tiêu chảy, buồn nôn',
        indications: 'Loét dạ dày, trào ngược axit',
        contraindications: 'Dị ứng Omeprazole',
        interactions: 'Warfarin, Digoxin, Ketoconazole',
        precautions: 'Ảnh hưởng hấp thu vitamin B12',
        storage: 'Bảo quản ở nhiệt độ phòng',
        category: 'Tiêu hóa'
      },
      {
        name: 'Ranitidine',
        brandName: 'Zantac',
        genericName: 'Ranitidine Hydrochloride',
        manufacturer: 'GlaxoSmithKline',
        description: 'Thuốc chặn axit trong dạ dày',
        active_ingredient: 'Ranitidine Hydrochloride',
        dosage: '150-300mg/ngày',
        side_effects: 'Đau đầu, mệt mỏi, tiêu chảy',
        indications: 'Loét dạ dày, trào ngược axit, viêm thực quản',
        contraindications: 'Suy thận nặng',
        interactions: 'Warfarin, Ketoconazole',
        precautions: 'Không sử dụng quá dài hạn',
        storage: 'Bảo quản ở nhiệt độ phòng',
        category: 'Tiêu hóa'
      }
    ],
    'endocrine': [
      {
        name: 'Metformin',
        brandName: 'Glucophage',
        genericName: 'Metformin Hydrochloride',
        manufacturer: 'Merck',
        description: 'Thuốc điều trị tiểu đường type 2',
        active_ingredient: 'Metformin Hydrochloride',
        dosage: '500-2000mg/ngày',
        side_effects: 'Buồn nôn, tiêu chảy, vị kim loại',
        indications: 'Tiểu đường type 2',
        contraindications: 'Suy thận nặng, bệnh gan',
        interactions: 'Contrast dyes, alcohol',
        precautions: 'Theo dõi chức năng thận',
        storage: 'Bảo quản ở nhiệt độ phòng',
        category: 'Nội tiết'
      }
    ],
    'dermatology': [
      {
        name: 'Hydrocortisone',
        brandName: 'Hydrocortisone Cream',
        genericName: 'Hydrocortisone',
        manufacturer: 'Dermavant',
        description: 'Kem steroid để điều trị viêm da',
        active_ingredient: 'Hydrocortisone',
        dosage: 'Bôi ngoài 1-2 lần/ngày',
        side_effects: 'Teo da, chứng mẫn cảm',
        indications: 'Viêm da, chứng ngoứa, ban đỏ',
        contraindications: 'Dị ứng với Hydrocortisone',
        interactions: 'Không có tương tác chính',
        precautions: 'Không dùng trên vùng mắt',
        storage: 'Bảo quản ở nhiệt độ phòng',
        category: 'Da liễu'
      }
    ],
    'ophthalmology': [
      {
        name: 'Timolol',
        brandName: 'Timoptic',
        genericName: 'Timolol Maleate',
        manufacturer: 'Merck',
        description: 'Nhỏ mắt điều trị glaucoma',
        active_ingredient: 'Timolol Maleate',
        dosage: '1 giọt, 2 lần/ngày',
        side_effects: 'Chứng mệt mỏi, chóng mặt',
        indications: 'Glaucoma, tăng nhãn áp',
        contraindications: 'Hen suyễn, bệnh tim nặng',
        interactions: 'Các beta-blocker khác',
        precautions: 'Nhỏ vào túi kết mạc dưới',
        storage: 'Bảo quản ở nhiệt độ phòng',
        category: 'Mắt'
      }
    ],
    'ent': [
      {
        name: 'Fluticasone',
        brandName: 'Flonase',
        genericName: 'Fluticasone Propionate',
        manufacturer: 'GSK',
        description: 'Xịt mũi steroid điều trị viêm mũi dị ứng',
        active_ingredient: 'Fluticasone Propionate',
        dosage: '1-2 xịt mỗi lỗ mũi, 1 lần/ngày',
        side_effects: 'Chảy máu mũi, hít phải steroid',
        indications: 'Viêm mũi dị ứng, xoang',
        contraindications: 'Nhiễm trùng mũi',
        interactions: 'Ít tương tác vì dùng ngoài',
        precautions: 'Không dùng nếu mũi bị tổn thương',
        storage: 'Bảo quản ở nhiệt độ phòng',
        category: 'Tai mũi họng'
      }
    ],
    'gynecology': [
      {
        name: 'Levonorgestrel',
        brandName: 'Plan B',
        genericName: 'Levonorgestrel',
        manufacturer: 'Various',
        description: 'Thuốc tránh thai khẩn cấp',
        active_ingredient: 'Levonorgestrel',
        dosage: '1.5mg, 1 lần',
        side_effects: 'Buồn nôn, đau đầu, rối loạn kinh',
        indications: 'Tránh thai khẩn cấp',
        contraindications: 'Đã mang thai',
        interactions: 'Một số thuốc giảm hiệu quả',
        precautions: 'Dùng trong 72 giờ sau quan hệ',
        storage: 'Bảo quản ở nhiệt độ phòng',
        category: 'Sản phụ khoa'
      }
    ],
    'pediatrics': [
      {
        name: 'Amoxicillin for Children',
        brandName: 'Amoxil Suspension',
        genericName: 'Amoxicillin',
        manufacturer: 'GSK',
        description: 'Kháng sinh cho trẻ em',
        active_ingredient: 'Amoxicillin',
        dosage: '20-40mg/kg/ngày chia 3 lần',
        side_effects: 'Dị ứng, phát ban, tiêu chảy',
        indications: 'Nhiễm trùng tai, họng, đường tiểu',
        contraindications: 'Dị ứng Penicillin',
        interactions: 'Warfarin, thuốc tránh thai',
        precautions: 'CHỈ DÙNG THEO ĐƠN BÁC SĨ',
        storage: 'Bảo quản ở nhiệt độ phòng sau pha',
        category: 'Nhi khoa'
      }
    ],
    'oncology': [
      {
        name: 'Tamoxifen',
        brandName: 'Nolvadex',
        genericName: 'Tamoxifen Citrate',
        manufacturer: 'AstraZeneca',
        description: 'Thuốc điều trị ung thư vú',
        active_ingredient: 'Tamoxifen Citrate',
        dosage: '20-40mg/ngày',
        side_effects: 'Bốc hỏa, rối loạn kinh, phù nề',
        indications: 'Ung thư vú, ngăn ngừa tái phát',
        contraindications: 'Mang thai, dị ứng',
        interactions: 'Warfarin, tamoxifen competitors',
        precautions: 'Cần theo dõi định kỳ',
        storage: 'Bảo quản ở nhiệt độ phòng',
        category: 'Ung thư'
      }
    ],
    'psychiatry': [
      {
        name: 'Sertraline',
        brandName: 'Zoloft',
        genericName: 'Sertraline Hydrochloride',
        manufacturer: 'Pfizer',
        description: 'Thuốc chống trầm cảm SSRI',
        active_ingredient: 'Sertraline Hydrochloride',
        dosage: '50-200mg/ngày',
        side_effects: 'Chứng mất ngủ, buồn nôn, giảm ham muốn',
        indications: 'Trầm cảm, rối loạn lo âu',
        contraindications: 'Không sử dụng cùng MAOI',
        interactions: 'NSAIDs, Warfarin, MAOI',
        precautions: 'Có thể tăng tính tự tử ở trẻ em',
        storage: 'Bảo quản ở nhiệt độ phòng',
        category: 'Tâm thần'
      }
    ]
  };
  
  return fallbackDrugs[category] || [];
}

module.exports = {
  searchByCategory
};
