/**
 * NAVBAR - Clean & Simple
 * Xử lý menu đồng đều và căn giữa
 */

(function() {
  'use strict';

  // Force uniform size cho tất cả menu items
  function enforceUniformSize() {
    const menuItems = document.querySelectorAll('.menu-item');
    const menuLinks = document.querySelectorAll('.menu-link');

    menuItems.forEach(item => {
      item.style.width = '150px';
      item.style.minWidth = '150px';
      item.style.maxWidth = '150px';
      item.style.height = '52px';
      item.style.minHeight = '52px';
      item.style.maxHeight = '52px';
      item.style.flex = '0 0 150px';
    });

    menuLinks.forEach(link => {
      link.style.width = '150px';
      link.style.minWidth = '150px';
      link.style.maxWidth = '150px';
      link.style.height = '52px';
      link.style.minHeight = '52px';
      link.style.maxHeight = '52px';
      link.style.flex = '0 0 150px';
      link.style.transform = 'none';
    });
  }

  // Set active menu item
  function setActiveMenu() {
    const currentPage = window.location.pathname.split('/').pop() || 'dashboard.html';
    const menuLinks = document.querySelectorAll('.menu-link');

    menuLinks.forEach(link => {
      const href = link.getAttribute('href');
      if (href && href.includes(currentPage.replace('.html', ''))) {
        link.classList.add('active');
      } else {
        link.classList.remove('active');
      }
    });
  }

  // Mobile toggle
  function initMobileToggle() {
    const toggle = document.getElementById('mobileMenuToggle');
    const menuSection = document.querySelector('.navbar-menu-section');
    const userSection = document.querySelector('.navbar-user-section');

    if (toggle && menuSection) {
      toggle.addEventListener('click', function() {
        toggle.classList.toggle('active');
        menuSection.classList.toggle('active');
        
        if (window.innerWidth <= 768 && userSection) {
          if (menuSection.classList.contains('active')) {
            userSection.style.display = 'flex';
          } else {
            setTimeout(() => {
              if (!menuSection.classList.contains('active')) {
                userSection.style.display = 'none';
              }
            }, 400);
          }
        }
      });
    }
  }

  // User dropdown
  function initUserDropdown() {
    const userProfile = document.getElementById('userProfileDropdown');
    
    if (userProfile) {
      userProfile.addEventListener('click', function(e) {
        e.stopPropagation();
        userProfile.classList.toggle('active');
      });

      document.addEventListener('click', function(e) {
        if (!userProfile.contains(e.target)) {
          userProfile.classList.remove('active');
        }
      });

      // Logout
      const logoutLink = document.getElementById('logoutLink');
      if (logoutLink) {
        logoutLink.addEventListener('click', function(e) {
          e.preventDefault();
          if (confirm('Bạn có chắc chắn muốn đăng xuất?')) {
            localStorage.removeItem('authToken');
            localStorage.removeItem('userData');
            window.location.href = 'index.html';
          }
        });
      }
    }
  }

  // Update user info
  function updateUserInfo() {
    const userData = localStorage.getItem('userData');
    if (userData) {
      const user = JSON.parse(userData);
      
      const displayName = document.getElementById('userDisplayName');
      if (displayName) {
        displayName.textContent = user.name || user.username || 'User';
      }

      const roleBadge = document.getElementById('userRoleBadge');
      if (roleBadge) {
        const roleMap = {
          'admin': { text: 'QUẢN TRỊ', class: 'bg-danger' },
          'doctor': { text: 'BÁC SĨ', class: 'bg-success' },
          'patient': { text: 'BỆNH NHÂN', class: 'bg-info' }
        };
        
        const roleInfo = roleMap[user.role];
        if (roleInfo) {
          roleBadge.textContent = roleInfo.text;
          roleBadge.className = `user-badge ${roleInfo.class}`;
        }
      }
    }
  }

  // Initialize
  function init() {
    enforceUniformSize();
    setActiveMenu();
    initMobileToggle();
    initUserDropdown();
    updateUserInfo();

    // Re-enforce on resize
    window.addEventListener('resize', enforceUniformSize);
    
    // Re-enforce periodically
    setInterval(enforceUniformSize, 1000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
