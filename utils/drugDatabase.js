/**
 * Cơ sở dữ liệu mở rộng về thuốc phổ biến
 * Để sử dụng khi OpenFDA không có chi tiết
 */

const drugDatabase = {
  dextromethorphan: {
    name: 'Dextromethorphan',
    description: 'Thuốc long đờm và ức chế ho, thường dùng để giảm ho khô',
    active_ingredient: 'Dextromethorphan HBr',
    dosage: '10-20mg, mỗi 4-6 giờ, tối đa 120mg/ngày',
    administration: 'Uống qua đường miệng, có thể uống với hoặc không có thức ăn',
    timing: 'Có thể dùng bất kỳ lúc nào trong ngày khi cần thiết',
    uses: 'Giảm ho khô, long đờm, giảm kích ứng họng',
    indications: 'Ho do cảm lạnh, cảm cúm, viêm phế quản, hen suyễn',
    mechanism: 'Ức chế trung tâm ho ở não bộ, làm giảm phản xạ ho',
    side_effects: 'Chóng mặt, buồn ngủ, buồn nôn, đau bụng nhẹ',
    serious_side_effects: 'Rất hiếm: serotonin syndrome, co giật, mất ý thức',
    monitoring: 'Theo dõi tần số ho, mức độ kích ứng họng',
    contraindications: 'Không dùng với MAOI, bệnh gan nặng, dị ứng',
    interactions: 'MAOI, SSRIs (cảnh báo serotonin syndrome)',
    alcohol_interaction: 'Tránh rượu - tăng nguy hiểm buồn ngủ',
    food_interaction: 'Không có tương tác đặc biệt',
    precautions: 'Tránh ngừa đột ngột, không lái xe khi dùng',
    storage: 'Bảo quản ở nhiệt độ phòng, tránh ẩm ướt',
    expiry: 'Thường 2-3 năm từ ngày sản xuất',
    pregnancy: 'Có thể sử dụng trong thai kỳ nhưng cần tư vấn bác sĩ',
    lactation: 'Được bài tiết với sữa mẹ, cần cẩn thận',
    category: 'Ho & Long đờm',
    source: 'drug_database',
  },
  paracetamol: {
    name: 'Paracetamol',
    description: 'Thuốc giảm đau nhẹ đến vừa phải và hạ sốt, an toàn cho trẻ em',
    active_ingredient: 'Acetaminophen (Paracetamol)',
    dosage: '250-500mg, mỗi 4-6 giờ, tối đa 4000mg/ngày',
    administration: 'Uống qua đường miệng với nước',
    uses: 'Giảm đau đầu, đau cơ, đau khớp, đau kinh nguyệt, hạ sốt',
    indications: 'Sốt, cảm lạnh, cảm cúm, đau nhân nhật, sốt cao',
    side_effects: 'Hiếm gặp, có thể buồn nôn, dị ứng ở da',
    serious_side_effects: 'Độc gan nếu quá liều, phản ứng dị ứng nặng',
    contraindications: 'Bệnh gan nặng, suy thận, dị ứng',
    interactions: 'Warfarin (tăng nguy hiểm chảy máu), rượu',
    storage: 'Bảo quản ở nhiệt độ phòng',
    category: 'Giảm đau & Hạ sốt',
    source: 'drug_database',
  },
  ibuprofen: {
    name: 'Ibuprofen',
    description: 'Thuốc chống viêm NSAID mạnh, giảm đau và hạ sốt',
    active_ingredient: 'Ibuprofen',
    dosage: '200-400mg, mỗi 4-6 giờ, tối đa 1200mg/ngày',
    administration: 'Uống với thức ăn để giảm kích ứng dạ dày',
    uses: 'Giảm đau, chống viêm, hạ sốt, giảm viêm khớp',
    indications: 'Đau cơ, đau khớp, viêm khớp, sốt, đau kinh',
    side_effects: 'Đau dạ dày, buồn nôn, tính axit, dị ứng',
    serious_side_effects: 'Loét dạ dày, suy thận, chảy máu',
    contraindications: 'Loét dạ dày, suy thận nặng, dị ứng Aspirin',
    interactions: 'Aspirin, Warfarin, Methotrexate',
    storage: 'Bảo quản ở nhiệt độ phòng',
    category: 'Chống viêm & Giảm đau',
    source: 'drug_database',
  },
  methocarbamol: {
    name: 'Methocarbamol',
    description: 'Thuốc giãn cơ trung tâm, làm giảm co cứng cơ và đau',
    active_ingredient: 'Methocarbamol',
    dosage: '500-750mg, 3-4 lần/ngày',
    administration: 'Uống qua đường miệng với hoặc không có thức ăn',
    uses: 'Giãn cơ, giảm co cứng, giảm đau cơ',
    indications: 'Chấn thương cơ, co cứng cơ, đau lưng, căng cơ',
    mechanism: 'Ức chế trung tâm thần kinh, không tác dụng trực tiếp lên cơ',
    side_effects: 'Buồn ngủ, chóng mặt, buồn nôn, đau đầu',
    serious_side_effects: 'Phản ứng dị ứng nặng, suy gan',
    contraindications: 'Dị ứng Methocarbamol, bệnh thận nặng',
    interactions: 'Rượu, thuốc gây ngủ',
    alcohol_interaction: 'Tránh rượu - tăng nguy hiểm buồn ngủ và chóng mặt',
    storage: 'Bảo quản ở nhiệt độ phòng',
    category: 'Giãn cơ',
    source: 'drug_database',
  },
  amoxicillin: {
    name: 'Amoxicillin',
    description: 'Kháng sinh beta-lactam, điều trị nhiễm trùng do vi khuẩn',
    active_ingredient: 'Amoxicillin trihydrate',
    dosage: '250-500mg, 3 lần/ngày hoặc 500-875mg, 2 lần/ngày',
    administration: 'Uống qua đường miệng, tốt nhất trước ăn',
    uses: 'Điều trị nhiễm trùng, kháng sinh',
    indications: 'Viêm họng, viêm tai, viêm phế quản, nhiễm trùng đường tiểu',
    mechanism: 'Ức chế tổng hợp vách tế bào vi khuẩn',
    side_effects: 'Tiêu chảy, buồn nôn, nôn, dị ứng ở da',
    serious_side_effects: 'Phản ứng dị ứng nặng, Stevens-Johnson syndrome',
    contraindications: 'Dị ứng Penicillin, bệnh Mono',
    interactions: 'Warfarin, thuốc tránh thai',
    storage: 'Bảo quản ở nhiệt độ phòng, tránh ẩm ướt',
    category: 'Kháng sinh',
    source: 'drug_database',
  },
  omeprazole: {
    name: 'Omeprazole',
    description: 'Ức chế bơm proton, giảm axit dạ dày',
    active_ingredient: 'Omeprazole',
    dosage: '20-40mg, 1 lần/ngày trước ăn sáng',
    administration: 'Uống trước ăn với nước',
    uses: 'Giảm axit, bảo vệ dạ dày',
    indications: 'Loét dạ dày, trào ngược axit, viêm thực quản',
    side_effects: 'Đau đầu, tiêu chảy, buồn nôn',
    serious_side_effects: 'Giảm B12, loãng xương nếu dùng lâu dài',
    contraindications: 'Dị ứng Omeprazole',
    interactions: 'Warfarin, Digoxin, Ketoconazole',
    storage: 'Bảo quản ở nhiệt độ phòng',
    category: 'Giảm axit',
    source: 'drug_database',
  },
  loperamide: {
    name: 'Loperamide',
    description: 'Thuốc chống tiêu chảy, làm chậm chuyển động ruột',
    active_ingredient: 'Loperamide HCl 2mg',
    dosage: '2mg sau mỗi lần tiêu chảy, tối đa 16mg/ngày',
    administration: 'Uống qua đường miệng, có thể uống với hoặc không ăn',
    timing: 'Uống sau kỗi cơn tiêu chảy, không dùng liên tục quá 2 ngày',
    uses: 'Điều trị tiêu chảy cấp, giảm tần suất đại tiện',
    indications: 'Tiêu chảy cấp, tiêu chảy du lịch, hội chứng ruột kích ứng',
    mechanism: 'Làm chậm chuyển động ruột, tăng hấp thụ nước, hình thành phân',
    side_effects: 'Táo bón, chóng mặt, buồn ngủ, đau đầu',
    serious_side_effects: 'Tắc ruột, megacolon độc tố, viêm ruột nặng',
    contraindications: 'Viêm ruột loét, bệnh Crohn nặng, tiêu chảy do kháng sinh',
    interactions: 'Rifampicin, Phenytoin, Ketoconazole',
    alcohol_interaction: 'Tránh rượu - tăng nguy hiểm buồn ngủ',
    storage: 'Bảo quản ở nhiệt độ phòng',
    category: 'Chống tiêu chảy',
    source: 'drug_database',
  },
};

/**
 * Tìm kiếm thuốc từ database mở rộng
 */
function searchDrugFromDatabase(drugName) {
  const normalizedName = drugName.toLowerCase().trim();
  
  // Tìm chính xác
  if (drugDatabase[normalizedName]) {
    return drugDatabase[normalizedName];
  }
  
  // Tìm từng phần
  for (const key in drugDatabase) {
    if (key.includes(normalizedName) || drugDatabase[key].name.toLowerCase().includes(normalizedName)) {
      return drugDatabase[key];
    }
  }
  
  return null;
}

module.exports = {
  drugDatabase,
  searchDrugFromDatabase,
};
