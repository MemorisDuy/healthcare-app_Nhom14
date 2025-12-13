// Community Page - Simple Version
let currentPage = 1;
let currentFilter = 'recent';
let isLoading = false;
let currentTab = 'all-posts';

document.addEventListener('DOMContentLoaded', async () => {
    console.log(' Community page loading');
    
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
        setupEventListeners();
        setupTabListeners();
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
            if (currentTab === 'all-posts') {
                loadPosts(true);
            } else {
                loadMyPosts(true);
            }
        });
    }

    const img = document.getElementById('postImage');
    if (img) {
        img.addEventListener('change', handleImagePreview);
    }
}

function setupTabListeners() {
    console.log(' Tab listeners ready');
}

// eslint-disable-next-line no-unused-vars
async function switchToAllPosts(event) {
    event.preventDefault();
    event.stopPropagation();
    console.log(' Switching to All Posts tab');
    currentTab = 'all-posts';
    document.getElementById('postsFeed').style.display = 'block';
    document.getElementById('myPostsFeed').style.display = 'none';
    document.getElementById('all-posts-tab').classList.add('active');
    document.getElementById('my-posts-tab').classList.remove('active');
    currentPage = 1;
    await loadPosts(true);
}

// eslint-disable-next-line no-unused-vars
async function switchToMyPosts(event) {
    event.preventDefault();
    event.stopPropagation();
    console.log(' Switching to My Posts tab');
    currentTab = 'my-posts';
    document.getElementById('postsFeed').style.display = 'none';
    document.getElementById('myPostsFeed').style.display = 'block';
    document.getElementById('my-posts-tab').classList.add('active');
    document.getElementById('all-posts-tab').classList.remove('active');
    currentPage = 1;
    await loadMyPosts(true);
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
        feed.innerHTML = '<div class="text-center"><div class="spinner-border"></div></div>';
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
            feed.innerHTML = '<div class="alert alert-info">Không có bài đăng nào</div>';
        }
    } catch (error) {
        console.error('Error:', error);
        if (reset) feed.innerHTML = `<div class="alert alert-danger">${error.message}</div>`;
    } finally {
        isLoading = false;
    }
}

async function loadMyPosts(reset = false) {
    if (isLoading) return;
    isLoading = true;

    const token = localStorage.getItem('authToken');
    const feed = document.getElementById('myPostsFeed');

    if (!feed) {
        isLoading = false;
        return;
    }

    if (reset) {
        feed.innerHTML = '<div class="text-center"><div class="spinner-border"></div></div>';
    }

    try {
        const url = `/api/community/posts/user/my-posts?page=${currentPage}&limit=10`;
        
        const response = await fetch(url, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (!response.ok) throw new Error('HTTP ' + response.status);

        const data = await response.json();
        if (reset) feed.innerHTML = '';

        if (data.data && data.data.length > 0) {
            data.data.forEach(post => {
                feed.appendChild(createPostCard(post, true));
            });
        } else if (reset) {
            feed.innerHTML = '<div class="alert alert-info">Bạn chưa đăng bài nào</div>';
        }
    } catch (error) {
        console.error('Error:', error);
        if (reset) feed.innerHTML = `<div class="alert alert-danger">${error.message}</div>`;
    } finally {
        isLoading = false;
    }
}

function createPostCard(post, showDeleteBtn = false) {
    const card = document.createElement('div');
    card.className = 'card border-0 shadow-sm mb-3';

    let statusBadge = '';
    if (post.status === 'pending') {
        statusBadge = '<span class="badge bg-warning">Chờ duyệt</span>';
    } else if (post.status === 'approved') {
        statusBadge = '<span class="badge bg-success">Đã duyệt</span>';
    } else if (post.status === 'rejected') {
        statusBadge = '<span class="badge bg-danger">Bị từ chối</span>';
    }

    let actionButtons = `
        <button class="btn btn-sm btn-link text-dark" onclick="likePost(${post.post_id})"><i class="fas fa-thumbs-up"></i> (${post.likes_count || 0})</button>
        <button class="btn btn-sm btn-link text-dark" onclick="toggleComments(${post.post_id})"><i class="fas fa-comment"></i> (${post.comments_count || 0})</button>
        <button class="btn btn-sm btn-link text-danger"><i class="fas fa-flag"></i> Report</button>
    `;

    if (showDeleteBtn) {
        actionButtons += `
            <button class="btn btn-sm btn-link text-danger" onclick="deletePost(${post.post_id})">
                <i class="fas fa-trash"></i> Xóa
            </button>
        `;
    }

    const isOwnPost = window.currentUser?.user_id === post.user_id;
    const followBtn = !isOwnPost ? `
        <button class="btn btn-sm btn-primary ms-auto" onclick="followUser(${post.user_id}, '${post.user_name}')">
            <i class="fas fa-user-plus me-1"></i>Theo dõi
        </button>
    ` : '';

    card.innerHTML = `
        <div class="card-body">
            <div class="d-flex mb-3 align-items-start">
                <div class="bg-primary text-white rounded-circle d-flex align-items-center justify-content-center me-2" style="width: 40px; height: 40px; font-weight: bold; cursor: pointer;" onclick="viewProfile(${post.user_id}, '${post.user_name}')">
                    ${post.user_name?.charAt(0)?.toUpperCase() || 'U'}
                </div>
                <div style="flex: 1;">
                    <div class="d-flex align-items-center gap-2">
                        <strong style="cursor: pointer;" onclick="viewProfile(${post.user_id}, '${post.user_name}')">${post.user_name || 'Ẩn danh'}</strong>
                        ${post.user_role === 'doctor' ? '<span class="badge bg-info ms-1">Bác sĩ</span>' : ''}
                        ${post.is_verified ? '<span class="badge bg-success ms-1">Xác thực</span>' : ''}
                        ${followBtn}
                    </div>
                    <small class="text-muted">${new Date(post.created_at).toLocaleString('vi-VN')} ${statusBadge}</small>
                </div>
            </div>

            <h6 class="fw-bold">${post.title}</h6>
            <p>${post.content}</p>
            ${post.image_url ? `<img src="${post.image_url}" class="img-fluid rounded" style="max-height: 300px;">` : ''}

            <div class="d-flex gap-2 border-top pt-2 mt-2 flex-wrap">
                ${actionButtons}
            </div>

            <div id="comments-${post.post_id}" class="comments-section mt-3" style="display: none;">
                <hr>
                <div id="commentsList-${post.post_id}" class="mb-3">
                    <div class="text-muted">Chưa có bình luận</div>
                </div>
                <form class="d-flex gap-2" onsubmit="submitComment(event, ${post.post_id})">
                    <input type="text" class="form-control form-control-sm" placeholder="Viết bình luận..." id="commentInput-${post.post_id}" required>
                    <button type="submit" class="btn btn-sm btn-primary">Gửi</button>
                </form>
            </div>
        </div>
    `;
    return card;
}

// eslint-disable-next-line no-unused-vars
function toggleComments(postId) {
    const section = document.getElementById(`comments-${postId}`);
    if (section) {
        section.style.display = section.style.display === 'none' ? 'block' : 'none';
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
    alert(' Đã like bài viết này!');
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
function sendDirectMessage(userId, userName) {
    const msg = prompt(` Nhắn tin cho ${userName}:`);
    if (msg) {
        alert(` Tin nhắn đã được gửi cho ${userName}!`);
    }
}

// eslint-disable-next-line no-unused-vars
function viewUserPosts(userId) {
    alert(` Xem các bài viết của người dùng này (ID: ${userId})`);
}

// eslint-disable-next-line no-unused-vars
function deletePost(postId) {
    if (!confirm('Bạn chắc chắn muốn xóa bài viết này?')) return;
    alert(' Đã xóa bài viết');
    currentPage = 1;
    loadMyPosts(true);
}

async function handleCreatePost(e) {
    e.preventDefault();

    const title = document.getElementById('postTitle')?.value?.trim();
    const content = document.getElementById('postContent')?.value?.trim();
    const tags = document.getElementById('postTags')?.value?.trim();
    const img = document.getElementById('postImage')?.files?.[0];
    const token = localStorage.getItem('authToken');

    if (!title || !content) {
        alert('Vui lòng điền tiêu đề và nội dung');
        return;
    }

    const fd = new FormData();
    fd.append('title', title);
    fd.append('content', content);
    if (tags) fd.append('tags', tags);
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

        alert(' Đã đăng bài! Đang chờ phê duyệt.');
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
            preview.className = 'mt-2';
            e.target.parentElement.appendChild(preview);
        }
        preview.innerHTML = `<img src="${evt.target.result}" class="img-fluid rounded" style="max-height: 200px;">`;
    };
    reader.readAsDataURL(file);
}

// eslint-disable-next-line no-unused-vars
function showPreview() {
    alert('Preview function - coming soon!');
}
