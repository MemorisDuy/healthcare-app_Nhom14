/**
 * MAIN JAVASCRIPT
 * File JavaScript chính cho Healthcare App
 * Xử lý các chức năng chung và khởi tạo ứng dụng
 * Tác giả: Nguyễn Ngọc Duy
 */

// Biến toàn cục
let appConfig = {
    apiBaseUrl: '/api',
    version: '1.0.0',
    debug: true
};

// Khởi tạo ứng dụng khi DOM được tải
document.addEventListener('DOMContentLoaded', function() {
    console.log(' Khởi tạo Healthcare App v' + appConfig.version);
    
    // Khởi tạo các module
    initializeApp();
    
    // Thiết lập global event listeners
    setupGlobalEventListeners();
    
    // Khởi tạo tooltips và popovers
    initializeBootstrapComponents();
    
    // Thiết lập theme
    initializeTheme();
    
    console.log(' Healthcare App đã sẵn sàng!');
});

/**
 * Khởi tạo ứng dụng
 */
function initializeApp() {
    console.log(' Khởi tạo ứng dụng...');
    
    // Kiểm tra authentication
    checkAuthentication();
    
    // Thiết lập navigation
    setupNavigation();
    
    // Khởi tạo các component theo trang
    initializePageComponents();
    
    // Thiết lập error handling
    setupErrorHandling();
}

/**
 * Kiểm tra authentication
 */
function checkAuthentication() {
    console.log(' Kiểm tra authentication...');
    
    // Nếu không phải trang login và chưa đăng nhập
    if (!window.location.pathname.includes('index.html') && 
        window.location.pathname !== '/' && 
        !isAuthenticated()) {
        
        console.log(' Chưa đăng nhập, chuyển hướng về trang login');
        window.location.href = 'index.html';
        return;
    }
    
    // Nếu đã đăng nhập, cập nhật UI
    if (isAuthenticated()) {
        updateUserInterface();
        showAdminFeatures();
    }
}

/**
 * Thiết lập navigation
 */
function setupNavigation() {
    console.log(' Thiết lập navigation...');
    
    // Highlight active nav item
    highlightActiveNavItem();
    
    // Setup mobile menu
    setupMobileMenu();
    
    // Setup dropdown menus
    setupDropdownMenus();
}

/**
 * Highlight nav item đang active
 */
function highlightActiveNavItem() {
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    const navLinks = document.querySelectorAll('.navbar-nav .nav-link');
    
    navLinks.forEach(link => {
        link.classList.remove('active');
        
        const href = link.getAttribute('href');
        if (href && href.includes(currentPage)) {
            link.classList.add('active');
        }
    });
}

/**
 * Thiết lập mobile menu
 */
function setupMobileMenu() {
    const navbarToggler = document.querySelector('.navbar-toggler');
    const navbarCollapse = document.querySelector('.navbar-collapse');
    
    if (navbarToggler && navbarCollapse) {
        // Đóng menu khi click outside
        document.addEventListener('click', function(event) {
            if (!navbarToggler.contains(event.target) && 
                !navbarCollapse.contains(event.target) && 
                navbarCollapse.classList.contains('show')) {
                
                const bsCollapse = new bootstrap.Collapse(navbarCollapse, {
                    toggle: false
                });
                bsCollapse.hide();
            }
        });
    }
}

/**
 * Thiết lập dropdown menus
 */
function setupDropdownMenus() {
    const dropdowns = document.querySelectorAll('.dropdown-toggle');
    
    dropdowns.forEach(dropdown => {
        dropdown.addEventListener('click', function(e) {
            e.preventDefault();
            
            // Close other dropdowns
            const otherDropdowns = document.querySelectorAll('.dropdown-menu.show');
            otherDropdowns.forEach(menu => {
                if (menu !== this.nextElementSibling) {
                    menu.classList.remove('show');
                }
            });
            
            // Toggle current dropdown
            const menu = this.nextElementSibling;
            if (menu) {
                menu.classList.toggle('show');
            }
        });
    });
    
    // Close dropdowns when clicking outside
    document.addEventListener('click', function(event) {
        if (!event.target.closest('.dropdown')) {
            const openDropdowns = document.querySelectorAll('.dropdown-menu.show');
            openDropdowns.forEach(menu => {
                menu.classList.remove('show');
            });
        }
    });
}

/**
 * Khởi tạo các component theo trang
 */
function initializePageComponents() {
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    
    console.log(' Khởi tạo components cho trang:', currentPage);
    
    switch (currentPage) {
        case 'dashboard.html':
            initializeDashboard();
            break;
        case 'predict.html':
            initializePredict();
            break;
        case 'calendar.html':
            initializeCalendar();
            break;
        case 'drugs.html':
            try {
                if (typeof initializeDrugs === 'function') {
                    initializeDrugs();
                } else {
                    console.log('ℹ initializeDrugs function not found, skipping');
                }
            } catch (error) {
                console.error(' Error initializing drugs page:', error);
            }
            break;
        case 'chat.html':
            initializeChat();
            break;
        case 'admin.html':
            initializeAdmin();
            break;
        default:
            console.log('ℹ Không có component đặc biệt cho trang này');
    }
}

/**
 * Thiết lập global event listeners
 */
function setupGlobalEventListeners() {
    console.log(' Thiết lập global event listeners...');
    
    // Window resize handler
    window.addEventListener('resize', debounce(handleWindowResize, 250));
    
    // Online/offline status
    window.addEventListener('online', handleOnlineStatus);
    window.addEventListener('offline', handleOfflineStatus);
    
    // Before unload
    window.addEventListener('beforeunload', handleBeforeUnload);
    
    // Keyboard shortcuts
    document.addEventListener('keydown', handleKeyboardShortcuts);
}

/**
 * Khởi tạo Bootstrap components
 */
function initializeBootstrapComponents() {
    console.log(' Khởi tạo Bootstrap components...');
    
    // Initialize tooltips
    const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
    tooltipTriggerList.map(function (tooltipTriggerEl) {
        return new bootstrap.Tooltip(tooltipTriggerEl);
    });
    
    // Initialize popovers
    const popoverTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="popover"]'));
    popoverTriggerList.map(function (popoverTriggerEl) {
        return new bootstrap.Popover(popoverTriggerEl);
    });
    
    // Initialize modals
    const modalList = [].slice.call(document.querySelectorAll('.modal'));
    modalList.forEach(function(modalEl) {
        new bootstrap.Modal(modalEl);
    });
}

/**
 * Khởi tạo theme
 */
function initializeTheme() {
    console.log(' Khởi tạo theme...');
    
    // Lấy theme từ localStorage hoặc sử dụng default
    const savedTheme = localStorage.getItem('theme') || 'light';
    setTheme(savedTheme);
    
    // Setup theme toggle
    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle) {
        themeToggle.addEventListener('click', toggleTheme);
    }
}

/**
 * Thiết lập theme
 */
function setTheme(theme) {
    document.documentElement.setAttribute('data-bs-theme', theme);
    localStorage.setItem('theme', theme);
    
    // Update theme toggle button
    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle) {
        const icon = themeToggle.querySelector('i');
        if (icon) {
            icon.className = theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
        }
    }
}

/**
 * Toggle theme
 */
function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-bs-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
}

/**
 * Thiết lập error handling
 */
function setupErrorHandling() {
    console.log(' Thiết lập error handling...');
    
    // Global error handler
    window.addEventListener('error', function(event) {
        console.error(' Global error:', event.error);
        showGlobalError('Đã xảy ra lỗi không mong muốn. Vui lòng thử lại.');
    });
    
    // Unhandled promise rejection handler
    window.addEventListener('unhandledrejection', function(event) {
        console.error(' Unhandled promise rejection:', event.reason);
        showGlobalError('Lỗi kết nối. Vui lòng kiểm tra internet và thử lại.');
    });
}

/**
 * Cập nhật giao diện user
 */
function updateUserInterface() {
    const user = getCurrentUser();
    if (!user) return;
    
    // Cập nhật tên user trong navbar
    const userDisplayName = document.getElementById('userDisplayName');
    if (userDisplayName) {
        userDisplayName.textContent = user.name || user.username;
    }
    
    // Cập nhật avatar
    const userAvatar = document.getElementById('userAvatar');
    if (userAvatar) {
        userAvatar.src = user.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name || user.username)}&background=007bff&color=fff`;
    }
}

/**
 * Hiển thị admin features
 */
function showAdminFeatures() {
    const user = getCurrentUser();
    if (!user || user.role !== 'admin') return;
    
    // Admin nav item removed from navbar - admin panel now in chatbox widget only
    
    // Hiển thị admin buttons
    const adminButtons = document.querySelectorAll('.admin-only');
    adminButtons.forEach(button => {
        button.style.display = 'block';
    });
}

/**
 * Xử lý window resize
 */
function handleWindowResize() {
    console.log(' Window resized:', window.innerWidth, 'x', window.innerHeight);
    
    // Update mobile menu
    if (window.innerWidth >= 992) {
        const navbarCollapse = document.querySelector('.navbar-collapse');
        if (navbarCollapse && navbarCollapse.classList.contains('show')) {
            const bsCollapse = new bootstrap.Collapse(navbarCollapse, {
                toggle: false
            });
            bsCollapse.hide();
        }
    }
}

/**
 * Xử lý online status
 */
function handleOnlineStatus() {
    console.log(' Đã kết nối internet');
    showGlobalNotification('Đã kết nối internet', 'success');
}

/**
 * Xử lý offline status
 */
function handleOfflineStatus() {
    console.log(' Mất kết nối internet');
    showGlobalNotification('Mất kết nối internet. Một số tính năng có thể không hoạt động.', 'warning');
}

/**
 * Xử lý before unload
 */
function handleBeforeUnload(event) {
    // Có thể thêm logic lưu dữ liệu trước khi rời trang
    console.log(' Đang rời khỏi trang...');
}

/**
 * Xử lý keyboard shortcuts
 */
function handleKeyboardShortcuts(event) {
    // Ctrl + K: Focus search
    if (event.ctrlKey && event.key === 'k') {
        event.preventDefault();
        const searchInput = document.querySelector('.search-input');
        if (searchInput) {
            searchInput.focus();
        }
    }
    
    // Escape: Close modals/dropdowns
    if (event.key === 'Escape') {
        const openDropdowns = document.querySelectorAll('.dropdown-menu.show');
        openDropdowns.forEach(menu => {
            menu.classList.remove('show');
        });
        
        const openModals = document.querySelectorAll('.modal.show');
        openModals.forEach(modal => {
            const bsModal = bootstrap.Modal.getInstance(modal);
            if (bsModal) {
                bsModal.hide();
            }
        });
    }
}

/**
 * Hiển thị thông báo global
 */
function showGlobalNotification(message, type = 'info') {
    // Tạo notification element
    const notification = document.createElement('div');
    notification.className = `alert alert-${type} alert-dismissible fade show position-fixed`;
    notification.style.cssText = 'top: 20px; right: 20px; z-index: 9999; min-width: 300px;';
    notification.innerHTML = `
        <i class="fas fa-${getNotificationIcon(type)} me-2"></i>
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    
    // Thêm vào body
    document.body.appendChild(notification);
    
    // Tự động xóa sau 5 giây
    setTimeout(() => {
        if (notification.parentNode) {
            notification.remove();
        }
    }, 5000);
}

/**
 * Hiển thị lỗi global
 */
function showGlobalError(message) {
    showGlobalNotification(message, 'danger');
}

/**
 * Lấy icon cho notification
 */
function getNotificationIcon(type) {
    const icons = {
        'success': 'check-circle',
        'danger': 'exclamation-triangle',
        'warning': 'exclamation-circle',
        'info': 'info-circle'
    };
    return icons[type] || 'info-circle';
}

/**
 * Utility: Debounce function
 */
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

/**
 * Utility: Throttle function
 */
function throttle(func, limit) {
    let inThrottle;
    return function() {
        const args = arguments;
        const context = this;
        if (!inThrottle) {
            func.apply(context, args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    };
}

/**
 * Utility: Format date
 */
function formatDate(date, format = 'dd/mm/yyyy') {
    if (!date) return '';
    
    const d = new Date(date);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    
    switch (format) {
        case 'dd/mm/yyyy':
            return `${day}/${month}/${year}`;
        case 'dd/mm/yyyy hh:mm':
            return `${day}/${month}/${year} ${hours}:${minutes}`;
        case 'yyyy-mm-dd':
            return `${year}-${month}-${day}`;
        default:
            return d.toLocaleDateString('vi-VN');
    }
}

/**
 * Utility: Format currency
 */
function formatCurrency(amount, currency = 'VND') {
    if (typeof amount !== 'number') return '';
    
    return new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: currency
    }).format(amount);
}

/**
 * Utility: Copy to clipboard
 */
async function copyToClipboard(text) {
    try {
        await navigator.clipboard.writeText(text);
        showGlobalNotification('Đã sao chép vào clipboard', 'success');
        return true;
    } catch (err) {
        console.error(' Lỗi copy to clipboard:', err);
        showGlobalNotification('Không thể sao chép', 'danger');
        return false;
    }
}

/**
 * Utility: Download file
 */
function downloadFile(data, filename, type = 'text/plain') {
    const blob = new Blob([data], { type: type });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
}

/**
 * Utility: Validate email
 */
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

/**
 * Utility: Validate phone
 */
function isValidPhone(phone) {
    const phoneRegex = /^(\+84|84|0)[1-9][0-9]{8,9}$/;
    return phoneRegex.test(phone.replace(/\s/g, ''));
}

/**
 * Utility: Generate random ID
 */
function generateId(length = 8) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
}

/**
 * Utility: Sleep function
 */
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * API Helper: Make authenticated request
 */
async function apiRequest(url, options = {}) {
    const token = getAuthToken();
    
    const defaultOptions = {
        headers: {
            'Content-Type': 'application/json',
            ...(token && { 'Authorization': `Bearer ${token}` })
        }
    };
    
    const finalOptions = {
        ...defaultOptions,
        ...options,
        headers: {
            ...defaultOptions.headers,
            ...options.headers
        }
    };
    
    try {
        const response = await fetch(appConfig.apiBaseUrl + url, finalOptions);
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error || 'API request failed');
        }
        
        return data;
    } catch (error) {
        console.error(' API request error:', error);
        throw error;
    }
}

// Export functions để sử dụng trong các file khác
window.mainModule = {
    appConfig,
    showGlobalNotification,
    showGlobalError,
    formatDate,
    formatCurrency,
    copyToClipboard,
    downloadFile,
    isValidEmail,
    isValidPhone,
    generateId,
    sleep,
    apiRequest,
    debounce,
    throttle
};

// ============================================================================
// INITIALIZE FUNCTIONS - Stub functions for page-specific initialization
// ============================================================================

// These functions will be defined in their respective page JS files
// If the specific JS file is not loaded, these stubs prevent errors

function initializeDashboard() {
    console.log('ℹ Dashboard initialization - using default stub');
    // Actual implementation in dashboard.js
}

function initializePredict() {
    console.log('ℹ Predict initialization - using default stub');
    // Actual implementation in predict.js
}

function initializeCalendar() {
    console.log('ℹ Calendar initialization - using default stub');
    // Actual implementation in calendar.js
}

function initializeDrugs() {
    console.log('ℹ Drugs initialization - using default stub');
    // Actual implementation in drugs.js
}

function initializeChat() {
    console.log('ℹ Chat initialization - using default stub');
    // Actual implementation in chat.js
}

function initializeAdmin() {
    console.log('ℹ Admin initialization - using default stub');
    // Actual implementation in admin.js
}

// Make initialize functions available globally
window.initializeDashboard = initializeDashboard;
window.initializePredict = initializePredict;
window.initializeCalendar = initializeCalendar;
window.initializeDrugs = initializeDrugs;
window.initializeChat = initializeChat;
window.initializeAdmin = initializeAdmin;

console.log(' Main.js fully loaded with initialize stubs');
