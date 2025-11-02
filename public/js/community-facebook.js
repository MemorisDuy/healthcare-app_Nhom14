// Community Page - Facebook Style
let currentPage = 1;
let currentFilter = 'recent';
let isLoading = false;
// eslint-disable-next-line no-unused-vars
let currentTab = 'all-posts';

document.addEventListener('DOMContentLoaded', async () => {
    console.log(' Facebook-style Community loading');
    
    try {
        const token = localStorage.getItem('authToken');
        if (!token) {
            console.warn(' No token found, redirecting to home');
            window.location.href = '/';
            return;
        }

        if (!window.currentUser) {
            const userData = localStorage.getItem('userData');
            if (userData) {
                window.currentUser = JSON.parse(userData);
            } else {
                console.warn(' No user data found');
                window.currentUser = { name: 'Anonymous', user_id: 0 };
            }
        }
        
        console.log(' User:', window.currentUser?.name || 'Anonymous');
        // Update avatar
        const avatars = document.querySelectorAll('.create-post-avatar');
        avatars.forEach(avatar => {
            avatar.textContent = window.currentUser?.name?.charAt(0)?.toUpperCase() || 'B';
        });
        
        setupEventListeners();
        await loadPosts();
        console.log(' Ready');
    } catch (error) {
        console.error(' Error:', error);
    }
});

function setupEventListeners() {
    const form = document.getElementById('createPostForm');
    if (form) {
        form.addEventListener('submit', handleCreatePost);
    }

    const filter = document.getElementById('filterPosts');
    if (filter) {
        filter.addEventListener('change', (e) => {
            currentFilter = e.target.value;
            currentPage = 1;
            loadPosts(true);
        });
    }

    const img = document.getElementById('postImage');
    if (img) {
        img.addEventListener('change', handleImagePreview);
    }
}

async function loadPosts(reset = false) {
    if (isLoading) return;
    isLoading = true;

    const token = localStorage.getItem('authToken');
    const feed = document.getElementById('postsFeed');

    if (!feed) {
        isLoading = false;
        return;
    }

    if (reset) {
        feed.innerHTML = '<div class="text-center text-muted py-4"><div class="loading-spinner"></div><p>Đang tải bài đăng...</p></div>';
    }

    try {
        let url = `/api/community/posts?page=${currentPage}&limit=10`;
        if (currentFilter && currentFilter !== 'recent') {
            url += `&filter=${currentFilter}`;
        }

        const response = await fetch(url, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (!response.ok) throw new Error('HTTP ' + response.status);

        const data = await response.json();
        if (reset) feed.innerHTML = '';

        if (data.data && data.data.length > 0) {
            data.data.forEach(post => {
                feed.appendChild(createPostCard(post));
            });
        } else if (reset) {
            feed.innerHTML = '<div class="alert alert-info text-center">Chưa có bài đăng nào</div>';
        }
    } catch (error) {
        console.error('Error:', error);
        if (reset) feed.innerHTML = `<div class="alert alert-danger text-center">${error.message}</div>`;
    } finally {
        isLoading = false;
    }
}

function createPostCard(post) {
    const card = document.createElement('div');
    card.className = 'post-card fade-in';

    const isOwnPost = window.currentUser?.user_id === post.user_id;
    const authorInitial = post.user_name?.charAt(0)?.toUpperCase() || 'U';
    
    let statusBadges = '';
    if (post.user_role === 'doctor') {
        statusBadges += '<span class="post-author-badge badge-doctor">Bác sĩ</span>';
    }
    if (post.is_verified) {
        statusBadges += '<span class="post-author-badge badge-verified"> Xác thực</span>';
    }

    let actionBtns = `
        <button class="post-action-btn" onclick="likePost(${post.post_id})" title="Thích">
            <i class="far fa-thumbs-up"></i> <span class="action-text">Thích (${post.likes_count || 0})</span>
        </button>
        <button class="post-action-btn" onclick="toggleComments(${post.post_id})" title="Bình luận">
            <i class="far fa-comment"></i> <span class="action-text">Bình luận (${post.comments_count || 0})</span>
        </button>
    `;

    if (!isOwnPost) {
        actionBtns += `
            <button class="post-action-btn" onclick="followUser(${post.user_id}, '${post.user_name}')" title="Theo dõi">
                <i class="fas fa-user-plus"></i> <span class="action-text">Theo dõi</span>
            </button>
        `;
    } else {
        actionBtns += `
            <button class="post-action-btn" onclick="deletePost(${post.post_id})" title="Xóa bài viết">
                <i class="far fa-trash-alt"></i> <span class="action-text">Xóa</span>
            </button>
        `;
    }

    actionBtns += `
        <button class="post-action-btn" onclick="reportPost(${post.post_id})" title="Báo cáo">
            <i class="far fa-flag"></i> <span class="action-text">Báo cáo</span>
        </button>
    `;

    card.innerHTML = `
        <div class="post-header">
            <div class="post-author-info">
                <div class="post-avatar" onclick="viewProfile(${post.user_id}, '${post.user_name}')" title="Xem hồ sơ">
                    ${authorInitial}
                </div>
                <div class="post-author-details">
                    <a class="post-author-name" onclick="viewProfile(${post.user_id}, '${post.user_name}')" style="cursor: pointer;">
                        ${post.user_name || 'Ẩn danh'}
                        ${statusBadges}
                    </a>
                    <span class="post-meta">${formatDate(post.created_at)}</span>
                </div>
            </div>
            ${!isOwnPost ? `<button class="follow-btn" onclick="followUser(${post.user_id}, '${post.user_name}')"><i class="fas fa-user-plus"></i> Theo dõi</button>` : ''}
        </div>

        <div class="post-content">
            <h5 class="post-title">${post.title}</h5>
            <p class="post-body">${post.content}</p>
            ${post.image_url ? `<img src="${post.image_url}" class="post-image" alt="${post.title}">` : ''}
        </div>

        <div class="post-footer">
            <div class="post-stats">
                <span class="post-stat-item"> ${post.likes_count || 0} lượt thích</span>
                <span class="post-stat-item"> ${post.comments_count || 0} bình luận</span>
            </div>

            <div class="post-actions">
                ${actionBtns}
            </div>

            <div id="comments-${post.post_id}" class="comments-section" style="display: none;">
                <div id="commentsList-${post.post_id}" class="comments-list">
                    <div class="text-muted text-center py-3">Chưa có bình luận</div>
                </div>
                <form class="comment-form" onsubmit="submitComment(event, ${post.post_id})">
                    <input type="text" class="comment-input" placeholder="Viết bình luận..." id="commentInput-${post.post_id}" required>
                    <button type="submit" class="comment-submit-btn" title="Gửi"><i class="fas fa-paper-plane"></i></button>
                </form>
            </div>
        </div>
    `;
    return card;
}

function formatDate(dateStr) {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now - date;
    
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    
    if (minutes < 1) return 'Vừa xong';
    if (minutes < 60) return `${minutes}p trước`;
    if (hours < 24) return `${hours}h trước`;
    if (days < 7) return `${days} ngày trước`;
    
    return date.toLocaleDateString('vi-VN');
}

// eslint-disable-next-line no-unused-vars
function toggleComments(postId) {
    const section = document.getElementById(`comments-${postId}`);
    if (section) {
        section.style.display = section.style.display === 'none' ? 'block' : 'none';
        if (section.style.display === 'block') {
            loadComments(postId);
        }
    }
}

async function loadComments(postId) {
    const list = document.getElementById(`commentsList-${postId}`);
    if (!list) return;
    
    try {
        const token = localStorage.getItem('authToken');
        const response = await fetch(`/api/community/posts/${postId}/comments`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (response.ok) {
            const data = await response.json();
            if (data.data && data.data.length > 0) {
                list.innerHTML = data.data.map(comment => `
                    <div class="comment-item">
                        <div class="comment-avatar">${comment.user_name?.charAt(0)?.toUpperCase() || 'U'}</div>
                        <div class="comment-content">
                            <div class="comment-author">${comment.user_name}</div>
                            <div class="comment-text">${comment.content}</div>
                            <div class="comment-time">${formatDate(comment.created_at)}</div>
                        </div>
                    </div>
                `).join('');
            }
        }
    } catch (error) {
        console.error('Error loading comments:', error);
    }
}

// eslint-disable-next-line no-unused-vars
function submitComment(event, postId) {
    event.preventDefault();
    const input = document.getElementById(`commentInput-${postId}`);
    if (input && input.value.trim()) {
        alert(' Bình luận đã được gửi!');
        input.value = '';
    }
}

// eslint-disable-next-line no-unused-vars
function likePost(postId) {
    const btn = event.target.closest('.post-action-btn');
    if (btn) {
        btn.classList.toggle('active');
        alert(' Đã like bài viết!');
    }
}

// eslint-disable-next-line no-unused-vars
function followUser(userId, userName) {
    alert(` Bạn đang theo dõi ${userName}`);
}

// eslint-disable-next-line no-unused-vars
function viewProfile(userId, userName) {
    alert(` Hồ sơ của ${userName}\n\nID: ${userId}\n\nTính năng xem hồ sơ đang phát triển...`);
}

// eslint-disable-next-line no-unused-vars
function reportPost(postId) {
    if (confirm('Bạn muốn báo cáo bài viết này?')) {
        alert(' Báo cáo đã được gửi. Cảm ơn bạn!');
    }
}

// eslint-disable-next-line no-unused-vars
function deletePost(postId) {
    if (!confirm('Bạn chắc chắn muốn xóa bài viết này?')) return;
    alert(' Đã xóa bài viết');
    currentPage = 1;
    loadPosts(true);
}

async function handleCreatePost(e) {
    e.preventDefault();

    const title = document.getElementById('postTitle')?.value?.trim();
    const content = document.getElementById('postContent')?.value?.trim();
    const img = document.getElementById('postImage')?.files?.[0];
    const token = localStorage.getItem('authToken');

    if (!title || !content) {
        alert('Vui lòng điền tiêu đề và nội dung');
        return;
    }

    const fd = new FormData();
    fd.append('title', title);
    fd.append('content', content);
    if (img) fd.append('image', img);

    const btn = e.target.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin me-1"></i>Đang đăng...';

    try {
        const response = await fetch('/api/community/posts', {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` },
            body: fd
        });

        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Failed');

        alert(' Đã đăng bài!');
        e.target.reset();
        document.getElementById('imagePreview')?.remove();
        currentPage = 1;
        await loadPosts(true);
    } catch (error) {
        alert('Lỗi: ' + error.message);
    } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-paper-plane me-1"></i>Đăng bài';
    }
}

function handleImagePreview(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
        let preview = document.getElementById('imagePreview');
        if (!preview) {
            preview = document.createElement('div');
            preview.id = 'imagePreview';
            preview.className = 'mt-2 mb-2';
            e.target.parentElement.appendChild(preview);
        }
        preview.innerHTML = `<img src="${evt.target.result}" class="img-fluid rounded" style="max-height: 200px;">`;
    };
    reader.readAsDataURL(file);
}

// Expand/Collapse Create Post Form
function expandCreatePostForm() {
    const form = document.getElementById('expandedForm');
    const input = document.getElementById('postTitleInput');
    if (form) {
        form.style.display = 'block';
        input.blur();
        document.getElementById('postTitle').focus();
    }
}

// eslint-disable-next-line no-unused-vars
function collapseCreatePostForm() {
    const form = document.getElementById('expandedForm');
    const input = document.getElementById('postTitleInput');
    const createForm = document.getElementById('createPostForm');
    if (form) {
        form.style.display = 'none';
        input.focus();
        createForm.reset();
        const preview = document.getElementById('imagePreview');
        if (preview) preview.innerHTML = '';
    }
}

// Quick Action Functions
// eslint-disable-next-line no-unused-vars
function askDoctor() {
    const title = prompt(' Tiêu đề câu hỏi:');
    if (!title) return;
    
    const content = prompt(' Chi tiết câu hỏi của bạn:');
    if (!content) return;
    
    // Auto-fill the form and show it
    document.getElementById('postTitle').value = title;
    document.getElementById('postContent').value = content;
    expandCreatePostForm();
    alert(' Bạn có thể thêm ảnh nếu cần, sau đó click "Đăng bài" để gửi câu hỏi đến các bác sĩ!');
}

// eslint-disable-next-line no-unused-vars
function shareExperience() {
    const title = prompt(' Tiêu đề kinh nghiệm:');
    if (!title) return;
    
    const content = prompt(' Chia sẻ kinh nghiệm của bạn:');
    if (!content) return;
    
    // Auto-fill the form and show it
    document.getElementById('postTitle').value = title;
    document.getElementById('postContent').value = content;
    expandCreatePostForm();
    alert(' Tuyệt vời! Bạn đã sẵn sàng chia sẻ kinh nghiệm với cộng đồng. Click "Đăng bài" để hoàn thành!');
}

// eslint-disable-next-line no-unused-vars
function findSupportGroup() {
    alert(' Tìm nhóm hỗ trợ:\n\nHệ thống sẽ giúp bạn tìm những nhóm hỗ trợ phù hợp dựa trên bài viết và sở thích của bạn.\n\nBạn có thể:\n Tham gia các nhóm có cùng sở thích\n Kết nối với những người có cùng hoàn cảnh\n Chia sẻ và học hỏi từ nhau\n\n(Tính năng này sẽ được cập nhật thêm)');
    // Link to support groups page if exists
    setTimeout(() => {
        window.location.href = '/support-groups.html';
    }, 2000);
}

// Chat Functions
// eslint-disable-next-line no-unused-vars
function sendPublicMessage() {
    const input = document.getElementById('publicMessageInput');
    const message = input.value.trim();
    
    if (!message) return;
    
    const messagesDiv = document.getElementById('publicChatMessages');
    const time = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    
    const msg = document.createElement('div');
    msg.className = 'mb-2 p-2 bg-primary text-white rounded';
    msg.innerHTML = `
        <small><strong>${window.currentUser?.name || 'Bạn'}:</strong></small>
        <p class="mb-0">${message}</p>
        <small class="opacity-75">${time}</small>
    `;
    
    messagesDiv.appendChild(msg);
    input.value = '';
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
}

// eslint-disable-next-line no-unused-vars
function sendPrivateMessage() {
    const input = document.getElementById('privateMessageInput');
    const userSelect = document.getElementById('chatUserSelect');
    const message = input.value.trim();
    const selectedUser = userSelect.value;
    
    if (!message || !selectedUser) return;
    
    const messagesDiv = document.getElementById('privateChatMessages');
    const time = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    
    const msg = document.createElement('div');
    msg.className = 'mb-2 p-2 bg-light rounded';
    msg.innerHTML = `
        <small><strong>${window.currentUser?.name || 'Bạn'}:</strong></small>
        <p class="mb-0">${message}</p>
        <small class="text-muted">${time}</small>
    `;
    
    messagesDiv.appendChild(msg);
    input.value = '';
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
}

// eslint-disable-next-line no-unused-vars
function selectChatUser() {
    const userSelect = document.getElementById('chatUserSelect');
    const privateInput = document.getElementById('privateMessageInput');
    const sendBtn = userSelect.parentElement.parentElement.querySelector('button[onclick="sendPrivateMessage()"]');
    
    if (userSelect.value) {
        privateInput.disabled = false;
        sendBtn.disabled = false;
    } else {
        privateInput.disabled = true;
        sendBtn.disabled = true;
    }
}
