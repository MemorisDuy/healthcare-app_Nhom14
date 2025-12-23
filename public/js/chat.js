/**
 * CHAT.JS - Xử lý logic cho trang chatbot AI
 * Tác giả: Nguyễn Ngọc Duy
 * Chức năng: Chat với AI, lịch sử chat, xuất chat
 */

// Biến global để lưu trữ dữ liệu
let chatHistory = [];
let isTyping = false;
// let currentChatId = null; // TODO: Implement chat sessions in the future

// Khởi tạo khi trang được tải
document.addEventListener('DOMContentLoaded', function() {
    console.log(' Khởi tạo trang Chat...');
    
    // Kiểm tra authentication
    checkAuthentication();
    
    // Setup event listeners TRƯỚC để thiết lập trạng thái ẩn/hiện ban đầu
    setupEventListeners();
    
    // Load dữ liệu ban đầu
    loadInitialData();
    
    // Load chat history
    loadChatHistory();
    
    console.log(' Chat page initialized successfully');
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
        console.log(' Loading initial data...');
        
        // Kiểm tra xem có câu hỏi từ trang prediction không
        const aiQuestion = localStorage.getItem('aiQuestion');
        if (aiQuestion) {
            console.log(' Tìm thấy câu hỏi từ trang prediction:', aiQuestion);
            
            // Điền vào ô input
            const messageInput = document.getElementById('messageInput');
            if (messageInput) {
                messageInput.value = `Tôi có triệu chứng: ${aiQuestion}. Bạn có thể tư vấn cho tôi không?`;
                messageInput.focus();
            }
            
            // Xóa localStorage sau khi đã sử dụng
            localStorage.removeItem('aiQuestion');
        }
        
        // Load chat stats
        await loadChatStats();
        
        console.log(' Initial data loaded successfully');
    } catch (error) {
        console.error(' Error loading initial data:', error);
        showAlert('Lỗi khi tải dữ liệu ban đầu', 'danger');
    }
}

/**
 * Load thống kê chat
 */
async function loadChatStats() {
    try {
        console.log(' Loading chat stats...');
        
        // Tạm thời dùng mock data vì endpoint chưa có
        const mockStats = {
            todayQuestions: 0,
            totalQuestions: 0,
            avgResponseTime: '< 2s'
        };
        
        updateChatStats(mockStats);
        console.log(' Chat stats loaded (mock data)');
        
        // TODO: Implement /api/chat/stats endpoint hoặc dùng /api/chat/admin/statistics
    } catch (error) {
        console.error(' Error loading chat stats:', error);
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
    
    console.log(' Chat stats updated');
}

/**
 * Load lịch sử chat
 */
async function loadChatHistory() {
    try {
        console.log(' Loading chat history...');
        
        const response = await authenticatedFetch('/api/chat/history?limit=10');
        const data = await response.json();
        
        if (data.success) {
            chatHistory = data.data.chatLogs;
            displayChatHistory();
            console.log(` Loaded ${chatHistory.length} chat history items`);
        } else {
            throw new Error(data.error || 'Failed to load chat history');
        }
    } catch (error) {
        console.error(' Error loading chat history:', error);
        // Không hiển thị alert vì không quan trọng lắm
    }
    
    // Đảm bảo phần chat history card vẫn ẩn sau khi load
    const chatHistoryCard = document.getElementById('chatHistoryCard');
    if (chatHistoryCard && !chatHistoryCard.classList.contains('hidden-chat-history')) {
        chatHistoryCard.classList.add('hidden-chat-history');
        console.log(' Chat history card re-hidden after loading');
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
                <p>Chưa có lịch sử trò chuyện</p>
            </div>
        `;
        return;
    }
    
    // Tạo HTML cho lịch sử chat với bong bóng
    const historyHTML = chatHistory.map((chat, index) => {
        const date = new Date(chat.date);
        const formattedTime = date.toLocaleTimeString('vi-VN', { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
        const formattedDate = date.toLocaleDateString('vi-VN', { 
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
        
        // Luân phiên user và bot cho đẹp
        const isUser = index % 2 === 0;
        
        return `
            <div class="message ${isUser ? 'user' : 'bot'}" style="margin-bottom: 1rem; cursor: pointer;" 
                 onclick="viewChatHistory('${chat.chat_log_id}')" 
                 title="Click để xem chi tiết">
                <div class="message-avatar">
                    ${isUser ? 'U' : '<i class="fas fa-robot"></i>'}
                </div>
                <div class="message-content">
                    <div class="message-header">
                        <small>${formattedDate} ${formattedTime}</small>
                    </div>
                    <div class="message-text">
                        ${chat.query.length > 80 ? chat.query.substring(0, 80) + '...' : chat.query}
                    </div>
                </div>
            </div>
        `;
    }).join('');
    
    chatHistoryElement.innerHTML = `
        <div style="max-height: 400px; overflow-y: auto; padding: 0.5rem;">
            ${historyHTML}
        </div>
    `;
    console.log(' Chat history displayed');
}

/**
 * Test eye button with mock data
 */
function testEyeButton() {
    console.log(' Testing eye button with mock data');
    
    // Create mock chat data
    const mockChat = {
        chat_log_id: 'test-123',
        query: 'Triệu chứng của cảm cúm là gì?',
        response: 'Triệu chứng của cảm cúm thường gồm: sốt cao, đau đầu, đau cơ, mệt mỏi, ho, nghẹt mũi, đau họng.',
        created_at: new Date().toISOString()
    };
    
    // Create modal with mock data
    const modalHTML = `
        <div class="modal fade" id="testChatModal" tabindex="-1">
            <div class="modal-dialog modal-lg">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title">
                            <i class="fas fa-history me-2"></i>Chi tiết cuộc trò chuyện (Test)
                        </h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <div class="chat-detail">
                            <div class="mb-3">
                                <strong>Thời gian:</strong> ${new Date(mockChat.created_at).toLocaleString('vi-VN')}
                            </div>
                            <div class="mb-3">
                                <strong>Câu hỏi:</strong>
                                <div class="message user">
                                    <div class="message-avatar">B</div>
                                    <div class="message-content">
                                        <div class="message-text">${mockChat.query}</div>
                                    </div>
                                </div>
                            </div>
                            <div class="mb-3">
                                <strong>Câu trả lời:</strong>
                                <div class="message ai">
                                    <div class="message-avatar">
                                        <i class="fas fa-robot"></i>
                                    </div>
                                    <div class="message-content">
                                        <div class="message-text">${mockChat.response}</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Đóng</button>
                        <button type="button" class="btn btn-primary" onclick="alert('Test: Tiếp tục chat')">
                            <i class="fas fa-reply me-1"></i>Tiếp tục chat
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // Remove existing modal if any
    const existingModal = document.getElementById('testChatModal');
    if (existingModal) {
        existingModal.remove();
    }
    
    // Add modal to body
    document.body.insertAdjacentHTML('beforeend', modalHTML);
    
    // Show modal
    try {
        const modal = new bootstrap.Modal(document.getElementById('testChatModal'));
        modal.show();
        console.log(' Test modal shown successfully');
    } catch (error) {
        console.error(' Error showing test modal:', error);
        alert('Lỗi hiển thị modal: ' + error.message);
    }
}

/**
 * Setup event listeners
 */
function setupEventListeners() {
    console.log(' Setting up event listeners...');
    
    // Chat form submission
    const chatForm = document.getElementById('chatForm');
    if (chatForm) {
        chatForm.addEventListener('submit', handleChatSubmit);
    }
    
    // Chat input enter key
    const chatInput = document.getElementById('messageInput'); // Fixed: was 'chatInput'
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

    // Chat History Toggle
    const showChatHistoryBtn = document.getElementById('showChatHistoryBtn');
    const closeChatHistoryBtn = document.getElementById('closeChatHistoryBtn');
    const chatHistoryCard = document.getElementById('chatHistoryCard');

    console.log('Chat History elements:', {
        showBtn: showChatHistoryBtn,
        closeBtn: closeChatHistoryBtn,
        card: chatHistoryCard
    });

    if (showChatHistoryBtn) {
        showChatHistoryBtn.addEventListener('click', function() {
            console.log('Show chat history clicked');
            if (chatHistoryCard) {
                chatHistoryCard.classList.remove('hidden-chat-history');
                chatHistoryCard.classList.add('visible');
                chatHistoryCard.style.display = 'block'; // Override inline style
                showChatHistoryBtn.style.display = 'none';
                console.log('Chat history shown, classes:', chatHistoryCard.className);
            }
        });
    }

    if (closeChatHistoryBtn) {
        closeChatHistoryBtn.addEventListener('click', function() {
            console.log('Close chat history clicked');
            if (chatHistoryCard) {
                chatHistoryCard.classList.remove('visible');
                chatHistoryCard.classList.add('hidden-chat-history');
                chatHistoryCard.style.display = 'none'; // Override inline style
                if (showChatHistoryBtn) {
                    showChatHistoryBtn.style.display = 'block';
                }
                console.log('Chat history hidden, classes:', chatHistoryCard.className);
            }
        });
    }

    // Clear chat button
    const clearChatBtn = document.getElementById('clearChatBtn');
    if (clearChatBtn) {
        clearChatBtn.addEventListener('click', function(e) {
            e.preventDefault();
            clearChat();
        });
    }

    // Initially hide chat history card
    if (chatHistoryCard) {
        chatHistoryCard.classList.add('hidden-chat-history');
        console.log('Initial hidden class added, classes:', chatHistoryCard.className);
    }
    
    console.log(' Event listeners setup complete');
}

/**
 * Xử lý submit chat form
 */
async function handleChatSubmit(event) {
    event.preventDefault();
    
    if (isTyping) {
        console.log(' Already processing a message, ignoring new submission');
        return;
    }
    
    try {
        const chatInput = document.getElementById('messageInput'); // Fixed: was 'chatInput'
        const message = chatInput.value.trim();
        
        if (!message) {
            console.log(' Empty message, ignoring');
            return;
        }
        
        console.log(' Sending chat message:', message);
        
        // Clear input
        chatInput.value = '';
        
        // Add user message to chat
        addMessageToChat('user', message);
        
        // Update status to typing
        updateChatStatus('typing');
        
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
            
            console.log(' Chat message sent successfully');
        } else {
            const errorMsg = data.error || data.message || 'Failed to get AI response';
            console.error(' API Error:', errorMsg);
            throw new Error(errorMsg);
        }
        
    } catch (error) {
        console.error(' Error sending chat message:', error);
        addMessageToChat('ai', 'Xin lỗi, tôi gặp lỗi khi xử lý câu hỏi của bạn. Vui lòng thử lại sau.');
        showAlert('Lỗi khi gửi tin nhắn', 'danger');
    } finally {
        showTypingIndicator(false);
        isTyping = false;
        // Update status back to online
        updateChatStatus('online');
    }
}

/**
 * Thêm tin nhắn vào chat
 */
function addMessageToChat(sender, message) {
    const chatMessages = document.getElementById('chatMessages');
    if (!chatMessages) return;
    
    // Remove welcome screen if it exists
    const welcomeScreen = chatMessages.querySelector('.welcome-screen');
    if (welcomeScreen) {
        welcomeScreen.remove();
    }
    
    const messageId = 'msg-' + Date.now();
    const isUser = sender === 'user';
    const senderName = isUser ? 'Bạn' : 'Trợ lý AI';
    const avatarText = isUser ? 'U' : 'AI';
    
    const messageHTML = `
        <div class="message ${isUser ? 'user' : 'bot'}" id="${messageId}">
            <div class="message-avatar">
                ${isUser ? avatarText : '<i class="fas fa-robot"></i>'}
            </div>
            <div class="message-content">
                <div class="message-header">
                    <strong>${senderName}</strong>
                    <small>${new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</small>
                </div>
                <div class="message-text">
                    ${formatMessage(message)}
                </div>
            </div>
        </div>
    `;
    
    chatMessages.insertAdjacentHTML('beforeend', messageHTML);
    
    // Tắt auto-scroll vì scroll ở body level
    // Chỉ scroll window nếu đang ở gần bottom của trang
    setTimeout(() => {
        const windowHeight = window.innerHeight;
        const documentHeight = document.documentElement.scrollHeight;
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
        const isNearBottom = (documentHeight - scrollTop - windowHeight) < 200;
        
        if (isNearBottom) {
            // Scroll window xuống bottom một chút để hiển thị tin nhắn mới
            window.scrollBy({
                top: 100,
                behavior: 'smooth'
            });
        }
    }, 100);
    
    console.log(` Message added to chat: ${sender}`);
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
    
    // Escape HTML để tránh XSS
    message = message.replace(/&/g, '&amp;')
                    .replace(/</g, '&lt;')
                    .replace(/>/g, '&gt;')
                    .replace(/"/g, '&quot;')
                    .replace(/'/g, '&#39;');
    
    // Convert line breaks to HTML
    let formatted = message.replace(/\n/g, '<br>');
    
    // Convert URLs to links with proper styling
    formatted = formatted.replace(/(https?:\/\/[^\s]+)/g, '<a href="$1" target="_blank" style="color: inherit; text-decoration: underline; opacity: 1;">$1</a>');
    
    // Convert bullet points with proper styling
    formatted = formatted.replace(/^[\s]*[-*]\s(.+)$/gm, '<li style="color: inherit; opacity: 1;">$1</li>');
    formatted = formatted.replace(/(<li[^>]*>.*<\/li>)/s, '<ul style="color: inherit; opacity: 1;">$1</ul>');
    
    return formatted;
}

/**
 * Hiển thị typing indicator
 */
function showTypingIndicator(show) {
    const chatMessages = document.getElementById('chatMessages');
    if (!chatMessages) return;
    
    if (show) {
        // Thêm typing indicator
        const typingHTML = `
            <div class="typing-indicator" id="typingIndicator">
                <div class="message-avatar">
                    <i class="fas fa-robot"></i>
                </div>
                <div class="message-content">
                    <div class="typing-dots">
                        <span></span>
                        <span></span>
                        <span></span>
                    </div>
                </div>
            </div>
        `;
        
        // Xóa typing indicator cũ nếu có
        const oldTyping = document.getElementById('typingIndicator');
        if (oldTyping) oldTyping.remove();
        
        chatMessages.insertAdjacentHTML('beforeend', typingHTML);
        
        // Tắt auto-scroll trong container, scroll ở body level
        // Chỉ scroll window nếu đang ở gần bottom
        setTimeout(() => {
            const windowHeight = window.innerHeight;
            const documentHeight = document.documentElement.scrollHeight;
            const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
            const isNearBottom = (documentHeight - scrollTop - windowHeight) < 200;
            
            if (isNearBottom) {
                window.scrollBy({
                    top: 50,
                    behavior: 'smooth'
                });
            }
        }, 100);
    } else {
        // Xóa typing indicator
        const typingIndicator = document.getElementById('typingIndicator');
        if (typingIndicator) {
            typingIndicator.remove();
        }
    }
}

/**
 * Hỏi câu hỏi từ quick questions
 */
function askQuestion(question) {
    console.log(' Asking quick question:', question);
    
    const chatInput = document.getElementById('messageInput');
    if (chatInput) {
        chatInput.value = question;
        chatInput.focus();
        
        // Trigger submit
        const event = new Event('submit');
        document.getElementById('chatForm').dispatchEvent(event);
    }
}

/**
 * Send quick question (wrapper function)
 */
function sendQuickQuestion(question) {
    console.log(' Sending quick question:', question);
    const chatInput = document.getElementById('messageInput');
    if (chatInput) {
        chatInput.value = question;
        chatInput.focus();
        
        // Auto submit
        setTimeout(() => {
            const form = document.getElementById('chatForm');
            if (form) {
                form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
            }
        }, 100);
    }
}

/**
 * Clear chat
 */
async function clearChat() {
    try {
        console.log(' Clearing chat...');
        
        if (!confirm('Bạn có chắc chắn muốn xóa toàn bộ cuộc trò chuyện?')) {
            return;
        }
        
        const chatMessages = document.getElementById('chatMessages');
        if (chatMessages) {
            // Restore welcome screen
            const welcomeScreenHTML = `
                <div class="welcome-screen">
                    <div class="welcome-illustration">
                        <i class="fas fa-robot"></i>
                    </div>
                    <h2 class="welcome-title">Xin chào! </h2>
                    <p class="welcome-text">Tôi là trợ lý AI sức khỏe của bạn. Hãy đặt câu hỏi hoặc chọn một trong các gợi ý bên dưới.</p>
                    <div class="quick-questions-modern">
                        <p class="quick-questions-title">
                            <i class="fas fa-lightbulb"></i>
                            <span>Câu hỏi gợi ý</span>
                        </p>
                        <div class="quick-questions-grid">
                            <button class="quick-question-btn" onclick="sendQuickQuestion('Làm thế nào để giảm đau đầu?')">
                                <i class="fas fa-head-side-virus"></i>
                                <span>Làm thế nào để giảm đau đầu?</span>
                            </button>
                            <button class="quick-question-btn" onclick="sendQuickQuestion('Triệu chứng cảm cúm là gì?')">
                                <i class="fas fa-viruses"></i>
                                <span>Triệu chứng cảm cúm là gì?</span>
                            </button>
                            <button class="quick-question-btn" onclick="sendQuickQuestion('Cách phòng ngừa bệnh tim mạch?')">
                                <i class="fas fa-heartbeat"></i>
                                <span>Cách phòng ngừa bệnh tim mạch?</span>
                            </button>
                        </div>
                    </div>
                </div>
            `;
            chatMessages.innerHTML = welcomeScreenHTML;
        }
        
        showAlert('Đã xóa cuộc trò chuyện', 'success');
        console.log(' Chat cleared');
        
    } catch (error) {
        console.error(' Error clearing chat:', error);
        showAlert('Lỗi khi xóa chat', 'danger');
    }
}

/**
 * Export chat
 */
async function exportChat() {
    try {
        console.log(' Exporting chat...');
        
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
        console.log(' Chat exported');
        
    } catch (error) {
        console.error(' Error exporting chat:', error);
        showAlert('Lỗi khi xuất chat', 'danger');
    }
}

/**
 * Load chat from history
 */
async function loadChatFromHistory(chatLogId) {
    try {
        console.log(' Loading chat from history:', chatLogId);
        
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
            console.log(' Chat loaded from history');
        } else {
            throw new Error(data.error || 'Failed to load chat from history');
        }
        
    } catch (error) {
        console.error(' Error loading chat from history:', error);
        showAlert('Lỗi khi tải chat từ lịch sử', 'danger');
    }
}

/**
 * Continue chat from history
 */
async function continueChatFromHistory(chatLogId) {
    try {
        console.log(' Continuing chat from history:', chatLogId);
        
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
            
            // Add a message indicating this is a continuation
            addMessageToChat('ai', 'Tôi đã tải lại cuộc trò chuyện trước đó. Bạn có thể tiếp tục đặt câu hỏi!');
            
            // Focus on input
            const chatInput = document.getElementById('chatInput');
            if (chatInput) {
                chatInput.focus();
            }
            
            showAlert('Đã tiếp tục cuộc trò chuyện từ lịch sử', 'success');
            console.log(' Chat continued from history');
        } else {
            throw new Error(data.error || 'Failed to continue chat from history');
        }
        
    } catch (error) {
        console.error(' Error continuing chat from history:', error);
        showAlert('Lỗi khi tiếp tục chat từ lịch sử', 'danger');
    }
}

/**
 * View chat history details
 */
async function viewChatHistory(chatLogId) {
    try {
        console.log(' Viewing chat history:', chatLogId);
        
        // Show loading
        showAlert('Đang tải chi tiết chat...', 'info');
        
        const response = await authenticatedFetch(`/api/chat/history/${chatLogId}`);
        const data = await response.json();
        
        if (data.success) {
            const chat = data.data.chatLog;
            
            // Create modal to show chat details
            const modalHTML = `
                <div class="modal fade" id="chatHistoryModal" tabindex="-1">
                    <div class="modal-dialog modal-lg">
                        <div class="modal-content">
                            <div class="modal-header">
                                <h5 class="modal-title">
                                    <i class="fas fa-history me-2"></i>Chi tiết cuộc trò chuyện
                                </h5>
                                <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                            </div>
                            <div class="modal-body">
                                <div class="chat-detail">
                                    <div class="mb-3">
                                        <strong>Thời gian:</strong> ${new Date(chat.created_at).toLocaleString('vi-VN')}
                                    </div>
                                    <div class="mb-3">
                                        <strong>Câu hỏi:</strong>
                                        <div class="message user">
                                            <div class="message-avatar">B</div>
                                            <div class="message-content">
                                                <div class="message-text">${chat.query}</div>
                                            </div>
                                        </div>
                                    </div>
                                    <div class="mb-3">
                                        <strong>Câu trả lời:</strong>
                                        <div class="message ai">
                                            <div class="message-avatar">
                                                <i class="fas fa-robot"></i>
                                            </div>
                                            <div class="message-content">
                                                <div class="message-text">${chat.response}</div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <div class="modal-footer">
                                <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Đóng</button>
                                <button type="button" class="btn btn-primary" onclick="continueChatFromHistory('${chatLogId}'); bootstrap.Modal.getInstance(document.getElementById('chatHistoryModal')).hide();">
                                    <i class="fas fa-reply me-1"></i>Tiếp tục chat
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            `;
            
            // Remove existing modal if any
            const existingModal = document.getElementById('chatHistoryModal');
            if (existingModal) {
                existingModal.remove();
            }
            
            // Add modal to body
            document.body.insertAdjacentHTML('beforeend', modalHTML);
            
            // Show modal
            const modal = new bootstrap.Modal(document.getElementById('chatHistoryModal'));
            modal.show();
            
            showAlert('Đã tải chi tiết chat', 'success');
            console.log(' Chat history modal shown');
        } else {
            throw new Error(data.error || 'Failed to load chat history details');
        }
        
    } catch (error) {
        console.error(' Error viewing chat history:', error);
        showAlert('Lỗi khi xem chi tiết lịch sử chat: ' + error.message, 'danger');
    }
}

/**
 * Debug function to test eye button
 */
function debugEyeButton() {
    console.log(' Debug: Testing eye button functionality');
    
    // Test if function exists
    if (typeof viewChatHistory === 'function') {
        console.log(' viewChatHistory function exists');
    } else {
        console.error(' viewChatHistory function not found');
    }
    
    // Test if Bootstrap is available
    if (typeof bootstrap !== 'undefined') {
        console.log(' Bootstrap is available');
    } else {
        console.error(' Bootstrap not found');
    }
    
    // Test modal creation
    try {
        const testModal = document.createElement('div');
        testModal.className = 'modal fade';
        testModal.id = 'testModal';
        testModal.innerHTML = `
            <div class="modal-dialog">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title">Test Modal</h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <p>This is a test modal</p>
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(testModal);
        
        if (typeof bootstrap !== 'undefined') {
            const modal = new bootstrap.Modal(testModal);
            modal.show();
            
            setTimeout(() => {
                modal.hide();
                document.body.removeChild(testModal);
            }, 2000);
        }
        
        console.log(' Modal creation test passed');
    } catch (error) {
        console.error(' Modal creation test failed:', error);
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
 * TODO: Implement this function when adding loading overlay to UI
 */
/*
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
*/

// Export functions for global access
window.askQuestion = askQuestion;
window.sendQuickQuestion = sendQuickQuestion;
window.clearChat = clearChat;
window.exportChat = exportChat;
window.loadChatFromHistory = loadChatFromHistory;
window.viewChatHistory = viewChatHistory;
window.continueChatFromHistory = continueChatFromHistory;
window.testEyeButton = testEyeButton;
window.debugEyeButton = debugEyeButton;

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
    
    const response = await fetch(url, fetchOptions);
    
    // Kiểm tra nếu token hết hạn (401 Unauthorized)
    if (response.status === 401) {
        console.warn(' Token hết hạn, đăng xuất...');
        localStorage.removeItem('authToken');
        localStorage.removeItem('userRole');
        showAlert('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.', 'warning');
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 2000);
        throw new Error('Token expired');
    }
    
    return response;
}

/**
 * Initialize Chat - Called from main.js
 * This function is called when chat page is loaded
 */
function initializeChat() {
    console.log(' Initialize Chat from main.js');
    // Chat already initialized in DOMContentLoaded
    // This is just a placeholder to prevent errors
}

/**
 * Update chat status display
 * @param {string} status - 'online', 'typing', or 'offline'
 */
function updateChatStatus(status) {
    const statusElement = document.getElementById('chatStatus');
    const statusDot = document.querySelector('.status-dot');
    const onlineStatus = document.querySelector('.online-status');
    
    if (!statusElement) return;
    
    switch (status) {
        case 'typing':
            statusElement.textContent = 'Đang trả lời...';
            if (statusDot) {
                statusDot.style.background = '#fbbf24'; // Yellow
                statusDot.style.animation = 'blink 0.5s infinite';
            }
            if (onlineStatus) {
                onlineStatus.style.background = '#fbbf24';
            }
            break;
            
        case 'online':
            statusElement.textContent = 'Đang hoạt động';
            if (statusDot) {
                statusDot.style.background = '#10b981'; // Green
                statusDot.style.animation = 'blink 1.5s infinite';
            }
            if (onlineStatus) {
                onlineStatus.style.background = '#10b981';
            }
            break;
            
        case 'offline':
            statusElement.textContent = 'Không hoạt động';
            if (statusDot) {
                statusDot.style.background = '#6b7280'; // Gray
                statusDot.style.animation = 'none';
            }
            if (onlineStatus) {
                onlineStatus.style.background = '#6b7280';
            }
            break;
    }
    
    console.log(` Chat status updated: ${status}`);
}

// Export functions to window
window.initializeChat = initializeChat;
window.updateChatStatus = updateChatStatus;

console.log(' Chat.js loaded successfully');
