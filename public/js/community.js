// Community Page JavaScript
let currentUser = null;
let currentPage = 1;
let currentFilter = 'recent';
let isLoading = false;

// Initialize when page loads
document.addEventListener('DOMContentLoaded', async () => {
    try {
        // Check authentication
        const token = localStorage.getItem('token');
        if (!token) {
            window.location.href = '/';
            return;
        }

        // Get user info
        currentUser = await getUserInfo();
        updateUserDisplay();

        // Load initial posts
        await loadPosts();

        // Setup event listeners
        setupEventListeners();

        // Load stats
        loadCommunityStats();

        // Setup infinite scroll
        setupInfiniteScroll();

    } catch (error) {
        console.error('Initialization error:', error);
        showNotification('Có lỗi xảy ra khi tải trang', 'error');
    }
});

// Get user info
async function getUserInfo() {
    const token = localStorage.getItem('token');
    const response = await fetch('/api/user/me', {
        headers: {
            'Authorization': `Bearer ${token}`
        }
    });
    
    if (!response.ok) {
        throw new Error('Failed to get user info');
    }
    
    return await response.json();
}

// Update user display in navbar
function updateUserDisplay() {
    const userDisplayName = document.getElementById('userDisplayName');
    if (userDisplayName && currentUser) {
        userDisplayName.textContent = currentUser.name;
    }

    // Show/hide admin link
    if (currentUser && currentUser.role === 'admin') {
        const adminNavItem = document.getElementById('adminNavItem');
        if (adminNavItem) {
            adminNavItem.classList.remove('d-none');
        }
    }

    // Show community nav item
    const communityNavItem = document.getElementById('communityNavItem');
    if (communityNavItem) {
        communityNavItem.classList.remove('d-none');
    }
}

// Setup event listeners
function setupEventListeners() {
    // Kiểm tra xem có nội dung bài viết từ trang prediction không
    const communityPostData = localStorage.getItem('communityPost');
    if (communityPostData) {
        try {
            const postData = JSON.parse(communityPostData);
            console.log('📝 Tìm thấy nội dung bài viết từ trang prediction:', postData);
            
            // Điền vào form
            const titleInput = document.getElementById('postTitle');
            const contentInput = document.getElementById('postContent');
            
            if (titleInput && postData.title) {
                titleInput.value = postData.title;
            }
            
            if (contentInput && postData.content) {
                contentInput.value = `🏥 Tôi có triệu chứng: ${postData.content}\n\nMọi người có thể tư vấn và chia sẻ kinh nghiệm giúp tôi được không? Cảm ơn nhiều!`;
            }
            
            // Mở modal tạo bài viết nếu có
            const createPostModal = document.getElementById('createPostModal');
            if (createPostModal) {
                const modal = new bootstrap.Modal(createPostModal);
                modal.show();
            }
            
            // Xóa localStorage sau khi đã sử dụng
            localStorage.removeItem('communityPost');
        } catch (error) {
            console.error('Lỗi khi parse dữ liệu bài viết:', error);
        }
    }
    
    // Logout button
    const logoutLink = document.getElementById('logoutLink');
    if (logoutLink) {
        logoutLink.addEventListener('click', handleLogout);
    }

    // Filter dropdown
    const filterPosts = document.getElementById('filterPosts');
    if (filterPosts) {
        filterPosts.addEventListener('change', (e) => {
            currentFilter = e.target.value;
            currentPage = 1;
            loadPosts(true);
        });
    }

    // Create post form
    const createPostForm = document.getElementById('createPostForm');
    if (createPostForm) {
        createPostForm.addEventListener('submit', handleCreatePost);
    }

    // Search
    const searchPosts = document.getElementById('searchPosts');
    if (searchPosts) {
        let searchTimeout;
        searchPosts.addEventListener('input', (e) => {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                searchPostsFeed(e.target.value);
            }, 500);
        });
    }

    // Image preview
    const postImage = document.getElementById('postImage');
    if (postImage) {
        postImage.addEventListener('change', handleImagePreview);
    }

    // Preview button
    const previewBtn = document.getElementById('previewBtn');
    if (previewBtn) {
        previewBtn.addEventListener('click', showPreview);
    }
}

// Load posts
async function loadPosts(reset = false) {
    if (isLoading) return;
    
    isLoading = true;
    const token = localStorage.getItem('token');
    const postsFeed = document.getElementById('postsFeed');
    
    if (reset) {
        postsFeed.innerHTML = '<div class="text-center"><div class="spinner-border text-primary"></div></div>';
    }

    try {
        let url = `/api/community/posts?page=${currentPage}&limit=10`;
        
        if (currentFilter === 'recent') {
            url += '&filter=recent';
        } else if (currentFilter === 'popular') {
            url += '&filter=popular';
        } else if (currentFilter === 'my' && currentUser) {
            url = `/api/community/posts?user_id=${currentUser.user_id}&page=${currentPage}&limit=10`;
        }

        const response = await fetch(url, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Failed to load posts');
        }

        const result = await response.json();
        
        if (reset) {
            postsFeed.innerHTML = '';
        }

        if (result.data && result.data.length > 0) {
            result.data.forEach(post => {
                postsFeed.appendChild(createPostCard(post));
            });
        } else if (reset) {
            postsFeed.innerHTML = '<div class="alert alert-info">Chưa có bài viết nào</div>';
        }

    } catch (error) {
        console.error('Error loading posts:', error);
        showNotification('Không thể tải bài viết', 'error');
    } finally {
        isLoading = false;
    }
}

// Create post card element
function createPostCard(post) {
    const card = document.createElement('div');
    card.className = 'post-card';
    card.innerHTML = `
        <div class="post-header">
            <div class="d-flex align-items-center">
                <div class="user-avatar bg-primary text-white">
                    ${post.user_name.charAt(0).toUpperCase()}
                </div>
                <div>
                    <div class="user-name">${escapeHtml(post.user_name)}</div>
                    <div class="post-time">${formatDate(post.created_at)}</div>
                </div>
            </div>
            ${currentUser && (currentUser.user_id === post.user_id || currentUser.role === 'admin') ? `
                <div class="dropdown">
                    <button class="btn btn-sm btn-light" data-bs-toggle="dropdown">
                        <i class="fas fa-ellipsis-v"></i>
                    </button>
                    <ul class="dropdown-menu">
                        ${currentUser.user_id === post.user_id ? `
                            <li><a class="dropdown-item" href="#" onclick="editPost(${post.post_id})">
                                <i class="fas fa-edit me-2"></i>Sửa
                            </a></li>
                        ` : ''}
                        <li><a class="dropdown-item text-danger" href="#" onclick="deletePost(${post.post_id})">
                            <i class="fas fa-trash me-2"></i>Xóa
                        </a></li>
                    </ul>
                </div>
            ` : ''}
        </div>
        <div class="post-body">
            <h5 class="post-title">${escapeHtml(post.title)}</h5>
            <p class="post-content">${escapeHtml(post.content)}</p>
            ${post.image_url ? `<img src="${post.image_url}" class="post-image img-fluid rounded" alt="Post image">` : ''}
        </div>
        <div class="post-footer">
            <button class="btn btn-sm ${post.is_liked ? 'btn-primary' : 'btn-outline-primary'}" onclick="toggleLike(${post.post_id}, this)">
                <i class="fas fa-heart me-1"></i>
                <span class="likes-count">${post.likes_count || 0}</span>
            </button>
            <button class="btn btn-sm btn-outline-secondary" onclick="showComments(${post.post_id})">
                <i class="fas fa-comment me-1"></i>
                ${post.comments_count || 0}
            </button>
            ${post.user_id !== currentUser.user_id ? `
                <button class="btn btn-sm btn-outline-info" onclick="sendMessage(${post.user_id})">
                    <i class="fas fa-envelope me-1"></i>Nhắn tin
                </button>
            ` : ''}
            <button class="btn btn-sm btn-outline-secondary" onclick="sharePost(${post.post_id})">
                <i class="fas fa-share me-1"></i>Chia sẻ
            </button>
        </div>
        <div class="comments-section" id="comments-${post.post_id}" style="display: none;"></div>
    `;
    return card;
}

// Show create post modal
function showCreatePostModal() {
    const modal = new bootstrap.Modal(document.getElementById('createPostModal'));
    document.getElementById('createPostForm').reset();
    document.getElementById('imagePreview').innerHTML = '';
    modal.show();
}

// Handle create post
async function handleCreatePost(e) {
    e.preventDefault();
    
    const token = localStorage.getItem('token');
    const formData = new FormData();
    
    const title = document.getElementById('postTitle').value.trim();
    const content = document.getElementById('postContent').value.trim();
    const imageFile = document.getElementById('postImage').files[0];
    
    if (!title || !content) {
        showNotification('Vui lòng điền đầy đủ thông tin', 'error');
        return;
    }

    formData.append('title', title);
    formData.append('content', content);
    if (imageFile) {
        formData.append('image', imageFile);
    }
    
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalHtml = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Đang đăng...';

    try {
        const response = await fetch('/api/community/posts', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            },
            body: formData
        });

        if (!response.ok) {
            throw new Error('Failed to create post');
        }

        showNotification('Đăng bài thành công!', 'success');
        
        // Reset form
        e.target.reset();
        document.getElementById('imagePreview').innerHTML = '';
        
        // Reload posts
        currentPage = 1;
        await loadPosts(true);

    } catch (error) {
        console.error('Error creating post:', error);
        showNotification('Không thể đăng bài', 'error');
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalHtml;
    }
}

// Handle image preview
function handleImagePreview(e) {
    const file = e.target.files[0];
    const form = e.target.closest('form');
    let preview = form.querySelector('#imagePreview');
    
    if (!preview) {
        preview = document.createElement('div');
        preview.id = 'imagePreview';
        preview.className = 'mt-2';
        e.target.parentElement.appendChild(preview);
    }
    
    if (file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            preview.innerHTML = `<img src="${e.target.result}" class="img-fluid rounded mt-2" style="max-height: 200px;">`;
        };
        reader.readAsDataURL(file);
    } else {
        preview.innerHTML = '';
    }
}

// Show preview
function showPreview() {
    const title = document.getElementById('postTitle').value.trim();
    const content = document.getElementById('postContent').value.trim();
    
    if (!title || !content) {
        showNotification('Vui lòng điền đầy đủ thông tin', 'error');
        return;
    }

    const previewContent = document.getElementById('postPreviewContent');
    if (!previewContent) return;

    previewContent.innerHTML = `
        <div class="post-card">
            <div class="post-header">
                <div class="d-flex align-items-center">
                    <div class="user-avatar bg-primary text-white">
                        ${currentUser.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                        <div class="user-name">${escapeHtml(currentUser.name)}</div>
                        <div class="post-time">Vừa xong</div>
                    </div>
                </div>
            </div>
            <div class="post-body">
                <h5 class="post-title">${escapeHtml(title)}</h5>
                <p class="post-content">${escapeHtml(content)}</p>
            </div>
        </div>
    `;

    const modal = new bootstrap.Modal(document.getElementById('postPreviewModal'));
    modal.show();
}

// Search posts in feed
async function searchPostsFeed(query) {
    if (!query) {
        currentPage = 1;
        await loadPosts(true);
        return;
    }

    const token = localStorage.getItem('token');
    const postsFeed = document.getElementById('postsFeed');
    
    postsFeed.innerHTML = '<div class="text-center"><div class="spinner-border text-primary"></div></div>';

    try {
        const response = await fetch(`/api/community/posts?search=${encodeURIComponent(query)}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Failed to search posts');
        }

        const result = await response.json();
        postsFeed.innerHTML = '';

        if (result.data && result.data.length > 0) {
            result.data.forEach(post => {
                postsFeed.appendChild(createPostCard(post));
            });
        } else {
            postsFeed.innerHTML = '<div class="alert alert-info">Không tìm thấy bài viết nào</div>';
        }

    } catch (error) {
        console.error('Error searching posts:', error);
        showNotification('Không thể tìm kiếm', 'error');
    }
}

// Toggle like
async function toggleLike(postId, button) {
    const token = localStorage.getItem('token');
    
    try {
        const response = await fetch(`/api/community/posts/${postId}/like`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Failed to toggle like');
        }

        const result = await response.json();
        
        // Update UI
        const likesCount = button.querySelector('.likes-count');
        likesCount.textContent = result.likes_count;
        
        if (result.is_liked) {
            button.classList.remove('btn-outline-primary');
            button.classList.add('btn-primary');
        } else {
            button.classList.remove('btn-primary');
            button.classList.add('btn-outline-primary');
        }

    } catch (error) {
        console.error('Error toggling like:', error);
        showNotification('Không thể like bài viết', 'error');
    }
}

// Show comments
async function showComments(postId) {
    const commentsSection = document.getElementById(`comments-${postId}`);
    
    if (commentsSection.style.display === 'none') {
        commentsSection.style.display = 'block';
        await loadComments(postId);
    } else {
        commentsSection.style.display = 'none';
    }
}

// Load comments
async function loadComments(postId) {
    const token = localStorage.getItem('token');
    const commentsSection = document.getElementById(`comments-${postId}`);
    
    commentsSection.innerHTML = '<div class="text-center"><div class="spinner-border spinner-border-sm"></div></div>';

    try {
        const response = await fetch(`/api/community/posts/${postId}/comments`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Failed to load comments');
        }

        const comments = await response.json();
        
        let html = `
            <div class="comment-form">
                <form onsubmit="handleAddComment(event, ${postId})">
                    <div class="input-group">
                        <input type="text" class="form-control" placeholder="Viết bình luận..." required>
                        <button type="submit" class="btn btn-primary">
                            <i class="fas fa-paper-plane"></i>
                        </button>
                    </div>
                </form>
            </div>
        `;

        if (comments.data && comments.data.length > 0) {
            comments.data.forEach(comment => {
                html += `
                    <div class="comment-item">
                        <div class="d-flex justify-content-between align-items-start">
                            <div class="flex-grow-1">
                                <strong>${escapeHtml(comment.user_name)}</strong>
                                <p class="mb-1">${escapeHtml(comment.content)}</p>
                                <small class="text-muted">${formatDate(comment.created_at)}</small>
                            </div>
                            ${currentUser && (currentUser.user_id === comment.user_id || currentUser.role === 'admin') ? `
                                <button class="btn btn-sm btn-link text-danger" onclick="deleteComment(${comment.comment_id}, ${postId})">
                                    <i class="fas fa-trash"></i>
                                </button>
                            ` : ''}
                        </div>
                    </div>
                `;
            });
        } else {
            html += '<p class="text-muted text-center py-2">Chưa có bình luận nào</p>';
        }

        commentsSection.innerHTML = html;

    } catch (error) {
        console.error('Error loading comments:', error);
        commentsSection.innerHTML = '<p class="text-danger">Không thể tải bình luận</p>';
    }
}

// Handle add comment
async function handleAddComment(e, postId) {
    e.preventDefault();
    
    const token = localStorage.getItem('token');
    const input = e.target.querySelector('input');
    const content = input.value.trim();
    
    if (!content) return;

    try {
        const response = await fetch(`/api/community/posts/${postId}/comments`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ content })
        });

        if (!response.ok) {
            throw new Error('Failed to add comment');
        }

        input.value = '';
        await loadComments(postId);
        
        // Update comment count
        const postCard = input.closest('.post-card');
        const commentBtn = postCard.querySelector('button[onclick^="showComments"]');
        const currentCount = parseInt(commentBtn.textContent.trim());
        commentBtn.innerHTML = `<i class="fas fa-comment me-1"></i>${currentCount + 1}`;

    } catch (error) {
        console.error('Error adding comment:', error);
        showNotification('Không thể thêm bình luận', 'error');
    }
}

// Delete comment
async function deleteComment(commentId, postId) {
    if (!confirm('Bạn có chắc chắn muốn xóa bình luận này?')) {
        return;
    }

    const token = localStorage.getItem('token');

    try {
        const response = await fetch(`/api/community/comments/${commentId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Failed to delete comment');
        }

        showNotification('Đã xóa bình luận', 'success');
        await loadComments(postId);

    } catch (error) {
        console.error('Error deleting comment:', error);
        showNotification('Không thể xóa bình luận', 'error');
    }
}

// Delete post
async function deletePost(postId) {
    if (!confirm('Bạn có chắc chắn muốn xóa bài viết này?')) {
        return;
    }

    const token = localStorage.getItem('token');

    try {
        const response = await fetch(`/api/community/posts/${postId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Failed to delete post');
        }

        showNotification('Đã xóa bài viết', 'success');
        currentPage = 1;
        await loadPosts(true);

    } catch (error) {
        console.error('Error deleting post:', error);
        showNotification('Không thể xóa bài viết', 'error');
    }
}

// Send message
async function sendMessage(userId) {
    const content = prompt('Nhập tin nhắn của bạn:');
    if (!content) return;

    const token = localStorage.getItem('token');

    try {
        const response = await fetch('/api/community/messages', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                receiver_id: userId,
                content: content
            })
        });

        if (!response.ok) {
            throw new Error('Failed to send message');
        }

        showNotification('Đã gửi tin nhắn', 'success');

    } catch (error) {
        console.error('Error sending message:', error);
        showNotification('Không thể gửi tin nhắn', 'error');
    }
}

// Search posts
async function searchPosts(query) {
    if (!query) {
        currentPage = 1;
        await loadPosts(true);
        return;
    }

    const token = localStorage.getItem('token');
    const postsContainer = document.getElementById('postsContainer');
    
    postsContainer.innerHTML = '<div class="text-center"><div class="spinner-border text-primary"></div></div>';

    try {
        const response = await fetch(`/api/community/posts?search=${encodeURIComponent(query)}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Failed to search posts');
        }

        const result = await response.json();
        postsContainer.innerHTML = '';

        if (result.data && result.data.length > 0) {
            result.data.forEach(post => {
                postsContainer.appendChild(createPostCard(post));
            });
        } else {
            postsContainer.innerHTML = '<div class="alert alert-info">Không tìm thấy bài viết nào</div>';
        }

    } catch (error) {
        console.error('Error searching posts:', error);
        showNotification('Không thể tìm kiếm', 'error');
    }
}

// Load community stats
async function loadCommunityStats() {
    const token = localStorage.getItem('token');

    try {
        const response = await fetch('/api/community/stats', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Failed to load stats');
        }

        const stats = await response.json();
        
        // Update stats display if elements exist
        const totalPostsEl = document.getElementById('totalPosts');
        const totalCommentsEl = document.getElementById('totalComments');
        const onlineUsersEl = document.getElementById('onlineUsers');
        
        if (totalPostsEl) totalPostsEl.textContent = stats.total_posts || 0;
        if (totalCommentsEl) totalCommentsEl.textContent = stats.total_comments || 0;
        if (onlineUsersEl) onlineUsersEl.textContent = stats.online_users || 0;

    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

// Setup infinite scroll
function setupInfiniteScroll() {
    window.addEventListener('scroll', () => {
        if ((window.innerHeight + window.scrollY) >= document.body.offsetHeight - 500) {
            if (!isLoading) {
                currentPage++;
                loadPosts(false);
            }
        }
    });
}

// Share post
function sharePost(postId) {
    const url = `${window.location.origin}/community?post=${postId}`;
    
    if (navigator.share) {
        navigator.share({
            title: 'Chia sẻ bài viết',
            url: url
        }).catch(() => {
            copyToClipboard(url);
        });
    } else {
        copyToClipboard(url);
    }
}

function copyToClipboard(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
    showNotification('Đã sao chép link', 'success');
}

// Handle logout
function handleLogout(e) {
    e.preventDefault();
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/';
}

// Utility functions
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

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

function showNotification(message, type = 'info') {
    // Create toast element
    const toastHtml = `
        <div class="toast align-items-center text-white bg-${type === 'error' ? 'danger' : type === 'success' ? 'success' : 'primary'} border-0" role="alert">
            <div class="d-flex">
                <div class="toast-body">
                    ${message}
                </div>
                <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
            </div>
        </div>
    `;
    
    // Create container if not exists
    let container = document.getElementById('toastContainer');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toastContainer';
        container.className = 'toast-container position-fixed bottom-0 end-0 p-3';
        document.body.appendChild(container);
    }
    
    // Add toast
    container.insertAdjacentHTML('beforeend', toastHtml);
    const toastElement = container.lastElementChild;
    const toast = new bootstrap.Toast(toastElement);
    toast.show();
    
    // Remove after hidden
    toastElement.addEventListener('hidden.bs.toast', () => {
        toastElement.remove();
    });
}

// Make functions available globally for inline onclick handlers
window.toggleLike = toggleLike;
window.showComments = showComments;
window.handleAddComment = handleAddComment;
window.deleteComment = deleteComment;
window.deletePost = deletePost;
window.sendMessage = sendMessage;
window.sharePost = sharePost;
