/**
 * DRUGS.JS - Xử lý logic cho trang tra cứu thuốc
 * Tác giả: Nguyễn Ngọc Duy
 * Chức năng: Tìm kiếm thuốc, tra cứu tương tác, lịch sử tìm kiếm
 */

// Biến global để lưu trữ dữ liệu
let searchHistory = [];
// popularDrugs variable đã được xóa
let currentSearchResults = [];

// Khởi tạo khi trang được tải
document.addEventListener('DOMContentLoaded', function() {
    try {
        console.log(' Khởi tạo trang Drugs...');
        
        // Kiểm tra authentication
        checkAuthentication();
        
        // Load dữ liệu ban đầu
        loadInitialData();
        
        // Setup event listeners
        setupEventListeners();
        
        // Load search history
        loadSearchHistory();
        
        // Khôi phục kết quả tìm kiếm cuối cùng nếu có
        restoreLastSearchResults();
        
        // Kiểm tra xem có thuốc được gợi ý từ trang predict không
        const suggestedDrug = localStorage.getItem('searchDrug');
        if (suggestedDrug) {
            console.log(` Tìm kiếm thuốc được gợi ý: ${suggestedDrug}`);
            // Điền vào search box
            const searchInput = document.getElementById('drugName');
            if (searchInput) {
                searchInput.value = suggestedDrug;
            }
            // Tự động tìm kiếm
            setTimeout(() => {
                if (typeof searchDrug === 'function') {
                    searchDrug(suggestedDrug);
                }
            }, 500);
            // Xóa khỏi localStorage
            localStorage.removeItem('searchDrug');
        }
        
        // Kiểm tra URL parameter cho drug name
        const urlParams = new URLSearchParams(window.location.search);
        const drugFromUrl = urlParams.get('drug');
        if (drugFromUrl) {
            console.log(` Tìm kiếm thuốc từ URL: ${drugFromUrl}`);
            // Điền vào search box
            const searchInput = document.getElementById('drugName');
            if (searchInput) {
                searchInput.value = drugFromUrl;
            }
            // Tự động tìm kiếm
            setTimeout(() => {
                if (typeof searchDrug === 'function') {
                    searchDrug(drugFromUrl);
                }
            }, 500);
        }
        
        console.log(' Drugs page initialized successfully');
    } catch (error) {
        console.error(' Lỗi khi khởi tạo trang Drugs:', error);
        // Hiển thị thông báo lỗi cho user
        const alertContainer = document.getElementById('alertContainer');
        if (alertContainer) {
            alertContainer.innerHTML = `
                <div class="alert alert-danger alert-dismissible fade show" role="alert">
                    <i class="fas fa-exclamation-triangle me-2"></i>
                    <strong>Lỗi:</strong> Có lỗi xảy ra khi tải trang. Vui lòng refresh lại trang hoặc liên hệ hỗ trợ.
                    <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
                </div>
            `;
        }
    }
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
            console.log(` User authenticated: ${user.name || user.username} (${user.role})`);
        } catch (error) {
            console.error('Error parsing user data:', error);
        }
    } else {
        console.log(' User authenticated');
    }
}

/**
 * Load dữ liệu ban đầu
 */
async function loadInitialData() {
    try {
        console.log(' Loading initial data...');
        
        // Popular drugs section đã được xóa
        console.log(' Popular drugs section removed');
        
        console.log(' Initial data loaded successfully');
    } catch (error) {
        console.error(' Error loading initial data:', error);
        // Không cần fallback vì popular drugs đã được xóa
        console.log('ℹ Initial data loading completed');
    }
}

/**
 * Khôi phục kết quả tìm kiếm cuối cùng từ localStorage
 */
function restoreLastSearchResults() {
    try {
        const savedResults = localStorage.getItem('lastSearchResults');
        const savedQuery = localStorage.getItem('lastSearchQuery');
        
        if (savedResults && savedQuery) {
            const results = JSON.parse(savedResults);
            currentSearchResults = results;
            
            console.log(` Restoring ${results.length} search results for: ${savedQuery}`);
            
            // Hiển thị lại kết quả tìm kiếm
            displaySearchResults(results);
            
            // Điền lại search box
            const searchInput = document.getElementById('drugName');
            if (searchInput) {
                searchInput.value = savedQuery;
            }
            
            // Hiển thị section kết quả
            const resultsSection = document.getElementById('searchResultsSection');
            if (resultsSection) {
                resultsSection.classList.remove('d-none');
            }
            
            console.log(' Last search results restored');
        }
    } catch (error) {
        console.warn(' Could not restore last search results:', error);
    }
}

// Popular drugs functions đã được xóa

/**
 * Load lịch sử tìm kiếm
 */
async function loadSearchHistory() {
    try {
        console.log(' Loading search history...');
        
        const response = await simpleFetch('/api/drugs/history');
        const data = await response.json();
        
        if (data.success) {
            searchHistory = data.data.history;
            displaySearchHistory();
            console.log(` Loaded ${searchHistory.length} search history items`);
        } else {
            throw new Error(data.error || 'Failed to load search history');
        }
    } catch (error) {
        console.error(' Error loading search history:', error);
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
        console.log(' Loaded search history from storage');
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
    console.log(' Search history displayed');
}

/**
 * Setup event listeners
 */
function setupEventListeners() {
    console.log(' Setting up event listeners...');
    
    // Drug search form submission
    const drugSearchForm = document.getElementById('drugSearchForm');
    if (drugSearchForm) {
        drugSearchForm.addEventListener('submit', handleDrugSearch);
    }
    
    // Interaction form submission - DISABLED (now redirects to new page)
    // const interactionForm = document.getElementById('interactionForm');
    // if (interactionForm) {
    //     interactionForm.addEventListener('submit', handleInteractionCheck);
    // }
    
    console.log(' Event listeners setup complete');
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
        
        console.log(' Searching for drug:', drugName, 'Type:', searchType);
        
        // Show loading
        showLoading(true);
        
        // Gửi request tìm kiếm
        const response = await simpleFetch(`/api/drugs/search/${encodeURIComponent(drugName)}`);
        
        const data = await response.json();
        
        if (data.success) {
            currentSearchResults = data.data.results;
            displaySearchResults(currentSearchResults);
            
            // Lưu kết quả tìm kiếm và query để khôi phục khi quay lại trang
            localStorage.setItem('lastSearchResults', JSON.stringify(currentSearchResults));
            localStorage.setItem('lastSearchQuery', drugName);
            
            // Thêm vào lịch sử tìm kiếm
            addToSearchHistory(drugName);
            // Đồng bộ lịch sử lên server
            try {
                fetch('/api/drugs/history', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ query: drugName, resultCount: currentSearchResults.length })
                }).catch(err => console.warn('Could not sync history to server:', err));
            } catch (e) {
                console.warn('Could not sync history to server:', e);
            }
            
            // Hiển thị section kết quả
            const resultsSection = document.getElementById('searchResultsSection');
            if (resultsSection) {
                resultsSection.classList.remove('d-none');
                // Scroll đến kết quả
                setTimeout(() => {
                    resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }, 100);
            }
            
            console.log(` Found ${currentSearchResults.length} results`);
        } else {
            throw new Error(data.error || 'Failed to search drugs');
        }
        
    } catch (error) {
        console.error(' Error searching drugs:', error);
        showAlert(`Lỗi khi tìm kiếm thuốc: ${error.message}`, 'danger');
    } finally {
        showLoading(false);
    }
}

/**
 * Hiển thị kết quả tìm kiếm - Tối ưu cho MOBILE với COLLAPSE và THÔNG TIN CHI TIẾT
 */
function displaySearchResults(results) {
    const searchResults = document.getElementById('searchResults');
    if (!searchResults) return;
    
    if (results.length === 0) {
        searchResults.innerHTML = `
            <div class="text-center text-muted py-4">
                <i class="fas fa-search fa-3x mb-3"></i>
                <h5>Không tìm thấy kết quả</h5>
                <p>Vui lòng thử với từ khóa khác hoặc kiểm tra chính tả</p>
                <div class="mt-3">
                    <button class="btn btn-outline-primary" onclick="showPopularDrugs()">
                        <i class="fas fa-star me-2"></i>Xem thuốc phổ biến
                    </button>
                </div>
            </div>
        `;
        return;
    }
    
    // Thêm cảnh báo chung
    let resultsHTML = `
        <div class="alert alert-warning alert-dismissible fade show mb-3" role="alert" style="border-left: 4px solid #ff9800;">
            <div class="d-flex align-items-start">
                <i class="fas fa-exclamation-triangle me-3 mt-1 text-warning" style="font-size: 1.2em;"></i>
                <div>
                    <strong style="font-size: 1.05em;"> THÔNG TIN THAM KHẢO</strong>
                    <p class="mb-0 mt-2" style="line-height: 1.6;">
                        Thông tin dưới đây chỉ dùng cho mục đích <strong>tham khảo và giáo dục</strong>.<br>
                        <strong style="color: #d32f2f;"> TRƯỚC KHI SỬ DỤNG BẤT KỲ THUỐC NÀO, PHẢI TƯ VẤN VỚI BÁC SĨ HOẶC DƯỢC SĨ.</strong><br>
                        Không tự ý dùng thuốc kháng sinh hoặc thuốc theo toa.
                    </p>
                </div>
                <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
            </div>
        </div>
    `;

    // Tạo HTML cho kết quả tìm kiếm - LAYOUT ĐƠN GIẢN
    resultsHTML += results.map((drug, index) => {
        const collapseId = `collapse-${index}`;
        
        return `
        <div class="search-result-card">
            <!-- Header với tên thuốc -->
            <div class="search-result-header" data-bs-toggle="collapse" data-bs-target="#${collapseId}">
                <div class="d-flex justify-content-between align-items-center">
                    <div>
                        <h5 class="drug-name">
                            <i class="fas fa-pills me-2"></i>
                            ${drug.name || 'N/A'}
                        </h5>
                        <small class="text-muted">
                            <i class="fas fa-chevron-down me-1"></i>Click để xem chi tiết
                        </small>
                    </div>
                    <div class="d-flex align-items-center gap-2">
                        <span class="drug-category-badge">${drug.category || 'Khác'}</span>
                        <button class="btn btn-sm btn-success" onclick="viewDrugDetailByName('${drug.name.replace(/'/g, "\\'")}'); event.stopPropagation();" title="Xem chi tiết thuốc">
                            <i class="fas fa-eye me-1"></i>Chi tiết
                        </button>
                        <button class="btn btn-sm btn-outline-primary" onclick="saveDrugInfo('${drug.name.replace(/'/g, "\\'")}'); event.stopPropagation();" title="Lưu thuốc">
                            <i class="fas fa-bookmark"></i>
                        </button>
                    </div>
                </div>
            </div>

            <!-- Nội dung - COLLAPSE -->
            <div class="collapse" id="${collapseId}">
                <div class="accordion-body">
                    <!-- Mô tả chi tiết -->
                    <div class="drug-info-section basic">
                        <div class="drug-detail-row">
                            <div class="drug-detail-label">Mô tả thuốc</div>
                            <div class="drug-detail-value">${drug.description || 'Không có mô tả'}</div>
                        </div>
                    </div>

                    <!-- Thông tin cơ bản -->
                    <div class="drug-info-section basic">
                        <div class="drug-detail-row">
                            <div class="drug-detail-label">Tên thương mại</div>
                            <div class="drug-detail-value">${drug.brandName || drug.name || 'N/A'}</div>
                        </div>
                        <div class="drug-detail-row">
                            <div class="drug-detail-label">Hoạt chất chính</div>
                            <div class="drug-detail-value">${drug.active_ingredient || drug.genericName || 'N/A'}</div>
                        </div>
                        <div class="drug-detail-row">
                            <div class="drug-detail-label">Nhà sản xuất</div>
                            <div class="drug-detail-value">${drug.manufacturer || 'N/A'}</div>
                        </div>
                        <div class="drug-detail-row">
                            <div class="drug-detail-label">Phân loại</div>
                            <div class="drug-detail-value">
                                <span class="drug-category-badge">${drug.category || 'Khác'}</span>
                            </div>
                        </div>
                    </div>

                    <!-- Liều lượng -->
                    <div class="drug-info-section dosage">
                        <div class="drug-detail-row">
                            <div class="drug-detail-label">Liều lượng khuyến cáo</div>
                            <div class="drug-detail-value">${drug.dosage || 'Theo hướng dẫn bác sĩ'}</div>
                        </div>
                        <div class="drug-detail-row">
                            <div class="drug-detail-label">Thời gian dùng</div>
                            <div class="drug-detail-value">${drug.timing || 'Theo chỉ định bác sĩ'}</div>
                        </div>
                        <div class="drug-detail-row">
                            <div class="drug-detail-label">Cách dùng</div>
                            <div class="drug-detail-value">${drug.administration || 'Uống với nước, theo hướng dẫn bác sĩ'}</div>
                        </div>
                        <div class="alert alert-warning mt-2 mb-0">
                            <i class="fas fa-exclamation-triangle me-2"></i>
                            <strong> QUAN TRỌNG:</strong> Thông tin chỉ mang tính tham khảo. Luôn tuân theo đơn thuốc của bác sĩ!
                        </div>
                    </div>

                    <!-- Công dụng -->
                    <div class="drug-info-section indications">
                        <div class="drug-detail-row">
                            <div class="drug-detail-label">Chỉ định chính</div>
                            <div class="drug-detail-value">${drug.indications || drug.uses || 'Xem hướng dẫn bác sĩ'}</div>
                        </div>
                        <div class="drug-detail-row">
                            <div class="drug-detail-label">Cơ chế tác dụng</div>
                            <div class="drug-detail-value">${drug.mechanism || 'Tác dụng theo cơ chế dược lý'}</div>
                        </div>
                        <div class="drug-detail-row">
                            <div class="drug-detail-label">Thời gian tác dụng</div>
                            <div class="drug-detail-value">${drug.duration || 'Theo đặc tính dược động học'}</div>
                        </div>
                    </div>

                    <!-- Chống chỉ định -->
                    <div class="drug-info-section contraindications">
                        <div class="drug-detail-row">
                            <div class="drug-detail-label">Ai không được dùng</div>
                            <div class="drug-detail-value">${drug.contraindications || 'Xem hướng dẫn bác sĩ'}</div>
                        </div>
                    </div>

                    <!-- Tác dụng phụ -->
                    <div class="drug-info-section side-effects">
                        <div class="drug-detail-row">
                            <div class="drug-detail-label">Tác dụng phụ thường gặp</div>
                            <div class="drug-detail-value">${drug.side_effects || 'Thường ít tác dụng phụ'}</div>
                        </div>
                        <div class="drug-detail-row">
                            <div class="drug-detail-label">Tác dụng phụ nghiêm trọng</div>
                            <div class="drug-detail-value">${drug.serious_side_effects || 'Hiếm gặp, cần theo dõi'}</div>
                        </div>
                        <div class="drug-detail-row">
                            <div class="drug-detail-label">Theo dõi</div>
                            <div class="drug-detail-value">${drug.monitoring || 'Theo dõi các triệu chứng bất thường'}</div>
                        </div>
                        <div class="alert alert-warning mt-2 mb-0">
                            <i class="fas fa-exclamation-triangle me-2"></i>
                            <strong> LƯU Ý:</strong> Nếu gặp tác dụng phụ nghiêm trọng, ngừng thuốc và liên hệ bác sĩ ngay!
                        </div>
                    </div>

                    <!-- Tương tác thuốc -->
                    <div class="drug-info-section interactions">
                        <div class="drug-detail-row">
                            <div class="drug-detail-label">Tương tác với thuốc khác</div>
                            <div class="drug-detail-value">${drug.interactions || 'Không có tương tác chính'}</div>
                        </div>
                        <div class="drug-detail-row">
                            <div class="drug-detail-label">Tương tác với rượu</div>
                            <div class="drug-detail-value">${drug.alcohol_interaction || 'Tránh uống rượu khi dùng thuốc'}</div>
                        </div>
                        <div class="drug-detail-row">
                            <div class="drug-detail-label">Tương tác với thực phẩm</div>
                            <div class="drug-detail-value">${drug.food_interaction || 'Có thể uống cùng hoặc tránh thức ăn'}</div>
                        </div>
                    </div>

                    <!-- Cảnh báo đặc biệt -->
                    ${drug.precautions ? `
                        <div class="drug-info-section contraindications">
                            <div class="drug-detail-row">
                                <div class="drug-detail-label">Cảnh báo đặc biệt</div>
                                <div class="drug-detail-value">${drug.precautions}</div>
                            </div>
                        </div>
                    ` : ''}

                    <!-- Thông tin thai kỳ và cho con bú -->
                    <div class="drug-info-section pregnancy">
                        <div class="drug-detail-row">
                            <div class="drug-detail-label">Sử dụng trong thai kỳ</div>
                            <div class="drug-detail-value">${drug.pregnancy_lactation || drug.pregnancy || 'Cần tư vấn bác sĩ trước khi sử dụng'}</div>
                        </div>
                        <div class="drug-detail-row">
                            <div class="drug-detail-label">Sử dụng khi cho con bú</div>
                            <div class="drug-detail-value">${drug.lactation || 'Cần tư vấn bác sĩ trước khi sử dụng'}</div>
                        </div>
                        <div class="alert alert-danger mt-2 mb-0">
                            <i class="fas fa-exclamation-triangle me-2"></i>
                            <strong> QUAN TRỌNG:</strong> Phụ nữ có thai hoặc cho con bú cần tư vấn bác sĩ trước khi sử dụng!
                        </div>
                    </div>

                    <!-- Bảo quản -->
                    <div class="drug-info-section storage">
                        <div class="drug-detail-row">
                            <div class="drug-detail-label">Điều kiện bảo quản</div>
                            <div class="drug-detail-value">${drug.storage || 'Bảo quản ở nhiệt độ phòng, nơi khô ráo'}</div>
                        </div>
                        <div class="drug-detail-row">
                            <div class="drug-detail-label">Hạn sử dụng</div>
                            <div class="drug-detail-value">${drug.expiry || 'Xem trên bao bì thuốc'}</div>
                        </div>
                        <div class="drug-detail-row">
                            <div class="drug-detail-label">Lưu ý bảo quản</div>
                            <div class="drug-detail-value">${drug.storage_notes || 'Tránh ánh sáng trực tiếp, ẩm ướt'}</div>
                        </div>
                    </div>

                    <!-- Thông tin nguồn -->
                    <div class="mb-3" style="background-color: ${drug.source === 'gemini_ai' ? '#fff3cd' : '#e8f5e9'}; padding: 12px; border-radius: 8px; border-left: 4px solid ${drug.source === 'gemini_ai' ? '#ff9800' : '#4caf50'};">
                        <div class="row">
                            <div class="col-6">
                                <strong style="color: ${drug.source === 'gemini_ai' ? '#f57f17' : '#2e7d32'}; font-size: 0.9em;"> Nguồn thông tin:</strong>
                                <div style="color: ${drug.source === 'gemini_ai' ? '#f57f17' : '#2e7d32'}; font-size: 0.85em;">
                                    ${drug.source === 'gemini_ai' ? ' Thông tin từ AI (không có trong hệ thống)' : ' Cơ sở dữ liệu chính thức'}
                                </div>
                            </div>
                            <div class="col-6">
                                <strong style="color: ${drug.source === 'gemini_ai' ? '#f57f17' : '#2e7d32'}; font-size: 0.9em;"> Trạng thái:</strong>
                                <div style="color: ${drug.source === 'gemini_ai' ? '#f57f17' : '#2e7d32'}; font-size: 0.85em;">
                                    ${drug.status === 'not_in_database' ? ' Không có trong kho' : drug.status === 'in_stock' ? ' Có sẵn' : ' Không xác định'}
                                </div>
                            </div>
                        </div>
                        ${drug.source === 'gemini_ai' ? `
                            <div style="background-color: rgba(255, 152, 0, 0.1); padding: 8px; margin-top: 8px; border-radius: 4px; border-left: 2px solid #ff9800;">
                                <small style="color: #f57f17;">
                                    <i class="fas fa-info-circle me-1"></i>
                                    <strong>Lưu ý:</strong> Thuốc này không có trong cơ sở dữ liệu của hệ thống. Thông tin được cung cấp bởi AI và cần được xác nhận với bác sĩ hoặc nhà thuốc trước khi sử dụng.
                                </small>
                            </div>
                        ` : ''}
                    </div>

                    <!-- Nút hành động -->
                    <div class="drug-action-buttons">
                        <button class="drug-action-btn success" onclick="viewDrugDetailByName('${drug.name.replace(/'/g, "\\'")}')">
                            <i class="fas fa-eye me-2"></i>Xem chi tiết
                        </button>
                        <button class="drug-action-btn danger" onclick="contactDoctor('${drug.name.replace(/'/g, "\\'")}')">
                            <i class="fas fa-user-md me-2"></i>Liên hệ BS
                        </button>
                        <button class="drug-action-btn info" onclick="shareDrugInfo('${drug.name.replace(/'/g, "\\'")}')">
                            <i class="fas fa-share me-2"></i>Chia sẻ
                        </button>
                    </div>
                </div>
            </div>
        </div>
        `;
    }).join('');
    
    searchResults.innerHTML = resultsHTML;
    console.log(' Search results displayed with collapse sections - mobile optimized');
}

/**
 * Liên hệ bác sĩ để tư vấn
 */
function contactDoctor(drugName) {
    try {
        console.log(' Contacting doctor for:', drugName);
        
        // Lưu tên thuốc vào localStorage để trang calendar biết
        localStorage.setItem('consultationDrug', drugName);
        
        // Sử dụng window.location.assign thay vì href để cho phép back button hoạt động
        // Nhưng trước tiên lưu search results hiện tại
        localStorage.setItem('lastSearchResults', JSON.stringify(currentSearchResults));
        
        const searchInput = document.getElementById('drugName');
        if (searchInput) {
            localStorage.setItem('lastSearchQuery', searchInput.value);
        }
        
        showAlert(`Chuyển đến trang đặt lịch tư vấn về thuốc ${drugName}`, 'info');
        
        // Redirect đến trang calendar - Sử dụng href để lưu trong history
        window.location.href = `calendar.html?drug=${encodeURIComponent(drugName)}&action=book&from=drugs`;
        
    } catch (error) {
        console.error(' Error contacting doctor:', error);
        showAlert('Lỗi khi liên hệ bác sĩ', 'danger');
    }
}

/**
 * Xem chi tiết thuốc theo index
 */
function viewDrugDetail(index) {
    try {
        console.log(' Viewing drug detail:', index);
        
        const drug = currentSearchResults[index];
        if (!drug) {
            throw new Error('Không tìm thấy thông tin thuốc');
        }
        
        // Mở trang chi tiết riêng thay vì modal
        viewDrugDetailByName(drug.name);
        
    } catch (error) {
        console.error(' Error viewing drug detail:', error);
        showAlert('Không thể xem chi tiết thuốc', 'danger');
    }
}

/**
 * Xem chi tiết thuốc theo tên (hỗ trợ cả thuốc từ nguồn bên ngoài)
 */
function viewDrugDetailByName(drugName) {
    try {
        console.log(' Viewing drug detail for:', drugName);
        
        if (!drugName) {
            throw new Error('Không tìm thấy tên thuốc');
        }
        
        // Lưu kết quả tìm kiếm hiện tại để khôi phục khi quay lại
        localStorage.setItem('lastSearchResults', JSON.stringify(currentSearchResults));
        const searchInput = document.getElementById('drugName');
        if (searchInput) {
            localStorage.setItem('lastSearchQuery', searchInput.value);
        }
        
        // Mở trang chi tiết - sẽ tự động tìm kiếm lại từ tất cả nguồn (database, OpenFDA, Gemini, Google)
        window.location.href = `drug-detail.html?name=${encodeURIComponent(drugName)}`;
        
    } catch (error) {
        console.error(' Error viewing drug detail by name:', error);
        showAlert('Không thể xem chi tiết thuốc: ' + error.message, 'danger');
    }
}

/**
 * Kiểm tra tương tác thuốc
 */
// eslint-disable-next-line no-unused-vars
async function handleInteractionCheck(event) {
    event.preventDefault();
    
    try {
        const drug1 = document.getElementById('drug1').value.trim();
        const drug2 = document.getElementById('drug2').value.trim();
        
        if (!drug1 || !drug2) {
            showAlert('Vui lòng nhập đầy đủ tên hai loại thuốc', 'warning');
            return;
        }
        
        console.log(' Checking drug interactions:', drug1, 'vs', drug2);
        
        // Show loading
        showLoading(true);
        
        // Gửi request kiểm tra tương tác cho cả 2 thuốc
        const response1 = await simpleFetch(`/api/drugs/interactions/${encodeURIComponent(drug1)}`);
        const response2 = await simpleFetch(`/api/drugs/interactions/${encodeURIComponent(drug2)}`);
        
        const data1 = await response1.json();
        const data2 = await response2.json();
        
        if (data1.success && data2.success) {
            // Kết hợp kết quả tương tác
            const allInteractions = [
                ...(data1.data.interactions || []),
                ...(data2.data.interactions || [])
            ];
            
            displayInteractionResults({
                drug1: drug1,
                drug2: drug2,
                interactions: allInteractions,
                severity: allInteractions.length > 0 ? 'warning' : 'info',
                description: allInteractions.length > 0 
                    ? `Tìm thấy ${allInteractions.length} tương tác tiềm tàng` 
                    : 'Không tìm thấy tương tác đáng lưu ý giữa hai loại thuốc này'
            });
            console.log(' Drug interactions checked');
        } else {
            throw new Error('Failed to check interactions');
        }
        
    } catch (error) {
        console.error(' Error checking drug interactions:', error);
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
    
    const severity = interactions.severity || 'info';
    
    if (severity === 'danger' || severity === 'major') {
        alertClass = 'danger';
        alertIcon = 'fas fa-exclamation-triangle';
        alertTitle = 'Cảnh báo tương tác nghiêm trọng';
    } else if (severity === 'warning' || severity === 'moderate') {
        alertClass = 'warning';
        alertIcon = 'fas fa-exclamation-triangle';
        alertTitle = 'Cảnh báo tương tác vừa phải';
    }
    
    let interactionDetails = '';
    if (interactions.interactions && interactions.interactions.length > 0) {
        interactionDetails = '<div class="mt-2"><strong>Chi tiết tương tác:</strong><ul class="mt-2">';
        interactions.interactions.forEach(interaction => {
            interactionDetails += `<li>${interaction.interaction || interaction}</li>`;
        });
        interactionDetails += '</ul></div>';
    }
    
    const alertHTML = `
        <div class="alert alert-${alertClass} alert-dismissible fade show" role="alert">
            <h6><i class="${alertIcon} me-2"></i>${alertTitle}</h6>
            <p><strong>Thuốc 1:</strong> ${interactions.drug1 || 'N/A'}</p>
            <p><strong>Thuốc 2:</strong> ${interactions.drug2 || 'N/A'}</p>
            <p><strong>Mô tả:</strong> ${interactions.description || 'Không có thông tin chi tiết'}</p>
            ${interactionDetails}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        </div>
    `;
    
    alertContainer.insertAdjacentHTML('beforeend', alertHTML);
    console.log(' Interaction results displayed');
}

/**
 * Tìm kiếm thuốc theo danh mục với Gemini AI
 */
async function searchByCategory(category) {
    try {
        console.log(' Searching by category:', category);
        showLoading(true);
        
        // Mapping category names
        const categoryNames = {
            'cardiovascular': 'Tim mạch',
            'respiratory': 'Hô hấp', 
            'neurological': 'Thần kinh',
            'musculoskeletal': 'Xương khớp',
            'gastrointestinal': 'Tiêu hóa',
            'endocrine': 'Nội tiết',
            'dermatology': 'Da liễu',
            'ophthalmology': 'Mắt',
            'ent': 'Tai mũi họng',
            'gynecology': 'Sản phụ khoa',
            'pediatrics': 'Nhi khoa',
            'oncology': 'Ung thư',
            'psychiatry': 'Tâm thần'
        };
        
        const categoryName = categoryNames[category] || category;
        
        // Gọi API với Gemini AI
        const response = await simpleFetch(`/api/drugs/category/${category}?ai=true`);
        const data = await response.json();
        
        if (data.success) {
            const drugs = data.data.drugs;
            currentSearchResults = drugs;
            displaySearchResults(drugs);
            
            // Hiển thị section kết quả
            const resultsSection = document.getElementById('searchResultsSection');
            if (resultsSection) {
                resultsSection.classList.remove('d-none');
                // Scroll đến kết quả
                setTimeout(() => {
                    resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }, 100);
            }
            
            showAlert(`Tìm thấy ${drugs.length} loại thuốc cho danh mục ${categoryName}`, 'success');
            console.log(` Found ${drugs.length} drugs for category ${categoryName}`);
        } else {
            throw new Error(data.error || 'Failed to search by category');
        }
    } catch (error) {
        console.error(' Error searching by category:', error);
        showAlert(`Lỗi khi tìm kiếm theo danh mục: ${error.message}`, 'danger');
    } finally {
        showLoading(false);
    }
}

/**
 * Tìm kiếm thuốc (được gọi từ nút hoặc từ trang khác)
 */
async function searchDrug(drugName) {
    console.log(' Searching drug:', drugName);
    
    // Điền tên thuốc vào input
    const drugNameInput = document.getElementById('drugName');
    if (drugNameInput) {
        drugNameInput.value = drugName;
    }
    
    try {
        // Show loading
        showLoading(true);
        
        // Gửi request tìm kiếm
        const response = await simpleFetch(`/api/drugs/search/${encodeURIComponent(drugName)}`);
        
        const data = await response.json();
        
        if (data.success) {
            currentSearchResults = data.data.results;
            displaySearchResults(currentSearchResults);
            
            // Thêm vào lịch sử tìm kiếm
            addToSearchHistory(drugName);
            
            // Hiển thị section kết quả
            const resultsSection = document.getElementById('searchResultsSection');
            if (resultsSection) {
                resultsSection.classList.remove('d-none');
                // Scroll đến kết quả
                resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
            
            console.log(` Found ${currentSearchResults.length} results for "${drugName}"`);
            
            if (currentSearchResults.length > 0) {
                showAlert(`Tìm thấy ${currentSearchResults.length} kết quả cho "${drugName}"`, 'success');
            } else {
                showAlert(`Không tìm thấy kết quả cho "${drugName}"`, 'warning');
            }
        } else {
            throw new Error(data.error || 'Failed to search drugs');
        }
        
    } catch (error) {
        console.error(' Error searching drugs:', error);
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
    
    console.log(' Added to search history:', query);
}

/**
 * Clear search
 */
function clearSearch() {
    console.log(' Clearing search...');
    
    document.getElementById('drugName').value = '';
    const resultsSection = document.getElementById('searchResultsSection');
    if (resultsSection) {
        resultsSection.classList.add('d-none');
    }
    currentSearchResults = [];
    
    showAlert('Đã xóa tìm kiếm', 'info');
}

// showPopularDrugs function đã được xóa

/**
 * Export results
 */
function exportResults() {
    try {
        console.log(' Exporting search results...');
        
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
        console.log(' Search results exported');
        
    } catch (error) {
        console.error(' Error exporting results:', error);
        showAlert('Lỗi khi xuất kết quả', 'danger');
    }
}

/**
 * Print results
 */
function printResults() {
    try {
        console.log(' Printing search results...');
        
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
        console.log(' Search results printed');
        
    } catch (error) {
        console.error(' Error printing results:', error);
        showAlert('Lỗi khi in kết quả', 'danger');
    }
}

/**
 * Clear history
 */
function clearHistory() {
    try {
        console.log(' Clearing search history...');
        
        if (!confirm('Bạn có chắc chắn muốn xóa lịch sử tìm kiếm?')) {
            return;
        }
        
        searchHistory = [];
        localStorage.removeItem('drugSearchHistory');
        displaySearchHistory();
        
        showAlert('Đã xóa lịch sử tìm kiếm', 'success');
        console.log(' Search history cleared');
        
    } catch (error) {
        console.error(' Error clearing history:', error);
        showAlert('Lỗi khi xóa lịch sử', 'danger');
    }
}

/**
 * Save drug info
 */
function saveDrugInfo(drugName) {
    try {
        console.log(' Saving drug info:', drugName);
        
        // Lưu vào localStorage
        const savedDrugs = JSON.parse(localStorage.getItem('savedDrugs') || '[]');
        const drugInfo = {
            name: drugName,
            date: new Date().toISOString(),
            url: window.location.href
        };
        
        // Kiểm tra xem đã lưu chưa
        const exists = savedDrugs.find(drug => drug.name === drugName);
        if (!exists) {
            savedDrugs.push(drugInfo);
            localStorage.setItem('savedDrugs', JSON.stringify(savedDrugs));
            showAlert('Đã lưu thông tin thuốc', 'success');
        } else {
            // Cập nhật thời gian lưu
            const index = savedDrugs.findIndex(drug => drug.name === drugName);
            savedDrugs[index] = drugInfo;
            localStorage.setItem('savedDrugs', JSON.stringify(savedDrugs));
            showAlert('Đã cập nhật thông tin thuốc', 'info');
        }
        
        console.log(' Drug info saved');
        
    } catch (error) {
        console.error(' Error saving drug info:', error);
        showAlert('Lỗi khi lưu thông tin thuốc', 'danger');
    }
}

/**
 * Check drug interactions
 */
function checkDrugInteractions(drugName) {
    console.log(' Checking interactions for:', drugName);
    
    const drug1Input = document.getElementById('drug1');
    if (drug1Input) {
        drug1Input.value = drugName;
        drug1Input.focus();
        showAlert('Vui lòng nhập thuốc thứ hai để kiểm tra tương tác', 'info');
    } else {
        // Nếu không tìm thấy element, redirect về trang drugs
        window.location.href = `drugs.html?drug=${encodeURIComponent(drugName)}`;
        showAlert('Chuyển đến trang tra cứu thuốc để kiểm tra tương tác', 'info');
    }
}

/**
 * Go to drugs page for interaction check
 */
function goToDrugsPage(drugName) {
    console.log(' Redirecting to drugs page for:', drugName);
    window.location.href = `drugs.html?drug=${encodeURIComponent(drugName)}`;
}

/**
 * Share drug information
 */
function shareDrugInfo(drugName) {
    try {
        console.log(' Sharing drug info:', drugName);
        
        // Tìm thuốc trong currentSearchResults hoặc lấy từ global
        let drug = null;
        if (typeof currentSearchResults !== 'undefined' && currentSearchResults) {
            drug = currentSearchResults.find(d => d.name === drugName);
        }
        
        // Nếu không tìm thấy, tạo thông tin cơ bản
        if (!drug) {
            drug = {
                name: drugName,
                description: 'Thông tin thuốc từ Healthcare App',
                dosage: 'Theo hướng dẫn bác sĩ',
                side_effects: 'Thường ít tác dụng phụ'
            };
        }
        
        const shareText = ` Thông tin thuốc: ${drug.name}\n` +
                         ` Mô tả: ${drug.description || 'Không có mô tả'}\n` +
                         ` Liều lượng: ${drug.dosage || 'Theo hướng dẫn bác sĩ'}\n` +
                         ` Tác dụng phụ: ${drug.side_effects || 'Thường ít tác dụng phụ'}\n\n` +
                         ` Nguồn: Healthcare App - Tra cứu thuốc`;
        
        // Lưu thông tin chia sẻ để trang cộng đồng sử dụng
        localStorage.setItem('sharedDrugInfo', JSON.stringify({
            name: drug.name,
            description: drug.description,
            dosage: drug.dosage,
            side_effects: drug.side_effects,
            shareText: shareText,
            timestamp: new Date().toISOString()
        }));
        
        // Tạo modal để lựa chọn nơi chia sẻ
        const shareModal = document.createElement('div');
        shareModal.className = 'modal fade';
        shareModal.id = 'shareModal';
        shareModal.innerHTML = `
            <div class="modal-dialog modal-dialog-centered">
                <div class="modal-content">
                    <div class="modal-header bg-info text-white">
                        <h5 class="modal-title"> Chia sẻ thông tin thuốc</h5>
                        <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <p class="mb-3">Bạn muốn chia sẻ thông tin về <strong>${drug.name}</strong> ở đâu?</p>
                        <div class="d-grid gap-2">
                            <button type="button" class="btn btn-primary" onclick="shareToCommunity('${drugName}')">
                                <i class="fas fa-users me-2"></i>Chia sẻ lên Cộng đồng
                            </button>
                            <button type="button" class="btn btn-secondary" onclick="shareSocialMedia('facebook', '${drugName}')">
                                <i class="fab fa-facebook me-2"></i>Chia sẻ lên Facebook
                            </button>
                            <button type="button" class="btn btn-info" onclick="shareSocialMedia('twitter', '${drugName}')">
                                <i class="fab fa-twitter me-2"></i>Chia sẻ lên Twitter
                            </button>
                            <button type="button" class="btn btn-success" onclick="shareSocialMedia('whatsapp', '${drugName}')">
                                <i class="fab fa-whatsapp me-2"></i>Chia sẻ lên WhatsApp
                            </button>
                            <button type="button" class="btn btn-outline-secondary" onclick="copyToClipboard('${shareText.replace(/'/g, "\\'")}')">
                                <i class="fas fa-copy me-2"></i>Sao chép vào clipboard
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(shareModal);
        const modal = new bootstrap.Modal(shareModal);
        modal.show();
        
        console.log(' Share options displayed');
        
    } catch (error) {
        console.error(' Error sharing drug info:', error);
        showAlert('Lỗi khi chia sẻ thông tin thuốc', 'danger');
    }
}

/**
 * Chia sẻ lên cộng đồng
 */
// eslint-disable-next-line no-unused-vars
function shareToCommunity(drugName) {
    try {
        console.log(' Sharing to community:', drugName);
        
        // Lấy thông tin chia sẻ từ localStorage
        const sharedInfo = JSON.parse(localStorage.getItem('sharedDrugInfo') || '{}');
        
        // Lưu search results hiện tại để khôi phục khi quay lại
        localStorage.setItem('lastSearchResults', JSON.stringify(currentSearchResults));
        const searchInput = document.getElementById('drugName');
        if (searchInput) {
            localStorage.setItem('lastSearchQuery', searchInput.value);
        }
        
        // Chuyển đến trang cộng đồng
        localStorage.setItem('communityPostData', JSON.stringify({
            title: `Thông tin về thuốc: ${drugName}`,
            content: sharedInfo.shareText,
            category: 'drug_info',
            timestamp: new Date().toISOString()
        }));
        
        // Đóng modal chia sẻ
        const modal = bootstrap.Modal.getInstance(document.getElementById('shareModal'));
        if (modal) modal.hide();
        
        showAlert('Chuyển đến trang cộng đồng để chia sẻ...', 'info');
        
        // Redirect đến trang cộng đồng
        setTimeout(() => {
            window.location.href = 'community.html?action=post&type=drug_info&from=drugs';
        }, 500);
        
    } catch (error) {
        console.error(' Error sharing to community:', error);
        showAlert('Lỗi khi chia sẻ lên cộng đồng', 'danger');
    }
}

/**
 * Chia sẻ lên mạng xã hội
 */
// eslint-disable-next-line no-unused-vars
function shareSocialMedia(platform, drugName) {
    try {
        console.log(` Sharing to ${platform}:`, drugName);
        
        const sharedInfo = JSON.parse(localStorage.getItem('sharedDrugInfo') || '{}');
        const shareText = encodeURIComponent(sharedInfo.shareText || `Thông tin thuốc: ${drugName}`);
        const shareUrl = encodeURIComponent(window.location.href);
        
        let shareLink = '';
        
        switch (platform) {
            case 'facebook':
                shareLink = `https://www.facebook.com/sharer/sharer.php?u=${shareUrl}&quote=${shareText}`;
                break;
            case 'twitter':
                shareLink = `https://twitter.com/intent/tweet?text=${shareText}&url=${shareUrl}`;
                break;
            case 'whatsapp':
                shareLink = `https://wa.me/?text=${shareText}%20${shareUrl}`;
                break;
            default:
                showAlert('Nền tảng không được hỗ trợ', 'warning');
                return;
        }
        
        // Đóng modal chia sẻ
        const modal = bootstrap.Modal.getInstance(document.getElementById('shareModal'));
        if (modal) modal.hide();
        
        // Mở link chia sẻ
        window.open(shareLink, '_blank', 'width=600,height=400');
        
        showAlert(`Chia sẻ lên ${platform} thành công!`, 'success');
        
    } catch (error) {
        console.error(` Error sharing to ${platform}:`, error);
        showAlert(`Lỗi khi chia sẻ lên ${platform}`, 'danger');
    }
}

/**
 * Sao chép vào clipboard
 */
// eslint-disable-next-line no-unused-vars
function copyToClipboard(text) {
    try {
        navigator.clipboard.writeText(text).then(() => {
            const modal = bootstrap.Modal.getInstance(document.getElementById('shareModal'));
            if (modal) modal.hide();
            showAlert('Đã sao chép vào clipboard!', 'success');
        });
    } catch (error) {
        console.error(' Error copying to clipboard:', error);
        showAlert('Lỗi khi sao chép', 'danger');
    }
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
// showPopularDrugs export đã được xóa
window.exportResults = exportResults;
window.printResults = printResults;
window.clearHistory = clearHistory;
window.saveDrugInfo = saveDrugInfo;
window.checkDrugInteractions = checkDrugInteractions;
window.viewDrugDetail = viewDrugDetail;
window.viewDrugDetailByName = viewDrugDetailByName;
window.contactDoctor = contactDoctor;
// All drugs exports đã được xóa
window.checkInteractionBetweenDrugs = checkInteractionBetweenDrugs;
window.shareDrugInfo = shareDrugInfo;
window.goToDrugsPage = goToDrugsPage;

// Đảm bảo function được load
console.log(' All drug functions exported to window');

// All drugs event listeners đã được xóa

// Fix scrolling to top
document.addEventListener('DOMContentLoaded', function() {
    // Ensure page can scroll to top
    window.scrollTo(0, 0);
    
    // Add scroll to top functionality
    const scrollToTop = () => {
        window.scrollTo({
            top: 0,
            left: 0,
            behavior: 'smooth'
        });
    };
    
    // Add scroll to top on page load
    setTimeout(scrollToTop, 100);
    
    // Fix any potential scroll issues
    document.body.style.overflow = 'auto';
    document.documentElement.style.overflow = 'auto';
    
    console.log(' Scrolling fixes applied');
});

// loadAllDrugs function đã được xóa

// toggleAllDrugs function đã được xóa

// displayAllDrugsList function đã được xóa

/**
 * Kiểm tra tương tác giữa 2 thuốc với Gemini AI
 */
async function checkInteractionBetweenDrugs() {
    try {
        const drug1 = document.getElementById('drug1').value.trim();
        const drug2 = document.getElementById('drug2').value.trim();
        
        if (!drug1 || !drug2) {
            showAlert('Vui lòng nhập cả hai tên thuốc', 'warning');
            return;
        }
        
        if (drug1.toLowerCase() === drug2.toLowerCase()) {
            showAlert('Vui lòng chọn hai thuốc khác nhau', 'warning');
            return;
        }
        
        console.log(` Checking interaction with Gemini AI: ${drug1} + ${drug2}`);
        showLoading(true);
        
        // Gọi API với Gemini AI
        const response = await simpleFetch('/api/drugs/check-interaction', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ 
                drug1, 
                drug2,
                useGemini: true  // Báo hiệu sử dụng Gemini AI
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            displayInteractionResult(data.data);
            
            // Đảm bảo scroll đến kết quả sau khi hiển thị
            setTimeout(() => {
                scrollToInteractionResult();
            }, 300);
            
            console.log(' Interaction check completed with Gemini AI');
        } else {
            throw new Error(data.error || 'Failed to check interaction');
        }
    } catch (error) {
        console.error(' Error checking interaction:', error);
        
        // Hiển thị thông báo lỗi thân thiện hơn
        let errorMessage = 'Lỗi khi kiểm tra tương tác';
        if (error.message.includes('503') || error.message.includes('overloaded')) {
            errorMessage = 'Gemini AI đang quá tải, vui lòng thử lại sau vài phút';
        } else if (error.message.includes('timeout')) {
            errorMessage = 'Kết nối timeout, vui lòng thử lại';
        } else {
            errorMessage = `Lỗi khi kiểm tra tương tác: ${error.message}`;
        }
        
        showAlert(errorMessage, 'warning');
        
        // Hiển thị kết quả fallback
        displayInteractionResult({
            drug1: document.getElementById('drug1').value.trim(),
            drug2: document.getElementById('drug2').value.trim(),
            interaction: false,
            message: 'Không thể kiểm tra tương tác do lỗi hệ thống. Vui lòng tư vấn bác sĩ trước khi sử dụng kết hợp các loại thuốc.',
            source: 'error'
        });
    } finally {
        showLoading(false);
    }
}

/**
 * Scroll đến kết quả tương tác
 */
function scrollToInteractionResult() {
    const resultSection = document.getElementById('interactionResultSection');
    if (resultSection) {
        // Đảm bảo element đã được hiển thị
        resultSection.classList.remove('d-none');
        
        // Scroll với nhiều cách để đảm bảo hoạt động
        setTimeout(() => {
            // Cách 1: scrollIntoView
            resultSection.scrollIntoView({ 
                behavior: 'smooth', 
                block: 'start',
                inline: 'nearest'
            });
            
            // Cách 2: window.scrollTo (backup)
            setTimeout(() => {
                const rect = resultSection.getBoundingClientRect();
                const offsetTop = window.pageYOffset + rect.top - 100; // Trừ 100px cho navbar
                window.scrollTo({
                    top: offsetTop,
                    behavior: 'smooth'
                });
            }, 100);
        }, 50);
    }
}

/**
 * Hiển thị kết quả kiểm tra tương tác với Gemini AI
 */
function displayInteractionResult(data) {
    const resultSection = document.getElementById('interactionResultSection');
    const resultContainer = document.getElementById('interactionResult');
    
    if (!resultContainer || !resultSection) return;
    
    let resultHTML = '';
    const source = data.source || 'unknown';
    const sourceText = source === 'gemini-ai' ? 'Gemini AI' : 
                      source === 'gemini' ? 'Gemini' : 
                      source === 'database' ? 'Cơ sở dữ liệu' : 
                      source === 'fallback' ? 'Hệ thống' :
                      source === 'error' ? 'Lỗi hệ thống' : 'Không xác định';
    
    if (data.interaction) {
        // Có tương tác
        const bgColor = data.severity === 'high' ? 'danger' : 
                       data.severity === 'moderate' ? 'warning' : 'info';
        const severityText = data.severity === 'high' ? 'CAO' : 
                           data.severity === 'moderate' ? 'TRUNG BÌNH' : 'THẤP';
        
        resultHTML = `
            <div class="alert alert-${bgColor} border-2">
                <h5 class="alert-heading">
                    <i class="fas fa-exclamation-triangle me-2"></i> Cảnh báo tương tác thuốc
                </h5>
                <hr>
                <div class="row">
                    <div class="col-md-6">
                        <p><strong>Thuốc 1:</strong> <span class="badge bg-secondary">${data.drug1}</span></p>
                        <p><strong>Thuốc 2:</strong> <span class="badge bg-secondary">${data.drug2}</span></p>
                    </div>
                    <div class="col-md-6">
                        <p><strong>Mức độ nguy hiểm:</strong> <span class="badge bg-${bgColor}">${severityText}</span></p>
                        <p><strong>Nguồn:</strong> <span class="badge bg-info">${sourceText}</span></p>
                    </div>
                </div>
                <div class="mt-3">
                    <p><strong>Mô tả tương tác:</strong></p>
                    <div class="bg-light p-3 rounded">
                        ${data.description || 'Không có mô tả chi tiết'}
                    </div>
                </div>
                <hr>
                <div class="alert alert-warning mb-0">
                    <i class="fas fa-exclamation-triangle me-2"></i>
                    <strong> QUAN TRỌNG:</strong> Vui lòng tư vấn với bác sĩ hoặc dược sĩ trước khi sử dụng kết hợp những thuốc này. Đừng tự ý thay đổi liều lượng hoặc dừng sử dụng thuốc.
                </div>
            </div>
        `;
    } else {
        // Không có tương tác
        resultHTML = `
            <div class="alert alert-success border-2">
                <h5 class="alert-heading">
                    <i class="fas fa-check-circle me-2"></i> Kết quả kiểm tra tương tác
                </h5>
                <hr>
                <div class="row">
                    <div class="col-md-6">
                        <p><strong>Thuốc 1:</strong> <span class="badge bg-secondary">${data.drug1}</span></p>
                        <p><strong>Thuốc 2:</strong> <span class="badge bg-secondary">${data.drug2}</span></p>
                    </div>
                    <div class="col-md-6">
                        <p><strong>Nguồn kiểm tra:</strong> <span class="badge bg-info">${sourceText}</span></p>
                    </div>
                </div>
                <div class="mt-3">
                    <p class="mb-0"><strong> Không tìm thấy tương tác tiêu cực giữa hai thuốc này</strong></p>
                    ${data.message ? `<p class="text-muted mt-2"><small>${data.message}</small></p>` : ''}
                </div>
                <hr>
                <div class="alert alert-info mb-0">
                    <i class="fas fa-info-circle me-2"></i>
                    <strong> Lưu ý:</strong> Kết quả này chỉ mang tính tham khảo. Vẫn nên tư vấn với bác sĩ trước khi sử dụng kết hợp các loại thuốc.
                </div>
            </div>
        `;
    }
    
    resultContainer.innerHTML = resultHTML;
    resultSection.classList.remove('d-none');
    
    // Sử dụng function helper để scroll
    scrollToInteractionResult();
    
    console.log(` Interaction result displayed - Source: ${sourceText}`);
}

/**
 * Helper function để gọi API với authentication
 */
// eslint-disable-next-line no-unused-vars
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

/**
 * Fetch API không cần authentication
 */
async function simpleFetch(url, options = {}) {
    const headers = {
        'Content-Type': 'application/json',
        ...options.headers
    };
    
    const fetchOptions = {
        ...options,
        headers
    };
    
    return fetch(url, fetchOptions);
}
