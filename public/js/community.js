// Community Page - User Profile Feature
let currentPage = 1;
let currentFilter = 'recent';
let isLoading = false;
// eslint-disable-next-line no-unused-vars
let currentTab = 'all-posts';

document.addEventListener('DOMContentLoaded', async () => {
    console.log('Community page loading');
    
    try {
        const token = localStorage.getItem('authToken');
        if (!token) {
            window.location.href = '/';
            return;
        }

        if (!window.currentUser) {
            const userData = localStorage.getItem('userData');
            if (userData) {
                window.currentUser = JSON.parse(userData);
            } else {
                window.currentUser = { name: 'Anonymous' };
            }
        }
        
        setupEventListeners();
        await loadPosts();
    } catch (error) {
        console.error('Error:', error);
    }
});

// eslint-disable-next-line no-unused-vars
async function switchToAllPosts(event) {
    event.preventDefault();
    event.stopPropagation();
    currentTab = 'all-posts';
    document.getElementById('postsFeed').style.display = 'block';
    document.getElementById('myPostsFeed').style.display = 'none';
    currentPage = 1;
    await loadPosts(true);
}

// eslint-disable-next-line no-unused-vars
async function switchToMyPosts(event) {
    event.preventDefault();
    event.stopPropagation();
    currentTab = 'my-posts';
    document.getElementById('postsFeed').style.display = 'none';
    document.getElementById('myPostsFeed').style.display = 'block';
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

        console.log(' Loading posts from:', url);
        const response = await fetch(url, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (!response.ok) throw new Error('HTTP ' + response.status);

        const data = await response.json();
        console.log(' API Response:', data);
        if (reset) feed.innerHTML = '';

        if (data.data && data.data.length > 0) {
            console.log(' Found', data.data.length, 'posts');
            data.data.forEach((post, idx) => {
                console.log(` Post ${idx + 1}:`, post);
                console.log(' user_role:', post.user_role);
                feed.appendChild(createPostCard(post));
            });
        } else if (reset) {
            feed.innerHTML = '<div class="alert alert-info">No posts available</div>';
        }
    } catch (error) {
        console.error('Error:', error);
        if (reset) feed.innerHTML = `<div class="alert alert-danger">${error.message}</div>`;
    } finally {
        isLoading = false;
    }
}

function createPostCard(post) {
    const card = document.createElement('div');
    card.className = 'card border-0 shadow-sm mb-3';

    card.innerHTML = `
        <div class="card-body">
            <div class="d-flex mb-3 align-items-start">
                <div class="bg-primary text-white rounded-circle d-flex align-items-center justify-content-center me-2" style="width: 40px; height: 40px; font-weight: bold; cursor: pointer;" onclick="viewProfile(${post.user_id}, '${post.user_name}')">
                    ${post.user_name?.charAt(0)?.toUpperCase() || 'U'}
                </div>
                <div style="flex: 1;">
                    <strong style="cursor: pointer;" onclick="viewProfile(${post.user_id}, '${post.user_name}')">${post.user_name || 'Anonymous'}</strong>
                    ${post.user_role === 'doctor' ? '<span class="badge bg-info ms-1">‍ Bác sĩ</span>' : post.user_role === 'patient' ? '<span class="badge bg-success ms-1"> Bệnh nhân</span>' : '<span class="badge bg-secondary ms-1"> Người dùng</span>'}
                    <div><small class="text-muted">${new Date(post.created_at).toLocaleString()}</small></div>
                </div>
            </div>

            <h6 class="fw-bold">${post.title}</h6>
            <p>${post.content}</p>
            ${post.image_url ? `<img src="${post.image_url}" class="img-fluid rounded" style="max-height: 300px;">` : ''}

            <div class="d-flex gap-2 border-top pt-2 mt-2">
                <button class="btn btn-sm btn-link text-dark" onclick="likePost(${post.post_id})">
                    <i class="fas fa-thumbs-up"></i> <span class="likes-count">${post.likes_count || 0}</span>
                </button>
                <button class="btn btn-sm btn-link text-dark" onclick="toggleComments(${post.post_id})">
                    <i class="fas fa-comment"></i> <span class="comments-count">${post.comments_count || 0}</span>
                </button>
            </div>

            <!-- Comments Section -->
            <div id="comments-${post.post_id}" style="display: none;">
                <div id="comments-list-${post.post_id}" class="mt-2"></div>
                <div class="mt-2 border-top pt-2">
                    <div class="input-group input-group-sm">
                        <input type="text" id="comment-input-${post.post_id}" class="form-control" placeholder="Nhập bình luận...">
                        <button class="btn btn-primary btn-sm" onclick="submitComment(${post.post_id})">Gửi</button>
                    </div>
                </div>
            </div>
        </div>
    `;
    return card;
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
                feed.appendChild(createPostCard(post));
            });
        } else if (reset) {
            feed.innerHTML = '<div class="alert alert-info">You have no posts</div>';
        }
    } catch (error) {
        console.error('Error:', error);
        if (reset) feed.innerHTML = `<div class="alert alert-danger">${error.message}</div>`;
    } finally {
        isLoading = false;
    }
}

// eslint-disable-next-line no-unused-vars
async function toggleComments(postId) {
    const section = document.getElementById(`comments-${postId}`);
    if (section) {
        if (section.style.display === 'none') {
            section.style.display = 'block';
            await loadComments(postId);
        } else {
            section.style.display = 'none';
        }
    }
}

// eslint-disable-next-line no-unused-vars
async function likePost(postId) {
    try {
        const token = localStorage.getItem('authToken');
        const response = await fetch(`/api/community/posts/${postId}/like`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (!response.ok) {
            throw new Error('Cannot like post');
        }

        const result = await response.json();
        console.log('Like result:', result);
        
        // Update UI
        const likeBtn = document.querySelector(`[onclick="likePost(${postId})"]`);
        if (likeBtn && result.data) {
            likeBtn.classList.toggle('text-danger');
            likeBtn.innerHTML = `<i class="fas fa-thumbs-up"></i> ${result.data.likes_count || 0}`;
        }
    } catch (error) {
        console.error('Error liking post:', error);
    }
}

async function loadComments(postId) {
    try {
        const token = localStorage.getItem('authToken');
        const response = await fetch(`/api/community/posts/${postId}/comments`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (!response.ok) throw new Error('Cannot load comments');

        const result = await response.json();
        const commentsList = document.getElementById(`comments-list-${postId}`);
        
        if (!commentsList) return;

        if (result.data && result.data.length > 0) {
            commentsList.innerHTML = result.data.map(c => `
                <div class="card-body border-top py-2">
                    <small><strong>${c.user_name}</strong>: ${c.content}</small>
                    <div><small class="text-muted">${new Date(c.created_at).toLocaleString()}</small></div>
                </div>
            `).join('');
        } else {
            commentsList.innerHTML = '<div class="text-center text-muted p-2">No comments yet</div>';
        }
    } catch (error) {
        console.error('Error loading comments:', error);
    }
}

// eslint-disable-next-line no-unused-vars
async function submitComment(postId) {
    try {
        const textarea = document.getElementById(`comment-input-${postId}`);
        const content = textarea?.value?.trim();

        if (!content) {
            alert('Vui lòng nhập nội dung bình luận');
            return;
        }

        const token = localStorage.getItem('authToken');
        if (!token) {
            alert('Vui lòng đăng nhập để bình luận');
            return;
        }

        console.log(' Submitting comment for post:', postId);
        console.log('   Content:', content);
        console.log('   User:', window.currentUser);

        const response = await fetch(`/api/community/posts/${postId}/comments`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ content })
        });

        const data = await response.json();
        
        if (!response.ok) {
            console.error(' Comment submission failed:', response.status, data);
            const errorMsg = data.message || data.error || 'Không thể gửi bình luận';
            throw new Error(errorMsg);
        }

        console.log(' Comment submitted successfully:', data);
        textarea.value = '';
        await loadComments(postId);
        
        // Show success message
        if (data.message) {
            alert(data.message);
        }
    } catch (error) {
        console.error(' Error submitting comment:', error);
        alert('Lỗi: ' + error.message);
    }
}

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
}

// eslint-disable-next-line no-unused-vars
async function viewProfile(userId, userName) {
    try {
        const token = localStorage.getItem('authToken');
        const response = await fetch(`/api/user/${userId}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (!response.ok) {
            throw new Error('Cannot load profile');
        }

        const result = await response.json();
        if (!result.success) {
            throw new Error(result.error || 'Error loading profile');
        }

        const user = result.data;
        const currentUserId = window.currentUser?.user_id;

        let profileHTML = `
            <div class="text-center mb-3">
                <div class="bg-primary text-white rounded-circle d-flex align-items-center justify-content-center mx-auto mb-2" style="width: 80px; height: 80px; font-weight: bold; font-size: 32px;">
                    ${user.username?.charAt(0)?.toUpperCase() || 'U'}
                </div>
                ${user.is_verified ? '<span class="badge bg-success"> Xác minh</span>' : ''}
                ${user.role === 'doctor' ? '<span class="badge bg-info ms-1">‍ Bác sĩ</span>' : user.role === 'patient' ? '<span class="badge bg-success ms-1"> Bệnh nhân</span>' : '<span class="badge bg-secondary ms-1"> Người dùng</span>'}
            </div>
            
            <h5 class="text-center mb-1">${user.patient?.name || user.username}</h5>
            <p class="text-center text-muted mb-3">@${user.username}</p>
            
            <div class="row text-center mb-3">
                <div class="col-6">
                    <div class="p-2 bg-light rounded">
                        <div class="fw-bold">${user.followers_count || 0}</div>
                        <small class="text-muted">Followers</small>
                    </div>
                </div>
                <div class="col-6">
                    <div class="p-2 bg-light rounded">
                        <div class="fw-bold">${user.following_count || 0}</div>
                        <small class="text-muted">Following</small>
                    </div>
                </div>
            </div>

            <div class="d-grid gap-2">
        `;

        if (currentUserId && parseInt(userId) !== currentUserId) {
            const buttonText = user.is_following ? 'Following' : 'Follow';
            const buttonClass = user.is_following ? 'btn-outline-primary' : 'btn-primary';
            profileHTML += `
                <button class="btn ${buttonClass}" onclick="toggleFollow(${userId}, this)">
                    <i class="fas fa-user-plus me-1"></i>${buttonText}
                </button>
            `;

            profileHTML += `
                <button class="btn btn-info" onclick="openChat(${userId}, '${user.patient?.name || user.username}')">
                    <i class="fas fa-paper-plane me-1"></i>Message
                </button>
            `;
        }

        profileHTML += `</div>`;

        const modalContent = document.getElementById('userProfileContent');
        if (modalContent) {
            modalContent.innerHTML = profileHTML;
        }

        const modal = new bootstrap.Modal(document.getElementById('userProfileModal'));
        modal.show();

    } catch (error) {
        console.error('Error loading profile:', error);
    }
}

// eslint-disable-next-line no-unused-vars
async function toggleFollow(userId, button) {
    try {
        const token = localStorage.getItem('authToken');
        const isFollowing = button.textContent.includes('Following');
        
        const endpoint = isFollowing ? `/api/community/unfollow/${userId}` : `/api/community/follow/${userId}`;
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (!response.ok) {
            throw new Error('Cannot update follow status');
        }

        button.classList.toggle('btn-primary');
        button.classList.toggle('btn-outline-primary');
        button.textContent = isFollowing ? 'Follow' : 'Following';

    } catch (error) {
        console.error('Error:', error);
        alert('Error: ' + error.message);
    }
}

// eslint-disable-next-line no-unused-vars
async function openChat(userId, userName) {
    try {
        const modal = bootstrap.Modal.getInstance(document.getElementById('userProfileModal'));
        if (modal) modal.hide();

        localStorage.setItem('selectedChatUserId', userId);
        localStorage.setItem('selectedChatUserName', userName);

        if (window.location.pathname !== '/community.html') {
            window.location.href = '/community.html#messages';
        }

        setTimeout(() => {
            const messagesTab = document.getElementById('messages-tab');
            if (messagesTab) {
                messagesTab.click();
            }
            
            setTimeout(() => {
                const privateChatTab = document.getElementById('private-chat-tab');
                if (privateChatTab) {
                    privateChatTab.click();
                }
            }, 300);
        }, 300);

    } catch (error) {
        console.error('Error:', error);
    }
}

async function handleCreatePost(e) {
    e.preventDefault();
    const title = document.getElementById('postTitle')?.value?.trim();
    const content = document.getElementById('postContent')?.value?.trim();
    const token = localStorage.getItem('authToken');

    if (!title || !content) {
        alert('Please fill in title and content');
        return;
    }

    const fd = new FormData();
    fd.append('title', title);
    fd.append('content', content);

    try {
        const response = await fetch('/api/community/posts', {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` },
            body: fd
        });

        if (!response.ok) throw new Error('Failed to create post');

        alert('Post created successfully!');
        e.target.reset();
        currentPage = 1;
        await loadPosts(true);
    } catch (error) {
        alert('Error: ' + error.message);
    }
}
