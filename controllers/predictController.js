const axios = require('axios');
const winston = require('winston');
const translate = require('@vitalets/google-translate-api').translate;

const { 
  createPrediction, 
  getPredictionsByPatient,
  getPredictionById,
  getPredictionStats
} = require('../models/prediction');
const { getPatientByUserId } = require('../models/patient');
const { findDiseasesByName, createDisease } = require('../models/disease');

// Create logger for predict controller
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
 * Generate smart prediction when no exact results found
 */
async function generateSmartPredictions(symptoms, translatedSymptoms) {
  const symptomsLower = (symptoms + ' ' + translatedSymptoms).toLowerCase();
  const predictions = [];
  
  // Analyze symptoms to provide appropriate suggestions
  const painKeywords = ['đau', 'nhức', 'pain', 'ache', 'sore'];
  const feverKeywords = ['sốt', 'nóng', 'fever', 'hot', 'temperature'];
  const respiratoryKeywords = ['ho', 'khó thở', 'hơi', 'cough', 'breath', 'respiratory'];
  const digestiveKeywords = ['bụng', 'nôn', 'tiêu chảy', 'stomach', 'nausea', 'diarrhea'];
  const fatigueKeywords = ['mệt', 'yếu', 'uể', 'fatigue', 'tired', 'weak'];
  
  const hasPain = painKeywords.some(k => symptomsLower.includes(k));
  const hasFever = feverKeywords.some(k => symptomsLower.includes(k));
  const hasRespiratory = respiratoryKeywords.some(k => symptomsLower.includes(k));
  const hasDigestive = digestiveKeywords.some(k => symptomsLower.includes(k));
  const hasFatigue = fatigueKeywords.some(k => symptomsLower.includes(k));
  
  // Based on analysis, provide appropriate suggestions
  if (hasRespiratory || hasFever) {
    predictions.push(
      ['Viral infection', ['B34.9']],
      ['Upper respiratory infection', ['J06.9']],
      ['Acute infection', ['A49.9']]
    );
  } else if (hasDigestive) {
    predictions.push(
      ['Digestive system disorder', ['K92.9']],
      ['Functional gastrointestinal disorder', ['K59.9']],
      ['Abdominal discomfort', ['R10.9']]
    );
  } else if (hasPain) {
    predictions.push(
      ['Pain disorder', ['R52']],
      ['Chronic pain syndrome', ['G89.4']],
      ['Unspecified pain', ['R52.9']]
    );
  } else if (hasFatigue) {
    predictions.push(
      ['Fatigue', ['R53.83']],
      ['Malaise and fatigue', ['R53.81']],
      ['Other malaise', ['R53.89']]
    );
  } else {
    // Default
    predictions.push(
      ['General symptoms and signs', ['R68.89']],
      ['Unspecified general symptoms', ['R69']],
      ['Ill-defined conditions', ['R53.83']]
    );
  }
  
  return predictions.slice(0, 3);
}

/**
 * Suggest drugs based on disease name (for reference only)
 */
function suggestDrugsForDisease(diseaseName, diseaseNameVi) {
  const diseaseNameLower = diseaseName.toLowerCase();
  const diseaseNameViLower = diseaseNameVi.toLowerCase();
  
  // Drug mapping for common diseases
  const drugMappings = {
    'headache': ['Paracetamol', 'Ibuprofen', 'Aspirin'],
    'migraine': ['Paracetamol', 'Sumatriptan', 'Ibuprofen'],
    'đau đầu': ['Paracetamol', 'Ibuprofen', 'Aspirin'],
    'nhức đầu': ['Paracetamol', 'Ibuprofen'],
    
    'fever': ['Paracetamol', 'Ibuprofen', 'Aspirin'],
    'sốt': ['Paracetamol', 'Ibuprofen'],
    
    'cold': ['Paracetamol', 'Vitamin C', 'Decolgen'],
    'cảm': ['Paracetamol', 'Vitamin C', 'Decolgen'],
    'cảm lạnh': ['Paracetamol', 'Actifed', 'Decolgen'],
    
    'cough': ['Bisolvon', 'Prospan', 'Ambroxol'],
    'ho': ['Bisolvon', 'Prospan', 'Ambroxol'],
    
    'sore throat': ['Strepsils', 'Betadine gargle', 'Paracetamol'],
    'đau họng': ['Strepsils', 'Betadine súc miệng', 'Paracetamol'],
    'viêm họng': ['Strepsils', 'Amoxicillin', 'Paracetamol'],
    
    'diarrhea': ['Smecta', 'Loperamide', 'Oresol'],
    'tiêu chảy': ['Smecta', 'Loperamide', 'Oresol'],
    'ỉa chảy': ['Smecta', 'Oresol'],
    
    'stomach': ['Omeprazole', 'Gaviscon', 'Esomeprazole'],
    'dạ dày': ['Omeprazole', 'Gaviscon', 'Esomeprazole'],
    'đau dạ dày': ['Omeprazole', 'Gaviscon'],
    'gastritis': ['Omeprazole', 'Ranitidine'],
    'viêm dạ dày': ['Omeprazole', 'Gaviscon'],
    
    'allergy': ['Cetirizine', 'Loratadine', 'Chlorpheniramine'],
    'dị ứng': ['Cetirizine', 'Loratadine', 'Chlorpheniramine'],
    
    'pain': ['Paracetamol', 'Ibuprofen', 'Diclofenac'],
    'đau': ['Paracetamol', 'Ibuprofen'],
    
    'back pain': ['Ibuprofen', 'Diclofenac', 'Paracetamol'],
    'đau lưng': ['Ibuprofen', 'Diclofenac', 'Paracetamol'],
    
    'joint': ['Glucosamine', 'Diclofenac', 'Ibuprofen'],
    'khớp': ['Glucosamine', 'Diclofenac'],
    'đau khớp': ['Glucosamine', 'Diclofenac', 'Ibuprofen'],
    
    'insomnia': ['Melatonin', 'Seduxen', 'Diazepam'],
    'mất ngủ': ['Melatonin', 'Seduxen'],
    
    'anxiety': ['Diazepam', 'Alprazolam', 'Bromazepam'],
    'lo lắng': ['Diazepam', 'Alprazolam'],
    
    'depression': ['Sertraline', 'Fluoxetine', 'Escitalopram'],
    'trầm cảm': ['Sertraline', 'Fluoxetane'],
    
    'constipation': ['Dulcolax', 'Lactulose', 'Psyllium'],
    'táo bón': ['Dulcolax', 'Lactulose'],
    
    'toothache': ['Paracetamol', 'Ibuprofen', 'Amoxicillin'],
    'đau răng': ['Paracetamol', 'Ibuprofen', 'Amoxicillin'],
    
    'skin': ['Hydrocortisone cream', 'Betamethasone', 'Cetirizine'],
    'da': ['Hydrocortisone cream', 'Betamethasone'],
    'ngứa': ['Cetirizine', 'Hydrocortisone cream'],
    
    'eye': ['Rohto eye drops', 'Systane', 'Tobramycin eye drops'],
    'mắt': ['Thuốc nhỏ mắt Rohto', 'Systane', 'Tobramycin nhỏ mắt'],
    'conjunctivitis': ['Tobramycin eye drops', 'Gentamicin eye drops'],
    'viêm kết mạc': ['Tobramycin nhỏ mắt', 'Gentamicin nhỏ mắt'],
    
    'hypertension': ['Amlodipine', 'Losartan', 'Enalapril'],
    'tăng huyết áp': ['Amlodipine', 'Losartan', 'Enalapril'],
    
    'diabetes': ['Metformin', 'Glimepiride', 'Insulin'],
    'tiểu đường': ['Metformin', 'Glimepiride', 'Insulin']
  };
  
  // Find appropriate drugs
  let suggestedDrugs = [];
  
  // Search by English name
  for (const [key, drugs] of Object.entries(drugMappings)) {
    if (diseaseNameLower.includes(key) || key.includes(diseaseNameLower)) {
      suggestedDrugs = [...new Set([...suggestedDrugs, ...drugs])];
      break;
    }
  }
  
  // If not found, search by Vietnamese name
  if (suggestedDrugs.length === 0) {
    for (const [key, drugs] of Object.entries(drugMappings)) {
      if (diseaseNameViLower.includes(key) || key.includes(diseaseNameViLower)) {
        suggestedDrugs = [...new Set([...suggestedDrugs, ...drugs])];
        break;
      }
    }
  }
  
  // Limit to 5 drugs
  return suggestedDrugs.slice(0, 5);
}

/**
 * Keyword matching to predict disease from symptoms
 */
async function performKeywordMatching(symptoms, originalSymptoms) {
  const keywordMappings = [
    // PUT SPECIFIC SYMPTOMS FIRST for priority
    {
      keywords: ['eye pain', 'đau mắt', 'mắt đỏ', 'red eye', 'pink eye', 'mắt đau', 'viêm mắt', 'ngứa mắt'],
      diseases: [
        ['Conjunctivitis', ['H10.9']],
        ['Eye infection', ['H44.009']],  // Changed from H10.9 to H44.009 (Endophthalmitis)
        ['Allergic conjunctivitis', ['H10.1']]
      ]
    },
    {
      keywords: ['headache', 'đau đầu', 'head pain', 'nhức đầu'],
      diseases: [
        ['Migraine', ['G43.909']],
        ['Tension-type headache', ['G44.209']],
        ['Cluster headache', ['G44.009']]
      ]
    },
    {
      keywords: ['fever', 'sốt', 'pyrexia', 'high temperature', 'nóng', 'nóng người'],
      diseases: [
        ['Influenza', ['J11.1']],
        ['Common cold', ['J00']],
        ['Viral infection', ['B34.9']]
      ]
    },
    {
      keywords: ['cold', 'cảm', 'cảm lạnh', 'bị cảm', 'nhiễm lạnh', 'mưa', 'bị mưa', 'lạnh', 'ớn lạnh'],
      diseases: [
        ['Common cold', ['J00']],
        ['Influenza', ['J11.1']],
        ['Upper respiratory infection', ['J06.9']]
      ]
    },
    {
      keywords: ['cough', 'ho', 'coughing', 'ho khan', 'ho có đờm'],
      diseases: [
        ['Acute bronchitis', ['J20.9']],
        ['Common cold', ['J00']],
        ['Pneumonia', ['J18.9']]
      ]
    },
    {
      keywords: ['sore throat', 'đau họng', 'throat pain', 'họng', 'khó nuốt'],
      diseases: [
        ['Pharyngitis', ['J02.9']],
        ['Tonsillitis', ['J03.90']],
        ['Strep throat', ['J02.0']]
      ]
    },
    {
      keywords: ['runny nose', 'chảy nước mũi', 'nghẹt mũi', 'sổ mũi', 'mũi'],
      diseases: [
        ['Common cold', ['J00']],
        ['Allergic rhinitis', ['J30.9']],
        ['Sinusitis', ['J32.9']]
      ]
    },
    {
      keywords: ['stomach', 'abdominal', 'belly', 'đau bụng', 'bụng', 'đau dạ dày'],
      diseases: [
        ['Gastritis', ['K29.70']],
        ['Gastroenteritis', ['K52.9']],
        ['Peptic ulcer', ['K27.9']]
      ]
    },
    {
      keywords: ['nausea', 'buồn nôn', 'nôn', 'ói', 'muốn ói', 'nôn mửa'],
      diseases: [
        ['Gastroenteritis', ['K52.9']],
        ['Food poisoning', ['A05.9']],
        ['Motion sickness', ['T75.3']]
      ]
    },
    {
      keywords: ['diarrhea', 'tiêu chảy', 'phân lỏng', 'ỉa chảy', 'đi cầu nhiều', 'đi tiêu', 'bị ỉa'],
      diseases: [
        ['Gastroenteritis', ['K52.9']],
        ['Food poisoning', ['A05.9']],
        ['Infectious diarrhea', ['A09']]
      ]
    },
    {
      keywords: ['fatigue', 'tired', 'mệt mỏi', 'mệt', 'uể oải', 'không có sức', 'yếu'],
      diseases: [
        ['Chronic fatigue syndrome', ['G93.3']],
        ['Anemia', ['D64.9']],
        ['Hypothyroidism', ['E03.9']]
      ]
    },
    {
      keywords: ['body ache', 'đau cơ', 'đau người', 'đau khắp người', 'nhức mỏi'],
      diseases: [
        ['Influenza', ['J11.1']],
        ['Viral infection', ['B34.9']],
        ['Fibromyalgia', ['M79.7']]
      ]
    },
    {
      keywords: ['hair loss', 'rụng tóc', 'tóc rụng', 'hói', 'rụng nhiều tóc', 'tóc gãy', 'tóc yếu'],
      diseases: [
        ['Alopecia', ['L65.9']],
        ['Telogen effluvium', ['L65.0']],
        ['Nutritional deficiency', ['E63.9']]
      ]
    },
    {
      keywords: ['anxiety', 'lo lắng', 'lo âu', 'căng thẳng', 'stress', 'bồn chồn', 'bứt rứt', 'khó chịu tâm lý', 'worry', 'nervous'],
      diseases: [
        ['Anxiety disorder', ['F41.9']],
        ['Generalized anxiety disorder', ['F41.1']],
        ['Adjustment disorder', ['F43.20']]
      ]
    },
    {
      keywords: ['insomnia', 'mất ngủ', 'không ngủ được', 'khó ngủ', 'trằn trọc', 'thức đêm'],
      diseases: [
        ['Insomnia', ['G47.00']],
        ['Sleep disorder', ['G47.9']],
        ['Anxiety disorder', ['F41.9']]
      ]
    },
    {
      keywords: ['depression', 'trầm cảm', 'buồn bã', 'chán nản', 'tuyệt vọng', 'không muốn sống'],
      diseases: [
        ['Major depressive disorder', ['F32.9']],
        ['Depressive episode', ['F32.0']],
        ['Mood disorder', ['F39']]
      ]
    },
    {
      keywords: ['dizziness', 'chóng mặt', 'dizzy', 'vertigo', 'quay cuồng', 'hoa mắt'],
      diseases: [
        ['Vertigo', ['R42']],
        ['Benign paroxysmal positional vertigo', ['H81.10']],
        ['Hypotension', ['I95.9']]
      ]
    },
    {
      keywords: ['chest pain', 'đau ngực', 'ngực'],
      diseases: [
        ['Chest pain', ['R07.9']],
        ['Angina pectoris', ['I20.9']],
        ['Costochondritis', ['M94.0']]
      ]
    },
    {
      keywords: ['shortness of breath', 'khó thở', 'thở', 'hụt hơi', 'thiếu không khí', 'thở gấp', 'khó lấy hơi'],
      diseases: [
        ['Dyspnea', ['R06.00']],
        ['Asthma', ['J45.909']],
        ['Pneumonia', ['J18.9']]
      ]
    },
    // === THÊM CÁC BỆNH PHỔ BIẾN Ở VIỆT NAM ===
    {
      keywords: ['back pain', 'đau lưng', 'lưng đau', 'đau cột sống', 'đau thắt lưng', 'lưng nhức'],
      diseases: [
        ['Low back pain', ['M54.5']],
        ['Lumbar strain', ['M54.50']],
        ['Sciatica', ['M54.3']]
      ]
    },
    {
      keywords: ['joint pain', 'đau khớp', 'khớp đau', 'đau xương khớp', 'viêm khớp', 'sưng khớp'],
      diseases: [
        ['Arthritis', ['M19.90']],
        ['Osteoarthritis', ['M15.9']],
        ['Joint pain', ['M25.50']]
      ]
    },
    {
      keywords: ['toothache', 'đau răng', 'răng đau', 'nhức răng', 'sâu răng', 'viêm nướu'],
      diseases: [
        ['Toothache', ['K08.89']],
        ['Dental caries', ['K02.9']],
        ['Gingivitis', ['K05.10']]
      ]
    },
    {
      keywords: ['skin rash', 'nổi mẩn', 'ngứa', 'da ngứa', 'phát ban', 'nổi đỏ', 'dị ứng da'],
      diseases: [
        ['Allergic dermatitis', ['L23.9']],
        ['Urticaria', ['L50.9']],
        ['Eczema', ['L30.9']]
      ]
    },
    {
      keywords: ['acne', 'mụn', 'mụn trứng cá', 'nổi mụn', 'mụn viêm', 'da mặt nổi mụn'],
      diseases: [
        ['Acne vulgaris', ['L70.0']],
        ['Acne', ['L70.9']],
        ['Skin inflammation', ['L08.9']]
      ]
    },
    {
      keywords: ['menstrual', 'kinh nguyệt', 'đau bụng kinh', 'đau bụng dưới', 'chu kỳ kinh', 'trễ kinh'],
      diseases: [
        ['Dysmenorrhea', ['N94.6']],
        ['Menstrual disorder', ['N92.6']],
        ['Abnormal menstruation', ['N92.0']]
      ]
    },
    {
      keywords: ['constipation', 'táo bón', 'đại tiện khó', 'không đi được', 'khó đi ngoài'],
      diseases: [
        ['Constipation', ['K59.00']],
        ['Functional constipation', ['K59.04']],
        ['Slow transit constipation', ['K59.01']]
      ]
    },
    {
      keywords: ['hemorrhoids', 'trĩ', 'bệnh trĩ', 'búi trĩ', 'đau hậu môn', 'chảy máu hậu môn'],
      diseases: [
        ['Hemorrhoids', ['K64.9']],
        ['Internal hemorrhoids', ['K64.8']],
        ['External hemorrhoids', ['K64.4']]
      ]
    },
    {
      keywords: ['urinary', 'tiểu', 'đi tiểu', 'tiểu buồn', 'tiểu khó', 'tiểu rắt', 'đau khi đi tiểu'],
      diseases: [
        ['Urinary tract infection', ['N39.0']],
        ['Cystitis', ['N30.90']],
        ['Dysuria', ['R30.0']]
      ]
    },
    {
      keywords: ['earache', 'đau tai', 'tai đau', 'ù tai', 'điếc tai', 'viêm tai'],
      diseases: [
        ['Otitis media', ['H66.90']],
        ['Ear infection', ['H66.9']],
        ['Earache', ['H92.09']]
      ]
    },
    {
      keywords: ['high blood pressure', 'huyết áp cao', 'tăng huyết áp', 'cao huyết áp'],
      diseases: [
        ['Hypertension', ['I10']],
        ['Essential hypertension', ['I10']],
        ['High blood pressure', ['I10']]
      ]
    },
    {
      keywords: ['diabetes', 'tiểu đường', 'đái tháo đường', 'đường huyết cao'],
      diseases: [
        ['Type 2 diabetes', ['E11.9']],
        ['Diabetes mellitus', ['E14']],
        ['Hyperglycemia', ['R73.9']]
      ]
    },
    {
      keywords: ['allergy', 'dị ứng', 'bị dị ứng', 'phản ứng dị ứng'],
      diseases: [
        ['Allergic reaction', ['T78.40']],
        ['Allergy', ['T78.49']],
        ['Hypersensitivity', ['T78.40']]
      ]
    },
    {
      keywords: ['swelling', 'sưng', 'phù', 'phù nề', 'sưng chân', 'sưng mặt'],
      diseases: [
        ['Edema', ['R60.9']],
        ['Swelling', ['R22.9']],
        ['Localized edema', ['R60.0']]
      ]
    },
    {
      keywords: ['numbness', 'tê', 'tê tay', 'tê chân', 'tê bì', 'mất cảm giác'],
      diseases: [
        ['Paresthesia', ['R20.2']],
        ['Numbness', ['R20.0']],
        ['Peripheral neuropathy', ['G62.9']]
      ]
    },
    {
      keywords: ['weakness', 'yếu', 'yếu cơ', 'mất sức', 'liệt', 'không có sức'],
      diseases: [
        ['Muscle weakness', ['M62.81']],
        ['Asthenia', ['R53.1']],
        ['Generalized weakness', ['R53.83']]
      ]
    },
    {
      keywords: ['bleeding', 'chảy máu', 'xuất huyết', 'máu chảy'],
      diseases: [
        ['Hemorrhage', ['R58']],
        ['Bleeding disorder', ['D69.9']],
        ['Abnormal bleeding', ['R58']]
      ]
    },
    {
      keywords: ['weight loss', 'giảm cân', 'sụt cân', 'gầy', 'gầy đi'],
      diseases: [
        ['Weight loss', ['R63.4']],
        ['Unintentional weight loss', ['R63.4']],
        ['Cachexia', ['R64']]
      ]
    },
    {
      keywords: ['weight gain', 'tăng cân', 'béo', 'béo phì', 'thừa cân'],
      diseases: [
        ['Obesity', ['E66.9']],
        ['Weight gain', ['R63.5']],
        ['Overweight', ['E66.3']]
      ]
    },
    {
      keywords: ['palpitations', 'hồi hộp', 'tim đập nhanh', 'tim đập mạnh', 'đánh trống ngực'],
      diseases: [
        ['Palpitations', ['R00.2']],
        ['Tachycardia', ['R00.0']],
        ['Arrhythmia', ['I49.9']]
      ]
    }
  ];

  const symptomsLower = (symptoms + ' ' + originalSymptoms).toLowerCase();
  const matchScores = new Map(); // Map để lưu điểm số cho mỗi disease group
  const diseaseResults = new Map(); // Map để lưu diseases theo group

  // Tính điểm cho mỗi mapping dựa trên số keywords khớp
  for (const mapping of keywordMappings) {
    let matchCount = 0;
    let totalKeywordLength = 0;
    let maxKeywordLength = 0;
    let hasMultiWordMatch = false; // Cụm từ nhiều từ (ưu tiên cao)
    
    // Đếm số keywords khớp và độ dài keyword
    for (const keyword of mapping.keywords) {
      const keywordLower = keyword.toLowerCase();
      if (symptomsLower.includes(keywordLower)) {
        matchCount++;
        const keywordLen = keyword.length;
        totalKeywordLength += keywordLen;
        maxKeywordLength = Math.max(maxKeywordLength, keywordLen);
        
        // Kiểm tra xem có phải cụm từ nhiều từ không
        if (keyword.includes(' ') || keyword.length > 6) {
          hasMultiWordMatch = true;
        }
      }
    }

    if (matchCount > 0) {
      // Công thức tính điểm ưu tiên cụm từ dài:
      // - Cụm từ nhiều từ: thưởng +100 điểm
      // - Độ dài tổng cộng của tất cả keywords khớp
      // - Số lượng keywords khớp * 20
      let score = totalKeywordLength + (matchCount * 20);
      if (hasMultiWordMatch) {
        score += 100; // Thưởng lớn cho cụm từ cụ thể
      }
      
      for (const disease of mapping.diseases) {
        const diseaseName = disease[0];
        if (!diseaseResults.has(diseaseName)) {
          diseaseResults.set(diseaseName, disease);
          matchScores.set(diseaseName, score);
        } else {
          // Nếu đã có, cập nhật score cao hơn
          const currentScore = matchScores.get(diseaseName) || 0;
          if (score > currentScore) {
            matchScores.set(diseaseName, score);
          }
        }
      }
    }
  }

  // Sắp xếp theo điểm số từ cao xuống thấp
  const sortedDiseases = Array.from(diseaseResults.entries())
    .sort((a, b) => (matchScores.get(b[0]) || 0) - (matchScores.get(a[0]) || 0))
    .map(entry => entry[1]);

  return sortedDiseases.slice(0, 5); // Trả về tối đa 5 kết quả
}

/**
 * Generate automatic disease description
 */
async function generateDiseaseDescription(diseaseName, symptoms) {
  const descriptions = {
    'Conjunctivitis': 'Viêm kết mạc (đau mắt đỏ) là tình trạng viêm niêm mạc mắt, gây mắt đỏ, ngứa, chảy nước mắt và ghèn. Có thể lây lan nhanh.',
    'Eye infection': 'Nhiễm trùng mắt là tình trạng nhiễm virus hoặc vi khuẩn ở mắt, gây đỏ, sưng, đau và tiết dịch.',
    'Allergic conjunctivitis': 'Viêm kết mạc dị ứng do phấn hoa, bụi, hoặc các chất gây dị ứng khác, gây ngứa mắt và chảy nước mắt.',
    'Headache': 'Đau đầu là tình trạng đau hoặc khó chịu ở vùng đầu, da đầu hoặc cổ. Có thể do nhiều nguyên nhân khác nhau.',
    'Migraine': 'Đau nửa đầu (migraine) là dạng đau đầu nghiêm trọng, thường kèm theo buồn nôn, nôn và nhạy cảm với ánh sáng.',
    'Tension': 'Đau đầu căng thẳng là loại đau đầu phổ biến nhất, gây ra cảm giác như có băng siết chặt quanh đầu.',
    'Cluster': 'Đau đầu chùm (cluster headache) là loại đau đầu rất nghiêm trọng, xuất hiện theo chu kỳ.',
    'Influenza': 'Cúm là bệnh nhiễm virus đường hô hấp cấp tính, gây sốt cao, đau đầu, đau cơ và mệt mỏi.',
    'Common cold': 'Cảm lạnh thông thường là nhiễm trùng đường hô hấp trên do virus, gây nghẹt mũi, chảy nước mũi, ho và đau họng nhẹ. Thường xảy ra khi thời tiết lạnh hoặc bị mưa.',
    'Upper respiratory infection': 'Nhiễm trùng đường hô hấp trên là tình trạng nhiễm virus hoặc vi khuẩn ở mũi, họng và thanh quản, gây ho, đau họng, sổ mũi.',
    'Bronchitis': 'Viêm phế quản là tình trạng viêm niêm mạc phế quản, gây ho có đờm.',
    'Pharyngitis': 'Viêm họng là tình trạng viêm niêm mạc họng, gây đau và khó nuốt.',
    'Rhinitis': 'Viêm mũi là tình trạng viêm niêm mạc mũi, gây nghẹt mũi, chảy nước mũi và hắt hơi.',
    'Sinusitis': 'Viêm xoang là tình trạng viêm niêm mạc các xoang mũi, gây đau đầu và nghẹt mũi.',
    'Gastritis': 'Viêm dạ dày là tình trạng viêm niêm mạc dạ dày, gây đau bụng, buồn nôn.',
    'Gastroenteritis': 'Viêm dạ dày ruột là tình trạng viêm niêm mạc dạ dày và ruột, gây tiêu chảy, nôn và đau bụng.',
    'Diarrhea': 'Tiêu chảy là tình trạng đi ngoài phân lỏng nhiều lần trong ngày.',
    'Pneumonia': 'Viêm phổi là nhiễm trùng nghiêm trọng ở phổi, gây ho, sốt và khó thở.',
    'Asthma': 'Hen suyễn là bệnh viêm mạn tính đường hô hấp, gây khó thở, thở khò khè.',
    'Alopecia': 'Rụng tóc (alopecia) là tình trạng mất tóc từng mảng hoặc toàn bộ, có thể do stress, di truyền, hoặc bệnh lý.',
    'Telogen effluvium': 'Rụng tóc pha telogen là tình trạng rụng tóc tạm thời do stress, sốt, hoặc thay đổi hormone.',
    'Nutritional deficiency': 'Thiếu dinh dưỡng (sắt, kẽm, protein, vitamin) có thể gây rụng tóc, da xấu và mệt mỏi.',
    'Anxiety disorder': 'Rối loạn lo âu là tình trạng lo lắng, căng thẳng quá mức, kéo dài, ảnh hưởng đến cuộc sống hàng ngày.',
    'Generalized anxiety': 'Lo âu lan tỏa là tình trạng lo lắng thái quá về nhiều vấn đề trong cuộc sống, khó kiểm soát.',
    'Adjustment disorder': 'Rối loạn thích nghi là phản ứng căng thẳng với sự kiện thay đổi lớn trong cuộc sống.',
    'Major depressive': 'Trầm cảm nặng là rối loạn tâm trạng nghiêm trọng, gây buồn bã kéo dài, mất hứng thú với mọi thứ.',
    'Depressive episode': 'Cơn trầm cảm là giai đoạn buồn bã sâu sắc, mất năng lượng, có thể kèm suy nghĩ tiêu cực.',
    'Mood disorder': 'Rối loạn tâm trạng là nhóm bệnh lý ảnh hưởng đến cảm xúc và tâm trạng của con người.',
    'Insomnia': 'Mất ngủ là rối loạn giấc ngủ khiến khó ngủ hoặc không duy trì được giấc ngủ.',
    'Vertigo': 'Chóng mặt là cảm giác quay cuồng, mất thăng bằng.',
    'Anemia': 'Thiếu máu là tình trạng thiếu hồng cầu hoặc hemoglobin trong máu, gây mệt mỏi và yếu.',
    'Low back pain': 'Đau lưng dưới là tình trạng đau ở vùng thắt lưng, rất phổ biến, có thể do tư thế, vận động sai hoặc thoái hóa.',
    'Lumbar': 'Căng cơ thắt lưng do vận động quá sức, tư thế không đúng, hoặc nâng vật nặng.',
    'Sciatica': 'Đau dây thần kinh tọa là đau lan từ lưng xuống mông và chân, do dây thần kinh bị chèn ép.',
    'Arthritis': 'Viêm khớp gây đau, sưng, cứng khớp, ảnh hưởng đến vận động.',
    'Osteoarthritis': 'Thoái hóa khớp là bệnh mãn tính làm mòn sụn khớp, phổ biến ở người cao tuổi.',
    'Joint pain': 'Đau khớp có thể do viêm, thoái hóa, chấn thương hoặc bệnh lý hệ thống.',
    'Toothache': 'Đau răng thường do sâu răng, viêm tủy, hoặc áp xe răng.',
    'Dental caries': 'Sâu răng là tổn thương do vi khuẩn phá hủy men răng.',
    'Gingivitis': 'Viêm nướu gây sưng, đỏ, chảy máu nướu răng.',
    'Allergic dermatitis': 'Viêm da dị ứng do tiếp xúc với chất gây kích ứng, gây ngứa, đỏ, nổi mẩn.',
    'Urticaria': 'Mề đay (nổi mề) là phản ứng dị ứng gây nổi mẩn ngứa, phù nề da.',
    'Eczema': 'Chàm (eczema) là bệnh da mãn tính gây ngứa, khô, nứt nẻ da.',
    'Acne': 'Mụn trứng cá là tình trạng da bị viêm do tuyến bã nhờn bị tắc nghẽn.',
    'Dysmenorrhea': 'Đau bụng kinh là đau do co thắt tử cung trong kỳ kinh nguyệt.',
    'Menstrual disorder': 'Rối loạn kinh nguyệt bao gồm kinh không đều, kinh nhiều hoặc kinh ít.',
    'Constipation': 'Táo bón là tình trạng đại tiện khó, ít hoặc phân cứng.',
    'Hemorrhoids': 'Trĩ là tình trạng sưng tĩnh mạch ở hậu môn và trực tràng, gây đau và chảy máu.',
    'Urinary tract infection': 'Nhiễm trùng đường tiết niệu gây đau, rắt khi đi tiểu, tiểu gấp.',
    'Cystitis': 'Viêm bàng quang gây tiểu buồn, tiểu rắt, đau bụng dưới.',
    'Otitis media': 'Viêm tai giữa là nhiễm trùng tai thường gặp ở trẻ em, gây đau tai và sốt.',
    'Hypertension': 'Tăng huyết áp là tình trạng huyết áp cao kéo dài, nguy cơ tim mạch.',
    'Diabetes': 'Bệnh tiểu đường là rối loạn chuyển hóa đường trong máu.',
    'Allergy': 'Dị ứng là phản ứng quá mức của hệ miễn dịch với chất lạ.',
    'Edema': 'Phù nề là tình trạng tích tụ dịch trong mô, gây sưng.',
    'Paresthesia': 'Dị cảm là cảm giác tê, châm chích, kiến bò.',
    'Numbness': 'Tê là mất cảm giác hoặc giảm cảm giác ở một vùng cơ thể.',
    'Muscle weakness': 'Yếu cơ là giảm sức mạnh cơ, khó vận động.',
    'Hemorrhage': 'Xuất huyết là chảy máu từ mạch máu.',
    'Weight loss': 'Giảm cân không chủ ý cần tìm nguyên nhân (bệnh lý, stress, dinh dưỡng).',
    'Obesity': 'Béo phì là thừa cân nghiêm trọng, nguy cơ nhiều bệnh lý.',
    'Palpitations': 'Hồi hộp tim là cảm giác tim đập nhanh, mạnh, bất thường.',
    'General malaise': 'Tình trạng sức khỏe tổng quát không tốt, cơ thể có dấu hiệu bất thường cần được theo dõi.',
    'Unspecified': 'Triệu chứng chưa rõ ràng, cần thêm thông tin để chẩn đoán chính xác.',
    'Other general': 'Các triệu chứng chung khác cần được bác sĩ thăm khám để xác định nguyên nhân.',
    'Viral infection': 'Nhiễm virus là tình trạng nhiễm trùng do virus gây ra, thường gây sốt, mệt mỏi và các triệu chứng toàn thân.',
    'Acute infection': 'Nhiễm trùng cấp tính là tình trạng nhiễm trùng xuất hiện đột ngột và cần được điều trị kịp thời.',
    'Digestive system': 'Rối loạn hệ tiêu hóa ảnh hưởng đến dạ dày, ruột và các cơ quan tiêu hóa.',
    'Functional gastrointestinal': 'Rối loạn chức năng đường tiêu hóa gây khó chịu ở bụng nhưng không có tổn thương cấu trúc.',
    'Abdominal discomfort': 'Cảm giác khó chịu hoặc đau ở vùng bụng, có thể do nhiều nguyên nhân.',
    'Pain disorder': 'Rối loạn đau là tình trạng đau dai dẳng ảnh hưởng đến chất lượng cuộc sống.',
    'Chronic pain': 'Đau mãn tính kéo dài hơn 3 tháng, cần điều trị đa chiều.',
    'Fatigue': 'Mệt mỏi là cảm giác thiếu năng lượng, kiệt sức cả thể chất và tinh thần.',
    'Malaise': 'Cảm giác khó chịu chung chung, không khoẻ, thường là dấu hiệu sớm của bệnh.'
  };

  for (const [key, desc] of Object.entries(descriptions)) {
    if (diseaseName.toLowerCase().includes(key.toLowerCase())) {
      return desc;
    }
  }

  // Tạo mô tả động dựa trên triệu chứng
  return `Tình trạng sức khỏe với triệu chứng: ${symptoms}. Đây là dấu hiệu cơ thể đang có vấn đề cần được chú ý. Vui lòng tham khảo bác sĩ để được thăm khám và tư vấn chi tiết.`;
}

/**
 * Generate automatic treatment information
 */
async function generateTreatmentInfo(diseaseName) {
  const treatments = {
    'Conjunctivitis': 'KHÔNG dụi mắt! Rửa mắt bằng nước sạch, nhỏ thuốc nhỏ mắt kháng sinh hoặc kháng virus theo đơn. Giữ vệ sinh tay. Tránh tiếp xúc gần với người khác vì dễ lây.',
    'Eye infection': 'Rửa mắt bằng nước muối sinh lý, nhỏ thuốc nhỏ mắt theo chỉ định bác sĩ. Không đeo kính áp tròng. Đến bác sĩ nếu tình trạng nặng.',
    'Allergic': 'Tránh tiếp xúc với chất gây dị ứng (phấn hoa, bụi). Nhỏ nước mắt nhân tạo, dùng thuốc kháng histamine. Chườm mát giúp giảm ngứa.',
    'Headache': 'Nghỉ ngơi, uống nhiều nước, dùng thuốc giảm đau như paracetamol. Tránh căng thẳng và ngủ đủ giấc.',
    'Migraine': 'Nghỉ ngơi trong phòng tối, yên tĩnh. Dùng thuốc chống migraine theo chỉ định bác sĩ. Tránh các yếu tố kích hoạt.',
    'Tension': 'Massage nhẹ vùng đầu và cổ, nghỉ ngơi, giảm căng thẳng. Có thể dùng thuốc giảm đau nếu cần.',
    'Cluster': 'Cần điều trị y tế chuyên sâu. Bác sĩ có thể kê đơn thuốc đặc biệt và liệu pháp oxy.',
    'Influenza': 'Nghỉ ngơi, uống nhiều nước, dùng thuốc hạ sốt và giảm đau. Có thể dùng thuốc kháng virus nếu phát hiện sớm. Tránh lạnh và giữ ấm cơ thể.',
    'Common cold': 'Nghỉ ngơi đầy đủ, giữ ấm cơ thể, uống nhiều nước ấm (trà gừng, nước mật ong), súc họng nước muối. Có thể dùng thuốc giảm triệu chứng như paracetamol. Bệnh thường tự khỏi sau 5-7 ngày.',
    'Upper respiratory': 'Nghỉ ngơi, giữ ấm, uống nhiều nước. Có thể dùng thuốc giảm triệu chứng theo chỉ định bác sĩ.',
    'Bronchitis': 'Nghỉ ngơi, uống nhiều nước, tránh khói thuốc và không khí lạnh. Có thể cần thuốc giãn phế quản hoặc thuốc ho.',
    'Pharyngitis': 'Súc họng nước muối ấm, uống nhiều nước, tránh thức ăn cay nóng. Dùng thuốc kháng sinh nếu do vi khuẩn.',
    'Rhinitis': 'Rửa mũi bằng nước muối sinh lý, tránh tiếp xúc với chất gây dị ứng. Có thể dùng thuốc kháng histamine.',
    'Sinusitis': 'Xông hơi nước nóng, rửa mũi nước muối. Có thể cần thuốc kháng sinh nếu viêm do vi khuẩn.',
    'Gastritis': 'Ăn nhẹ nhàng, tránh cay nóng và cà phê. Dùng thuốc giảm acid dạ dày theo chỉ định bác sĩ.',
    'Gastroenteritis': 'Bù nước và điện giải, ăn nhẹ nhàng, tránh thức ăn khó tiêu. Nghỉ ngơi và có thể cần thuốc theo chỉ định.',
    'Diarrhea': 'Uống nhiều nước, dung dịch oresol. Ăn cháo loãng, chuối chín. Tránh sữa và thức ăn dầu mỡ.',
    'Pneumonia': 'CẦN KHÁM BÁC SĨ NGAY! Cần dùng kháng sinh theo đơn. Nghỉ ngơi tuyệt đối và theo dõi sát.',
    'Asthma': 'Dùng thuốc xịt giãn phế quản, tránh các yếu tố kích thích. Cần theo dõi và điều trị dài hạn.',
    'Alopecia': 'Giảm stress, ngủ đủ giấc, massage da đầu. Bổ sung protein, sắt, kẽm, vitamin B, biotin. Khám bác sĩ da liễu để điều trị cụ thể (thuốc bôi, tiêm, hoặc uống).',
    'Telogen effluvium': 'Xác định và loại bỏ nguyên nhân (stress, bệnh, thuốc). Bổ sung dinh dưỡng đầy đủ. Tóc thường tự mọc lại sau 3-6 tháng khi nguyên nhân được giải quyết.',
    'Nutritional deficiency': 'Ăn đa dạng: thịt đỏ, cá, trứng, rau xanh, hạt, quả. Uống vitamin tổng hợp. Xét nghiệm máu để xác định thiếu chất gì và bổ sung đúng cách.',
    'Anxiety': 'Thở sâu, thiền, yoga. Tập thể dục đều đặn. Nói chuyện với người thân. NẾU NẶNG: gặp tâm lý trị liệu hoặc bác sĩ tâm thần để được tư vấn và có thể dùng thuốc.',
    'Generalized anxiety': 'Liệu pháp nhận thức - hành vi (CBT), thuốc chống lo âu theo đơn bác sĩ. Học kỹ năng quản lý stress. Tập thể dục, ăn uống lành mạnh, ngủ đủ giấc.',
    'Adjustment': 'Cho phép bản thân thời gian thích nghi. Tìm kiếm sự hỗ trợ từ người thân, bạn bè. Tham gia nhóm hỗ trợ hoặc gặp chuyên gia tâm lý nếu cần.',
    'Depression': 'QUAN TRỌNG: GẶP BÁC SĨ NGAY nếu có ý nghĩ tự tử! Liệu pháp tâm lý + thuốc chống trầm cảm. Tập thể dục, tiếp xúc ánh sáng mặt trời, duy trì mối quan hệ xã hội.',
    'Depressive': 'Không cô lập bản thân! Nói chuyện với người tin tưởng. Gặp bác sĩ/chuyên gia tâm lý để đánh giá và điều trị phù hợp. Có thể cần thuốc và liệu pháp.',
    'Mood disorder': 'Cần đánh giá và điều trị chuyên sâu bởi bác sĩ tâm thần. Kết hợp thuốc và liệu pháp tâm lý. Theo dõi định kỳ và tuân thủ điều trị.',
    'Insomnia': 'Giữ thói quen ngủ đều đặn, tránh caffeine buổi tối, tạo môi trường ngủ thoải mái. Thư giãn trước khi ngủ.',
    'Vertigo': 'Nghỉ ngơi, tránh di chuyển đột ngột. Có thể cần thuốc chống chóng mặt theo chỉ định bác sĩ.',
    'Anemia': 'Bổ sung sắt qua chế độ ăn (thịt đỏ, rau xanh) hoặc thuốc bổ sung sắt. Cần xét nghiệm và điều trị theo nguyên nhân.',
    'Low back': 'Nghỉ ngơi nhưng KHÔNG nằm liệt giường. Chườm ấm, massage nhẹ. Tập vật lý trị liệu. Dùng thuốc giảm đau nếu cần. Tránh ngồi lâu, nâng vật nặng.',
    'Lumbar': 'Nghỉ 2-3 ngày, chườm nóng. Thuốc giảm đau chống viêm. Sau đó tập nhẹ để tránh cứng cơ.',
    'Sciatica': 'Nghỉ ngơi, chườm ấm/lạnh, thuốc giảm đau. Vật lý trị liệu. NẾU YẾU CHÂN, TÊ NHIỀU → khám bác sĩ ngay.',
    'Arthritis': 'Giữ khớp ấm, tập nhẹ nhàng (bơi, đi bộ). Thuốc giảm đau chống viêm. Giảm cân nếu thừa cân. Khám bác sĩ để điều trị dài hạn.',
    'Osteoarthritis': 'Tập thể dục nhẹ, giảm cân, dùng thuốc giảm đau. Có thể cần tiêm khớp hoặc phẫu thuật nếu nặng.',
    'Toothache': 'Súc miệng nước muối ấm, uống thuốc giảm đau. ĐI NHA SĨ NGAY để điều trị sâu răng/viêm tủy. Không tự ý dùng kháng sinh.',
    'Dental caries': 'Khám nha sĩ để hàn răng. Đánh răng 2 lần/ngày, dùng chỉ nha khoa. Hạn chế đường.',
    'Gingivitis': 'Đánh răng đúng cách, dùng nước súc miệng kháng khuẩn. Khám nha sĩ để lấy cao răng.',
    'Allergic dermatitis': 'Tránh chất gây dị ứng. Bôi kem dưỡng ẩm, thuốc corticoid nhẹ. Dùng kháng histamine nếu ngứa nhiều.',
    'Urticaria': 'Tránh yếu tố gây dị ứng, uống thuốc kháng histamine. Nếu sưng mặt, khó thở → CẤP CỨU NGAY.',
    'Eczema': 'Giữ ẩm da, bôi kem dưỡng ẩm thường xuyên. Tránh xà phòng mạnh. Thuốc corticoid bôi theo chỉ định.',
    'Acne': 'Rửa mặt sạch 2 lần/ngày, không nặn mụn. Dùng kem trị mụn có benzoyl peroxide. Ăn lành mạnh, ngủ đủ. Khám da liễu nếu mụn nhiều.',
    'Dysmenorrhea': 'Chườm ấm bụng, massage nhẹ. Uống thuốc giảm đau (ibuprofen). Tập thể dục nhẹ, giảm stress.',
    'Menstrual disorder': 'Ghi chép chu kỳ kinh. Ăn uống đủ chất, giảm stress, ngủ đủ. Khám phụ khoa nếu rối loạn kéo dài.',
    'Constipation': 'Uống nhiều nước (2L/ngày), ăn nhiều rau xanh, trái cây, ngũ cốc. Tập thể dục. Có thể dùng thuốc nhuận tràng nhẹ.',
    'Hemorrhoids': 'Ngâm nước ấm, bôi thuốc trĩ. Ăn nhiều chất xơ, uống nhiều nước. Tránh ngồi lâu, rặn mạnh. Khám bác sĩ nếu chảy máu nhiều.',
    'Urinary tract infection': 'Uống NHIỀU NƯỚC (3L/ngày). Dùng kháng sinh theo đơn bác sĩ. KHÔNG tự ý ngưng thuốc. Đi tiểu ngay khi muốn.',
    'Cystitis': 'Uống nhiều nước, kháng sinh theo đơn. Tránh giữ nước tiểu lâu. Vệ sinh vùng kín đúng cách.',
    'Otitis media': 'Dùng thuốc giảm đau, kháng sinh nếu do vi khuẩn. GIỮ TAI KHÔ. Trẻ em cần khám bác sĩ ngay.',
    'Hypertension': 'QUAN TRỌNG: Dùng thuốc đều đặn theo đơn. Giảm muối, tập thể dục, giảm cân, giảm stress. Theo dõi huyết áp thường xuyên.',
    'Diabetes': 'Kiểm soát đường huyết, ăn uống lành mạnh (ít đường, tinh bột). Tập thể dục. Dùng thuốc/insulin theo chỉ định. Khám định kỳ.',
    'Allergy': 'Tránh chất gây dị ứng. Dùng thuốc kháng histamine. Luôn mang theo thuốc nếu dị ứng nặng.',
    'Edema': 'Nâng cao chân khi ngồi/nằm. Giảm muối. Tập vận động nhẹ. Nếu sưng đột ngột, khó thở → khám bác sĩ ngay.',
    'Paresthesia': 'Xác định nguyên nhân (thiếu vitamin B12, tiểu đường, chèn ép dây thần kinh). Điều trị theo nguyên nhân.',
    'Numbness': 'Massage nhẹ, vận động. Nếu tê dai dẳng, kèm yếu cơ → khám bác sĩ thần kinh.',
    'Muscle weakness': 'Tập vật lý trị liệu, bổ sung dinh dưỡng. Cần tìm nguyên nhân (thiếu điện giải, bệnh cơ, thần kinh).',
    'Hemorrhage': 'ÉP CHẶT vết thương, nâng cao vùng chảy máu. NẾU CHẢY NHIỀU → GỌI CẤP CỨU 115 NGAY!',
    'Weight loss': 'Xét nghiệm tìm nguyên nhân (bệnh lý, nhiễm trùng, ung thư, tâm lý). Ăn đủ chất, bổ sung dinh dưỡng.',
    'Obesity': 'Chế độ ăn lành mạnh, giảm năng lượng 500kcal/ngày. Tập thể dục 30p/ngày. Tham khảo bác sĩ dinh dưỡng.',
    'Palpitations': 'Giảm caffeine, rượu, thuốc lá. Giảm stress. Nếu kèm đau ngực, ngất → ĐI CẤP CỨU NGAY!',
    'General malaise': 'Nghỉ ngơi đầy đủ, uống nhiều nước, ăn uống đủ chất dinh dưỡng. Theo dõi sát các triệu chứng và đến bác sĩ nếu tình trạng không cải thiện sau 2-3 ngày.',
    'Unspecified': 'GHI CHÉP CHI TIẾT các triệu chứng (thời gian xuất hiện, mức độ, tần suất). Theo dõi sát và ĐẾN BÁC SĨ để được thăm khám và chẩn đoán chính xác.',
    'Other general': 'Theo dõi cẩn thận các triệu chứng. Nghỉ ngơi, giữ ấm cơ thể, ăn uống lành mạnh. NÊN KHÁM BÁC SĨ để được tư vấn và điều trị kịp thời.',
    'Viral infection': 'Nghỉ ngơi, uống nhiều nước, giữ ấm cơ thể. Dùng thuốc hạ sốt và giảm đau nếu cần. Hầu hết tự khỏi sau 5-7 ngày. Đến bác sĩ nếu triệu chứng nặng.',
    'Acute infection': 'CẦN KHÁM BÁC SĨ để xác định loại nhiễm trùng. Có thể cần kháng sinh hoặc thuốc kháng virus. Nghỉ ngơi, uống nhiều nước.',
    'Digestive system': 'Ăn nhẹ nhàng, tránh đồ cay nóng và khó tiêu. Uống nhiều nước. Nếu triệu chứng kéo dài >3 ngày, đến bác sĩ.',
    'Functional gastrointestinal': 'Điều chỉnh chế độ ăn, tránh stress. Ăn nhiều bữa nhỏ. Có thể cần thuốc điều trị triệu chứng theo chỉ định.',
    'Abdominal': 'Nghỉ ngơi, ăn nhẹ. Nếu đau dữ dội, sốt cao, nôn ra máu → ĐI CẤP CỨU NGAY. Đau thường xuyên → khám bác sĩ.',
    'Pain disorder': 'Cần điều trị đa chiều: thuốc giảm đau, vật lý trị liệu, tâm lý trị liệu. HỎI BÁC SĨ về phương pháp điều trị phù hợp.',
    'Chronic pain': 'Điều trị dài hạn theo chỉ định bác sĩ. Kết hợp thuốc, vật lý trị liệu, thay đổi lối sống. Cần kiên nhẫn và tuân thủ điều trị.',
    'Fatigue': 'Ngủ đủ 7-8 tiếng/đêm, ăn uống cân bằng, tập thể dục nhẹ. Nếu mệt kéo dài >2 tuần → khám bác sĩ để tìm nguyên nhân.'
  };

  for (const [key, treatment] of Object.entries(treatments)) {
    if (diseaseName.toLowerCase().includes(key.toLowerCase())) {
      return treatment;
    }
  }

  return 'Dựa trên triệu chứng bạn mô tả, đây có thể là dấu hiệu của nhiều vấn đề sức khỏe khác nhau. KHUYẾN NGHỊ: Hãy đến gặp bác sĩ để được thăm khám trực tiếp, xét nghiệm và chẩn đoán chính xác. Đừng tự ý dùng thuốc.';
}

/**
 * Predict disease from symptoms
 */
const predictDisease = async (req, res) => {
  try {
    // Log request body for debugging
    console.log('Request body:', req.body);
    logger.info(`Request body: ${JSON.stringify(req.body)}`);
    
    let { symptoms } = req.body;
    const originalSymptoms = symptoms;

    // Validate input
    if (!symptoms || symptoms.trim().length < 3) {
      logger.warn(`Invalid symptoms: ${symptoms}`);
      return res.status(400).json({
        success: false,
        error: 'Symptoms must be at least 3 characters'
      });
    }

    // Auto-translate to English if needed
    let translatedSymptoms = symptoms;
    let isTranslated = false;
    
    try {
      // Check if contains Vietnamese characters (Unicode Vietnamese)
      const vietnameseRegex = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;
      
      if (vietnameseRegex.test(symptoms)) {
        logger.info(`Translating symptoms from Vietnamese: ${symptoms}`);
        const result = await translate(symptoms, { from: 'vi', to: 'en' });
        translatedSymptoms = result.text;
        isTranslated = true;
        logger.info(`Translated to English: ${translatedSymptoms}`);
      }
    } catch (translateError) {
      logger.warn(`Cannot translate symptoms, using original: ${translateError.message}`);
      // If translation fails, still use original
    }

    // Get patient information (if patient or doctor)
    let patient = null;
    let patientId = null;
    
    if (req.user.role === 'patient' || req.user.role === 'doctor') {
      patient = await getPatientByUserId(req.user.id);
      if (patient) {
        patientId = patient.patient_id;
      }
    }
    
    // Admin or user without patient record can still predict
    // but won't save to database
    const canSavePrediction = patientId !== null;

    // Call Clinical Tables API with translated symptoms
    const url = `https://clinicaltables.nlm.nih.gov/api/conditions/v3/search?terms=${encodeURIComponent(translatedSymptoms)}&maxList=10&df=primary_name,icd10cm_codes`;
    
    let apiResponse;
    try {
      apiResponse = await axios.get(url, { timeout: 10000 });
      logger.info(`API Response: ${JSON.stringify(apiResponse.data)}`);
    } catch (apiError) {
      logger.error(`Error calling Clinical Tables API: ${apiError.message}`);
      return res.status(503).json({
        success: false,
        error: 'Cannot connect to prediction service, please try again later'
      });
    }

    // Clinical Tables API returns format: [totalCount, ids, null, results]
    const responseData = apiResponse.data;
    let predictions = [];
    
    if (Array.isArray(responseData) && responseData.length >= 4) {
      predictions = responseData[3] || []; // Index 3 contains actual results array
      logger.info(`Found ${predictions.length} predictions from API`);
    }
    
    // If API returns no results, use keyword matching
    if (!predictions || predictions.length === 0) {
      logger.info('API returned no results, using keyword matching...');
      predictions = await performKeywordMatching(translatedSymptoms, originalSymptoms);
      logger.info(`Keyword matching found ${predictions.length} results`);
    }
    
    // If still no results, create smart prediction based on symptom analysis
    if (!predictions || predictions.length === 0) {
      logger.info('No results found from API and keyword matching, creating smart prediction...');
      predictions = await generateSmartPredictions(originalSymptoms, translatedSymptoms);
      logger.info(`Created ${predictions.length} smart predictions for symptoms: ${originalSymptoms}`);
    }

    // Process results from API
    const processedPredictions = [];
    let predictedDiseaseId = null;

    for (let i = 0; i < Math.min(predictions.length, 5); i++) {
      const prediction = predictions[i];
      logger.info(`Processing prediction ${i}: ${JSON.stringify(prediction)}`);
      
      if (prediction && Array.isArray(prediction) && prediction.length >= 2) {
        // API format: [disease_name, icd_code] - both are strings
        const diseaseName = prediction[0];
        const icdCode = prediction[1] || '';
        
        logger.info(`Disease: ${diseaseName}, ICD: ${icdCode}`);
        
        // Translate disease name to Vietnamese
        let diseaseNameVi = diseaseName;
        try {
          const translateResult = await translate(diseaseName, { from: 'en', to: 'vi' });
          diseaseNameVi = translateResult.text;
          logger.info(`Translated disease name: ${diseaseName} -> ${diseaseNameVi}`);
        } catch (translateError) {
          logger.warn(`Cannot translate disease name: ${translateError.message}`);
        }
        
        // Find or create disease in database
        let disease = await findDiseasesByName(diseaseName);
        if (disease.length === 0) {
          // Create new disease with detailed information
          const description = await generateDiseaseDescription(diseaseName, originalSymptoms);
          const treatment = await generateTreatmentInfo(diseaseName);
          
          const newDiseaseId = await createDisease(
            diseaseName,
            description,
            icdCode,
            treatment
          );
          disease = [{ 
            disease_id: newDiseaseId, 
            name: diseaseName, 
            icd_code: icdCode,
            description: description,
            treatment: treatment
          }];
        }

        processedPredictions.push({
          diseaseName,
          diseaseNameVi,
          icdCode,
          confidence: Math.max(0.8 - (i * 0.1), 0.3), // Decrease confidence gradually
          diseaseId: disease[0].disease_id,
          description: disease[0].description || '',
          treatment: disease[0].treatment || '',
          suggestedDrugs: suggestDrugsForDisease(diseaseName, diseaseNameVi) // Add drug suggestions
        });

        // Save first disease as main prediction
        if (i === 0) {
          predictedDiseaseId = disease[0].disease_id;
        }
      }
    }

    // Save prediction to database (only if patient record exists)
    let predictionId = null;
    if (canSavePrediction) {
      predictionId = await createPrediction(patientId, originalSymptoms, predictedDiseaseId);
      logger.info(`Prediction successful for patient ${patientId}: ${originalSymptoms} -> ${processedPredictions.length} results`);
    } else {
      logger.info(`Prediction successful (not saved): ${originalSymptoms} -> ${processedPredictions.length} results`);
    }

    // Classify severity level based on highest confidence
    const maxConfidence = processedPredictions.length > 0 ? processedPredictions[0].confidence : 0;
    const severity = {
      level: maxConfidence >= 0.7 ? 'serious' : maxConfidence >= 0.5 ? 'moderate' : 'mild',
      confidence: maxConfidence,
      recommendation: ''
    };

    // Suggest actions based on severity level
    if (severity.level === 'serious') {
      severity.recommendation = 'Disease may be serious. Should contact doctor for examination and professional consultation.';
      severity.actions = ['contact_doctor', 'book_appointment'];
      severity.actionLabels = {
        contact_doctor: 'Contact Doctor Now',
        book_appointment: 'Book Appointment'
      };
    } else if (severity.level === 'moderate') {
      severity.recommendation = 'Disease at moderate level. Can consult community or doctor.';
      severity.actions = ['ask_ai', 'share_community', 'book_appointment'];
      severity.actionLabels = {
        ask_ai: 'Ask AI',
        share_community: 'Share Community',
        book_appointment: 'Book Appointment'
      };
    } else {
      severity.recommendation = 'Mild symptoms. Can consult community or AI advice.';
      severity.actions = ['ask_ai', 'share_community'];
      severity.actionLabels = {
        ask_ai: 'Ask AI',
        share_community: 'Share Community'
      };
    }

    // Get suggested doctors list for serious diseases
    let suggestedDoctors = [];
    if (severity.level === 'serious' || severity.level === 'moderate') {
      try {
        const { getAvailableDoctors } = require('../models/doctor');
        const doctors = await getAvailableDoctors(5); // Get 5 doctors
        suggestedDoctors = doctors.map(doc => ({
          doctorId: doc.doctor_id,
          name: doc.name,
          specialty: doc.specialty || 'Đa khoa',
          phone: doc.phone || 'Not updated',
          email: doc.email || ''
        }));
      } catch (error) {
        logger.warn(`Cannot get doctors list: ${error.message}`);
      }
    }

    res.json({
      success: true,
      message: canSavePrediction ? 'Disease prediction successful' : 'Disease prediction successful (not saved to record)',
      data: {
        predictionId,
        symptoms: originalSymptoms,
        translatedSymptoms: isTranslated ? translatedSymptoms : null,
        isTranslated,
        predictions: processedPredictions,
        severity,
        suggestedDoctors,
        drugDisclaimer: 'Drug information is for reference only. Please consult doctor before use. You can view drug details in the "Drug Search" tab.',
        disclaimer: 'Prediction results are for reference only. Please consult a doctor for accurate diagnosis.'
      }
    });

  } catch (err) {
    logger.error(`Error predicting disease: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'System error, please try again later'
    });
  }
};

/**
 * Get prediction history of patient
 */
const getPredictionHistory = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    
    // Get patient information
    const patient = await getPatientByUserId(req.user.id);
    if (!patient) {
      return res.status(404).json({
        success: false,
        error: 'Patient record not found'
      });
    }

    const result = await getPredictionsByPatient(patient.patient_id, parseInt(page), parseInt(limit));

    res.json({
      success: true,
      data: result
    });
  } catch (err) {
    logger.error(`Error getting prediction history: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'System error'
    });
  }
};

/**
 * Get prediction details
 */
const getPredictionDetail = async (req, res) => {
  try {
    const { predictionId } = req.params;
    
    const prediction = await getPredictionById(predictionId);
    if (!prediction) {
      return res.status(404).json({
        success: false,
        error: 'Prediction not found'
      });
    }

    // Check access permission
    const patient = await getPatientByUserId(req.user.id);
    if (!patient || prediction.patient_id !== patient.patient_id) {
      return res.status(403).json({
        success: false,
        error: 'No permission to access this prediction'
      });
    }

    res.json({
      success: true,
      data: {
        prediction
      }
    });
  } catch (err) {
    logger.error(`Error getting prediction details: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'System error'
    });
  }
};

/**
 * Get diseases list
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
    logger.error(`Error getting diseases list: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'System error'
    });
  }
};

/**
 * Get prediction statistics (admin only)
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
    logger.error(`Error getting prediction statistics: ${err.message}`);
    res.status(500).json({
      success: false,
      error: 'System error'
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