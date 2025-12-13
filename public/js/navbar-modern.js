/**
 * MODERN NAVBAR - JavaScript Handler
 * Simple, Stable, No Bugs
 */

(function() {
  'use strict';

  // Initialize
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  function init() {
    setupActiveState();
    setupMobileToggle();
    setupUserDropdown();
    updateUserInfo();
  }

  /**
   * Set active menu item based on current page
   */
  function setupActiveState() {
    try {
      const currentPath = window.location.pathname;
      const currentPage = currentPath.split('/').pop() || 'dashboard.html';
      const currentPageName = currentPage.replace('.html', '').toLowerCase();
      
      const menuLinks = document.querySelectorAll('.menu-link');
      menuLinks.forEach(link => {
        link.classList.remove('active');
        const href = link.getAttribute('href');
        if (href) {
          const hrefPage = href.replace('.html', '').toLowerCase();
          if (currentPageName === hrefPage || 
              (currentPageName === 'index' && hrefPage === 'dashboard') ||
              (currentPageName === '' && hrefPage === 'dashboard')) {
            link.classList.add('active');
            const menuItem = link.closest('.menu-item');
            if (menuItem) {
              menuItem.classList.add('active');
            }
          }
        }
      });
    } catch (error) {
      console.error('Error setting active state:', error);
    }
  }

  /**
   * Mobile menu toggle
   */
  function setupMobileToggle() {
    try {
      const toggle = document.getElementById('mobileMenuToggle');
      const menuSection = document.querySelector('.navbar-menu-section');
      const userSection = document.querySelector('.navbar-user-section');
      
      if (toggle && menuSection) {
        toggle.addEventListener('click', function(e) {
          e.stopPropagation();
          e.preventDefault();
          
          const isActive = toggle.classList.toggle('active');
          menuSection.classList.toggle('active', isActive);
          
          // Show/hide user section on mobile
          if (window.innerWidth <= 991.98 && userSection) {
            if (isActive) {
              // User section will be shown via CSS (sibling selector)
              setTimeout(() => {
                userSection.style.display = 'flex';
              }, 100);
            } else {
              setTimeout(() => {
                if (!menuSection.classList.contains('active')) {
                  userSection.style.display = 'none';
                }
              }, 400);
            }
          }
        });

        // Close menu when clicking outside (mobile only)
        document.addEventListener('click', function(e) {
          if (window.innerWidth <= 991.98) {
            if (!e.target.closest('.navbar-container') && 
                !e.target.closest('.user-dropdown-menu') &&
                !e.target.closest('.mobile-toggle')) {
              toggle.classList.remove('active');
              menuSection.classList.remove('active');
              if (userSection) {
                setTimeout(() => {
                  userSection.style.display = 'none';
                }, 400);
              }
            }
          }
        });

        // Handle window resize
        let resizeTimer;
        window.addEventListener('resize', function() {
          clearTimeout(resizeTimer);
          resizeTimer = setTimeout(function() {
            if (window.innerWidth > 991.98) {
              toggle.classList.remove('active');
              menuSection.classList.remove('active');
              if (userSection) {
                userSection.style.display = 'flex';
                userSection.style.maxHeight = '';
                userSection.style.opacity = '';
                userSection.style.visibility = '';
              }
            } else {
              // On mobile, ensure menu is hidden by default
              if (!toggle.classList.contains('active')) {
                menuSection.classList.remove('active');
                if (userSection) {
                  userSection.style.display = 'none';
                }
              }
            }
          }, 250);
        });
      }
    } catch (error) {
      console.error('Error setting up mobile toggle:', error);
    }
  }

  /**
   * User dropdown toggle
   */
  function setupUserDropdown() {
    try {
      const userProfile = document.getElementById('userProfileDropdown');
      
      if (userProfile) {
        userProfile.addEventListener('click', function(e) {
          e.stopPropagation();
          userProfile.classList.toggle('active');
        });

        // Close dropdown when clicking outside
        document.addEventListener('click', function(e) {
          if (!e.target.closest('.navbar-user-section')) {
            userProfile.classList.remove('active');
          }
        });

        // Logout link
        const logoutLink = document.getElementById('logoutLink');
        if (logoutLink) {
          logoutLink.addEventListener('click', function(e) {
            e.preventDefault();
            if (confirm('Bạn có chắc chắn muốn đăng xuất?')) {
              localStorage.removeItem('authToken');
              localStorage.removeItem('userData');
              localStorage.removeItem('rememberMe');
              localStorage.removeItem('refreshToken');
              sessionStorage.clear();
              window.location.href = 'index.html';
            }
          });
        }

        // Profile link
        const profileLink = document.getElementById('profileLink');
        if (profileLink) {
          profileLink.addEventListener('click', function(e) {
            e.preventDefault();
            window.location.href = 'profile.html';
          });
        }

        // Settings link
        const settingsLink = document.getElementById('settingsLink');
        if (settingsLink) {
          settingsLink.addEventListener('click', function(e) {
            e.preventDefault();
            // Navigate to settings if available
            console.log('Settings clicked');
          });
        }
      }
    } catch (error) {
      console.error('Error setting up user dropdown:', error);
    }
  }

  /**
   * Update user info from localStorage
   */
  function updateUserInfo() {
    try {
      const userData = localStorage.getItem('userData');
      if (userData) {
        const user = JSON.parse(userData);
        
        // Update display name
        const displayName = document.getElementById('userDisplayName');
        if (displayName) {
          displayName.textContent = user.name || user.username || 'User';
        }

        // Update role badge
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
            roleBadge.style.display = 'inline-block';
          } else {
            roleBadge.style.display = 'none';
          }
        }
      }
    } catch (error) {
      console.error('Error updating user info:', error);
    }
  }

  // Re-update user info after auth.js loads
  setTimeout(updateUserInfo, 500);
  setTimeout(updateUserInfo, 1500);

})();
