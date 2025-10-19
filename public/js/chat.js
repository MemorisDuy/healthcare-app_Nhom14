/**
 * CHAT.JS - Xử lý logic cho trang chatbot AI
 * Tác giả: Nguyễn Ngọc Duy
 * Chức năng: Chat với AI, lịch sử chat, xuất chat
 */

// Biến global để lưu trữ dữ liệu
let chatHistory = [];
let isTyping = false;
let currentChatId = null;

// Khởi tạo khi trang được tải
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 Khởi tạo trang Chat...');
    
    // Kiểm tra authentication
    checkAuthentication();
    
    // Load dữ liệu ban đầu
    loadInitialData();
    
    // Setup event listeners
    setupEventListeners();
    
    // Load chat history
    loadChatHistory();
    
    console.log('✅ Chat page initialized successfully');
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
            console.log(`User authenticated: ${user.username} (${user.role})`);
        } catch (error) {
            console.error('Error parsing user data:', error);
        }
    }
}

/**
 * Load dữ liệu ban đầu
 */
async function loadInitialData() {
    try {
        console.log('📊 Loading initial data...');
        
        // Load chat stats
        await loadChatStats();
        
        console.log('✅ Initial data loaded successfully');
    } catch (error) {
        console.error('❌ Error loading initial data:', error);
        showAlert('Lỗi khi tải dữ liệu ban đầu', 'danger');
    }
}

/**
 * Load thống kê chat
 */
async function loadChatStats() {
    try {
        console.log('📈 Loading chat stats...');
        
        // Tạm thời dùng mock data vì endpoint chưa có
        const mockStats = {
            todayQuestions: 0,
            totalQuestions: 0,
            avgResponseTime: '< 2s'
        };
        
        updateChatStats(mockStats);
        console.log('✅ Chat stats loaded (mock data)');
        
        // TODO: Implement /api/chat/stats endpoint hoặc dùng /api/chat/admin/statistics
    } catch (error) {
        console.error('❌ Error loading chat stats:', error);
    }
}

/**
 * Cập nhật thống kê chat
 */
function updateChatStats(stats) {
    const todayQuestionsElement = document.getElementById('todayQuestions');
    if (todayQuestionsElement) {
        todayQuestionsElement.textContent = stats.todayQuestions || 0;
    }
    
    console.log('✅ Chat stats updated');
}

/**
 * Load lịch sử chat
 */
async function loadChatHistory() {
    try {
        console.log('💬 Loading chat history...');
        
        const response = await authenticatedFetch('/api/chat/history?limit=10');
        const data = await response.json();
        
        if (data.success) {
            chatHistory = data.data.chatLogs;
            displayChatHistory();
            console.log(`✅ Loaded ${chatHistory.length} chat history items`);
        } else {
            throw new Error(data.error || 'Failed to load chat history');
        }
    } catch (error) {
        console.error('❌ Error loading chat history:', error);
        // Không hiển thị alert vì không quan trọng lắm
    }
}

/**
 * Hiển thị lịch sử chat
 */
function displayChatHistory() {
    const chatHistoryElement = document.getElementById('chatHistory');
    if (!chatHistoryElement) return;
    
    if (chatHistory.length === 0) {
        chatHistoryElement.innerHTML = `
            <div class="text-center text-muted py-3">
                <i class="fas fa-history fa-2x mb-2"></i>
                <p>Chưa có lịch sử chat</p>
            </div>
        `;
        return;
    }
    
    // Tạo HTML cho lịch sử chat
    const historyHTML = chatHistory.map(chat => {
        const date = new Date(chat.date);
        const formattedDate = date.toLocaleDateString('vi-VN');
        const formattedTime = date.toLocaleTimeString('vi-VN', { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
        
        return `
            <div class="chat-history-item border-bottom pb-2 mb-2">
                <div class="d-flex justify-content-between align-items-start">
                    <div class="flex-grow-1">
                        <div class="fw-semibold text-truncate" title="${chat.query}">
                            ${chat.query.length > 50 ? chat.query.substring(0, 50) + '...' : chat.query}
                        </div>
                        <small class="text-muted">${formattedDate} ${formattedTime}</small>
                    </div>
                    <button class="btn btn-sm btn-outline-primary" onclick="loadChatFromHistory('${chat.chat_log_id}')">
                        <i class="fas fa-reply"></i>
                    </button>
                </div>
            </div>
        `;
    }).join('');
    
    chatHistoryElement.innerHTML = historyHTML;
    console.log('✅ Chat history displayed');
}

/**
 * Setup event listeners
 */
function setupEventListeners() {
    console.log('🎧 Setting up event listeners...');
    
    // Chat form submission
    const chatForm = document.getElementById('chatForm');
    if (chatForm) {
        chatForm.addEventListener('submit', handleChatSubmit);
    }
    
    // Chat input enter key
    const chatInput = document.getElementById('chatInput');
    if (chatInput) {
        chatInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleChatSubmit(e);
            }
        });
    }
    
    // Send button click
    const sendBtn = document.getElementById('sendBtn');
    if (sendBtn) {
        sendBtn.addEventListener('click', handleChatSubmit);
    }
    
    console.log('✅ Event listeners setup complete');
}

/**
 * Xử lý submit chat form
 */
async function handleChatSubmit(event) {
    event.preventDefault();
    
    if (isTyping) {
        console.log('⚠️ Already processing a message, ignoring new submission');
        return;
    }
    
    try {
        const chatInput = document.getElementById('chatInput');
        const message = chatInput.value.trim();
        
        if (!message) {
            console.log('⚠️ Empty message, ignoring');
            return;
        }
        
        console.log('💬 Sending chat message:', message);
        
        // Clear input
        chatInput.value = '';
        
        // Add user message to chat
        addMessageToChat('user', message);
        
        // Show typing indicator
        showTypingIndicator(true);
        isTyping = true;
        
        // Gửi request đến AI
        const response = await authenticatedFetch('/api/chat/send', {
            method: 'POST',
            body: JSON.stringify({ query: message })
        });
        
        const data = await response.json();
        
        if (data.success && data.data && data.data.reply) {
            // Add AI response to chat
            addMessageToChat('ai', data.data.reply);
            
            // Update chat history
            await loadChatHistory();
            
            console.log('✅ Chat message sent successfully');
        } else {
            const errorMsg = data.error || data.message || 'Failed to get AI response';
            console.error('❌ API Error:', errorMsg);
            throw new Error(errorMsg);
        }
        
    } catch (error) {
        console.error('❌ Error sending chat message:', error);
        addMessageToChat('ai', 'Xin lỗi, tôi gặp lỗi khi xử lý câu hỏi của bạn. Vui lòng thử lại sau.');
        showAlert('Lỗi khi gửi tin nhắn', 'danger');
    } finally {
        showTypingIndicator(false);
        isTyping = false;
    }
}

/**
 * Thêm tin nhắn vào chat
 */
function addMessageToChat(sender, message) {
    const chatMessages = document.getElementById('chatMessages');
    if (!chatMessages) return;
    
    const messageId = 'msg-' + Date.now();
    const isUser = sender === 'user';
    const messageClass = isUser ? 'user-message' : 'ai-message';
    const avatarIcon = isUser ? 'fas fa-user' : 'fas fa-robot';
    const senderName = isUser ? 'Bạn' : 'AI Tư vấn sức khỏe';
    
    const messageHTML = `
        <div class="message ${messageClass}" id="${messageId}">
            <div class="message-avatar">
                <i class="${avatarIcon}"></i>
            </div>
            <div class="message-content">
                <div class="message-header">
                    <strong>${senderName}</strong>
                    <small class="text-muted">${new Date().toLocaleTimeString('vi-VN')}</small>
                </div>
                <div class="message-text">
                    ${formatMessage(message)}
                </div>
            </div>
        </div>
    `;
    
    chatMessages.insertAdjacentHTML('beforeend', messageHTML);
    
    // Scroll to bottom
    chatMessages.scrollTop = chatMessages.scrollHeight;
    
    console.log(`✅ Message added to chat: ${sender}`);
}

/**
 * Format message text
 */
function formatMessage(message) {
    // Kiểm tra message có tồn tại không
    if (!message) {
        return '';
    }
    
    // Convert to string if not already
    message = String(message);
    
    // Convert line breaks to HTML
    let formatted = message.replace(/\n/g, '<br>');
    
    // Convert URLs to links
    formatted = formatted.replace(/(https?:\/\/[^\s]+)/g, '<a href="$1" target="_blank">$1</a>');
    
    // Convert bullet points
    formatted = formatted.replace(/^[\s]*[-*]\s(.+)$/gm, '<li>$1</li>');
    formatted = formatted.replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>');
    
    return formatted;
}

/**
 * Hiển thị typing indicator
 */
function showTypingIndicator(show) {
    const typingIndicator = document.getElementById('typingIndicator');
    if (!typingIndicator) return;
    
    if (show) {
        typingIndicator.classList.remove('d-none');
        
        // Scroll to bottom
        const chatMessages = document.getElementById('chatMessages');
        if (chatMessages) {
            chatMessages.scrollTop = chatMessages.scrollHeight;
        }
    } else {
        typingIndicator.classList.add('d-none');
    }
}

/**
 * Hỏi câu hỏi từ quick questions
 */
function askQuestion(question) {
    console.log('❓ Asking quick question:', question);
    
    const chatInput = document.getElementById('chatInput');
    if (chatInput) {
        chatInput.value = question;
        chatInput.focus();
        
        // Trigger submit
        const event = new Event('submit');
        document.getElementById('chatForm').dispatchEvent(event);
    }
}

/**
 * Clear chat
 */
async function clearChat() {
    try {
        console.log('🗑️ Clearing chat...');
        
        if (!confirm('Bạn có chắc chắn muốn xóa toàn bộ cuộc trò chuyện?')) {
            return;
        }
        
        const chatMessages = document.getElementById('chatMessages');
        if (chatMessages) {
            // Keep only welcome message
            const welcomeMessage = chatMessages.querySelector('.ai-message:first-child');
            chatMessages.innerHTML = '';
            if (welcomeMessage) {
                chatMessages.appendChild(welcomeMessage);
            }
        }
        
        showAlert('Đã xóa cuộc trò chuyện', 'success');
        console.log('✅ Chat cleared');
        
    } catch (error) {
        console.error('❌ Error clearing chat:', error);
        showAlert('Lỗi khi xóa chat', 'danger');
    }
}

/**
 * Export chat
 */
async function exportChat() {
    try {
        console.log('📤 Exporting chat...');
        
        const chatMessages = document.querySelectorAll('.message');
        if (chatMessages.length <= 1) { // Only welcome message
            showAlert('Không có nội dung chat để xuất', 'warning');
            return;
        }
        
        let chatContent = '=== LỊCH SỬ CHAT ===\n';
        chatContent += `Ngày xuất: ${new Date().toLocaleString('vi-VN')}\n\n`;
        
        chatMessages.forEach(message => {
            const sender = message.classList.contains('user-message') ? 'Bạn' : 'AI';
            const time = message.querySelector('.message-header small').textContent;
            const text = message.querySelector('.message-text').textContent;
            
            chatContent += `[${time}] ${sender}: ${text}\n\n`;
        });
        
        // Create and download file
        const blob = new Blob([chatContent], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `chat-history-${new Date().toISOString().split('T')[0]}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        showAlert('Xuất chat thành công!', 'success');
        console.log('✅ Chat exported');
        
    } catch (error) {
        console.error('❌ Error exporting chat:', error);
        showAlert('Lỗi khi xuất chat', 'danger');
    }
}

/**
 * Load chat from history
 */
async function loadChatFromHistory(chatLogId) {
    try {
        console.log('📜 Loading chat from history:', chatLogId);
        
        const response = await authenticatedFetch(`/api/chat/history/${chatLogId}`);
        const data = await response.json();
        
        if (data.success) {
            const chat = data.data.chatLog;
            
            // Clear current chat
            const chatMessages = document.getElementById('chatMessages');
            if (chatMessages) {
                chatMessages.innerHTML = '';
            }
            
            // Add historical messages
            addMessageToChat('user', chat.query);
            addMessageToChat('ai', chat.response);
            
            showAlert('Đã tải cuộc trò chuyện từ lịch sử', 'success');
            console.log('✅ Chat loaded from history');
        } else {
            throw new Error(data.error || 'Failed to load chat from history');
        }
        
    } catch (error) {
        console.error('❌ Error loading chat from history:', error);
        showAlert('Lỗi khi tải chat từ lịch sử', 'danger');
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
window.askQuestion = askQuestion;
window.clearChat = clearChat;
window.exportChat = exportChat;
window.loadChatFromHistory = loadChatFromHistory;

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
