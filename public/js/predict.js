/**
 * PREDICT.JS - Xử lý logic cho trang dự đoán bệnh
 * Tác giả: Nguyễn Ngọc Duy
 * Phiên bản: 2.0 - Modern UI
 */

// Biến global
let diseases = [];
let isLoading = false;

// Khởi tạo khi trang được tải
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 Khởi tạo trang Predict...');
    
    // Kiểm tra authentication
    if (typeof isAuthenticated === 'function' && !isAuthenticated()) {
        console.warn('❌ Chưa đăng nhập, chuyển hướng về trang login');
        window.location.href = 'index.html';
        return;
    }
    
    // Setup event listeners
    setupEventListeners();
    
    // Load danh sách bệnh
    loadDiseases();
    
    console.log('✅ Predict page initialized');
});

/**
 * Thiết lập event listeners
 */
function setupEventListeners() {
    console.log('🎯 Thiết lập event listeners...');
    
    // Form submit
    const predictForm = document.getElementById('predictionForm');
    if (predictForm) {
        predictForm.addEventListener('submit', handlePredictSubmit);
    }
    
    // Nút xóa form
    const clearBtn = document.querySelector('button[onclick="clearForm()"]');
    if (clearBtn) {
        clearBtn.addEventListener('click', clearForm);
    }
    
    // Nút lịch sử
    const historyBtn = document.querySelector('button[onclick="showHistory()"]');
    if (historyBtn) {
        historyBtn.addEventListener('click', showPredictionHistory);
    }
    
    // Nút thông tin cấp cứu
    const emergencyBtn = document.querySelector('button[onclick="showEmergencyInfo()"]');
    if (emergencyBtn) {
        emergencyBtn.addEventListener('click', showEmergencyInfo);
    }
}

/**
 * Load danh sách bệnh từ server
 */
async function loadDiseases() {
    try {
        const token = localStorage.getItem('authToken');
        if (!token) {
            console.warn('⚠️ Không tìm thấy auth token');
            return;
        }
        
        const response = await fetch('/api/predict/diseases', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            const data = await response.json();
            if (data.success && data.data) {
                diseases = data.data.diseases || [];
                console.log(`✅ Đã load ${diseases.length} bệnh`);
            }
        }
    } catch (error) {
        console.error('❌ Lỗi load danh sách bệnh:', error);
    }
}

/**
 * Xử lý submit form dự đoán
 */
async function handlePredictSubmit(e) {
    e.preventDefault();
    
    if (isLoading) {
        console.log('⏳ Đang xử lý request...');
        return;
    }
    
    console.log('🔍 Submitting prediction...');
    
    // Lấy dữ liệu từ form
    const symptomsInput = document.getElementById('symptoms');
    const symptoms = symptomsInput ? symptomsInput.value.trim() : '';
    
    if (!symptoms || symptoms.length < 3) {
        showAlert('Vui lòng nhập ít nhất 3 ký tự mô tả triệu chứng', 'warning');
        return;
    }
    
    // Lấy các thông tin bổ sung
    const age = document.getElementById('age') ? document.getElementById('age').value : '';
    const gender = document.getElementById('gender') ? document.getElementById('gender').value : '';
    const duration = document.getElementById('duration') ? document.getElementById('duration').value : '';
    const severity = document.getElementById('severity') ? document.getElementById('severity').value : '';
    
    // Lấy tiền sử bệnh
    const medicalHistory = [];
    const historyCheckboxes = document.querySelectorAll('input[type="checkbox"]:checked');
    historyCheckboxes.forEach(cb => {
        if (cb.id && ['diabetes', 'hypertension', 'heartDisease', 'asthma', 'allergies', 'otherConditions'].includes(cb.id)) {
            medicalHistory.push(cb.id);
        }
    });
    
    try {
        isLoading = true;
        showLoading(true);
        
        // Lấy token
        const token = localStorage.getItem('authToken');
        if (!token) {
            throw new Error('Không tìm thấy token xác thực');
        }
        
        // Gọi API
        const response = await fetch('/api/predict/symptoms', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                symptoms,
                age,
                gender,
                duration,
                severity,
                medicalHistory
            })
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error || 'Lỗi khi dự đoán bệnh');
        }
        
        if (data.success) {
            displayPredictionResult(data.data);
            console.log('✅ Dự đoán thành công');
        } else {
            throw new Error(data.error || 'Không thể dự đoán bệnh');
        }
        
    } catch (error) {
        console.error('❌ Lỗi dự đoán:', error);
        showAlert('Lỗi: ' + error.message, 'danger');
    } finally {
        isLoading = false;
        showLoading(false);
    }
}

/**
 * Hiển thị kết quả dự đoán
 */
function displayPredictionResult(data) {
    const resultsSection = document.getElementById('resultsSection');
    const predictionResults = document.getElementById('predictionResults');
    
    if (!resultsSection || !predictionResults) {
        console.error('❌ Không tìm thấy div kết quả');
        return;
    }
    
    // Hiển thị section kết quả
    resultsSection.classList.remove('d-none');
    resultsSection.scrollIntoView({ behavior: 'smooth' });
    
    let html = '<div class="alert alert-info">';
    html += '<h4 class="alert-heading">🎯 Kết quả dự đoán</h4>';
    
    if (data.predictions && data.predictions.length > 0) {
        html += '<div class="mt-3">';
        html += '<h5>📋 Các bệnh có thể:</h5>';
        html += '<div class="list-group">';
        
        data.predictions.forEach((pred, index) => {
            const confidencePercent = (pred.confidence * 100).toFixed(1);
            const badgeClass = pred.confidence > 0.7 ? 'danger' : pred.confidence > 0.5 ? 'warning' : 'info';
            
            html += `<div class="list-group-item d-flex justify-content-between align-items-center">`;
            html += `<div>`;
            html += `<strong>${index + 1}. ${pred.diseaseName || pred.disease_name}</strong>`;
            if (pred.description) {
                html += `<br><small class="text-muted">${pred.description}</small>`;
            }
            html += `</div>`;
            html += `<span class="badge bg-${badgeClass}">${confidencePercent}%</span>`;
            html += `</div>`;
        });
        
        html += '</div>';
        html += '</div>';
    } else {
        html += '<p>❌ Không tìm thấy kết quả phù hợp. Vui lòng thử lại với mô tả chi tiết hơn.</p>';
    }
    
    // Khuyến nghị
    if (data.recommendation) {
        html += `<div class="mt-3">`;
        html += `<h5>💡 Khuyến nghị:</h5>`;
        html += `<p>${data.recommendation}</p>`;
        html += `</div>`;
    }
    
    // Cảnh báo
    html += '<div class="mt-3 alert alert-warning">';
    html += '<strong>⚠️ Lưu ý:</strong> Kết quả này chỉ mang tính chất tham khảo. ';
    html += 'Vui lòng tham khảo ý kiến bác sĩ để được chẩn đoán và điều trị chính xác.';
    html += '</div>';
    
    html += '</div>';
    
    predictionResults.innerHTML = html;
}

/**
 * Xóa form
 */
function clearForm() {
    const form = document.getElementById('predictionForm');
    if (form) {
        form.reset();
    }
    
    const resultsSection = document.getElementById('resultsSection');
    if (resultsSection) {
        resultsSection.classList.add('d-none');
    }
    
    const historySection = document.getElementById('historySection');
    if (historySection) {
        historySection.classList.add('d-none');
    }
    
    console.log('🧹 Form đã được xóa');
}

/**
 * Hiển thị lịch sử dự đoán
 */
async function showPredictionHistory() {
    try {
        const token = localStorage.getItem('authToken');
        if (!token) {
            throw new Error('Không tìm thấy token xác thực');
        }
        
        const response = await fetch('/api/predict/history?limit=10', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        const data = await response.json();
        
        if (data.success && data.data) {
            displayHistory(data.data.predictions || []);
        } else {
            throw new Error(data.error || 'Không thể tải lịch sử');
        }
        
    } catch (error) {
        console.error('❌ Lỗi load lịch sử:', error);
        showAlert('Lỗi: ' + error.message, 'danger');
    }
}

/**
 * Hiển thị lịch sử
 */
function displayHistory(predictions) {
    const historySection = document.getElementById('historySection');
    const predictionHistory = document.getElementById('predictionHistory');
    
    if (!historySection || !predictionHistory) {
        console.error('❌ Không tìm thấy div lịch sử');
        return;
    }
    
    if (predictions.length === 0) {
        showAlert('📝 Chưa có lịch sử dự đoán', 'info');
        return;
    }
    
    // Hiển thị section lịch sử
    historySection.classList.remove('d-none');
    historySection.scrollIntoView({ behavior: 'smooth' });
    
    let html = '<div class="list-group">';
    
    predictions.forEach(pred => {
        const date = new Date(pred.prediction_date || pred.created_at).toLocaleString('vi-VN');
        html += `<div class="list-group-item">`;
        html += `<div class="d-flex w-100 justify-content-between">`;
        html += `<h6 class="mb-1">${pred.result || 'N/A'}</h6>`;
        html += `<small>${date}</small>`;
        html += `</div>`;
        html += `<p class="mb-1"><strong>Triệu chứng:</strong> ${pred.symptoms}</p>`;
        if (pred.confidence) {
            html += `<small>Độ tin cậy: ${(pred.confidence * 100).toFixed(1)}%</small>`;
        }
        html += `</div>`;
    });
    
    html += '</div>';
    
    predictionHistory.innerHTML = html;
}

/**
 * Ẩn lịch sử
 */
function hideHistory() {
    const historySection = document.getElementById('historySection');
    if (historySection) {
        historySection.classList.add('d-none');
    }
}

/**
 * Hiển thị thông tin cấp cứu
 */
function showEmergencyInfo() {
    const html = `
        <div class="modal fade" id="emergencyModal" tabindex="-1">
            <div class="modal-dialog">
                <div class="modal-content">
                    <div class="modal-header bg-danger text-white">
                        <h5 class="modal-title">🚨 Thông tin cấp cứu</h5>
                        <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <h6>⚠️ Các dấu hiệu cần cấp cứu ngay:</h6>
                        <ul>
                            <li>Đau ngực dữ dội, khó thở</li>
                            <li>Đột quỵ: méo miệng, yếu tay chân, nói khó</li>
                            <li>Chấn thương đầu nghiêm trọng</li>
                            <li>Xuất huyết nặng không cầm được</li>
                            <li>Co giật, mất ý thức</li>
                            <li>Sốt cao trên 40°C</li>
                            <li>Ngộ độc thực phẩm/hóa chất</li>
                        </ul>
                        
                        <h6 class="mt-3">📞 Số điện thoại cấp cứu:</h6>
                        <ul class="list-unstyled">
                            <li>📞 <strong>115</strong> - Cấp cứu</li>
                            <li>📞 <strong>114</strong> - Trung tâm chống độc</li>
                            <li>📞 <strong>113</strong> - Công an</li>
                        </ul>
                        
                        <div class="alert alert-warning mt-3">
                            <strong>⚠️ Lưu ý:</strong> Khi gọi cấp cứu, hãy nói rõ:
                            <ul class="mb-0">
                                <li>Địa chỉ cụ thể</li>
                                <li>Tình trạng bệnh nhân</li>
                                <li>Số người cần cấp cứu</li>
                            </ul>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Đóng</button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // Xóa modal cũ nếu có
    const existingModal = document.getElementById('emergencyModal');
    if (existingModal) {
        existingModal.remove();
    }
    
    // Thêm modal mới
    document.body.insertAdjacentHTML('beforeend', html);
    
    // Hiển thị modal
    const modal = new bootstrap.Modal(document.getElementById('emergencyModal'));
    modal.show();
}

/**
 * Hiển thị loading
 */
function showLoading(show) {
    const loadingOverlay = document.getElementById('loadingOverlay');
    const predictBtn = document.getElementById('predictBtn');
    
    if (loadingOverlay) {
        if (show) {
            loadingOverlay.classList.remove('d-none');
        } else {
            loadingOverlay.classList.add('d-none');
        }
    }
    
    if (predictBtn) {
        if (show) {
            predictBtn.disabled = true;
            predictBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Đang phân tích...';
        } else {
            predictBtn.disabled = false;
            predictBtn.innerHTML = '<i class="fas fa-brain me-2"></i>Dự đoán bệnh';
        }
    }
}

/**
 * Hiển thị alert
 */
function showAlert(message, type = 'info') {
    const alertContainer = document.getElementById('alertContainer');
    if (!alertContainer) return;
    
    const alertId = 'alert-' + Date.now();
    const alertHtml = `
        <div id="${alertId}" class="alert alert-${type} alert-dismissible fade show" role="alert">
            <i class="fas fa-${getAlertIcon(type)} me-2"></i>
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        </div>
    `;
    
    alertContainer.innerHTML = alertHtml;
    
    // Tự động ẩn sau 5 giây
    setTimeout(() => {
        const alert = document.getElementById(alertId);
        if (alert) {
            alert.remove();
        }
    }, 5000);
}

/**
 * Lấy icon cho alert
 */
function getAlertIcon(type) {
    const icons = {
        'success': 'check-circle',
        'danger': 'exclamation-triangle',
        'warning': 'exclamation-circle',
        'info': 'info-circle'
    };
    return icons[type] || 'info-circle';
}

// Export functions để sử dụng trong HTML
window.clearForm = clearForm;
window.showHistory = showPredictionHistory;
window.hideHistory = hideHistory;
window.showEmergencyInfo = showEmergencyInfo;