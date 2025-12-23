/**
 * QUICK FIX SCRIPT
 * Script này sẽ fix các vấn đề phổ biến về logout và navigation
 * Thêm vào cuối body của mọi trang HTML
 */

(function() {
    'use strict';
    
    console.log('Quick fix script loaded');
    
    // Đợi DOM load xong
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
    
    function init() {
        console.log('Initializing quick fixes...');
        
        // Fix 1: Đảm bảo logout buttons hoạt động
        setupLogoutButtons();
        
        // Fix 2: Đảm bảo user display name được cập nhật
        updateUserDisplay();
        
        // Fix 3: Show/hide admin menu
        toggleAdminMenu();
        
        // Fix 4: Highlight active nav item
        highlightActiveNav();
        
        // Fix 5: Tự động xử lý token hết hạn
        setupTokenExpirationHandler();
        
        // Fix 6: Force add badge với delay
        setTimeout(forceAddBadge, 500);
        setTimeout(forceAddBadge, 1000);
        setTimeout(forceAddBadge, 2000);
        
        // Fix 7: Fix Bootstrap dropdown
        setTimeout(fixBootstrapDropdown, 500);
        
        console.log('Quick fixes applied');
    }
    
    // **MỚI: Xử lý token hết hạn tự động**
    function setupTokenExpirationHandler() {
        // Override fetch để tự động kiểm tra token hết hạn
        const originalFetch = window.fetch;
        window.fetch = async function(...args) {
            const response = await originalFetch.apply(this, args);
            
            // Nếu token hết hạn (401), xóa và chuyển hướng
            if (response.status === 401) {
                const clonedResponse = response.clone();
                try {
                    const data = await clonedResponse.json();
                    if (data.error && data.error.toLowerCase().includes('token')) {
                        console.error('Token expired, clearing and redirecting...');
                        handleExpiredToken();
                    }
                } catch (e) {
                    // Ignore JSON parse errors
                }
            }
            
            return response;
        };
        
        console.log('Token expiration handler setup complete');
    }
    
    function handleExpiredToken() {
        // Xóa tất cả auth data
        localStorage.removeItem('authToken');
        localStorage.removeItem('userData');
        localStorage.removeItem('refreshToken');
        sessionStorage.clear();
        
        // Chuyển hướng về trang login với thông báo
        alert('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
        window.location.href = 'index.html';
    }
    
    function setupLogoutButtons() {
        // Tìm tất cả logout buttons/links
        const logoutSelectors = [
            '#logoutLink',
            '.logout-btn',
            '[data-action="logout"]',
            'a[href*="logout"]'
        ];
        
        logoutSelectors.forEach(selector => {
            const elements = document.querySelectorAll(selector);
            elements.forEach(el => {
                // Remove old listeners bằng cách clone node
                const newEl = el.cloneNode(true);
                el.parentNode.replaceChild(newEl, el);
                
                // Add new listener
                newEl.addEventListener('click', function(e) {
                    e.preventDefault();
                    performLogout();
                });
            });
        });
        
        console.log('Logout buttons setup complete');
    }
    
    function performLogout() {
        console.log(' Performing logout...');
        
        try {
            // Clear all auth data
            const hadToken = !!localStorage.getItem('authToken');
            console.log('Had token:', hadToken);
            
            localStorage.removeItem('authToken');
            localStorage.removeItem('userData');
            localStorage.removeItem('rememberMe');
            localStorage.removeItem('refreshToken');
            sessionStorage.clear();
            
            console.log(' Cleared all auth data');
            
            // Show message
            if (hadToken) {
                alert('Đã đăng xuất thành công!');
            }
            
            // Redirect
            console.log(' Redirecting to login page...');
            window.location.href = 'index.html';
            
        } catch (error) {
            console.error(' Error during logout:', error);
            alert('Lỗi khi đăng xuất: ' + error.message);
        }
    }
    
    // Export global function để test
    window.performLogout = performLogout;
    
    function updateUserDisplay() {
        try {
            const userData = localStorage.getItem('userData');
            if (userData) {
                // eslint-disable-next-line no-unused-vars
const user = JSON.parse(userData);
                
                // Update display name only (badge handled by auth.js)
                const displayElements = document.querySelectorAll('#userDisplayName, .user-display-name');
                displayElements.forEach(el => {
                    const username = user.name || user.username || 'User';
                    el.textContent = username;
                });
                
                console.log('User display updated:', user.username, 'Role:', user.role);
            }
        } catch (error) {
            console.error('Error updating user display:', error);
        }
    }
    
    function toggleAdminMenu() {
        try {
            const userData = localStorage.getItem('userData');
            if (userData) {
                // eslint-disable-next-line no-unused-vars
                const user = JSON.parse(userData);
                
                // Show community menu for all users
                const communityItems = document.querySelectorAll('#communityNavItem, .community-nav-item');
                communityItems.forEach(el => {
                    el.classList.remove('d-none');
                });
                console.log('Community menu visible for all users');
                
                // Admin menu removed from navbar - now available in chatbox widget only
            }
        } catch (error) {
            console.error('Error toggling admin menu:', error);
        }
    }
    
    function highlightActiveNav() {
        try {
            const currentPath = window.location.pathname;
            const currentPage = currentPath.split('/').pop() || 'index.html';
            
            // Remove active from all nav links
            document.querySelectorAll('.nav-link').forEach(link => {
                link.classList.remove('active');
            });
            
            // Add active to current page link
            document.querySelectorAll(`.nav-link[href="${currentPage}"]`).forEach(link => {
                link.classList.add('active');
            });
            
            console.log('Active nav highlighted:', currentPage);
        } catch (error) {
            console.error('Error highlighting nav:', error);
        }
    }
    
    // Force add badge với nhiều lần thử
    function forceAddBadge() {
        try {
            const userData = JSON.parse(localStorage.getItem('userData') || sessionStorage.getItem('userData'));
            if (!userData || !userData.role) {
                console.log(' Không có userData hoặc role');
                return;
            }
            
            const userDisplayName = document.getElementById('userDisplayName');
            if (!userDisplayName) {
                console.log(' Chưa tìm thấy userDisplayName element');
                return;
            }
            
            // Xóa badge cũ nếu có
            const existingBadge = userDisplayName.querySelector('.badge');
            if (existingBadge) {
                existingBadge.remove();
            }
            
            // Cập nhật tên user (không thêm badge - badge được quản lý riêng từ auth.js)
            const currentText = userDisplayName.textContent.trim();
            userDisplayName.textContent = currentText;
            console.log(' Cập nhật tên user thành công:', userData.role);
        } catch (error) {
            console.error(' Lỗi force add badge:', error);
        }
    }
    
    // Fix Bootstrap dropdown
    function fixBootstrapDropdown() {
        try {
            const dropdownToggle = document.querySelector('.dropdown-toggle');
            if (!dropdownToggle) {
                console.log(' Không tìm thấy dropdown toggle');
                return;
            }
            
            // Đảm bảo có các attributes cần thiết
            dropdownToggle.setAttribute('data-bs-toggle', 'dropdown');
            dropdownToggle.setAttribute('aria-expanded', 'false');
            
            // Tìm dropdown menu
            const dropdownMenu = dropdownToggle.nextElementSibling;
            if (dropdownMenu && dropdownMenu.classList.contains('dropdown-menu')) {
                dropdownMenu.setAttribute('aria-labelledby', 'navbarDropdown');
            }
            
            // Re-initialize Bootstrap dropdown
            if (typeof bootstrap !== 'undefined' && bootstrap.Dropdown) {
                new bootstrap.Dropdown(dropdownToggle);
                console.log(' Bootstrap dropdown re-initialized');
            }
            
            // Thêm click listener thủ công
            dropdownToggle.addEventListener('click', function(e) {
                e.preventDefault();
                const menu = this.nextElementSibling;
                if (menu) {
                    menu.classList.toggle('show');
                    this.setAttribute('aria-expanded', menu.classList.contains('show'));
                    console.log(' Dropdown toggled manually');
                }
            });
            
            console.log(' Fix dropdown thành công');
        } catch (error) {
            console.error(' Lỗi fix dropdown:', error);
        }
    }
    
    // Export để có thể gọi từ console
    window.quickFix = {
        setupLogoutButtons,
        updateUserDisplay,
        toggleAdminMenu,
        highlightActiveNav,
        performLogout,
        forceAddBadge,
        fixBootstrapDropdown
    };
    
})();
