/**
 * AUTHENTICATION JAVASCRIPT
 * Xử lý đăng nhập, đăng ký và quản lý session
 * Tác giả: Nguyễn Ngọc Duy
 */

// Biến toàn cục để lưu trữ thông tin user
let currentUser = null;
let authToken = null;

/**
 * Utility function để gọi API với xử lý token hết hạn
 */
// eslint-disable-next-line no-unused-vars
async function apiCall(url, options = {}) {
    try {
        // Thêm token vào header nếu có
        if (authToken) {
            options.headers = {
                ...options.headers,
                'Authorization': `Bearer ${authToken}`
            };
        }
        
        const response = await fetch(url, options);
        
        // Kiểm tra nếu token hết hạn
        if (response.status === 401) {
            const errorData = await response.json();
            if (errorData.code === 'TOKEN_EXPIRED') {
                console.warn(' Token đã hết hạn, đăng xuất và chuyển hướng...');
                handleTokenExpired();
                return null;
            }
        }
        
        return response;
    } catch (error) {
        console.error('API call error:', error);
        throw error;
    }
}

/**
 * Xử lý khi token hết hạn
 */
function handleTokenExpired() {
    // Xóa thông tin user khỏi localStorage
    localStorage.removeItem('authToken');
    localStorage.removeItem('userData');
    
    // Reset biến toàn cục
    currentUser = null;
    authToken = null;
    
    // Hiển thị thông báo
    showNotification('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.', 'warning');
    
    // Chuyển hướng về trang login sau 2 giây
    setTimeout(() => {
        window.location.href = '/login.html';
    }, 2000);
}

// Khởi tạo khi trang được tải
document.addEventListener('DOMContentLoaded', function() {
    console.log('Khởi tạo Authentication Module');
    console.log('Current path:', window.location.pathname);
    console.log('Current href:', window.location.href);
    
    // Kiểm tra token trong localStorage
    checkExistingAuth();
    
    // Thiết lập event listeners
    setupEventListeners();
    
    // Thiết lập form validation
    setupFormValidation();
    
    // Thiết lập logout cho tất cả các trang
    setupGlobalLogout();
    
    console.log('Authentication Module đã sẵn sàng');
});

/**
 * Kiểm tra xem user đã đăng nhập chưa
 */
function checkExistingAuth() {
    console.log('Kiểm tra authentication hiện tại...');
    
    // Lấy token từ localStorage
    const token = localStorage.getItem('authToken');
    const userData = localStorage.getItem('userData');
    
    console.log('Token exists:', !!token);
    console.log('UserData exists:', !!userData);
    
    if (token && userData) {
        try {
            // Parse user data
            currentUser = JSON.parse(userData);
            authToken = token;
            
            // Đảm bảo có user_id (có thể từ id hoặc user_id)
            if (!currentUser.user_id && currentUser.id) {
                currentUser.user_id = currentUser.id;
            }
            // Cũng đảm bảo có name từ username nếu chưa có
            if (!currentUser.name && currentUser.username) {
                currentUser.name = currentUser.username;
            }
            
            // Set window.currentUser để các module khác có thể dùng
            window.currentUser = currentUser;
            
            console.log('User đã đăng nhập:', currentUser.username || currentUser.name);
            console.log('User role:', currentUser.role);
            console.log('User ID:', currentUser.user_id || currentUser.id);
            
            // Cập nhật giao diện user (tên và badge vai trò)
            updateUserInterface();
            
            // Chuyển hướng đến dashboard nếu đang ở trang login
            const currentPath = window.location.pathname;
            const isLoginPage = currentPath.includes('index.html') || currentPath === '/' || currentPath === '';
            
            console.log('Is login page:', isLoginPage);
            
            if (isLoginPage) {
                console.log('Đang ở trang login, chuyển hướng đến dashboard...');
                // Thêm một flag để tránh infinite loop
                sessionStorage.setItem('redirecting', 'true');
                redirectToDashboard();
                return; // Dừng lại không thực hiện các bước tiếp theo
            }
            
            // Cập nhật UI với thông tin user
            updateUserInterface();
            
        } catch (error) {
            console.error('Lỗi parse user data:', error);
            clearAuthData();
        }
    } else {
        console.log('Chưa có authentication data');
    }
}

/**
 * Thiết lập các event listeners
 */
function setupEventListeners() {
    console.log('Thiết lập event listeners...');
    
    // Login form
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
    
    // Register form
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', handleRegister);
    }
    
    // Toggle password visibility
    const togglePasswordBtn = document.getElementById('togglePassword');
    if (togglePasswordBtn) {
        togglePasswordBtn.addEventListener('click', togglePasswordVisibility);
    }
    
    // Switch between login/register forms
    const showRegisterLink = document.getElementById('showRegister');
    const showLoginLink = document.getElementById('showLogin');
    
    if (showRegisterLink) {
        showRegisterLink.addEventListener('click', showRegisterForm);
    }
    
    if (showLoginLink) {
        showLoginLink.addEventListener('click', showLoginForm);
    }
    
    // Logout functionality
    const logoutLink = document.getElementById('logoutLink');
    if (logoutLink) {
        logoutLink.addEventListener('click', handleLogout);
    }
    
    // Profile link
    const profileLink = document.getElementById('profileLink');
    if (profileLink) {
        profileLink.addEventListener('click', showProfile);
    }
}

/**
 * Thiết lập logout cho tất cả các trang
 */
function setupGlobalLogout() {
    console.log('Thiết lập global logout...');
    
    // Tìm tất cả các nút logout
    const logoutLinks = document.querySelectorAll('#logoutLink, .logout-btn, [data-action="logout"]');
    
    logoutLinks.forEach(link => {
        link.addEventListener('click', handleLogout);
    });
    
    console.log(`Đã thiết lập ${logoutLinks.length} logout buttons`);
}

/**
 * Thiết lập form validation
 */
function setupFormValidation() {
    console.log('Thiết lập form validation...');
    
    // Đợi một chút để đảm bảo tất cả hàm đã được load
    setTimeout(() => {
        // Real-time validation cho login form
        const usernameInput = document.getElementById('username');
        const passwordInput = document.getElementById('password');
        
        if (usernameInput && typeof validateUsername === 'function') {
            usernameInput.addEventListener('blur', validateUsername);
        }
        
        if (passwordInput && typeof validatePassword === 'function') {
            passwordInput.addEventListener('blur', validatePassword);
        }
        
        // Real-time validation cho register form
        const regUsernameInput = document.getElementById('regUsername');
        const regEmailInput = document.getElementById('regEmail');
        const regPasswordInput = document.getElementById('regPassword');
        const regConfirmPasswordInput = document.getElementById('regConfirmPassword');
        
        if (regUsernameInput && typeof validateRegUsername === 'function') {
            regUsernameInput.addEventListener('blur', validateRegUsername);
        }
        
        if (regEmailInput && typeof validateRegEmail === 'function') {
            regEmailInput.addEventListener('blur', validateRegEmail);
        }
        
        if (regPasswordInput && typeof validateRegPassword === 'function') {
            regPasswordInput.addEventListener('blur', validateRegPassword);
        }
        
        if (regConfirmPasswordInput && typeof validateRegConfirmPassword === 'function') {
            regConfirmPasswordInput.addEventListener('blur', validateRegConfirmPassword);
        }
    }, 100);
}

/**
 * Xử lý đăng nhập
 */
async function handleLogin(event) {
    event.preventDefault();
    console.log('Xử lý đăng nhập...');
    
    // Lấy dữ liệu form
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;
    const rememberMe = document.getElementById('rememberMe').checked;
    
    // Validate input
    if (!validateLoginForm(username, password)) {
        return;
    }
    
    // Hiển thị loading
    showLoading(true);
    
    try {
        // Gọi API đăng nhập
        const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                username: username,
                password: password
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            console.log('Đăng nhập thành công');
            
            // Lưu thông tin user và token
            currentUser = data.data.user;
            authToken = data.data.accessToken;
            
            // Đảm bảo có user_id (response trả về id, cần map sang user_id)
            if (!currentUser.user_id && currentUser.id) {
                currentUser.user_id = currentUser.id;
            }
            // Cũng đảm bảo có name từ username nếu chưa có
            if (!currentUser.name && currentUser.username) {
                currentUser.name = currentUser.username;
            }
            
            // Set window.currentUser để các module khác có thể dùng
            window.currentUser = currentUser;
            
            console.log(' Login successful:', currentUser.username, 'ID:', currentUser.user_id || currentUser.id);
            
            // Lưu vào localStorage
            localStorage.setItem('authToken', authToken);
            localStorage.setItem('userData', JSON.stringify(currentUser));
            
            // Nếu chọn "Ghi nhớ đăng nhập", lưu thêm thông tin
            if (rememberMe) {
                localStorage.setItem('rememberMe', 'true');
            }
            
            // Hiển thị thông báo thành công
            showAlert('Đăng nhập thành công! Đang chuyển hướng...', 'success');
            
            // Set flag để tránh infinite loop
            sessionStorage.setItem('justLoggedIn', 'true');
            
            // Chuyển hướng sau 1 giây
            setTimeout(() => {
                redirectToDashboard();
            }, 1000);
            
        } else {
            console.error('Đăng nhập thất bại:', data.error);
            showAlert(data.error || 'Đăng nhập thất bại', 'danger');
        }
        
    } catch (error) {
        console.error('Lỗi đăng nhập:', error);
        showAlert('Lỗi kết nối. Vui lòng thử lại sau.', 'danger');
    } finally {
        showLoading(false);
    }
}

/**
 * Xử lý đăng ký
 */
async function handleRegister(event) {
    event.preventDefault();
    console.log('Xử lý đăng ký...');
    
    // Lấy dữ liệu form
    const formData = {
        username: document.getElementById('regUsername').value.trim(),
        email: document.getElementById('regEmail').value.trim(),
        password: document.getElementById('regPassword').value,
        name: document.getElementById('regName').value.trim(),
        age: parseInt(document.getElementById('regAge').value),
        gender: document.getElementById('regGender').value,
        address: document.getElementById('regAddress').value.trim(),
        role: document.getElementById('regRole').value // Thêm role từ dropdown
    };
    
    // Validate input
    if (!validateRegisterForm(formData)) {
        return;
    }
    
    // Hiển thị loading
    showLoading(true);
    
    try {
        // Gọi API đăng ký
        const response = await fetch('/api/auth/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });
        
        const data = await response.json();
        
        if (data.success) {
            console.log('Đăng ký thành công');
            
            // Hiển thị thông báo thành công
            showAlert('Đăng ký thành công! Vui lòng đăng nhập.', 'success');
            
            // Chuyển về form đăng nhập
            setTimeout(() => {
                showLoginForm();
                // Điền sẵn username
                document.getElementById('username').value = formData.username;
            }, 2000);
            
        } else {
            console.error('Đăng ký thất bại:', data.error);
            showAlert(data.error || 'Đăng ký thất bại', 'danger');
        }
        
    } catch (error) {
        console.error('Lỗi đăng ký:', error);
        showAlert('Lỗi kết nối. Vui lòng thử lại sau.', 'danger');
    } finally {
        showLoading(false);
    }
}

/**
 * Xử lý đăng xuất
 */
async function handleLogout(event) {
    if (event) {
        event.preventDefault();
    }
    
    console.log('Xử lý đăng xuất...');
    
    try {
        // Gọi API logout (nếu có)
        if (authToken) {
            try {
                await fetch('/api/auth/logout', {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${authToken}`
                    }
                });
            } catch (apiError) {
                console.error('Lỗi logout API:', apiError);
                // Tiếp tục đăng xuất local dù API fail
            }
        }
    } catch (error) {
        console.error('Lỗi logout:', error);
    }
    
    // Xóa dữ liệu local
    clearAuthData();
    
    // Hiển thị thông báo
    if (typeof showAlert === 'function') {
        showAlert('Đã đăng xuất thành công', 'info');
    }
    
    // Chuyển hướng về trang đăng nhập
    setTimeout(() => {
        window.location.href = 'index.html';
    }, 500);
}

/**
 * Đăng nhập nhanh với tài khoản demo
 */
function quickLogin(username, password) {
    console.log(` Đăng nhập nhanh với tài khoản: ${username}`);
    
    // Điền form
    document.getElementById('username').value = username;
    document.getElementById('password').value = password;
    
    // Submit form
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.dispatchEvent(new Event('submit'));
    }
}

/**
 * Chuyển hướng đến dashboard
 */
function redirectToDashboard() {
    console.log('Chuyển hướng đến dashboard...');
    
    // Thêm timestamp để force reload và tránh cache
    const timestamp = new Date().getTime();
    window.location.href = `dashboard.html?t=${timestamp}`;
}

/**
 * Hiển thị form đăng ký
 */
function showRegisterForm(event) {
    if (event) event.preventDefault();
    console.log('Hiển thị form đăng ký');
    
    document.getElementById('loginCard').classList.add('d-none');
    document.getElementById('registerCard').classList.remove('d-none');
}

/**
 * Hiển thị form đăng nhập
 */
function showLoginForm(event) {
    if (event) event.preventDefault();
    console.log('Hiển thị form đăng nhập');
    
    document.getElementById('registerCard').classList.add('d-none');
    document.getElementById('loginCard').classList.remove('d-none');
}

/**
 * Toggle hiển thị mật khẩu
 */
function togglePasswordVisibility() {
    const passwordInput = document.getElementById('password');
    const toggleBtn = document.getElementById('togglePassword');
    const icon = toggleBtn.querySelector('i');
    
    if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
        icon.classList.remove('fa-eye');
        icon.classList.add('fa-eye-slash');
    } else {
        passwordInput.type = 'password';
        icon.classList.remove('fa-eye-slash');
        icon.classList.add('fa-eye');
    }
}

/**
 * Validate username
 */
function validateUsername() {
    const username = this.value.trim();
    const field = this;
    
    if (!username) {
        showFieldError(field.id, 'Vui lòng nhập tên đăng nhập');
        return false;
    } else if (username.length < 3) {
        showFieldError(field.id, 'Tên đăng nhập phải có ít nhất 3 ký tự');
        return false;
    } else {
        clearFieldError(field.id);
        return true;
    }
}

/**
 * Validate password
 */
function validatePassword() {
    const password = this.value;
    const field = this;
    
    if (!password) {
        showFieldError(field.id, 'Vui lòng nhập mật khẩu');
        return false;
    } else if (password.length < 6) {
        showFieldError(field.id, 'Mật khẩu phải có ít nhất 6 ký tự');
        return false;
    } else {
        clearFieldError(field.id);
        return true;
    }
}

/**
 * Validate register username
 */
function validateRegUsername() {
    const username = this.value.trim();
    const field = this;
    
    if (!username) {
        showFieldError(field.id, 'Vui lòng nhập tên đăng nhập');
        return false;
    } else if (username.length < 3) {
        showFieldError(field.id, 'Tên đăng nhập phải có ít nhất 3 ký tự');
        return false;
    } else if (!/^[a-zA-Z0-9_]+$/.test(username)) {
        showFieldError(field.id, 'Tên đăng nhập chỉ được chứa chữ cái, số và dấu gạch dưới');
        return false;
    } else {
        clearFieldError(field.id);
        return true;
    }
}

/**
 * Validate register email
 */
function validateRegEmail() {
    const email = this.value.trim();
    const field = this;
    
    if (!email) {
        showFieldError(field.id, 'Vui lòng nhập email');
        return false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showFieldError(field.id, 'Email không hợp lệ');
        return false;
    } else {
        clearFieldError(field.id);
        return true;
    }
}

/**
 * Validate register password
 */
function validateRegPassword() {
    const password = this.value;
    const field = this;
    
    if (!password) {
        showFieldError(field.id, 'Vui lòng nhập mật khẩu');
        return false;
    } else if (password.length < 6) {
        showFieldError(field.id, 'Mật khẩu phải có ít nhất 6 ký tự');
        return false;
    } else if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(password)) {
        showFieldError(field.id, 'Mật khẩu phải chứa ít nhất 1 chữ thường, 1 chữ hoa và 1 số');
        return false;
    } else {
        clearFieldError(field.id);
        return true;
    }
}

/**
 * Validate confirm password
 */
function validateRegConfirmPassword() {
    const confirmPassword = this.value;
    const password = document.getElementById('regPassword').value;
    const field = this;
    
    if (!confirmPassword) {
        showFieldError(field.id, 'Vui lòng xác nhận mật khẩu');
        return false;
    } else if (confirmPassword !== password) {
        showFieldError(field.id, 'Mật khẩu xác nhận không khớp');
        return false;
    } else {
        clearFieldError(field.id);
        return true;
    }
}

/**
 * Validate form đăng nhập
 */
function validateLoginForm(username, password) {
    let isValid = true;
    
    // Validate username
    if (!username) {
        showFieldError('username', 'Vui lòng nhập tên đăng nhập');
        isValid = false;
    } else if (username.length < 3) {
        showFieldError('username', 'Tên đăng nhập phải có ít nhất 3 ký tự');
        isValid = false;
    } else {
        clearFieldError('username');
    }
    
    // Validate password
    if (!password) {
        showFieldError('password', 'Vui lòng nhập mật khẩu');
        isValid = false;
    } else if (password.length < 6) {
        showFieldError('password', 'Mật khẩu phải có ít nhất 6 ký tự');
        isValid = false;
    } else {
        clearFieldError('password');
    }
    
    return isValid;
}

/**
 * Validate form đăng ký
 */
function validateRegisterForm(formData) {
    let isValid = true;
    
    // Validate username
    if (!formData.username) {
        showFieldError('regUsername', 'Vui lòng nhập tên đăng nhập');
        isValid = false;
    } else if (formData.username.length < 3) {
        showFieldError('regUsername', 'Tên đăng nhập phải có ít nhất 3 ký tự');
        isValid = false;
    } else if (!/^[a-zA-Z0-9_]+$/.test(formData.username)) {
        showFieldError('regUsername', 'Tên đăng nhập chỉ được chứa chữ cái, số và dấu gạch dưới');
        isValid = false;
    } else {
        clearFieldError('regUsername');
    }
    
    // Validate email
    if (!formData.email) {
        showFieldError('regEmail', 'Vui lòng nhập email');
        isValid = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
        showFieldError('regEmail', 'Email không hợp lệ');
        isValid = false;
    } else {
        clearFieldError('regEmail');
    }
    
    // Validate password
    if (!formData.password) {
        showFieldError('regPassword', 'Vui lòng nhập mật khẩu');
        isValid = false;
    } else if (formData.password.length < 6) {
        showFieldError('regPassword', 'Mật khẩu phải có ít nhất 6 ký tự');
        isValid = false;
    } else {
        clearFieldError('regPassword');
    }
    
    // Validate confirm password
    if (!document.getElementById('regConfirmPassword').value) {
        showFieldError('regConfirmPassword', 'Vui lòng xác nhận mật khẩu');
        isValid = false;
    } else if (document.getElementById('regConfirmPassword').value !== formData.password) {
        showFieldError('regConfirmPassword', 'Mật khẩu xác nhận không khớp');
        isValid = false;
    } else {
        clearFieldError('regConfirmPassword');
    }
    
    // Validate name
    if (!formData.name) {
        showFieldError('regName', 'Vui lòng nhập họ và tên');
        isValid = false;
    } else if (formData.name.length < 2) {
        showFieldError('regName', 'Họ và tên phải có ít nhất 2 ký tự');
        isValid = false;
    } else {
        clearFieldError('regName');
    }
    
    // Validate age
    if (!formData.age) {
        showFieldError('regAge', 'Vui lòng nhập tuổi');
        isValid = false;
    } else if (formData.age < 1 || formData.age > 120) {
        showFieldError('regAge', 'Tuổi phải từ 1 đến 120');
        isValid = false;
    } else {
        clearFieldError('regAge');
    }
    
    // Validate gender
    if (!formData.gender) {
        showFieldError('regGender', 'Vui lòng chọn giới tính');
        isValid = false;
    } else {
        clearFieldError('regGender');
    }
    
    // Validate role
    if (!formData.role) {
        showFieldError('regRole', 'Vui lòng chọn vai trò');
        isValid = false;
    } else {
        clearFieldError('regRole');
    }
    
    // Validate terms agreement
    if (!document.getElementById('agreeTerms').checked) {
        showFieldError('agreeTerms', 'Vui lòng đồng ý với điều khoản sử dụng');
        isValid = false;
    } else {
        clearFieldError('agreeTerms');
    }
    
    return isValid;
}

/**
 * Hiển thị lỗi cho field
 */
function showFieldError(fieldId, message) {
    const field = document.getElementById(fieldId);
    const feedback = field.parentNode.querySelector('.invalid-feedback');
    
    if (field) {
        field.classList.add('is-invalid');
    }
    
    if (feedback) {
        feedback.textContent = message;
    }
}

/**
 * Xóa lỗi cho field
 */
function clearFieldError(fieldId) {
    const field = document.getElementById(fieldId);
    
    if (field) {
        field.classList.remove('is-invalid');
    }
}

/**
 * Hiển thị thông báo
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

/**
 * Hiển thị/ẩn loading
 */
function showLoading(show) {
    const spinner = document.getElementById('loadingSpinner');
    if (spinner) {
        if (show) {
            spinner.classList.remove('d-none');
        } else {
            spinner.classList.add('d-none');
        }
    }
}

/**
 * Xóa dữ liệu authentication
 */
function clearAuthData() {
    console.log('Xóa dữ liệu authentication...');
    
    currentUser = null;
    authToken = null;
    
    localStorage.removeItem('authToken');
    localStorage.removeItem('userData');
    localStorage.removeItem('rememberMe');
}

/**
 * Cập nhật giao diện với thông tin user
 */
function updateUserInterface() {
    console.log(' Đang cập nhật giao diện user...');
    console.log('Current user:', currentUser);
    
    const userDisplayName = document.getElementById('userDisplayName');
    console.log('userDisplayName element:', userDisplayName);
    
    if (userDisplayName && currentUser) {
        const displayName = currentUser.name || currentUser.username;
        userDisplayName.textContent = displayName;
        console.log(' Đã cập nhật tên user:', displayName);
    } else {
        console.warn(' Không thể cập nhật tên user - Element hoặc currentUser null');
    }
    
    // Cập nhật badge vai trò
    let userRoleBadge = document.getElementById('userRoleBadge');
    
    if (currentUser && userRoleBadge) {
        const roleMap = {
            'admin': { text: 'QUẢN TRỊ', class: 'bg-danger' },
            'doctor': { text: 'BÁC SĨ', class: 'bg-success' },
            'patient': { text: 'BỆNH NHÂN', class: 'bg-info' }
        };
        
        const roleInfo = roleMap[currentUser.role] || { text: currentUser.role.toUpperCase(), class: 'bg-secondary' };
        
        // Cập nhật badge hiện tại (không tạo cái mới)
        userRoleBadge.className = `badge ${roleInfo.class} ms-2`;
        userRoleBadge.textContent = roleInfo.text;
        
        console.log(' Đã cập nhật badge vai trò:', roleInfo.text, '- Class:', userRoleBadge.className);
        
        // Admin navigation removed from navbar - now available in chatbox widget only
    } else {
        console.warn(' Không có currentUser hoặc userRoleBadge');
    }
    
    // Đảm bảo dropdown toggle hoạt động - Sử dụng đúng ID
    const userDropdown = document.getElementById('userProfileDropdown') || document.getElementById('userDropdown');
    console.log('userDropdown element:', userDropdown);
    
    if (userDropdown) {
        // Thêm event listener cho dropdown
        userDropdown.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            console.log(' Clicked on dropdown');
            
            // Tìm dropdown menu
            const dropdownMenu = this.querySelector('.user-dropdown-menu') || 
                                 this.querySelector('#userDropdownMenu') ||
                                 this.nextElementSibling;
            if (dropdownMenu && (dropdownMenu.classList.contains('user-dropdown-menu') || dropdownMenu.classList.contains('dropdown-menu'))) {
                dropdownMenu.classList.toggle('show');
                userDropdown.classList.toggle('active');
                console.log('Dropdown menu toggled:', dropdownMenu.classList.contains('show'));
            } else {
                console.warn(' Không tìm thấy dropdown menu');
            }
        });
        
        console.log(' Đã thiết lập dropdown menu');
    } else {
        console.warn(' Không tìm thấy userDropdown element (tìm userProfileDropdown)');
    }
    
    // Setup logout link
    const logoutLink = document.getElementById('logoutLink');
    console.log('logoutLink element:', logoutLink);
    
    if (logoutLink) {
        logoutLink.addEventListener('click', handleLogout);
        console.log(' Đã thiết lập nút logout');
    } else {
        console.warn(' Không tìm thấy logoutLink element');
    }
    
    // Setup profile link
    const profileLink = document.getElementById('profileLink');
    console.log('profileLink element:', profileLink);
    
    if (profileLink) {
        profileLink.addEventListener('click', function(e) {
            e.preventDefault();
            showProfile();
        });
        console.log(' Đã thiết lập nút profile');
    } else {
        console.warn(' Không tìm thấy profileLink element');
    }
    
    // Áp dụng phân quyền menu theo role
    if (typeof applyRoleBasedPermissions === 'function') {
        applyRoleBasedPermissions();
    }
}

/**
 * Hiển thị profile
 */
function showProfile(event) {
    if (event) event.preventDefault();
    console.log('Hiển thị profile...');
    
    if (!currentUser) {
        showAlert('Không tìm thấy thông tin người dùng', 'error');
        return;
    }
    
    // Tạo modal hiển thị thông tin profile
    const modalHtml = `
        <div class="modal fade" id="profileModal" tabindex="-1">
            <div class="modal-dialog modal-dialog-centered">
                <div class="modal-content">
                    <div class="modal-header bg-primary text-white">
                        <h5 class="modal-title">
                            <i class="fas fa-user-circle me-2"></i>Hồ sơ cá nhân
                        </h5>
                        <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <div class="text-center mb-4">
                            <div class="profile-avatar mb-3">
                                <i class="fas fa-user-circle fa-5x text-primary"></i>
                            </div>
                            <h4 class="mb-1">${currentUser.name || currentUser.username}</h4>
                            <p class="text-muted mb-0">@${currentUser.username}</p>
                        </div>
                        
                        <div class="profile-info">
                            <div class="info-item mb-3">
                                <label class="text-muted mb-1">
                                    <i class="fas fa-envelope me-2"></i>Email
                                </label>
                                <p class="mb-0 fw-semibold">${currentUser.email || 'Chưa cập nhật'}</p>
                            </div>
                            
                            <div class="info-item mb-3">
                                <label class="text-muted mb-1">
                                    <i class="fas fa-user-tag me-2"></i>Vai trò
                                </label>
                                <p class="mb-0">
                                    <span class="badge bg-${currentUser.role === 'admin' ? 'danger' : currentUser.role === 'doctor' ? 'success' : 'info'}">
                                        ${currentUser.role === 'admin' ? 'Quản trị viên' : currentUser.role === 'doctor' ? 'Bác sĩ' : 'Bệnh nhân'}
                                    </span>
                                </p>
                            </div>
                            
                            <div class="info-item mb-3">
                                <label class="text-muted mb-1">
                                    <i class="fas fa-calendar-alt me-2"></i>Ngày tham gia
                                </label>
                                <p class="mb-0">${currentUser.created_at ? new Date(currentUser.created_at).toLocaleDateString('vi-VN') : 'Không xác định'}</p>
                            </div>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Đóng</button>
                        <button type="button" class="btn btn-primary" onclick="editProfile()">
                            <i class="fas fa-edit me-1"></i>Chỉnh sửa
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // Xóa modal cũ nếu có
    const oldModal = document.getElementById('profileModal');
    if (oldModal) {
        oldModal.remove();
    }
    
    // Thêm modal vào body
    document.body.insertAdjacentHTML('beforeend', modalHtml);
    
    // Hiển thị modal
    const modal = new bootstrap.Modal(document.getElementById('profileModal'));
    modal.show();
    
    // Xóa modal khi đóng
    document.getElementById('profileModal').addEventListener('hidden.bs.modal', function() {
        this.remove();
    });
}

/**
 * Chỉnh sửa profile - TODO: Sẽ được phát triển trong phiên bản tiếp theo
 */
// function editProfile() {
//     // Đóng profile modal
//     const profileModal = bootstrap.Modal.getInstance(document.getElementById('profileModal'));
//     if (profileModal) {
//         profileModal.hide();
//     }
//     
//     // TODO: Mở form chỉnh sửa profile
//     showAlert('Tính năng chỉnh sửa profile đang được phát triển', 'info');
// }

/**
 * Lấy token hiện tại
 */
function getAuthToken() {
    return authToken;
}

/**
 * Lấy thông tin user hiện tại
 */
function getCurrentUser() {
    return currentUser;
}

/**
 * Kiểm tra xem user có phải admin không
 */
function isAdmin() {
    return currentUser && currentUser.role === 'admin';
}

/**
 * Kiểm tra xem user có phải doctor không
 */
function isDoctor() {
    return currentUser && (currentUser.role === 'doctor' || currentUser.role === 'admin');
}

/**
 * Kiểm tra xem user đã đăng nhập chưa
 */
function isAuthenticated() {
    // Kiểm tra cả trong memory và localStorage để đảm bảo
    if (currentUser !== null && authToken !== null) {
        return true;
    }
    
    // Fallback: kiểm tra localStorage
    const token = localStorage.getItem('authToken');
    const userData = localStorage.getItem('userData');
    
    if (token && userData) {
        try {
            // Cập nhật lại biến toàn cục nếu chưa có
            if (!currentUser) {
                currentUser = JSON.parse(userData);
                // Đảm bảo có user_id và name
                if (!currentUser.user_id && currentUser.id) {
                    currentUser.user_id = currentUser.id;
                }
                if (!currentUser.name && currentUser.username) {
                    currentUser.name = currentUser.username;
                }
                // Set window.currentUser
                window.currentUser = currentUser;
            }
            if (!authToken) {
                authToken = token;
            }
            return true;
        } catch (error) {
            console.error('Lỗi parse userData:', error);
            return false;
        }
    }
    
    return false;
}

// Export functions để sử dụng trong các file khác
window.authModule = {
    getAuthToken,
    getCurrentUser,
    isAdmin,
    isDoctor,
    isAuthenticated,
    handleLogout,
    showAlert,
    clearAuthData,
    setupGlobalLogout
};

// Đăng ký global functions để dễ sử dụng
window.getAuthToken = getAuthToken;
window.getCurrentUser = getCurrentUser;
window.isAdmin = isAdmin;
window.isDoctor = isDoctor;
window.isAuthenticated = isAuthenticated;
window.logout = handleLogout;
window.showAlert = showAlert;
window.quickLogin = quickLogin;

console.log('Auth module functions exported to window');

// ===== CRITICAL: LOAD USER DATA ON PAGE LOAD =====
// Khôi phục user data từ localStorage khi page load
(function initAuth() {
    console.log(' Khởi tạo auth module...');
    
    // Load token từ localStorage
    const savedToken = localStorage.getItem('authToken');
    const savedUser = localStorage.getItem('userData');
    
    if (savedToken && savedUser) {
        try {
            authToken = savedToken;
            currentUser = JSON.parse(savedUser);
            console.log(' Đã load user từ localStorage:', currentUser.username);
            
            // Cập nhật UI ngay lập tức
            if (typeof updateUserInterface === 'function') {
                updateUserInterface();
            }
        } catch (error) {
            console.error(' Lỗi parse userData:', error);
            // Clear invalid data
            localStorage.removeItem('authToken');
            localStorage.removeItem('userData');
        }
    } else {
        console.log(' Không có user data trong localStorage');
    }
})();
