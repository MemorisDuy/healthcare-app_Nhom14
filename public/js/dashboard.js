/**

 * DASHBOARD.JS - Xử lý logic cho trang dashboard
 * Tác giả: Nguyễn Ngọc Duy
 */

// Initialize dashboard
function initializeDashboard() {
    console.log('📊 Initializing Dashboard...');
    
    // Load user info
    loadUserInfo();
    
    // Load statistics
    loadDashboardStats();
    
    // Load recent activities
    loadRecentActivities();
    
    // Setup event listeners
    setupDashboardListeners();
}

// Load user info
async function loadUserInfo() {
    try {
        const token = localStorage.getItem('authToken'); // FIX: Đổi từ 'token' thành 'authToken'
        
        if (!token) {
            console.warn('No auth token found, redirecting to login...');
            window.location.href = '/index.html';
            return;
        }
        
        const response = await fetch('/api/auth/me', { // FIX: Đổi từ /api/user/me thành /api/auth/me
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            if (response.status === 401) {
                console.warn('Token expired or invalid, redirecting to login...');
                localStorage.removeItem('authToken');
                localStorage.removeItem('userData');
                window.location.href = '/index.html';
                return;
            }
            throw new Error('Failed to load user info');
        }

        const userData = await response.json();
        
        // Update user display
        const welcomeMessage = document.getElementById('welcomeMessage');
        if (welcomeMessage) {
            welcomeMessage.textContent = `Xin chào, ${userData.name}!`;
        }

        const userRole = document.getElementById('userRole');
        if (userRole) {
            const roleMap = {
                'admin': 'Quản trị viên',
                'doctor': 'Bác sĩ',
                'patient': 'Bệnh nhân'
            };
            userRole.textContent = roleMap[userData.role] || userData.role;
        }

    } catch (error) {
        console.error('Error loading user info:', error);
    }
}

// Load dashboard statistics
async function loadDashboardStats() {
    try {
        const token = localStorage.getItem('authToken'); // FIX: Đổi từ 'token' thành 'authToken'
        const userDataStr = localStorage.getItem('userData'); // FIX: Đổi từ 'user' thành 'userData'
        
        if (!userDataStr || !token) {
            console.warn('No user data or token found');
            return;
        }
        
        const userData = JSON.parse(userDataStr);

        // For admin, load admin stats
        if (userData.role === 'admin') {
            const response = await fetch('/api/admin/stats', {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (response.ok) {
                const stats = await response.json();
                updateStatsDisplay(stats);
            } else if (response.status === 401) {
                console.warn('Token expired in stats');
            }
        }

    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

// Update stats display
function updateStatsDisplay(stats) {
    const statElements = {
        'totalUsers': stats.totalUsers,
        'totalPredictions': stats.totalPredictions,
        'totalAppointments': stats.totalAppointments,
        'totalChats': stats.totalChats
    };

    Object.keys(statElements).forEach(key => {
        const element = document.getElementById(key);
        if (element) {
            element.textContent = statElements[key] || 0;
        }
    });
}

// Load recent activities
async function loadRecentActivities() {
    try {
        const token = localStorage.getItem('authToken'); // FIX: Đổi từ 'token' thành 'authToken'
        
        if (!token) {
            console.warn('No auth token found');
            return;
        }
        
        const response = await fetch('/api/user/activity?limit=5', { // FIX: Đổi từ /activities thành /activity
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            if (response.status === 401) {
                console.warn('Token expired in activities');
            }
            return;
        }

        const result = await response.json();
        const activities = result.data?.activities || []; // FIX: Extract activities from data object
        displayRecentActivities(activities);

    } catch (error) {
        console.error('Error loading activities:', error);
    }
}

// Display recent activities
function displayRecentActivities(activities) {
    const container = document.getElementById('recentActivities');
    if (!container) return;

    if (!activities || activities.length === 0) {
        container.innerHTML = '<div class="alert alert-info"><i class="fas fa-info-circle me-2"></i>Chưa có hoạt động nào</div>';
        return;
    }

    let html = '<ul class="list-group">';
    activities.forEach(activity => {
        html += `
            <li class="list-group-item">
                <i class="fas fa-${getActivityIcon(activity.type)} me-2"></i>
                ${activity.description}
                <small class="text-muted float-end">${formatDate(activity.date)}</small>
            </li>
        `;
    });
    html += '</ul>';
    
    container.innerHTML = html;
}

// Get activity icon
function getActivityIcon(type) {
    const icons = {
        'prediction': 'brain',
        'appointment': 'calendar',
        'chat': 'comment',
        'drug': 'pills',
        'community': 'users'
    };
    return icons[type] || 'circle';
}

// Format date
function formatDate(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    
    if (minutes < 1) return 'Vừa xong';
    if (minutes < 60) return `${minutes} phút trước`;
    if (hours < 24) return `${hours} giờ trước`;
    if (days < 7) return `${days} ngày trước`;
    
    return date.toLocaleDateString('vi-VN');
}

// Setup dashboard event listeners
function setupDashboardListeners() {
    // Quick action buttons
    const quickActionButtons = document.querySelectorAll('.quick-action-btn');
    quickActionButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const action = e.currentTarget.dataset.action;
            handleQuickAction(action);
        });
    });
}

// Handle quick actions
function handleQuickAction(action) {
    const actions = {
        'predict': 'predict.html',
        'appointment': 'calendar.html',
        'drugs': 'drugs.html',
        'chat': 'chat.html',
        'community': 'community.html',
        'admin': 'admin.html'
    };

    if (actions[action]) {
        window.location.href = actions[action];
    }
}

// Make function available globally
window.initializeDashboard = initializeDashboard;

console.log('✅ Dashboard module loaded');
