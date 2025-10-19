/**
 * DRUGS.JS - Xử lý logic cho trang tra cứu thuốc
 * Tác giả: Nguyễn Ngọc Duy
 * Chức năng: Tìm kiếm thuốc, tra cứu tương tác, lịch sử tìm kiếm
 */

// Biến global để lưu trữ dữ liệu
let searchHistory = [];
let popularDrugs = [];
let currentSearchResults = [];

// Khởi tạo khi trang được tải
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 Khởi tạo trang Drugs...');
    
    // Kiểm tra authentication
    checkAuthentication();
    
    // Load dữ liệu ban đầu
    loadInitialData();
    
    // Setup event listeners
    setupEventListeners();
    
    // Load search history
    loadSearchHistory();
    
    // Kiểm tra xem có thuốc được gợi ý từ trang predict không
    const suggestedDrug = localStorage.getItem('searchDrug');
    if (suggestedDrug) {
        console.log(`🔍 Tìm kiếm thuốc được gợi ý: ${suggestedDrug}`);
        // Điền vào search box
        const searchInput = document.getElementById('drugSearchInput');
        if (searchInput) {
            searchInput.value = suggestedDrug;
        }
        // Tự động tìm kiếm
        setTimeout(() => {
            searchDrug(suggestedDrug);
        }, 500);
        // Xóa khỏi localStorage
        localStorage.removeItem('searchDrug');
    }
    
    console.log('✅ Drugs page initialized successfully');
});

/**
 * Kiểm tra authentication và redirect nếu cần
 */
function checkAuthentication() {
    // Sử dụng function từ auth.js
    if (typeof isAuthenticated === 'function' && !isAuthenticated()) {
        console.warn('No authentication found, redirecting to login');
        window.location.href = 'index.html';
        return;
    }
    
    // Lấy token đúng cách
    const token = localStorage.getItem('authToken');
    
    if (!token) {
        console.warn('No authentication token found, redirecting to login');
        window.location.href = 'index.html';
        return;
    }
    
    // Cập nhật tên user trên navbar
    const userData = localStorage.getItem('userData');
    if (userData) {
        try {
            const user = JSON.parse(userData);
            const userDisplayName = document.getElementById('userDisplayName');
            if (userDisplayName) {
                userDisplayName.textContent = user.name || user.username;
            }
            console.log(`✅ User authenticated: ${user.name || user.username} (${user.role})`);
        } catch (error) {
            console.error('Error parsing user data:', error);
        }
    } else {
        console.log('✅ User authenticated');
    }
}

/**
 * Load dữ liệu ban đầu
 */
async function loadInitialData() {
    try {
        console.log('📊 Loading initial data...');
        
        // Load popular drugs
        await loadPopularDrugs();
        
        console.log('✅ Initial data loaded successfully');
    } catch (error) {
        console.error('❌ Error loading initial data:', error);
        showAlert('Lỗi khi tải dữ liệu ban đầu', 'danger');
    }
}

/**
 * Load thuốc phổ biến
 */
async function loadPopularDrugs() {
    try {
        console.log('💊 Loading popular drugs...');
        
        const response = await authenticatedFetch('/api/drugs/popular');
        const data = await response.json();
        
        if (data.success) {
            popularDrugs = data.data.drugs;
            displayPopularDrugs();
            console.log(`✅ Loaded ${popularDrugs.length} popular drugs`);
        } else {
            throw new Error(data.error || 'Failed to load popular drugs');
        }
    } catch (error) {
        console.error('❌ Error loading popular drugs:', error);
        // Fallback to default popular drugs
        loadDefaultPopularDrugs();
    }
}

/**
 * Load danh sách thuốc phổ biến mặc định
 */
function loadDefaultPopularDrugs() {
    popularDrugs = [
        { name: 'Aspirin', description: 'Thuốc giảm đau, hạ sốt' },
        { name: 'Paracetamol', description: 'Thuốc hạ sốt, giảm đau' },
        { name: 'Ibuprofen', description: 'Thuốc chống viêm, giảm đau' },
        { name: 'Amoxicillin', description: 'Kháng sinh penicillin' },
        { name: 'Omeprazole', description: 'Thuốc điều trị dạ dày' },
        { name: 'Metformin', description: 'Thuốc điều trị tiểu đường' }
    ];
    
    displayPopularDrugs();
    console.log('✅ Loaded default popular drugs');
}

/**
 * Hiển thị thuốc phổ biến
 */
function displayPopularDrugs() {
    const popularDrugsList = document.getElementById('popularDrugsList');
    if (!popularDrugsList) return;
    
    const drugsHTML = popularDrugs.map(drug => `
        <div class="col-md-4 mb-3">
            <div class="card h-100">
                <div class="card-body">
                    <h6 class="card-title">
                        <i class="fas fa-pills text-primary me-2"></i>
                        ${drug.name}
                    </h6>
                    <p class="card-text text-muted small">${drug.description}</p>
                    <button class="btn btn-outline-primary btn-sm" onclick="searchDrug('${drug.name}')">
                        <i class="fas fa-search me-1"></i>Tìm kiếm
                    </button>
                </div>
            </div>
        </div>
    `).join('');
    
    popularDrugsList.innerHTML = drugsHTML;
    console.log('✅ Popular drugs displayed');
}

/**
 * Load lịch sử tìm kiếm
 */
async function loadSearchHistory() {
    try {
        console.log('📜 Loading search history...');
        
        const response = await authenticatedFetch('/api/drugs/history');
        const data = await response.json();
        
        if (data.success) {
            searchHistory = data.data.history;
            displaySearchHistory();
            console.log(`✅ Loaded ${searchHistory.length} search history items`);
        } else {
            throw new Error(data.error || 'Failed to load search history');
        }
    } catch (error) {
        console.error('❌ Error loading search history:', error);
        // Load from localStorage as fallback
        loadSearchHistoryFromStorage();
    }
}

/**
 * Load lịch sử tìm kiếm từ localStorage
 */
function loadSearchHistoryFromStorage() {
    const stored = localStorage.getItem('drugSearchHistory');
    if (stored) {
        searchHistory = JSON.parse(stored);
        displaySearchHistory();
        console.log('✅ Loaded search history from storage');
    }
}

/**
 * Hiển thị lịch sử tìm kiếm
 */
function displaySearchHistory() {
    const searchHistoryElement = document.getElementById('searchHistory');
    if (!searchHistoryElement) return;
    
    if (searchHistory.length === 0) {
        searchHistoryElement.innerHTML = `
            <div class="text-center text-muted py-3">
                <i class="fas fa-history fa-2x mb-2"></i>
                <p>Chưa có lịch sử tìm kiếm</p>
            </div>
        `;
        return;
    }
    
    // Tạo HTML cho lịch sử tìm kiếm
    const historyHTML = searchHistory.slice(0, 10).map(item => {
        const date = new Date(item.date);
        const formattedDate = date.toLocaleDateString('vi-VN');
        const formattedTime = date.toLocaleTimeString('vi-VN', { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
        
        return `
            <div class="search-history-item border-bottom pb-2 mb-2">
                <div class="d-flex justify-content-between align-items-start">
                    <div class="flex-grow-1">
                        <div class="fw-semibold text-truncate" title="${item.query}">
                            ${item.query}
                        </div>
                        <small class="text-muted">${formattedDate} ${formattedTime}</small>
                    </div>
                    <button class="btn btn-sm btn-outline-primary" onclick="searchDrug('${item.query}')">
                        <i class="fas fa-search"></i>
                    </button>
                </div>
            </div>
        `;
    }).join('');
    
    searchHistoryElement.innerHTML = historyHTML;
    console.log('✅ Search history displayed');
}

/**
 * Setup event listeners
 */
function setupEventListeners() {
    console.log('🎧 Setting up event listeners...');
    
    // Drug search form submission
    const drugSearchForm = document.getElementById('drugSearchForm');
    if (drugSearchForm) {
        drugSearchForm.addEventListener('submit', handleDrugSearch);
    }
    
    // Interaction form submission
    const interactionForm = document.getElementById('interactionForm');
    if (interactionForm) {
        interactionForm.addEventListener('submit', handleInteractionCheck);
    }
    
    console.log('✅ Event listeners setup complete');
}

/**
 * Xử lý tìm kiếm thuốc
 */
async function handleDrugSearch(event) {
    event.preventDefault();
    
    try {
        const drugName = document.getElementById('drugName').value.trim();
        const searchType = document.getElementById('searchType').value;
        
        if (!drugName) {
            showAlert('Vui lòng nhập tên thuốc cần tìm kiếm', 'warning');
            return;
        }
        
        console.log('🔍 Searching for drug:', drugName, 'Type:', searchType);
        
        // Show loading
        showLoading(true);
        
        // Gửi request tìm kiếm
        const response = await authenticatedFetch('/api/drugs/search', {
            method: 'POST',
            body: JSON.stringify({ 
                query: drugName, 
                type: searchType 
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            currentSearchResults = data.data.results;
            displaySearchResults(currentSearchResults);
            
            // Thêm vào lịch sử tìm kiếm
            addToSearchHistory(drugName);
            
            // Hiển thị section kết quả
            document.getElementById('searchResultsSection').style.display = 'block';
            
            console.log(`✅ Found ${currentSearchResults.length} results`);
        } else {
            throw new Error(data.error || 'Failed to search drugs');
        }
        
    } catch (error) {
        console.error('❌ Error searching drugs:', error);
        showAlert(`Lỗi khi tìm kiếm thuốc: ${error.message}`, 'danger');
    } finally {
        showLoading(false);
    }
}

/**
 * Hiển thị kết quả tìm kiếm
 */
function displaySearchResults(results) {
    const searchResults = document.getElementById('searchResults');
    if (!searchResults) return;
    
    if (results.length === 0) {
        searchResults.innerHTML = `
            <div class="text-center text-muted py-4">
                <i class="fas fa-search fa-3x mb-3"></i>
                <h5>Không tìm thấy kết quả</h5>
                <p>Vui lòng thử với từ khóa khác</p>
            </div>
        `;
        return;
    }
    
    // Tạo HTML cho kết quả tìm kiếm
    const resultsHTML = results.map((drug, index) => `
        <div class="drug-result-card border rounded p-3 mb-3">
            <div class="row">
                <div class="col-md-8">
                    <h6 class="drug-name">
                        <i class="fas fa-pills text-primary me-2"></i>
                        ${drug.name || 'N/A'}
                    </h6>
                    <p class="text-muted mb-2">${drug.description || 'Không có mô tả'}</p>
                    <div class="drug-details">
                        ${drug.active_ingredient ? `
                            <div class="mb-1">
                                <strong>Hoạt chất:</strong> ${drug.active_ingredient}
                            </div>
                        ` : ''}
                        ${drug.manufacturer ? `
                            <div class="mb-1">
                                <strong>Nhà sản xuất:</strong> ${drug.manufacturer}
                            </div>
                        ` : ''}
                        ${drug.dosage ? `
                            <div class="mb-1">
                                <strong>Liều lượng:</strong> ${drug.dosage}
                            </div>
                        ` : ''}
                    </div>
                </div>
                <div class="col-md-4 text-end">
                    <div class="btn-group-vertical">
                        <button class="btn btn-outline-primary btn-sm mb-2" onclick="viewDrugDetail(${index})">
                            <i class="fas fa-info-circle me-1"></i>Chi tiết
                        </button>
                        <button class="btn btn-outline-success btn-sm mb-2" onclick="saveDrugInfo('${drug.name}')">
                            <i class="fas fa-save me-1"></i>Lưu
                        </button>
                        <button class="btn btn-outline-warning btn-sm" onclick="checkDrugInteractions('${drug.name}')">
                            <i class="fas fa-exclamation-triangle me-1"></i>Tương tác
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `).join('');
    
    searchResults.innerHTML = resultsHTML;
    console.log('✅ Search results displayed');
}

/**
 * Xem chi tiết thuốc
 */
function viewDrugDetail(index) {
    try {
        console.log('👁️ Viewing drug detail:', index);
        
        const drug = currentSearchResults[index];
        if (!drug) {
            throw new Error('Không tìm thấy thông tin thuốc');
        }
        
        // Hiển thị modal chi tiết
        const modal = new bootstrap.Modal(document.getElementById('drugDetailModal'));
        const content = document.getElementById('drugDetailContent');
        
        content.innerHTML = `
            <div class="row">
                <div class="col-md-6">
                    <h6><i class="fas fa-pills me-2"></i>Thông tin cơ bản</h6>
                    <p><strong>Tên thuốc:</strong> ${drug.name || 'N/A'}</p>
                    <p><strong>Hoạt chất:</strong> ${drug.active_ingredient || 'N/A'}</p>
                    <p><strong>Nhà sản xuất:</strong> ${drug.manufacturer || 'N/A'}</p>
                    <p><strong>Liều lượng:</strong> ${drug.dosage || 'N/A'}</p>
                </div>
                <div class="col-md-6">
                    <h6><i class="fas fa-info-circle me-2"></i>Mô tả</h6>
                    <p>${drug.description || 'Không có mô tả chi tiết'}</p>
                </div>
            </div>
            ${drug.side_effects ? `
                <div class="row mt-3">
                    <div class="col-12">
                        <h6><i class="fas fa-exclamation-triangle me-2"></i>Tác dụng phụ</h6>
                        <p>${drug.side_effects}</p>
                    </div>
                </div>
            ` : ''}
            ${drug.contraindications ? `
                <div class="row mt-3">
                    <div class="col-12">
                        <h6><i class="fas fa-ban me-2"></i>Chống chỉ định</h6>
                        <p>${drug.contraindications}</p>
                    </div>
                </div>
            ` : ''}
        `;
        
        modal.show();
        console.log('✅ Drug detail modal shown');
        
    } catch (error) {
        console.error('❌ Error viewing drug detail:', error);
        showAlert('Không thể xem chi tiết thuốc', 'danger');
    }
}

/**
 * Kiểm tra tương tác thuốc
 */
async function handleInteractionCheck(event) {
    event.preventDefault();
    
    try {
        const drug1 = document.getElementById('drug1').value.trim();
        const drug2 = document.getElementById('drug2').value.trim();
        
        if (!drug1 || !drug2) {
            showAlert('Vui lòng nhập đầy đủ tên hai loại thuốc', 'warning');
            return;
        }
        
        console.log('🔍 Checking drug interactions:', drug1, 'vs', drug2);
        
        // Show loading
        showLoading(true);
        
        // Gửi request kiểm tra tương tác
        const response = await authenticatedFetch('/api/drugs/interactions', {
            method: 'POST',
            body: JSON.stringify({ 
                drug1: drug1, 
                drug2: drug2 
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            displayInteractionResults(data.data.interactions);
            console.log('✅ Drug interactions checked');
        } else {
            throw new Error(data.error || 'Failed to check interactions');
        }
        
    } catch (error) {
        console.error('❌ Error checking drug interactions:', error);
        showAlert(`Lỗi khi kiểm tra tương tác: ${error.message}`, 'danger');
    } finally {
        showLoading(false);
    }
}

/**
 * Hiển thị kết quả tương tác thuốc
 */
function displayInteractionResults(interactions) {
    const alertContainer = document.getElementById('alertContainer');
    if (!alertContainer) return;
    
    let alertClass = 'info';
    let alertIcon = 'fas fa-info-circle';
    let alertTitle = 'Thông tin tương tác';
    
    if (interactions.severity === 'major') {
        alertClass = 'danger';
        alertIcon = 'fas fa-exclamation-triangle';
        alertTitle = 'Cảnh báo tương tác nghiêm trọng';
    } else if (interactions.severity === 'moderate') {
        alertClass = 'warning';
        alertIcon = 'fas fa-exclamation-triangle';
        alertTitle = 'Cảnh báo tương tác vừa phải';
    }
    
    const alertHTML = `
        <div class="alert alert-${alertClass} alert-dismissible fade show" role="alert">
            <h6><i class="${alertIcon} me-2"></i>${alertTitle}</h6>
            <p><strong>Mức độ:</strong> ${interactions.severity || 'Không xác định'}</p>
            <p><strong>Mô tả:</strong> ${interactions.description || 'Không có thông tin chi tiết'}</p>
            ${interactions.recommendation ? `
                <p><strong>Khuyến nghị:</strong> ${interactions.recommendation}</p>
            ` : ''}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        </div>
    `;
    
    alertContainer.insertAdjacentHTML('beforeend', alertHTML);
    console.log('✅ Interaction results displayed');
}

/**
 * Tìm kiếm thuốc theo danh mục
 */
function searchByCategory(category) {
    console.log('📂 Searching by category:', category);
    
    const categoryQueries = {
        'cardiovascular': 'thuốc tim mạch',
        'respiratory': 'thuốc hô hấp',
        'neurological': 'thuốc thần kinh',
        'musculoskeletal': 'thuốc xương khớp'
    };
    
    const query = categoryQueries[category] || category;
    document.getElementById('drugName').value = query;
    
    // Trigger search
    const event = new Event('submit');
    document.getElementById('drugSearchForm').dispatchEvent(event);
}

/**
 * Tìm kiếm thuốc (được gọi từ nút hoặc từ trang khác)
 */
async function searchDrug(drugName) {
    console.log('💊 Searching drug:', drugName);
    
    // Điền tên thuốc vào input
    const drugNameInput = document.getElementById('drugName');
    if (drugNameInput) {
        drugNameInput.value = drugName;
    }
    
    try {
        // Show loading
        showLoading(true);
        
        // Gửi request tìm kiếm
        const response = await authenticatedFetch('/api/drugs/search', {
            method: 'POST',
            body: JSON.stringify({ 
                query: drugName, 
                type: 'name' // Mặc định tìm theo tên
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            currentSearchResults = data.data.results;
            displaySearchResults(currentSearchResults);
            
            // Thêm vào lịch sử tìm kiếm
            addToSearchHistory(drugName);
            
            // Hiển thị section kết quả
            const resultsSection = document.getElementById('searchResultsSection');
            if (resultsSection) {
                resultsSection.style.display = 'block';
                // Scroll đến kết quả
                resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
            
            console.log(`✅ Found ${currentSearchResults.length} results for "${drugName}"`);
            
            if (currentSearchResults.length > 0) {
                showAlert(`Tìm thấy ${currentSearchResults.length} kết quả cho "${drugName}"`, 'success');
            } else {
                showAlert(`Không tìm thấy kết quả cho "${drugName}"`, 'warning');
            }
        } else {
            throw new Error(data.error || 'Failed to search drugs');
        }
        
    } catch (error) {
        console.error('❌ Error searching drugs:', error);
        showAlert(`Lỗi khi tìm kiếm thuốc: ${error.message}`, 'danger');
    } finally {
        showLoading(false);
    }
}

/**
 * Thêm vào lịch sử tìm kiếm
 */
function addToSearchHistory(query) {
    const historyItem = {
        query: query,
        date: new Date().toISOString()
    };
    
    // Thêm vào đầu danh sách
    searchHistory.unshift(historyItem);
    
    // Giới hạn 50 items
    searchHistory = searchHistory.slice(0, 50);
    
    // Lưu vào localStorage
    localStorage.setItem('drugSearchHistory', JSON.stringify(searchHistory));
    
    // Cập nhật hiển thị
    displaySearchHistory();
    
    console.log('✅ Added to search history:', query);
}

/**
 * Clear search
 */
function clearSearch() {
    console.log('🗑️ Clearing search...');
    
    document.getElementById('drugName').value = '';
    document.getElementById('searchResultsSection').style.display = 'none';
    currentSearchResults = [];
    
    showAlert('Đã xóa tìm kiếm', 'info');
}

/**
 * Show popular drugs
 */
function showPopularDrugs() {
    console.log('⭐ Showing popular drugs...');
    
    document.getElementById('popularDrugsSection').scrollIntoView({ 
        behavior: 'smooth' 
    });
}

/**
 * Export results
 */
function exportResults() {
    try {
        console.log('📤 Exporting search results...');
        
        if (currentSearchResults.length === 0) {
            showAlert('Không có kết quả để xuất', 'warning');
            return;
        }
        
        let content = '=== KẾT QUẢ TÌM KIẾM THUỐC ===\n';
        content += `Ngày xuất: ${new Date().toLocaleString('vi-VN')}\n\n`;
        
        currentSearchResults.forEach((drug, index) => {
            content += `${index + 1}. ${drug.name || 'N/A'}\n`;
            content += `   Hoạt chất: ${drug.active_ingredient || 'N/A'}\n`;
            content += `   Nhà sản xuất: ${drug.manufacturer || 'N/A'}\n`;
            content += `   Mô tả: ${drug.description || 'N/A'}\n\n`;
        });
        
        // Create and download file
        const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `drug-search-results-${new Date().toISOString().split('T')[0]}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        showAlert('Xuất kết quả thành công!', 'success');
        console.log('✅ Search results exported');
        
    } catch (error) {
        console.error('❌ Error exporting results:', error);
        showAlert('Lỗi khi xuất kết quả', 'danger');
    }
}

/**
 * Print results
 */
function printResults() {
    try {
        console.log('🖨️ Printing search results...');
        
        if (currentSearchResults.length === 0) {
            showAlert('Không có kết quả để in', 'warning');
            return;
        }
        
        const printWindow = window.open('', '_blank');
        let printContent = `
            <html>
                <head>
                    <title>Kết quả tìm kiếm thuốc</title>
                    <style>
                        body { font-family: Arial, sans-serif; margin: 20px; }
                        h1 { color: #007bff; }
                        .drug-item { margin-bottom: 20px; padding: 10px; border: 1px solid #ddd; }
                        .drug-name { font-weight: bold; color: #333; }
                    </style>
                </head>
                <body>
                    <h1>Kết quả tìm kiếm thuốc</h1>
                    <p>Ngày in: ${new Date().toLocaleString('vi-VN')}</p>
        `;
        
        currentSearchResults.forEach((drug, index) => {
            printContent += `
                <div class="drug-item">
                    <div class="drug-name">${index + 1}. ${drug.name || 'N/A'}</div>
                    <p><strong>Hoạt chất:</strong> ${drug.active_ingredient || 'N/A'}</p>
                    <p><strong>Nhà sản xuất:</strong> ${drug.manufacturer || 'N/A'}</p>
                    <p><strong>Mô tả:</strong> ${drug.description || 'N/A'}</p>
                </div>
            `;
        });
        
        printContent += '</body></html>';
        
        printWindow.document.write(printContent);
        printWindow.document.close();
        printWindow.print();
        
        showAlert('Đang in kết quả...', 'info');
        console.log('✅ Search results printed');
        
    } catch (error) {
        console.error('❌ Error printing results:', error);
        showAlert('Lỗi khi in kết quả', 'danger');
    }
}

/**
 * Clear history
 */
function clearHistory() {
    try {
        console.log('🗑️ Clearing search history...');
        
        if (!confirm('Bạn có chắc chắn muốn xóa lịch sử tìm kiếm?')) {
            return;
        }
        
        searchHistory = [];
        localStorage.removeItem('drugSearchHistory');
        displaySearchHistory();
        
        showAlert('Đã xóa lịch sử tìm kiếm', 'success');
        console.log('✅ Search history cleared');
        
    } catch (error) {
        console.error('❌ Error clearing history:', error);
        showAlert('Lỗi khi xóa lịch sử', 'danger');
    }
}

/**
 * Save drug info
 */
function saveDrugInfo(drugName) {
    try {
        console.log('💾 Saving drug info:', drugName);
        
        // Lưu vào localStorage
        const savedDrugs = JSON.parse(localStorage.getItem('savedDrugs') || '[]');
        const drugInfo = {
            name: drugName,
            date: new Date().toISOString()
        };
        
        // Kiểm tra xem đã lưu chưa
        const exists = savedDrugs.find(drug => drug.name === drugName);
        if (!exists) {
            savedDrugs.push(drugInfo);
            localStorage.setItem('savedDrugs', JSON.stringify(savedDrugs));
            showAlert('Đã lưu thông tin thuốc', 'success');
        } else {
            showAlert('Thuốc này đã được lưu trước đó', 'info');
        }
        
        console.log('✅ Drug info saved');
        
    } catch (error) {
        console.error('❌ Error saving drug info:', error);
        showAlert('Lỗi khi lưu thông tin thuốc', 'danger');
    }
}

/**
 * Check drug interactions
 */
function checkDrugInteractions(drugName) {
    console.log('🔍 Checking interactions for:', drugName);
    
    document.getElementById('drug1').value = drugName;
    document.getElementById('drug1').focus();
    
    showAlert('Vui lòng nhập thuốc thứ hai để kiểm tra tương tác', 'info');
}

/**
 * Hiển thị alert
 */
function showAlert(message, type = 'info') {
    const alertContainer = document.getElementById('alertContainer');
    if (!alertContainer) return;
    
    const alertId = 'alert-' + Date.now();
    const alertHTML = `
        <div id="${alertId}" class="alert alert-${type} alert-dismissible fade show" role="alert">
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        </div>
    `;
    
    alertContainer.insertAdjacentHTML('beforeend', alertHTML);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        const alertElement = document.getElementById(alertId);
        if (alertElement) {
            alertElement.remove();
        }
    }, 5000);
}

/**
 * Hiển thị loading overlay
 */
function showLoading(show) {
    const loadingOverlay = document.getElementById('loadingOverlay');
    if (loadingOverlay) {
        if (show) {
            loadingOverlay.classList.remove('d-none');
        } else {
            loadingOverlay.classList.add('d-none');
        }
    }
}

// Export functions for global access
window.searchByCategory = searchByCategory;
window.searchDrug = searchDrug;
window.clearSearch = clearSearch;
window.showPopularDrugs = showPopularDrugs;
window.exportResults = exportResults;
window.printResults = printResults;
window.clearHistory = clearHistory;
window.saveDrugInfo = saveDrugInfo;
window.checkDrugInteractions = checkDrugInteractions;
window.viewDrugDetail = viewDrugDetail;

/**
 * Helper function để gọi API với authentication
 */
async function authenticatedFetch(url, options = {}) {
    // Lấy token từ localStorage
    const token = localStorage.getItem('authToken');
    
    if (!token) {
        throw new Error('No authentication token found');
    }
    
    // Merge headers
    const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        ...options.headers
    };
    
    // Merge options
    const fetchOptions = {
        ...options,
        headers
    };
    
    return fetch(url, fetchOptions);
}
