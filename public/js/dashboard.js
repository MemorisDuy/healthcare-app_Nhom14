/**
 * DASHBOARD JAVASCRIPT
 * Xử lý logic cho trang dashboard
 * Tác giả: Nguyễn Ngọc Duy
 * Phiên bản: 2.0 - Modern UI
 */

// Biến toàn cục
let dashboardData = null;
let isDataLoaded = false;
let predictionChart = null;

// Khởi tạo khi trang được tải
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 Khởi tạo Dashboard Module');
    
    // Kiểm tra nếu đang trong quá trình redirect để tránh infinite loop
    if (sessionStorage.getItem('redirecting') === 'true') {
        sessionStorage.removeItem('redirecting');
    }
    
    // Kiểm tra authentication
    if (!isAuthenticated()) {
        console.log('❌ User chưa đăng nhập, chuyển hướng...');
        sessionStorage.removeItem('redirecting');
        window.location.href = 'index.html';
        return;
    }
    
    console.log('✅ User đã xác thực, tiếp tục load dashboard...');
    
    // Thiết lập event listeners
    setupEventListeners();
    
    // Load dashboard data
    loadDashboardData();
    
    // Cập nhật UI
    updateUserInterface();
    
    // Khởi tạo chart
    initializeChart();
});

/**
 * Thiết lập các event listeners
 */
function setupEventListeners() {
    console.log('🎯 Thiết lập dashboard event listeners...');
    
    // Refresh button
    const refreshBtn = document.getElementById('refreshBtn');
    if (refreshBtn) {
        refreshBtn.addEventListener('click', loadDashboardData);
    }
    
    // Quick action buttons
    const quickActions = document.querySelectorAll('.quick-action-btn');
    quickActions.forEach(btn => {
        btn.addEventListener('click', handleQuickAction);
    });
    
    // Stats cards click
    const statsCards = document.querySelectorAll('.stats-card');
    statsCards.forEach(card => {
        card.addEventListener('click', handleStatsCardClick);
    });
}

/**
 * Load dashboard data
 */
async function loadDashboardData() {
    console.log('📊 Loading dashboard data...');
    
    // Kiểm tra xem đã load data chưa để tránh infinite loop
    if (isDataLoaded) {
        console.log('ℹ️ Data đã được load, bỏ qua...');
        return;
    }
    
    try {
        // Kiểm tra authentication
        if (typeof getAuthToken !== 'function') {
            console.log('⚠️ Hàm getAuthToken chưa sẵn sàng');
            return;
        }
        
        const token = getAuthToken();
        if (!token) {
            console.log('❌ Không có auth token');
            return;
        }
        
        // Show loading
        showLoading(true);
        
        // Get user profile
        const profileResponse = await fetch('/api/user/profile', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (!profileResponse.ok) {
            // Nếu token hết hạn (401), chuyển về trang xóa token
            if (profileResponse.status === 401) {
                console.error('❌ Token hết hạn, chuyển hướng để đăng nhập lại...');
                localStorage.removeItem('authToken');
                localStorage.removeItem('userData');
                sessionStorage.clear();
                window.location.href = 'clear-expired-token.html';
                return;
            }
            throw new Error('Failed to load profile');
        }
        
        const profileData = await profileResponse.json();
        
        if (profileData.success) {
            dashboardData = profileData.data;
            isDataLoaded = true;
            
            // Update UI with data
            updateDashboardUI();
            
            console.log('✅ Dashboard data loaded successfully');
        } else {
            throw new Error(profileData.error || 'Failed to load dashboard data');
        }
        
    } catch (error) {
        console.error('❌ Lỗi load dashboard data:', error);
        showAlert('Lỗi tải dữ liệu dashboard: ' + error.message, 'danger');
    } finally {
        showLoading(false);
    }
}

/**
 * Update dashboard UI with loaded data
 */
function updateDashboardUI() {
    if (!dashboardData) return;
    
    console.log('🎨 Updating dashboard UI...');
    
    // Update user info
    updateUserInfo();
    
    // Update stats
    updateStats();
    
    // Update recent activities
    updateRecentActivities();
    
    // Update quick actions
    updateQuickActions();
    
    // Update chart
    updateChart();
}

/**
 * Update user information
 */
function updateUserInfo() {
    const userDisplayName = document.getElementById('userDisplayName');
    const userRole = document.getElementById('userRole');
    const userEmail = document.getElementById('userEmail');
    
    if (userDisplayName) {
        userDisplayName.textContent = dashboardData.user.username || 'User';
    }
    
    if (userRole) {
        userRole.textContent = getRoleDisplayName(dashboardData.user.role);
    }
    
    if (userEmail) {
        userEmail.textContent = dashboardData.user.email || '';
    }
}

/**
 * Update statistics
 */
function updateStats() {
    // Update total predictions
    const totalPredictions = document.getElementById('totalPredictions');
    if (totalPredictions) {
        totalPredictions.textContent = dashboardData.stats?.totalPredictions || 0;
    }
    
    // Update total appointments
    const totalAppointments = document.getElementById('totalAppointments');
    if (totalAppointments) {
        totalAppointments.textContent = dashboardData.stats?.totalAppointments || 0;
    }
    
    // Update total chats
    const totalChats = document.getElementById('totalChats');
    if (totalChats) {
        totalChats.textContent = dashboardData.stats?.totalChats || 0;
    }
    
    // Update total drug searches
    const totalDrugSearches = document.getElementById('totalDrugSearches');
    if (totalDrugSearches) {
        totalDrugSearches.textContent = dashboardData.stats?.totalDrugSearches || 0;
    }
}

/**
 * Update recent activities
 */
function updateRecentActivities() {
    const activitiesList = document.getElementById('recentActivity');
    if (!activitiesList) return;
    
    // Mock data nếu không có data thật
    const mockActivities = [
        {
            type: 'prediction',
            title: 'Thực hiện dự đoán bệnh',
            timestamp: new Date(Date.now() - 1000 * 60 * 30).toISOString()
        },
        {
            type: 'appointment',
            title: 'Đặt lịch hẹn với bác sĩ',
            timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString()
        },
        {
            type: 'chat',
            title: 'Chat với AI tư vấn',
            timestamp: new Date(Date.now() - 1000 * 60 * 60 * 4).toISOString()
        }
    ];
    
    const activities = dashboardData.activities || mockActivities;
    
    activitiesList.innerHTML = '';
    
    activities.forEach(activity => {
        const activityItem = document.createElement('div');
        activityItem.className = 'd-flex align-items-center p-3 border-bottom';
        activityItem.innerHTML = `
            <div class="bg-primary rounded-circle d-flex align-items-center justify-content-center me-3" style="width: 40px; height: 40px;">
                <i class="fas fa-${getActivityIcon(activity.type)} text-white"></i>
            </div>
            <div class="flex-grow-1">
                <h6 class="mb-1">${activity.title}</h6>
                <small class="text-muted">${formatTime(activity.timestamp)}</small>
            </div>
        `;
        activitiesList.appendChild(activityItem);
    });
}

/**
 * Update quick actions
 */
function updateQuickActions() {
    const quickActions = document.querySelectorAll('.quick-action-btn');
    
    quickActions.forEach(btn => {
        const action = btn.dataset.action;
        
        // Enable/disable based on user role
        if (action === 'admin' && !isAdmin()) {
            btn.disabled = true;
            btn.classList.add('disabled');
        } else if (action === 'doctor' && !isDoctor()) {
            btn.disabled = true;
            btn.classList.add('disabled');
        }
    });
}

/**
 * Initialize chart
 */
function initializeChart() {
    const ctx = document.getElementById('predictionChart');
    if (!ctx) return;
    
    predictionChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'],
            datasets: [{
                label: 'Số lần dự đoán',
                data: [12, 19, 3, 5, 2, 3, 8],
                borderColor: '#2563eb',
                backgroundColor: 'rgba(37, 99, 235, 0.1)',
                tension: 0.4,
                fill: true
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: {
                        color: 'rgba(0, 0, 0, 0.1)'
                    }
                },
                x: {
                    grid: {
                        display: false
                    }
                }
            }
        }
    });
}

/**
 * Update chart with real data
 */
function updateChart() {
    if (!predictionChart) return;
    
    // Mock data - thay thế bằng data thật từ API
    const chartData = dashboardData.chartData || {
        labels: ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'],
        data: [12, 19, 3, 5, 2, 3, 8]
    };
    
    predictionChart.data.labels = chartData.labels;
    predictionChart.data.datasets[0].data = chartData.data;
    predictionChart.update();
}

/**
 * Handle quick action button clicks
 */
function handleQuickAction(event) {
    const action = event.currentTarget.dataset.action;
    
    console.log('⚡ Quick action:', action);
    
    switch (action) {
        case 'predict':
            window.location.href = 'predict.html';
            break;
        case 'chat':
            window.location.href = 'chat.html';
            break;
        case 'calendar':
            window.location.href = 'calendar.html';
            break;
        case 'drugs':
            window.location.href = 'drugs.html';
            break;
        case 'admin':
            if (isAdmin()) {
                window.location.href = 'admin.html';
            } else {
                showAlert('Bạn không có quyền truy cập trang admin', 'warning');
            }
            break;
        default:
            console.log('Unknown action:', action);
    }
}

/**
 * Handle stats card clicks
 */
function handleStatsCardClick(event) {
    const cardType = event.currentTarget.dataset.type;
    
    console.log('📊 Stats card clicked:', cardType);
    
    switch (cardType) {
        case 'users':
            if (isAdmin()) {
                window.location.href = 'admin.html#users';
            }
            break;
        case 'appointments':
            window.location.href = 'calendar.html';
            break;
        case 'diseases':
            if (isAdmin()) {
                window.location.href = 'admin.html#diseases';
            }
            break;
        case 'predictions':
            window.location.href = 'predict.html';
            break;
    }
}

/**
 * Get role display name
 */
function getRoleDisplayName(role) {
    const roleNames = {
        'admin': 'Quản trị viên',
        'doctor': 'Bác sĩ',
        'patient': 'Bệnh nhân'
    };
    return roleNames[role] || role;
}

/**
 * Get activity icon
 */
function getActivityIcon(type) {
    const icons = {
        'login': 'sign-in-alt',
        'logout': 'sign-out-alt',
        'appointment': 'calendar',
        'prediction': 'brain',
        'chat': 'comments',
        'admin': 'cog'
    };
    return icons[type] || 'info-circle';
}

/**
 * Format timestamp
 */
function formatTime(timestamp) {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;
    
    if (diff < 60000) { // Less than 1 minute
        return 'Vừa xong';
    } else if (diff < 3600000) { // Less than 1 hour
        return `${Math.floor(diff / 60000)} phút trước`;
    } else if (diff < 86400000) { // Less than 1 day
        return `${Math.floor(diff / 3600000)} giờ trước`;
    } else {
        return date.toLocaleDateString('vi-VN');
    }
}

/**
 * Show loading state
 */
function showLoading(show) {
    const loadingSpinner = document.getElementById('loadingSpinner');
    if (loadingSpinner) {
        if (show) {
            loadingSpinner.classList.remove('d-none');
        } else {
            loadingSpinner.classList.add('d-none');
        }
    }
}

/**
 * Show alert message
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
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        const alertElement = document.getElementById(alertId);
        if (alertElement) {
            alertElement.remove();
        }
    }, 5000);
}

/**
 * Get alert icon
 */
function getAlertIcon(type) {
    const icons = {
        'success': 'check-circle',
        'danger': 'exclamation-circle',
        'warning': 'exclamation-triangle',
        'info': 'info-circle'
    };
    return icons[type] || 'info-circle';
}

/**
 * Update user interface (called from main.js)
 */
function updateUserInterface() {
    console.log('🎨 Updating user interface...');
    
    // Kiểm tra xem có data chưa
    if (!dashboardData) {
        console.log('⚠️ Chưa có dashboard data, bỏ qua update UI');
        return;
    }
    
    // Update user info
    updateUserInfo();
}
function initializeDashboard() {
  console.log("📊 initializeDashboard() called — Khởi tạo trang Dashboard");

  // Gọi các hàm bạn cần chạy khi mở trang dashboard
  checkAuthentication();
  loadDashboardData();
  setupDashboardEvents();
}
function setupDashboardEvents() {
  console.log("🖱️ setupDashboardEvents() — Gắn sự kiện cho dashboard");

  // Ví dụ: gắn sự kiện click, filter, refresh,...
  const refreshBtn = document.getElementById('refresh-dashboard');
  if (refreshBtn) {
    refreshBtn.addEventListener('click', () => {
      console.log("🔄 Refresh dashboard data...");
      loadDashboardData();
    });
  }

  // Thêm các event khác tại đây nếu cần
}



// Export functions for global access
window.dashboardModule = {
    loadDashboardData,
    updateDashboardUI,
    updateUserInterface,
    showAlert,
    showLoading
};