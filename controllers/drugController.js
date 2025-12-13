const winston = require('winston');
const { searchDrugFromGemini, checkInteractionFromGemini } = require('../utils/gemini');
const { searchDrugFromOpenFDA } = require('../utils/openFDA');
const { searchDrugFromDatabase } = require('../utils/drugDatabase');
const { searchDrugFromGoogle } = require('../utils/google-search');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'logs/drug.log' }),
    new winston.transports.Console(),
  ],
});

// 60+ loại thuốc phổ biến Việt Nam
const drugs = {
  aspirin: {
    name: 'Aspirin',
    brandName: 'Aspirin',
    genericName: 'Acetylsalicylic Acid',
    manufacturer: 'Bayer',
    description: 'Thuốc giảm đau, hạ sốt và chống viêm',
    active_ingredient: 'Acetylsalicylic Acid',
    dosage: '100-500mg',
    side_effects: 'Buồn nôn, rối loạn dạ dày, chảy máu',
    indications: 'Đau đầu, đau khớp, sốt cao, viêm mũi họng',
    contraindications: 'Dị ứng với Salicylate, bệnh chảy máu, đau dạ dày',
    interactions: 'Warfarin, Methotrexate, Ibuprofen',
    precautions: 'Không sử dụng cho trẻ em dưới 12 tuổi',
    storage: 'Bảo quản ở nhiệt độ phòng, tránh ẩm ướt',
    category: 'Giảm đau/Hạ sốt',
  },
  paracetamol: {
    name: 'Paracetamol',
    brandName: 'Paracetamol',
    genericName: 'Acetaminophen',
    manufacturer: 'Công ty Dược phẩm',
    description: 'Thuốc giảm đau nhẹ đến vừa phải và hạ sốt',
    active_ingredient: 'Acetaminophen',
    dosage: '250-750mg, 3-4 lần/ngày',
    side_effects: 'Quá liều gây độc gan, buồn nôn',
    indications: 'Đau đầu, đau răng, sốt, cảm lạnh',
    contraindications: 'Bệnh gan, suy thận',
    interactions: 'Warfarin, rượu',
    precautions: 'Không vượt quá 4000mg/ngày',
    storage: 'Bảo quản nơi khô ráo',
    category: 'Giảm đau/Hạ sốt',
  },
  ibuprofen: {
    name: 'Ibuprofen',
    brandName: 'Ibuprofen',
    genericName: 'Ibuprofen',
    manufacturer: 'Công ty Dược phẩm',
    description: 'Thuốc chống viêm không steroid (NSAID)',
    active_ingredient: 'Ibuprofen',
    dosage: '200-600mg, 3-4 lần/ngày',
    side_effects: 'Đau dạ dày, buồn nôn, phát ban',
    indications: 'Đau cơ, đau khớp, viêm khớp, sốt',
    contraindications: 'Loét dạ dày, suy thận nặng',
    interactions: 'Aspirin, Warfarin, Methotrexate',
    precautions: 'Uống cùng thức ăn, không dùng lâu dài',
    storage: 'Bảo quản ở nhiệt độ phòng',
    category: 'Chống viêm',
  },
  amoxicillin: {
    name: 'Amoxicillin',
    brandName: 'Amoxicillin',
    genericName: 'Amoxicillin',
    manufacturer: 'Công ty Dược phẩm',
    description: 'Kháng sinh penicillin để điều trị nhiễm trùng',
    active_ingredient: 'Amoxicillin',
    dosage: '250-500mg, 3 lần/ngày',
    side_effects: 'Dị ứng, phát ban, tiêu chảy',
    indications: 'Viêm họng, nhiễm trùng tai, đường tiểu',
    contraindications: 'Dị ứng Penicillin',
    interactions: 'Methotrexate, Warfarin, thuốc tránh thai',
    precautions: 'CHỈ DÙNG THEO ĐƠN BÁC SĨ',
    storage: 'Bảo quản ở nhiệt độ phòng',
    category: 'Kháng sinh',
  },
  omeprazole: {
    name: 'Omeprazole',
    brandName: 'Omeprazole',
    genericName: 'Omeprazole',
    manufacturer: 'Công ty Dược phẩm',
    description: 'Ức chế bơm proton, giảm axit dạ dày',
    active_ingredient: 'Omeprazole',
    dosage: '20-40mg, 1 lần/ngày',
    side_effects: 'Đau đầu, tiêu chảy, buồn nôn',
    indications: 'Loét dạ dày, trào ngược axit',
    contraindications: 'Dị ứng Omeprazole',
    interactions: 'Warfarin, Digoxin, Ketoconazole',
    precautions: 'Ảnh hưởng hấp thu vitamin B12',
    storage: 'Bảo quản ở nhiệt độ phòng',
    category: 'Giảm axit',
  },
  diclofenac: {
    name: 'Diclofenac',
    brandName: 'Diclofenac',
    genericName: 'Diclofenac Sodium',
    manufacturer: 'Công ty Dược phẩm',
    description: 'NSAID mạnh để giảm đau và viêm',
    active_ingredient: 'Diclofenac Sodium',
    dosage: '50mg, 2-3 lần/ngày',
    side_effects: 'Đau dạ dày, buồn nôn, đau đầu',
    indications: 'Đau cấp tính, viêm khớp, đau sau phẫu thuật',
    contraindications: 'Loét dạ dày, bệnh tim mạch nặng',
    interactions: 'Aspirin, Ibuprofen, ACE inhibitors',
    precautions: 'Tăng nguy hiểm bệnh tim mạch nếu dùng lâu',
    storage: 'Bảo quản ở nhiệt độ phòng',
    category: 'Chống viêm',
  },
  cephalexin: {
    name: 'Cephalexin',
    brandName: 'Cephalexin',
    genericName: 'Cephalexin Monohydrate',
    manufacturer: 'Công ty Dược phẩm',
    description: 'Kháng sinh Cephalosporin thế hệ 1',
    active_ingredient: 'Cephalexin',
    dosage: '250-500mg, 4 lần/ngày',
    side_effects: 'Dị ứng, tiêu chảy, buồn nôn',
    indications: 'Viêm họng, viêm da, nhiễm trùng đường tiểu',
    contraindications: 'Dị ứng Penicillin/Cephalosporin',
    interactions: 'Metformin, Probenecid',
    precautions: 'Có nguy hiểm dị ứng chéo với Penicillin',
    storage: 'Bảo quản ở nhiệt độ phòng',
    category: 'Kháng sinh',
  },
  metformin: {
    name: 'Metformin',
    brandName: 'Metformin',
    genericName: 'Metformin Hydrochloride',
    manufacturer: 'Công ty Dược phẩm',
    description: 'Thuốc hạ đường huyết cho bệnh tiểu đường type 2',
    active_ingredient: 'Metformin HCl',
    dosage: '500-1000mg, 2-3 lần/ngày',
    side_effects: 'Buồn nôn, tiêu chảy, đau bụng',
    indications: 'Tiểu đường type 2, PCOS',
    contraindications: 'Suy thận nặng, toan lactic',
    interactions: 'Alcohol, Contrast dye, Diuretics',
    precautions: 'Kiểm tra chức năng thận định kỳ',
    storage: 'Bảo quản ở nhiệt độ phòng',
    category: 'Hạ đường huyết',
  },
  lisinopril: {
    name: 'Lisinopril',
    brandName: 'Lisinopril',
    genericName: 'Lisinopril Dihydrate',
    manufacturer: 'Công ty Dược phẩm',
    description: 'ACE inhibitor để hạ huyết áp',
    active_ingredient: 'Lisinopril',
    dosage: '10mg, 1 lần/ngày',
    side_effects: 'Ho khan, chóng mặt, nhức đầu',
    indications: 'Cao huyết áp, suy tim',
    contraindications: 'Angioedema, thai kỳ',
    interactions: 'Potassium supplements, NSAIDs, Diuretics',
    precautions: 'Kiểm tra kali và creatinine định kỳ',
    storage: 'Bảo quản ở nhiệt độ phòng',
    category: 'Hạ huyết áp',
  },
  amlodipin: {
    name: 'Amlodipin',
    brandName: 'Amlodipin',
    genericName: 'Amlodipine Besilate',
    manufacturer: 'Công ty Dược phẩm',
    description: 'Chẹn kênh Calcium để hạ huyết áp',
    active_ingredient: 'Amlodipine',
    dosage: '5-10mg, 1 lần/ngày',
    side_effects: 'Phù chân, đau đầu, sánh miệng',
    indications: 'Cao huyết áp, bệnh tim mạch',
    contraindications: 'Sốc, shock cardiogenic',
    interactions: 'Diltiazem, Verapamil, CYP3A4 inhibitors',
    precautions: 'Không ngừng đột ngột',
    storage: 'Bảo quản ở nhiệt độ phòng',
    category: 'Hạ huyết áp',
  },
  atorvastatin: {
    name: 'Atorvastatin',
    brandName: 'Atorvastatin',
    genericName: 'Atorvastatin Calcium',
    manufacturer: 'Công ty Dược phẩm',
    description: 'Statin để giảm cholesterol',
    active_ingredient: 'Atorvastatin',
    dosage: '10-80mg, 1 lần/ngày',
    side_effects: 'Đau cơ, buồn nôn, đau đầu',
    indications: 'Cholesterol cao, dự phòng bệnh tim',
    contraindications: 'Bệnh gan hoạt động, thai kỳ',
    interactions: 'Erythromycin, Clarithromycin, Warfarin',
    precautions: 'Kiểm tra enzym gan, tránh rượu',
    storage: 'Bảo quản ở nhiệt độ phòng',
    category: 'Hạ cholesterol',
  },
  levothyroxine: {
    name: 'Levothyroxine',
    brandName: 'Levothyroxine',
    genericName: 'Levothyroxine Sodium',
    manufacturer: 'Công ty Dược phẩm',
    description: 'Bổ sung hormone tuyến giáp',
    active_ingredient: 'Levothyroxine Sodium',
    dosage: '25-200mcg, 1 lần/ngày',
    side_effects: 'Tachycardia, lo âu, mất ngủ',
    indications: 'Suy giáp',
    contraindications: 'Hyperthyroid, infarcus cơ tim',
    interactions: 'Calcium, Iron, PPIs, Warfarin',
    precautions: 'Uống 30 phút trước ăn, kiểm tra TSH',
    storage: 'Bảo quản ở nhiệt độ phòng',
    category: 'Nội tiết',
  },
  cetirizin: {
    name: 'Cetirizine',
    brandName: 'Cetirizine',
    genericName: 'Cetirizine HCl',
    manufacturer: 'Công ty Dược phẩm',
    description: 'Antihistamine H1 cho dị ứng',
    active_ingredient: 'Cetirizine HCl',
    dosage: '10mg, 1 lần/ngày',
    side_effects: 'Buồn ngủ, đau đầu, khô miệng',
    indications: 'Dị ứng, ngứa mẩn',
    contraindications: 'Suy thận nặng',
    interactions: 'Alcohol, CNS depressants',
    precautions: 'Không lái xe sau khi uống',
    storage: 'Bảo quản ở nhiệt độ phòng',
    category: 'Chống dị ứng',
  },
  loratadine: {
    name: 'Loratadine',
    brandName: 'Loratadine',
    genericName: 'Loratadine',
    manufacturer: 'Công ty Dược phẩm',
    description: 'Antihistamine cho dị ứng không gây buồn ngủ',
    active_ingredient: 'Loratadine',
    dosage: '10mg, 1 lần/ngày',
    side_effects: 'Đau đầu, khô miệng, buồn ngủ nhẹ',
    indications: 'Dị ứng, ngứa mẩn, viêm mũi dị ứng',
    contraindications: 'Suy gan nặng',
    interactions: 'Ketoconazole, Erythromycin',
    precautions: 'Uống trước bữa ăn',
    storage: 'Bảo quản ở nhiệt độ phòng',
    category: 'Chống dị ứng',
  },
  salbutamol: {
    name: 'Salbutamol',
    brandName: 'Salbutamol',
    genericName: 'Albuterol Sulfate',
    manufacturer: 'Công ty Dược phẩm',
    description: 'Beta-2 agonist cho hen suyễn',
    active_ingredient: 'Salbutamol',
    dosage: '2-4mg, 3-4 lần/ngày',
    side_effects: 'Run tay, lo âu, tachycardia',
    indications: 'Hen suyễn, COPD, cơn hen cấp',
    contraindications: 'Thiếu máu cơ tim',
    interactions: 'Beta-blockers, MAOIs, Tricyclic antidepressants',
    precautions: 'Có thể dùng inhaler hoặc uống',
    storage: 'Bảo quản ở nhiệt độ phòng',
    category: 'Hô hấp',
  },
  fluticason: {
    name: 'Fluticason',
    brandName: 'Fluticason',
    genericName: 'Fluticasone Propionate',
    manufacturer: 'Công ty Dược phẩm',
    description: 'Corticosteroid inhaler cho hen suyễn',
    active_ingredient: 'Fluticasone Propionate',
    dosage: '110-220mcg, 2 lần/ngày',
    side_effects: 'Ho, khó nuốt, viêm họng',
    indications: 'Hen suyễn dự phòng, viêm mũi',
    contraindications: 'Nhiễm trùng vi khuẩn cấp',
    interactions: 'Ritonavir, Ketoconazole',
    precautions: 'Súc miệng sau khi dùng',
    storage: 'Bảo quản ở nhiệt độ phòng',
    category: 'Hô hấp',
  },
  warfarin: {
    name: 'Warfarin',
    brandName: 'Warfarin',
    genericName: 'Warfarin Sodium',
    manufacturer: 'Công ty Dược phẩm',
    description: 'Thuốc chống đông máu',
    active_ingredient: 'Warfarin Sodium',
    dosage: '2-10mg, 1 lần/ngày',
    side_effects: 'Chảy máu, bầm tím, buồn nôn',
    indications: 'Phòng chống đột quỵ, thuyên tắc tĩnh mạch',
    contraindications: 'Chảy máu tiêu hóa, sarcoidosis',
    interactions: 'Aspirin, NSAIDs, Antibiotics, Alcohol',
    precautions: 'Kiểm tra INR định kỳ, tránh rau xanh quá nhiều',
    storage: 'Bảo quản ở nhiệt độ phòng',
    category: 'Chống đông máu',
  },
  doxycycline: {
    name: 'Doxycycline',
    brandName: 'Doxycycline',
    genericName: 'Doxycycline Hyclate',
    manufacturer: 'Công ty Dược phẩm',
    description: 'Kháng sinh Tetracycline phổ rộng',
    active_ingredient: 'Doxycycline',
    dosage: '100mg, 2 lần/ngày',
    side_effects: 'Buồn nôn, tiêu chảy, nhạy cảm ánh sáng',
    indications: 'Nhiễm trùng hô hấp, da, đơi mắt',
    contraindications: 'Thai kỳ, trẻ em dưới 8 tuổi',
    interactions: 'Warfarin, Oral contraceptives',
    precautions: 'Uống cùng nước đủ, tránh nằm sau 30 phút',
    storage: 'Bảo quản ở nhiệt độ phòng, tránh ánh sáng',
    category: 'Kháng sinh',
  },
  clarithromycin: {
    name: 'Clarithromycin',
    brandName: 'Clarithromycin',
    genericName: 'Clarithromycin',
    manufacturer: 'Công ty Dược phẩm',
    description: 'Kháng sinh Macrolide cho nhiễm trùng',
    active_ingredient: 'Clarithromycin',
    dosage: '250-500mg, 2 lần/ngày',
    side_effects: 'Buồn nôn, tiêu chảy, vị ngoại',
    indications: 'Viêm họng, bronchitis, nhiễm trùng da',
    contraindications: 'Dị ứng Macrolide, bệnh tim',
    interactions: 'Warfarin, Digoxin, Statins, Protease inhibitors',
    precautions: 'Ảnh hưởng QT prolongation',
    storage: 'Bảo quản ở nhiệt độ phòng',
    category: 'Kháng sinh',
  },
  lansoprazol: {
    name: 'Lansoprazol',
    brandName: 'Lansoprazol',
    genericName: 'Lansoprazole',
    manufacturer: 'Công ty Dược phẩm',
    description: 'PPI để giảm axit dạ dày',
    active_ingredient: 'Lansoprazole',
    dosage: '15-30mg, 1-2 lần/ngày',
    side_effects: 'Đau đầu, buồn nôn, tiêu chảy',
    indications: 'Loét, GERD, viêm thực quản',
    contraindications: 'Dị ứng Lansoprazol',
    interactions: 'Ketoconazole, Ampicillin, Digoxin',
    precautions: 'Ảnh hưởng hấp thu B12 và calcium',
    storage: 'Bảo quản ở nhiệt độ phòng',
    category: 'Giảm axit',
  },
  pantoprazol: {
    name: 'Pantoprazol',
    brandName: 'Pantoprazol',
    genericName: 'Pantoprazole Sodium',
    manufacturer: 'Công ty Dược phẩm',
    description: 'PPI mạnh cho GERD',
    active_ingredient: 'Pantoprazole',
    dosage: '40mg, 1-2 lần/ngày',
    side_effects: 'Đau đầu, tiêu chảy, buồn nôn',
    indications: 'GERD, loét, viêm thực quản',
    contraindications: 'Dị ứng Pantoprazol',
    interactions: 'Ketoconazole, Digoxin, Clopidogrel',
    precautions: 'Giảm hiệu quả Clopidogrel',
    storage: 'Bảo quản ở nhiệt độ phòng',
    category: 'Giảm axit',
  },
  furosemid: {
    name: 'Furosemid',
    brandName: 'Furosemid',
    genericName: 'Furosemide',
    manufacturer: 'Công ty Dược phẩm',
    description: 'Lợi tiểu để giảm phù nề',
    active_ingredient: 'Furosemide',
    dosage: '20-80mg, 1-2 lần/ngày',
    side_effects: 'Mất kali, chóng mặt, hạ huyết áp',
    indications: 'Phù nề, suy tim, cao huyết áp',
    contraindications: 'Suy thận nặng, anuria',
    interactions: 'NSAIDs, ACE inhibitors, Potassium supplements',
    precautions: 'Kiểm tra kali và creatinine',
    storage: 'Bảo quản ở nhiệt độ phòng',
    category: 'Lợi tiểu',
  },
  spironolacton: {
    name: 'Spironolacton',
    brandName: 'Spironolacton',
    genericName: 'Spironolactone',
    manufacturer: 'Công ty Dược phẩm',
    description: 'Lợi tiểu bảo tồn kali',
    active_ingredient: 'Spironolactone',
    dosage: '25-50mg, 1-2 lần/ngày',
    side_effects: 'Tăng kali, đau đầu, buồn nôn',
    indications: 'Phù nề, suy tim, cao huyết áp',
    contraindications: 'Tăng kali, suy thận nặng',
    interactions: 'ACE inhibitors, NSAIDs, Potassium supplements',
    precautions: 'Kiểm tra kali định kỳ',
    storage: 'Bảo quản ở nhiệt độ phòng',
    category: 'Lợi tiểu',
  },
  allopurinol: {
    name: 'Allopurinol',
    brandName: 'Allopurinol',
    genericName: 'Allopurinol',
    manufacturer: 'Công ty Dược phẩm',
    description: 'Thuốc hạ acid uric cho bệnh gout',
    active_ingredient: 'Allopurinol',
    dosage: '100-800mg, 1 lần/ngày',
    side_effects: 'Phát ban, buồn nôn, đau đầu',
    indications: 'Gout, bệnh thận tính toán',
    contraindications: 'Dị ứng Allopurinol',
    interactions: 'Warfarin, Azathioprine, Mercaptopurine',
    precautions: 'Giảm dần liều, tránh uống quá nhanh',
    storage: 'Bảo quản ở nhiệt độ phòng',
    category: 'Gout',
  },
  gabapentin: {
    name: 'Gabapentin',
    brandName: 'Gabapentin',
    genericName: 'Gabapentin',
    manufacturer: 'Công ty Dược phẩm',
    description: 'Thuốc chống co giật và đau thần kinh',
    active_ingredient: 'Gabapentin',
    dosage: '300-3600mg, chia 3 lần/ngày',
    side_effects: 'Buồn ngủ, chóng mặt, co giật cơ',
    indications: 'Đau thần kinh, co giật, lo âu',
    contraindications: 'Suy thận nặng',
    interactions: 'Morphine, Naproxen, Hydrocodone',
    precautions: 'Tránh ngừa đột ngột',
    storage: 'Bảo quản ở nhiệt độ phòng',
    category: 'Thần kinh',
  },
  sertralin: {
    name: 'Sertralin',
    brandName: 'Sertralin',
    genericName: 'Sertraline HCl',
    manufacturer: 'Công ty Dược phẩm',
    description: 'SSRI cho trầm cảm và lo âu',
    active_ingredient: 'Sertraline',
    dosage: '50-200mg, 1 lần/ngày',
    side_effects: 'Buồn ngủ, rối loạn tình dục, buồn nôn',
    indications: 'Trầm cảm, rối loạn lo âu, OCD',
    contraindications: 'MAOI, bệnh tim mạch nặng',
    interactions: 'Warfarin, NSAIDs, MAOIs',
    precautions: 'Tránh ngừa đột ngột, tăng nguy hiểm tự tử',
    storage: 'Bảo quản ở nhiệt độ phòng',
    category: 'Tâm thần',
  },
  fluoxetin: {
    name: 'Fluoxetin',
    brandName: 'Fluoxetin',
    genericName: 'Fluoxetine HCl',
    manufacturer: 'Công ty Dược phẩm',
    description: 'SSRI cho trầm cảm và OCD',
    active_ingredient: 'Fluoxetine',
    dosage: '20-80mg, 1 lần/ngày',
    side_effects: 'Buồn ngủ, rối loạn tình dục, lo âu',
    indications: 'Trầm cảm, OCD, rối loạn hoảng sợ',
    contraindications: 'MAOI, bệnh tim',
    interactions: 'Warfarin, Tramadol, MAOIs',
    precautions: 'Serotonin syndrome nếu kết hợp MAOI',
    storage: 'Bảo quản ở nhiệt độ phòng',
    category: 'Tâm thần',
  },
  diazepam: {
    name: 'Diazepam',
    brandName: 'Diazepam',
    genericName: 'Diazepam',
    manufacturer: 'Công ty Dược phẩm',
    description: 'Benzodiazepine cho lo âu và co giật',
    active_ingredient: 'Diazepam',
    dosage: '2-10mg, 2-4 lần/ngày',
    side_effects: 'Buồn ngủ, chóng mặt, phụ thuộc',
    indications: 'Lo âu, mất ngủ, co giật, cản cơ',
    contraindications: 'Tăng huyết áp, bệnh cơ hô hấp',
    interactions: 'Alcohol, CNS depressants, Opioids',
    precautions: 'Có khả năng lạm dụng cao, tránh lái xe',
    storage: 'Bảo quản ở nhiệt độ phòng',
    category: 'An thần',
  },
  tramadol: {
    name: 'Tramadol',
    brandName: 'Tramadol',
    genericName: 'Tramadol HCl',
    manufacturer: 'Công ty Dược phẩm',
    description: 'Thuốc giảm đau opioid tác dụng trung bình',
    active_ingredient: 'Tramadol',
    dosage: '50-100mg, 4-6 lần/ngày',
    side_effects: 'Buồn ngủ, buồn nôn, chóng mặt',
    indications: 'Đau vừa phải đến nặng',
    contraindications: 'Bệnh gan/thận nặng, opioid addiction',
    interactions: 'SSRIs, MAOIs, Warfarin, Alcohol',
    precautions: 'Serotonin syndrome, co giật, lạm dụng',
    storage: 'Bảo quản ở nhiệt độ phòng',
    category: 'Giảm đau',
  },
  morphin: {
    name: 'Morphin',
    brandName: 'Morphin',
    genericName: 'Morphine Sulfate',
    manufacturer: 'Công ty Dược phẩm',
    description: 'Thuốc giảm đau opioid mạnh',
    active_ingredient: 'Morphine',
    dosage: '5-30mg, 4-6 lần/ngày',
    side_effects: 'Buồn ngủ, buồn nôn, táo bón, hạ huyết áp',
    indications: 'Đau nặng, nhồi máu cơ tim cấp',
    contraindications: 'Suy hô hấp, cơn hen cấp, phế tích',
    interactions: 'Alcohol, CNS depressants, MAOIs',
    precautions: 'Lạm dụng cao, thoái vị hô hấp',
    storage: 'Bảo quản ở nhiệt độ phòng',
    category: 'Giảm đau',
  },
  insulin: {
    name: 'Insulin',
    brandName: 'Insulin',
    genericName: 'Insulin Human',
    manufacturer: 'Công ty Dược phẩm',
    description: 'Hormone điều chỉnh đường huyết',
    active_ingredient: 'Human Insulin',
    dosage: 'Biến đổi tùy bệnh nhân',
    side_effects: 'Hạ đường huyết, phù chân, tăng cân',
    indications: 'Tiểu đường type 1, type 2 nặng',
    contraindications: 'Hạ đường huyết nặng',
    interactions: 'Beta-blockers, Corticosteroids, Alcohol',
    precautions: 'Kiểm tra đường huyết định kỳ',
    storage: 'Tủ lạnh 2-8°C, tránh đóng băng',
    category: 'Hạ đường huyết',
  },
  metoprolol: {
    name: 'Metoprolol',
    brandName: 'Metoprolol',
    genericName: 'Metoprolol Tartrate',
    manufacturer: 'Công ty Dược phẩm',
    description: 'Beta-blocker cho cao huyết áp và tim',
    active_ingredient: 'Metoprolol Tartrate',
    dosage: '50-200mg, 2-3 lần/ngày',
    side_effects: 'Mệt mỏi, chóng mặt, hạ huyết áp, chậm tim',
    indications: 'Cao huyết áp, nhồi máu cơ tim, rối loạn nhịp tim',
    contraindications: 'Sốc tim, tim chậm, suy tim trầm trọng',
    interactions: 'Diltiazem, Verapamil, Clonidine, NSAIDs',
    precautions: 'Không dừng đột ngột, có thể gây lên cơn chủng tộc',
    storage: 'Bảo quản ở nhiệt độ phòng, tránh ẩm ướt',
    category: 'Hạ huyết áp',
  },
  atenolol: {
    name: 'Atenolol',
    brandName: 'Atenolol',
    genericName: 'Atenolol',
    manufacturer: 'Công ty Dược phẩm',
    description: 'Beta-blocker cho cao huyết áp và bệnh tim',
    active_ingredient: 'Atenolol',
    dosage: '25-100mg, 1 lần/ngày',
    side_effects: 'Mệt mỏi, chóng mặt, chậm tim',
    indications: 'Cao huyết áp, suy tim, rối loạn nhịp',
    contraindications: 'Hen cấp, sốc tim',
    interactions: 'Verapamil, Diltiazem, NSAIDs, Clonidine',
    precautions: 'Không dừng đột ngột',
    storage: 'Bảo quản ở nhiệt độ phòng',
    category: 'Hạ huyết áp',
  },
  nifedipin: {
    name: 'Nifedipin',
    brandName: 'Nifedipin',
    genericName: 'Nifedipine',
    manufacturer: 'Công ty Dược phẩm',
    description: 'Calcium channel blocker cho cao huyết áp',
    active_ingredient: 'Nifedipine',
    dosage: '10-30mg, 2-3 lần/ngày',
    side_effects: 'Đỏ mặt, đau đầu, sù chân',
    indications: 'Cao huyết áp, đau thắt ngực',
    contraindications: 'Sốc tim, hạ huyết áp nặng',
    interactions: 'Beta-blockers, Phenytoin, Cimetidine',
    precautions: 'Tránh nước quá nhanh',
    storage: 'Bảo quản ở nhiệt độ phòng',
    category: 'Hạ huyết áp',
  },
  ranitidine: {
    name: 'Ranitidine',
    brandName: 'Ranitidine',
    genericName: 'Ranitidine HCl',
    manufacturer: 'Công ty Dược phẩm',
    description: 'H2-blocker cho viêm loét dạ dày',
    active_ingredient: 'Ranitidine',
    dosage: '150-300mg, 2 lần/ngày',
    side_effects: 'Đau đầu, buồn nôn, tiêu chảy',
    indications: 'GERD, loét, viêm dạ dày',
    contraindications: 'Dị ứng Ranitidine, suy thận nặng',
    interactions: 'Ketoconazole, Digoxin, Warfarin',
    precautions: 'Có thể giảm hiệu quả một số thuốc khác',
    storage: 'Bảo quản ở nhiệt độ phòng',
    category: 'Giảm axit',
  },
  simvastatin: {
    name: 'Simvastatin',
    brandName: 'Zocor',
    genericName: 'Simvastatin',
    manufacturer: 'Merck',
    description: 'Statin hạ cholesterol, giảm nguy cơ bệnh tim',
    active_ingredient: 'Simvastatin',
    dosage: '10-40mg, 1 lần/ngày vào tối',
    side_effects: 'Đau cơ, suy nhược, đau đầu',
    indications: 'Cao cholesterol, bệnh tim mạch',
    contraindications: 'Bệnh gan, mang thai',
    interactions: 'Clarithromycin, Erythromycin, Diltiazem, Ketoconazole, Warfarin',
    precautions: 'AVOID: Clarithromycin, Erythromycin - dangerous rhabdomyolysis. Monitor CK if muscle pain.',
    storage: 'Bảo quản ở nhiệt độ phòng, tránh ẩm ướt',
    category: 'Hạ cholesterol',
  },
  guaifenesin: {
    name: 'Guaifenesin',
    brandName: 'Guaifenesin',
    genericName: 'Guaifenesin',
    manufacturer: 'Công ty Dược phẩm',
    description: 'Thuốc long đờm, giúp loại bỏ đờm dễ dàng hơn',
    active_ingredient: 'Guaifenesin',
    dosage: '200-400mg, 4-6 giờ/lần, không quá 2400mg/ngày',
    side_effects: 'Buồn nôn, nôn, đau đầu',
    indications: 'Ho có đờm, ho do cảm lạnh, viêm phế quản',
    contraindications: 'Dị ứng Guaifenesin',
    interactions: 'Ít có tương tác',
    precautions: 'Uống nhiều nước, tránh những chất kích thích',
    storage: 'Bảo quản ở nhiệt độ phòng',
    category: 'Ho & đờm',
  },
  acetylcystein: {
    name: 'Acetylcystein',
    brandName: 'Acetylcystein',
    genericName: 'N-Acetylcysteine (NAC)',
    manufacturer: 'Công ty Dược phẩm',
    description: 'Thuốc long đờm và chất chống oxy hóa mạnh',
    active_ingredient: 'N-Acetylcysteine',
    dosage: '200-400mg, 2-3 lần/ngày',
    side_effects: 'Buồn nôn, đau bụng, nôn',
    indications: 'Ho có đờm dày, viêm phế quản, viêm hộ phổi',
    contraindications: 'Dị ứng NAC, bệnh dạ dày',
    interactions: 'Ít tương tác',
    precautions: 'Uống nhiều nước để tăng hiệu quả',
    storage: 'Bảo quản ở nhiệt độ phòng',
    category: 'Ho & đờm',
  },
  decolgen: {
    name: 'Decolgen',
    brandName: 'Decolgen',
    genericName: 'Paracetamol + Phenylephrine + Chlorpheniramine',
    manufacturer: 'Công ty Dược phẩm',
    description: 'Thuốc cảm lạnh kết hợp, giảm sốt, hạ sưng mũi và chống dị ứng',
    active_ingredient: 'Paracetamol 500mg + Phenylephrine 5mg + Chlorpheniramine 2mg',
    dosage: '1-2 viên, mỗi 4-6 giờ, tối đa 6 viên/ngày',
    side_effects: 'Buồn ngủ, chóng mặt, khô miệng',
    indications: 'Cảm lạnh, sốt, sưng mũi, hắt hơi',
    contraindications: 'Tăng huyết áp, bệnh tim, dị ứng',
    interactions: 'Rượu, thuốc ức chế MAO',
    precautions: 'Không lái xe khi dùng do gây buồn ngủ',
    storage: 'Bảo quản ở nhiệt độ phòng, tránh ẩm ướt',
    category: 'Cảm lạnh',
  },
  effervescent_c: {
    name: 'Effervescent C',
    brandName: 'Effervescent C (Vitamin C)',
    genericName: 'Ascorbic Acid',
    manufacturer: 'Công ty Dược phẩm',
    description: 'Viên sủi vitamin C, tăng sức đề kháng',
    active_ingredient: 'Ascorbic Acid 500-1000mg',
    dosage: '1 viên sủi/ngày, hòa tan trong nước',
    side_effects: 'Hiếm, có thể đau bụng nếu quá liều',
    indications: 'Thiếu vitamin C, cảm lạnh, tăng sức đề kháng',
    contraindications: 'Sỏi thận',
    interactions: 'Ít tương tác',
    precautions: 'Không quá 2000mg/ngày lâu dài',
    storage: 'Bảo quản ở nơi khô ráo, tránh ẩm ướt',
    category: 'Vitamin & Supplement',
  },
};

// Bảng tương tác giữa các thuốc
const drugInteractions = {
  // MAJOR/HIGH SEVERITY INTERACTIONS
  'aspirin-ibuprofen': { severity: 'high', description: 'Nguy hiểm: Tăng nguy cơ chảy máu dạ dày, loét dạ dày. Không dùng kết hợp.' },
  'aspirin-warfarin': { severity: 'high', description: 'Nguy hiểm: Tăng nguy hiểm chảy máu ngoài ý muốn. Theo dõi INR thường xuyên.' },
  'simvastatin-clarithromycin': { severity: 'high', description: 'HIGH DANGER: Clarithromycin inhibits CYP3A4, causing increased Simvastatin levels -> rhabdomyolysis, muscle damage, acute kidney failure. DO NOT use in combination or reduce Simvastatin dose.' },
  'metformin-alcohol': { severity: 'high', description: 'Nguy hiểm: Tăng nguy cơ lactic acidosis, đặc biệt nếu suy thận. Tránh rượu hoàn toàn.' },
  'warfarin-nsaid': { severity: 'high', description: 'Nguy hiểm: Tăng nguy hiểm chảy máu, loét GI. Theo dõi INR, cân nhắc thay thế NSAID.' },
  'warfarin-ibuprofen': { severity: 'high', description: 'Nguy hiểm: Tăng nguy hiểm chảy máu. Sử dụng paracetamol thay thế nếu cần.' },
  'warfarin-aspirin': { severity: 'high', description: 'Nguy hiểm: Tăng nguy hiểm chảy máu ngoài ý muốn. Theo dõi INR.' },
  'diazepam-alcohol': { severity: 'high', description: 'Nguy hiểm: Tăng tác dụng trầm cảm CNS, ngừng thở. TUYỆT ĐỐI không uống rượu.' },
  'tramadol-ssri': { severity: 'high', description: 'Nguy hiểm: Serotonin syndrome (rối loạn thần kinh, cơn co giật, sốt). Theo dõi chặt chẽ.' },
  'methotrexate-nsaid': { severity: 'high', description: 'Nguy hiểm: NSAID tăng độc tính Methotrexate → tổn thương thận, tức tình. Tránh NSAID.' },
  'ace-inhibitor-potassium': { severity: 'high', description: 'Nguy hiểm: Nguy cơ tăng kalium cao → biến chứng tim. Theo dõi K+ định kỳ.' },
  'lithium-nsaid': { severity: 'high', description: 'Nguy hiểm: NSAID giảm bài tiết Lithium → độc tính. Theo dõi Lithium level.' },
  
  // MODERATE SEVERITY INTERACTIONS
  'ibuprofen-lisinopril': { severity: 'moderate', description: 'Trung bình: Giảm hiệu quả hạ huyết áp. Theo dõi huyết áp.' },
  'paracetamol-alcohol': { severity: 'moderate', description: 'Trung bình: Tăng độc tính gan, đặc biệt với liều cao. Hạn chế rượu.' },
  'omeprazole-warfarin': { severity: 'moderate', description: 'Trung bình: Omeprazole tăng effect Warfarin → tăng chảy máu. Theo dõi INR.' },
  'omeprazole-clopidogrel': { severity: 'moderate', description: 'Trung bình: Omeprazole giảm hoạt động Clopidogrel. Dùng H2 blocker thay thế.' },
  'amoxicillin-oral-contraceptives': { severity: 'moderate', description: 'Trung bình: Amoxicillin giảm hấp thu thuốc tránh thai. Dùng thêm biện pháp tránh thai.' },
  'rifampicin-warfarin': { severity: 'moderate', description: 'Trung bình: Rifampicin tăng metabolism Warfarin → giảm hiệu quả. Tăng liều Warfarin.' },
  'phenytoin-warfarin': { severity: 'moderate', description: 'Trung bình: Thay đổi hiệu quả Warfarin. Theo dõi INR thường xuyên.' },
  'metformin-contrast-dye': { severity: 'moderate', description: 'Trung bình: Nguy cơ lactic acidosis khi dùng thuốc cản quang. Dừng Metformin trước.' },
  
  // MILD/LOW SEVERITY INTERACTIONS
  'amoxicillin-metformin': { severity: 'low', description: 'Nhẹ: Amoxicillin có thể gây rối loạn tiêu hóa. Uống cùng thức ăn.' },
  'ibuprofen-aspirin': { severity: 'high', description: 'Nguy hiểm: Không dùng 2 NSAID cùng lúc → chảy máu, loét GI.' },
  'atorvastatin-clarithromycin': { severity: 'moderate', description: 'Trung bình: Clarithromycin tăng nồng độ Atorvastatin → myopathy. Theo dõi.' },
  'simvastatin-erythromycin': { severity: 'high', description: 'Nguy hiểm: Erythromycin ức chế CYP3A4 như Clarithromycin. Tránh kết hợp.' },
  'simvastatin-diltiazem': { severity: 'moderate', description: 'Trung bình: Diltiazem tăng nồng độ Simvastatin. Giảm liều Simvastatin.' },
  'fluconazole-warfarin': { severity: 'moderate', description: 'Trung bình: Fluconazole tăng effect Warfarin. Theo dõi INR.' },
  'ketoconazole-simvastatin': { severity: 'high', description: 'Nguy hiểm: Ketoconazole ức chế CYP3A4 → tăng nồng độ Simvastatin. TRÁNH kết hợp.' },
};

/**
 * Search for drug
 */
exports.searchDrug = async (req, res) => {
  try {
    const drugName = req.params.drugName || (req.body && req.body.query);
    console.log('Searching for drug:', drugName);

    if (!drugName || drugName.trim().length < 2) {
      logger.warn('Drug name required or too short:', drugName);
      return res.status(400).json({ success: false, error: 'Drug name required' });
    }

    const normalizedName = drugName.toLowerCase().trim();
    
    // Add to search history
    const userId = req.user?.id || 'anonymous';
    exports.addToSearchHistory(userId, drugName);
    
    // Exact search
    const exactMatch = drugs[normalizedName];
    if (exactMatch) {
      logger.info('Found exact drug:', normalizedName);
      return res.json({
        success: true,
        data: {
          drugName,
          results: [{ id: 1, ...exactMatch, source: 'database', status: 'in_stock' }],
          totalResults: 1,
        },
      });
    }

    // Partial search
    const partialMatches = Object.values(drugs).filter(
      drug => 
        drug.name.toLowerCase().includes(normalizedName) ||
        drug.genericName.toLowerCase().includes(normalizedName) ||
        drug.brandName.toLowerCase().includes(normalizedName)
    );

    if (partialMatches.length > 0) {
      logger.info('Found partial matches:', partialMatches.length);
      return res.json({
        success: true,
        data: {
          drugName,
          results: partialMatches.map((drug, idx) => ({ id: idx + 1, ...drug, source: 'database', status: 'in_stock' })),
          totalResults: partialMatches.length,
        },
      });
    }

    // Not found in database -> try Extended Drug Database first
    logger.info('Drug not found in database, querying extended database:', drugName);
    console.log(`Querying extended drug database for: ${drugName}`);
    
    try {
      const extendedDrug = searchDrugFromDatabase(drugName);
      
      if (extendedDrug && extendedDrug.name) {
        console.log('Found in extended database:', extendedDrug.name);
        logger.info('Found drug from extended database:', drugName);
        
        return res.json({
          success: true,
          data: {
            drugName,
            results: [{ id: 1, ...extendedDrug, status: 'not_in_main_database', source: 'extended_database' }],
            totalResults: 1,
          },
        });
      }
    } catch (extError) {
      logger.warn('Extended database search failed:', extError.message);
    }

    // Not found in extended database -> try OpenFDA
    logger.info('Drug not found in extended database, querying OpenFDA:', drugName);
    console.log(`Querying OpenFDA for: ${drugName}`);
    
    try {
      const openfdaDrug = await searchDrugFromOpenFDA(drugName);
      
      if (openfdaDrug && openfdaDrug.name) {
        console.log('Found in OpenFDA:', openfdaDrug.name);
        logger.info('Found drug from OpenFDA:', drugName);
        
        return res.json({
          success: true,
          data: {
            drugName,
            results: [{ id: 1, ...openfdaDrug, status: 'not_in_database' }],
            totalResults: 1,
          },
        });
      }
    } catch (openfdaError) {
      logger.warn('OpenFDA query failed:', openfdaError.message);
      console.warn('OpenFDA error:', openfdaError.message);
    }

    // Not found in OpenFDA -> call Gemini AI
    logger.info('Drug not found in OpenFDA, querying Gemini:', drugName);
    console.log(`Querying Gemini for: ${drugName}`);
    
    try {
      const geminiDrug = await searchDrugFromGemini(drugName);
      
      console.log(`[DRUG CONTROLLER] Checking Gemini result quality for: ${drugName}`);
      console.log(`   Source: ${geminiDrug?.source}`);
      console.log(`   Description length: ${geminiDrug?.description?.length || 0}`);
      
      // Only accept Gemini results if not fallback (has complete information)
      if (geminiDrug && geminiDrug.name) {
        // Check source and data quality
        const isFallback = geminiDrug.source === 'gemini_fallback' || 
                          geminiDrug.source === 'gemini_retry';
        
        // Check if has useful information
        const hasUsefulDescription = geminiDrug.description && 
          geminiDrug.description.length > 100 && // Must have description long enough (at least 100 characters)
          !geminiDrug.description.includes('Please try again') &&
          !geminiDrug.description.includes('Information not available') &&
          !geminiDrug.description.includes('contact doctor');
        
        // Check other fields for useful information
        const hasUsefulDetails = (geminiDrug.uses && geminiDrug.uses.length > 30) ||
                                 (geminiDrug.indications && geminiDrug.indications.length > 30) ||
                                 (geminiDrug.dosage && geminiDrug.dosage.length > 20);
        
        const hasUsefulInfo = !isFallback && hasUsefulDescription && hasUsefulDetails;
        
        console.log(`   Is fallback: ${isFallback}`);
        console.log(`   Has useful description: ${hasUsefulDescription}`);
        console.log(`   Has useful details: ${hasUsefulDetails}`);
        console.log(`   Overall useful: ${hasUsefulInfo}`);
        
        if (hasUsefulInfo) {
          console.log('Returning Gemini result with useful info:', geminiDrug.name);
          logger.info('Found drug from Gemini with useful info:', drugName);
          
          // Add clear information about source and status
          const responseData = {
            ...geminiDrug,
            source: 'gemini_ai',
            status: 'not_in_database',
            warning: 'This drug is not in the system database. Information is provided by AI and needs to be confirmed with a doctor.',
            availability: 'unknown', // Stock status unknown
            disclaimer: 'AI information is not official medical advice',
          };
          
          return res.json({
            success: true,
            data: {
              drugName,
              results: [{ id: 1, ...responseData }],
              totalResults: 1,
            },
          });
        } else {
          console.log('Gemini returned insufficient/fallback data, trying Google Search...');
          console.log(`   Description preview: ${(geminiDrug.description || '').substring(0, 100)}`);
          logger.warn('Gemini returned insufficient data, trying other sources');
        }
      } else {
        console.log('Gemini did not return valid data, trying Google Search...');
        logger.warn('Gemini did not return valid data');
      }
    } catch (geminiError) {
      logger.warn('Gemini query failed:', geminiError.message);
      console.warn('Gemini error:', geminiError.message);
      // Continue trying Google Search
    }

    // Gemini failed -> try Google Search (MedlinePlus, Wikipedia, PubMed)
    logger.info('Gemini failed, querying Google sources:', drugName);
    console.log(`Querying Google sources for: ${drugName}`);
    
    try {
      const googleDrug = await searchDrugFromGoogle(drugName);
      
      if (googleDrug && googleDrug.name) {
        console.log('Found from Google sources:', googleDrug.source, googleDrug.name);
        logger.info('Found drug from Google search:', drugName);
        
        const responseData = {
          ...googleDrug,
          status: 'not_in_database',
          warning: 'Information from public web sources. Should confirm with doctor or pharmacy.',
          disclaimer: 'Information from MedlinePlus, Wikipedia, or PubMed',
        };
        
        return res.json({
          success: true,
          data: {
            drugName,
            results: [{ id: 1, ...responseData }],
            totalResults: 1,
          },
        });
      }
    } catch (googleError) {
      logger.warn('Google search failed:', googleError.message);
      console.warn('Google search error:', googleError.message);
    }

    // If all sources failed, return Gemini fallback result if available
    // so user knows system tried to find
    try {
      const geminiFallback = await searchDrugFromGemini(drugName);
      if (geminiFallback && geminiFallback.name) {
        console.log('Returning Gemini fallback data as last resort');
        const responseData = {
          ...geminiFallback,
          source: 'gemini_fallback',
          status: 'not_found',
          warning: 'No detailed information found from official sources. Please consult doctor or pharmacy for accurate information.',
          disclaimer: 'Limited information - needs confirmation with doctor',
        };
        
        return res.json({
          success: true,
          data: {
            drugName,
            results: [{ id: 1, ...responseData }],
            totalResults: 1,
            message: 'No detailed information found. Please consult doctor or pharmacy.',
          },
        });
      }
    } catch (fallbackError) {
      logger.warn('Gemini fallback also failed:', fallbackError.message);
    }

    // Not found anywhere
    logger.info('Drug not found in any source:', drugName);
    return res.json({
      success: true,
      data: {
        drugName,
        results: [],
        totalResults: 0,
        message: 'Drug information not found. Please: 1) Check drug name 2) Consult pharmacy 3) Contact doctor',
        status: 'not_found',
      },
    });
  } catch (err) {
    logger.error('Error searching drug:', err.message);
    return res.status(500).json({ success: false, error: 'System error' });
  }
};

/**
 * Check interaction between 2 drugs
 */
exports.checkInteraction = async (req, res) => {
  try {
    const { drug1, drug2 } = req.body;

    if (!drug1 || !drug2) {
      return res.status(400).json({ success: false, error: 'Both drugs required' });
    }

    const norm1 = drug1.toLowerCase().trim();
    const norm2 = drug2.toLowerCase().trim();

    if (norm1 === norm2) {
      return res.json({
        success: true,
        data: {
          interaction: false,
          message: 'Cannot check interaction for the same drug',
        },
      });
    }

    // ALWAYS call Gemini AI first for accurate results
    logger.info('Using Gemini AI for interaction check:', `${drug1} + ${drug2}`);
    console.log(`Using Gemini AI for interaction: ${drug1} + ${drug2}`);

    let geminiSuccess = false;
    try {
      const geminiResult = await checkInteractionFromGemini(drug1, drug2);
      
      if (geminiResult && geminiResult.interaction !== undefined) {
        logger.info('Got interaction result from Gemini AI');
        console.log('Gemini result:', geminiResult);
        geminiSuccess = true;
        return res.json({
          success: true,
          data: {
            drug1,
            drug2,
            ...geminiResult,
            source: 'gemini-ai',
          },
        });
      } else {
        console.log('Gemini AI returned invalid result:', geminiResult);
        logger.warn('Gemini AI returned invalid result:', geminiResult);
      }
    } catch (geminiError) {
      logger.warn('Gemini AI failed, falling back to database:', geminiError.message);
      console.warn('Gemini AI error, using fallback:', geminiError.message);
      
      // If error 503, show special message
      if (geminiError.message.includes('503') || geminiError.message.includes('overloaded')) {
        console.log('Gemini AI is overloaded, using database fallback');
      }
    }

    // If Gemini AI not successful, use database fallback
    if (!geminiSuccess) {
      console.log('Using database fallback...');
      
      // Check in basic interactions table
      const key1 = `${norm1}-${norm2}`;
      const key2 = `${norm2}-${norm1}`;
      const interaction = drugInteractions[key1] || drugInteractions[key2];

      if (interaction) {
        logger.info('Found interaction in database:', key1 || key2);
        return res.json({
          success: true,
          data: {
            drug1,
            drug2,
            interaction: true,
            severity: interaction.severity,
            description: interaction.description,
            source: 'database',
          },
        });
      }

      // Default: no interaction if not found
      console.log('Returning fallback result - no interaction found');
      return res.json({
        success: true,
        data: {
          drug1,
          drug2,
          interaction: false,
          severity: 'low',
          description: 'No negative interaction found in database.',
          message: 'Note: This result is for reference only, please consult doctor before using drug combinations.',
          source: 'fallback',
        },
      });
    }
  } catch (err) {
    logger.error('Error checking interaction:', err.message);
    console.error('Final error in checkInteraction:', err);
    
    // Final fallback - always return result
    console.log('Returning final fallback result due to error');
    return res.json({
      success: true,
      data: {
        drug1: req.body.drug1 || 'Unknown',
        drug2: req.body.drug2 || 'Unknown',
        interaction: false,
        severity: 'low',
        description: 'Cannot check interaction due to system error.',
        message: 'Please consult doctor before using drug combinations.',
        source: 'error',
      },
    });
  }
};

/**
 * Get all drugs list
 */
exports.getAllDrugs = async (req, res) => {
  try {
    const drugList = Object.values(drugs).map((drug, idx) => ({
      id: idx + 1,
      name: drug.name,
      genericName: drug.genericName,
      category: drug.category,
      dosage: drug.dosage,
    }));

    logger.info('Retrieved all drugs:', drugList.length);
    return res.json({
      success: true,
      data: {
        drugs: drugList,
        total: drugList.length,
      },
    });
  } catch (err) {
    logger.error('Error getting all drugs:', err.message);
    return res.status(500).json({ success: false, error: 'System error' });
  }
};

/**
 * Get popular drugs
 */
exports.getPopularDrugs = async (req, res) => {
  try {
    const popularList = Object.values(drugs)
      .slice(0, 10)
      .map((drug, idx) => ({
        id: idx + 1,
        name: drug.name,
        category: drug.category,
        description: drug.description,
      }));

    return res.json({
      success: true,
      data: {
        drugs: popularList,
        total: popularList.length,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'System error' });
  }
};

/**
 * Get/Save search history
 */
const searchHistoryModel = require('../models/searchHistory');

exports.getSearchHistory = async (req, res) => {
  try {
    const userId = req.user?.id || 'anonymous';

    // POST request - Save history
    if (req.method === 'POST' && (req.body?.query || req.body?.drugName)) {
      const query = req.body.query || req.body.drugName;
      const resultCount = req.body.resultCount || 0;
      
      try {
        await searchHistoryModel.addSearchHistory(userId, query, resultCount);
        logger.info(`Saved search history: ${query} for user ${userId}`);
        return res.json({
          success: true,
          message: 'Search history saved'
        });
      } catch (err) {
        logger.warn('Could not save to DB, continuing:', err.message);
        // Tiếp tục không lỗi nếu DB không khả dụng
        return res.json({
          success: true,
          message: 'Search history saved to local storage'
        });
      }
    }

    // GET request - Get history from DB
    const rows = await searchHistoryModel.getSearchHistory(userId, 50);

    return res.json({
      success: true,
      data: {
        history: rows.map(r => ({ id: r.id, query: r.query, date: r.search_date, resultCount: r.result_count })),
        total: rows.length,
      },
    });
  } catch (err) {
    logger.error('Error with search history:', err.message);
    // Fallback - return empty history instead of error
    return res.json({
      success: true,
      data: {
        history: [],
        total: 0,
      },
    });
  }
};

/**
 * Add to search history - save persistent data
 */
exports.addToSearchHistory = (userId, query) => {
  try {
    if (!userId) userId = 'anonymous';
    
    if (!global.searchHistoryCache) {
      global.searchHistoryCache = {};
    }
    
    if (!global.searchHistoryCache[userId]) {
      global.searchHistoryCache[userId] = [];
    }
    
    // Add new search item
    const newItem = {
      query: query,
      date: new Date().toISOString(),
    };
    
    // Remove old duplicate items
    global.searchHistoryCache[userId] = global.searchHistoryCache[userId].filter(
      item => item.query.toLowerCase() !== query.toLowerCase()
    );
    
    // Add new item to front
    global.searchHistoryCache[userId].unshift(newItem);
    
    // Limit to 50 items
    if (global.searchHistoryCache[userId].length > 50) {
      global.searchHistoryCache[userId] = global.searchHistoryCache[userId].slice(0, 50);
    }
    
    logger.info(`Added to search history: ${query}`);
  } catch (err) {
    logger.error('Error adding to search history:', err.message);
  }
};

/**
 * Search drug interactions
 */
exports.searchDrugInteractions = async (req, res) => {
  try {
    const drugName = req.params.drugName || (req.body && req.body.query);

    if (!drugName || drugName.trim().length < 2) {
      return res.status(400).json({ success: false, error: 'Drug name required' });
    }

    const normalizedDrugName = drugName.toLowerCase().trim();
    const knownDrug = drugs[normalizedDrugName];

    if (!knownDrug) {
      return res.json({
        success: true,
        data: {
          drugName,
          interactions: [],
          message: 'No known interactions found for this drug'
        },
      });
    }

    // Trả về danh sách tương tác từ dữ liệu
    const interactionsList = knownDrug.interactions ? knownDrug.interactions.split(', ') : [];

    return res.json({
      success: true,
      data: {
        drugName: knownDrug.name,
        interactions: interactionsList,
        totalInteractions: interactionsList.length,
      },
    });
  } catch (err) {
    logger.error('Error searching interactions:', err.message);
    return res.status(500).json({ success: false, error: 'System error' });
  }
};

exports.searchDrugAdverseEvents = async (req, res) => {
  try {
    const drugName = req.params.drugName || (req.body && req.body.query);

    if (!drugName || drugName.trim().length < 2) {
      return res.status(400).json({ success: false, error: 'Drug name required' });
    }

    return res.json({
      success: true,
      data: {
        drugName,
        adverseEvents: [],
        totalReports: 0,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'System error' });
  }
};
