// ===================================
// FLOATING CHATBOX WIDGET
// ===================================

document.addEventListener('DOMContentLoaded', function() {
  // Tạo HTML cho chatbox widget
  const chatboxHTML = `
    <div class="chatbox-widget">
      <!-- Admin Panel Button (Separate bubble above chat button) -->
      <button class="admin-bubble-button" id="adminBubbleBtn" style="display: none;" title="Admin Panel" data-hide-on-admin>
        <i class="fas fa-crown"></i>
      </button>

      <!-- Chatbox Button -->
      <button class="chatbox-button" id="chatboxToggle">
        <i class="fas fa-comments"></i>
        <span class="chatbox-badge">1</span>
      </button>

      <!-- Chatbox Window -->
      <div class="chatbox-window" id="chatboxWindow">
        <!-- Header -->
        <div class="chatbox-header">
          <div class="chatbox-header-info">
            <div class="chatbox-avatar">
              <i class="fas fa-robot"></i>
            </div>
            <div class="chatbox-title">
              <h4>Trợ lý AI Healthcare</h4>
              <div class="chatbox-status">
                <span class="status-dot"></span>
                <span>Đang hoạt động</span>
              </div>
            </div>
          </div>
          <div class="chatbox-header-actions">
            <button class="chatbox-history-btn" id="chatboxHistoryToggle" title="Lịch sử trò chuyện">
              <i class="fas fa-history"></i>
            </button>
            <button class="chatbox-close" id="chatboxClose">
              <i class="fas fa-times"></i>
            </button>
          </div>
        </div>

        <!-- Body -->
        <div class="chatbox-body" id="chatboxBody">
          <div class="chatbox-welcome">
            <i class="fas fa-comments"></i>
            <h5>Xin chào! </h5>
            <p>Tôi có thể giúp gì cho bạn hôm nay?</p>
            
            <!-- Quick Actions -->
            <div class="quick-actions">
              <button class="quick-action-btn" onclick="sendQuickMessage('Tôi muốn dự đoán bệnh từ triệu chứng')">
                <i class="fas fa-brain"></i>
                <span>Dự đoán bệnh từ triệu chứng</span>
              </button>
              <button class="quick-action-btn" onclick="sendQuickMessage('Tôi muốn tra cứu thông tin thuốc')">
                <i class="fas fa-pills"></i>
                <span>Tra cứu thông tin thuốc</span>
              </button>
              <button class="quick-action-btn" onclick="sendQuickMessage('Tôi muốn đặt lịch khám với bác sĩ')">
                <i class="fas fa-calendar-check"></i>
                <span>Đặt lịch hẹn với bác sĩ</span>
              </button>
              <button class="quick-action-btn" onclick="goToChatPage()">
                <i class="fas fa-robot"></i>
                <span>Mở trang chat đầy đủ</span>
              </button>
            </div>
          </div>
        </div>

        <!-- History Panel (Hidden by default) -->
        <div class="chatbox-history-panel" id="chatboxHistoryPanel">
          <div class="history-header">
            <h5><i class="fas fa-history me-2"></i>Lịch sử trò chuyện</h5>
            <button class="history-close" id="chatboxHistoryClose">
              <i class="fas fa-times"></i>
            </button>
          </div>
          <div class="history-content" id="historyContent">
            <p class="empty-history">Chưa có lịch sử trò chuyện</p>
          </div>
        </div>

        <!-- Footer -->
        <div class="chatbox-footer">
          <input 
            type="text" 
            class="chatbox-input" 
            id="chatboxInput"
            placeholder="Nhập tin nhắn..."
          >
          <button class="chatbox-send" id="chatboxSend">
            <i class="fas fa-paper-plane"></i>
          </button>
        </div>
      </div>
    </div>
  `;

  // Kiểm tra xem có đang ở trang admin không TRƯỚC KHI thêm HTML
  const currentPage = window.location.pathname.toLowerCase();
  const isAdminPage = currentPage.includes('admin.html') || 
                     currentPage.includes('admin-dashboard.html') ||
                     currentPage.includes('admin-community.html');
  
  // Thêm chatbox vào body
  document.body.insertAdjacentHTML('beforeend', chatboxHTML);
  
  // Nếu đang ở trang admin, ẩn ngay admin bubble HOÀN TOÀN
  if (isAdminPage) {
    const adminBubble = document.getElementById('adminBubbleBtn');
    
    if (adminBubble) {
      adminBubble.style.display = 'none';
      adminBubble.style.visibility = 'hidden';
      adminBubble.style.opacity = '0';
      adminBubble.style.pointerEvents = 'none';
      adminBubble.style.position = 'absolute';
      adminBubble.style.left = '-9999px';
      adminBubble.setAttribute('data-hide-on-admin', 'true');
    }
  }

  // Lấy các elements
  const chatboxToggle = document.getElementById('chatboxToggle');
  const chatboxWindow = document.getElementById('chatboxWindow');
  const chatboxClose = document.getElementById('chatboxClose');
  const chatboxInput = document.getElementById('chatboxInput');
  const chatboxSend = document.getElementById('chatboxSend');
  const chatboxBody = document.getElementById('chatboxBody');
  const chatboxHistoryToggle = document.getElementById('chatboxHistoryToggle');
  const chatboxHistoryPanel = document.getElementById('chatboxHistoryPanel');
  const chatboxHistoryClose = document.getElementById('chatboxHistoryClose');
  const adminBubbleBtn = document.getElementById('adminBubbleBtn');
  // Admin menu horizontal và modal panel đã được xóa

  // Khi nhấn vào admin bubble, đi thẳng đến trang quản trị (không hiện menu nữa)
  if (adminBubbleBtn) {
    adminBubbleBtn.addEventListener('click', function(e) {
      e.preventDefault();
      e.stopPropagation();
      // Điều hướng trực tiếp đến trang admin
      window.location.href = 'admin.html';
    });
  }

  // Admin menu đã được xóa - không còn cần xử lý menu items

  // Admin modal đã được xóa - không còn cần close handlers

  // Toggle chatbox
  chatboxToggle.addEventListener('click', function() {
    chatboxWindow.classList.toggle('active');
    // Ẩn badge khi mở
    const badge = this.querySelector('.chatbox-badge');
    if (badge && chatboxWindow.classList.contains('active')) {
      badge.style.display = 'none';
    }
    // Focus vào input khi mở
    if (chatboxWindow.classList.contains('active')) {
      chatboxInput.focus();
    }
  });

  // Close chatbox
  chatboxClose.addEventListener('click', function() {
    chatboxWindow.classList.remove('active');
  });

  // History toggle
  chatboxHistoryToggle.addEventListener('click', function() {
    chatboxHistoryPanel.classList.toggle('active');
  });

  // History close
  chatboxHistoryClose.addEventListener('click', function() {
    chatboxHistoryPanel.classList.remove('active');
  });

  // Admin menu đã được xóa - chỉ xử lý chatbox
  document.addEventListener('click', function(e) {
    // Xử lý chatbox (luôn hoạt động)
    if (!e.target.closest('.chatbox-widget')) {
      chatboxWindow.classList.remove('active');
    }
  });

  // Send message function
  async function sendMessage() {
    const message = chatboxInput.value.trim();
    if (!message) return;

    // Add user message to chat
    addMessageToChat('user', message);
    chatboxInput.value = '';

    // Show typing indicator
    showTypingIndicator();

    try {
      // Get token - check both possible locations
      const token = localStorage.getItem('authToken') || localStorage.getItem('token');
      console.log(' Token found:', token ? 'Yes' : 'No');
      
      const headers = {
        'Content-Type': 'application/json'
      };
      
      // Only add token if user is logged in
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      console.log(' Sending message to API:', message);

      // Call API to get response
      const response = await fetch('/api/chat/send', {
        method: 'POST',
        headers: headers,
        body: JSON.stringify({ query: message })
      });

      console.log(' Response status:', response.status);
      
      // Handle 401 Unauthorized
      if (response.status === 401) {
        removeTypingIndicator();
        console.log(' Unauthorized - User not logged in');
        const loginMsg = 'Vui lòng <a href="/index.html" style="color: #667eea; text-decoration: underline;">đăng nhập</a> để sử dụng chatbot. Hoặc bạn có thể chat tại <a href="/chat.html" style="color: #667eea; text-decoration: underline;">trang chat chính</a>.';
        addMessageToChat('bot', loginMsg, true);
      } else {
        const data = await response.json();
        console.log(' Response data:', data);
        
        // Remove typing indicator
        removeTypingIndicator();

        if (data.success && data.data && data.data.reply) {
          // Add bot response to chat (same format as chat.js)
          console.log(' Adding bot response');
          addMessageToChat('bot', data.data.reply);
        } else if (data.success && data.response) {
          // Fallback for different response format
          console.log(' Adding bot response (alternate format)');
          addMessageToChat('bot', data.response);
        } else {
          console.log(' Error response:', data.error || data.message);
          addMessageToChat('bot', data.error || data.message || 'Xin lỗi, đã có lỗi xảy ra. Vui lòng thử lại.');
        }
      }
    } catch (error) {
      console.error(' Chat error:', error);
      removeTypingIndicator();
      addMessageToChat('bot', 'Không thể kết nối đến server. Vui lòng kiểm tra kết nối mạng.');
    }

    // Scroll to bottom
    scrollToBottom();
  }

  // Add message to chat UI
  function addMessageToChat(sender, message, isHTML = false) {
    // Remove welcome message if exists
    const welcomeMsg = chatboxBody.querySelector('.chatbox-welcome');
    if (welcomeMsg) {
      welcomeMsg.remove();
    }

    const messageDiv = document.createElement('div');
    messageDiv.className = `chat-message ${sender}-message`;
    
    const time = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    
    if (isHTML) {
      messageDiv.innerHTML = `
        <div class="message-content">
          <div class="message-text">${message}</div>
          <div class="message-time">${time}</div>
        </div>
      `;
    } else {
      messageDiv.innerHTML = `
        <div class="message-content">
          <div class="message-text">${escapeHtml(message)}</div>
          <div class="message-time">${time}</div>
        </div>
      `;
    }
    
    chatboxBody.appendChild(messageDiv);
  }

  // Helper function to escape HTML
  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  // Show typing indicator
  function showTypingIndicator() {
    const typingDiv = document.createElement('div');
    typingDiv.className = 'typing-indicator';
    typingDiv.id = 'typingIndicator';
    typingDiv.innerHTML = `
      <div class="typing-dots">
        <span></span>
        <span></span>
        <span></span>
      </div>
    `;
    chatboxBody.appendChild(typingDiv);
    scrollToBottom();
  }

  // Remove typing indicator
  function removeTypingIndicator() {
    const typingIndicator = document.getElementById('typingIndicator');
    if (typingIndicator) {
      typingIndicator.remove();
    }
  }

  // Scroll to bottom of chat
  function scrollToBottom() {
    chatboxBody.scrollTop = chatboxBody.scrollHeight;
  }

  // Send button click
  chatboxSend.addEventListener('click', sendMessage);

  // Enter key to send
  chatboxInput.addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
      sendMessage();
    }
  });

  // Make sendQuickMessage available globally
  window.sendQuickMessage = function(message) {
    // Remove welcome message
    const welcomeMsg = chatboxBody.querySelector('.chatbox-welcome');
    if (welcomeMsg) {
      welcomeMsg.remove();
    }
    
    // Add user message
    addMessageToChat('user', message);
    
    // Show typing and get response
    showTypingIndicator();
    
    setTimeout(async () => {
      try {
        // Get token - check both possible locations
        const token = localStorage.getItem('authToken') || localStorage.getItem('token');
        const headers = {
          'Content-Type': 'application/json'
        };
        
        // Only add token if user is logged in
        if (token) {
          headers.Authorization = `Bearer ${token}`;
        }

        const response = await fetch('/api/chat/send', {
          method: 'POST',
          headers: headers,
          body: JSON.stringify({ query: message })
        });

        const data = await response.json();
        removeTypingIndicator();

        if (data.success) {
          addMessageToChat('bot', data.response);
        } else if (response.status === 401) {
          const loginMsg = 'Vui lòng <a href="/index.html" style="color: #667eea; text-decoration: underline;">đăng nhập</a> để sử dụng chatbot. Hoặc bạn có thể chat tại <a href="/chat.html" style="color: #667eea; text-decoration: underline;">trang chat chính</a>.';
          addMessageToChat('bot', loginMsg, true);
        } else {
          addMessageToChat('bot', data.error || 'Xin lỗi, đã có lỗi xảy ra. Vui lòng thử lại.');
        }
      } catch (error) {
        console.error('Chat error:', error);
        removeTypingIndicator();
        addMessageToChat('bot', 'Không thể kết nối đến server. Vui lòng kiểm tra kết nối mạng.');
      }
      
      scrollToBottom();
    }, 500);
  };

  // Function to go to full chat page
  window.goToChatPage = function() {
    window.location.href = '/chat.html';
  };

  // Function to go to admin panel
  window.goToAdminPanel = function(e) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    // Redirect to main admin page
    window.location.href = '/admin.html';
  };

  // Check if user is admin and show admin button - chỉ hiển thị ở trang chủ, không hiển thị ở trang admin
  function checkAdminStatus() {
    const token = localStorage.getItem('authToken') || localStorage.getItem('token');
    if (!token) return;

    // Kiểm tra xem có đang ở trang admin không
    const currentPage = window.location.pathname.toLowerCase();
    const isAdminPage = currentPage.includes('admin.html') || 
                       currentPage.includes('admin-dashboard.html') ||
                       currentPage.includes('admin-community.html');
    
    // Nếu đang ở trang admin, ẩn admin bubble
    if (isAdminPage) {
      const adminBubble = document.getElementById('adminBubbleBtn');
      
      if (adminBubble) {
        adminBubble.style.display = 'none';
      }
      
      return; // Dừng lại, không hiển thị admin bubble
    }

    try {
      // Decode JWT token to check role
      const payload = JSON.parse(atob(token.split('.')[1]));
      if (payload.role === 'admin') {
        const adminBubble = document.getElementById('adminBubbleBtn');
        
        // Chỉ hiển thị ở trang chủ hoặc các trang không phải admin
        if (adminBubble) {
          adminBubble.style.display = 'flex';
        }
      }
    } catch (error) {
      console.error('Error checking admin status:', error);
    }
  }

  // Admin menu và các functions liên quan đã được xóa

  // Check admin status on load - chạy ngay sau khi DOM ready
  // Đảm bảo kiểm tra nhiều lần để ẩn menu nếu đang ở trang admin
  setTimeout(function() {
    checkAdminStatus();
  }, 0);
  
  // Chạy lại sau khi DOM hoàn toàn load
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', checkAdminStatus);
  } else {
    checkAdminStatus();
  }
  
  // Ẩn admin bubble và menu khi chuyển đến trang admin
  // Theo dõi khi URL thay đổi (hash change hoặc page navigation)
  window.addEventListener('hashchange', function() {
    checkAdminStatus();
  });
  
  // Kiểm tra lại khi popstate (back/forward button)
  window.addEventListener('popstate', function() {
    checkAdminStatus();
  });
  
  // Kiểm tra lại sau khi DOM đã load hoàn toàn
  window.addEventListener('load', function() {
    checkAdminStatus();
  });
  
  // Kiểm tra định kỳ để đảm bảo menu bị ẩn ở trang admin (fallback)
  setInterval(function() {
    const currentPageCheck = window.location.pathname.toLowerCase();
    const isAdminPageCheck = currentPageCheck.includes('admin.html') || 
                            currentPageCheck.includes('admin-dashboard.html') ||
                            currentPageCheck.includes('admin-community.html');
    
    if (isAdminPageCheck) {
      const adminBubble = document.getElementById('adminBubbleBtn');
      
      if (adminBubble) {
        adminBubble.style.display = 'none';
        adminBubble.style.visibility = 'hidden';
        adminBubble.style.opacity = '0';
        adminBubble.style.pointerEvents = 'none';
        adminBubble.style.position = 'absolute';
        adminBubble.style.left = '-9999px';
        adminBubble.setAttribute('data-hide-on-admin', 'true');
      }
    }
  }, 500); // Kiểm tra mỗi 500ms
});
