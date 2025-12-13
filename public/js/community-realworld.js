// Community Page - Real-world Implementation
let currentPage = 1;
// eslint-disable-next-line no-unused-vars
let currentFilter = 'recent';
let isLoading = false;
let selectedChatUserId = null;
let currentChatMessages = [];

document.addEventListener('DOMContentLoaded', async () => {
    console.log(' Healthcare Community - Real-world Version');
    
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
                // Đảm bảo có user_id (có thể từ id hoặc user_id)
                if (!window.currentUser.user_id && window.currentUser.id) {
                    window.currentUser.user_id = window.currentUser.id;
                }
            } else {
                console.warn(' No user data found');
                window.currentUser = { name: 'Anonymous', user_id: 0 };
            }
        } else {
            // Đảm bảo có user_id ngay cả khi đã có currentUser
            if (!window.currentUser.user_id && window.currentUser.id) {
                window.currentUser.user_id = window.currentUser.id;
            }
        }
        
        console.log(' User:', window.currentUser?.name);
        console.log('   User ID:', window.currentUser?.user_id || window.currentUser?.id);
        console.log('   Full user object:', window.currentUser);
        
        // Update avatar
        const avatars = document.querySelectorAll('.create-post-avatar');
        avatars.forEach(avatar => {
            avatar.textContent = window.currentUser?.name?.charAt(0)?.toUpperCase() || 'B';
        });
        
        setupEventListeners();
        await loadPosts();
        await loadOnlineUsers();
        await loadPublicMessages(); // Load public messages on page load
        await updateUnreadBadge(); // Load unread count
        startUnreadPolling(); // Start polling for new messages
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

    const img = document.getElementById('postImage');
    if (img) {
        img.addEventListener('change', handleImagePreview);
    }

    // Listen for tab changes to reload messages
    const publicChatTab = document.getElementById('public-chat-tab');
    const privateChatTab = document.getElementById('private-chat-tab');
    
    if (publicChatTab) {
        publicChatTab.addEventListener('shown.bs.tab', async () => {
            console.log(' Public chat tab activated');
            await loadPublicMessages();
        });
    }
    
    if (privateChatTab) {
        privateChatTab.addEventListener('shown.bs.tab', () => {
            console.log(' Private chat tab activated');
            // Reload chat history if user is selected
            if (selectedChatUserId) {
                loadChatHistory(selectedChatUserId);
            }
        });
    }

    // Listen for Enter key in message inputs
    const publicInput = document.getElementById('publicMessageInput');
    const privateInput = document.getElementById('privateMessageInput');
    
    if (publicInput) {
        publicInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                sendPublicMessage();
            }
        });
    }
    
    if (privateInput) {
        privateInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                sendPrivateMessage();
            }
        });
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

    try {
        let url = `/api/community/posts?page=${currentPage}&limit=10`;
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
    } finally {
        isLoading = false;
    }
}

function createPostCard(post) {
    const card = document.createElement('div');
    card.className = 'post-card fade-in';

    const isOwnPost = window.currentUser?.user_id === post.user_id;
    const authorInitial = post.user_name?.charAt(0)?.toUpperCase() || 'U';
    
    // Get user role and create badge
    const userRole = post.user_role || post.role || 'patient';
    const roleBadge = userRole === 'doctor' ? 
        '<span class="badge bg-success ms-2">‍ Bác sĩ</span>' : 
        userRole === 'admin' ? 
        '<span class="badge bg-danger ms-2"> Admin</span>' : 
        '<span class="badge bg-info ms-2"> Bệnh nhân</span>';

    card.innerHTML = `
        <div class="post-header">
            <div class="post-author-info">
                <div class="post-avatar" onclick="viewProfile(${post.user_id}, '${post.user_name}')" style="cursor: pointer;">
                    ${authorInitial}
                </div>
                <div class="post-author-details">
                    <div class="d-flex align-items-center flex-wrap gap-1">
                        <a class="post-author-name" onclick="viewProfile(${post.user_id}, '${post.user_name}')" style="cursor: pointer;">
                            ${post.user_name || 'Ẩn danh'}
                        </a>
                        ${roleBadge}
                    </div>
                    <span class="post-meta">${formatDate(post.created_at)}</span>
                </div>
            </div>
            ${!isOwnPost ? `<button class="follow-btn" onclick="toggleFollow(${post.user_id}, '${post.user_name}')"><i class="fas fa-user-plus"></i> Theo dõi</button>` : ''}
        </div>

        <div class="post-content">
            <h5 class="post-title">${post.title}</h5>
            <p class="post-body">${post.content}</p>
            ${post.image_url ? `<img src="${post.image_url}" class="post-image">` : ''}
        </div>

        <div class="post-footer">
            <div class="post-stats">
                <span class="post-stat-item reaction-stats" id="likes-count-${post.post_id}" onclick="showReactionDetails(${post.post_id})" style="cursor: pointer;" title="Click để xem chi tiết cảm xúc">
                     ${post.likes_count || 0}
                </span>
                <span class="post-stat-item" id="comments-count-${post.post_id}"> ${post.comments_count || 0}</span>
            </div>

            <div class="post-actions">
                <div class="reaction-wrapper" style="position: relative;">
                    <button class="post-action-btn ${post.is_liked ? 'liked' : ''}" 
                            id="like-btn-${post.post_id}" 
                            data-post-id="${post.post_id}"
                            onmouseenter="showReactionPicker(${post.post_id})"
                            onmouseleave="hideReactionPicker(${post.post_id})"
                            onclick="handleLikeButtonClick(event, ${post.post_id})">
                        <i class="${post.is_liked ? 'fas' : 'far'} fa-thumbs-up"></i> 
                        <span id="like-text-${post.post_id}">${post.is_liked ? 'Đã thích' : 'Thích'}</span>
                        <span id="like-count-${post.post_id}">${post.likes_count > 0 ? `(${post.likes_count})` : ''}</span>
                    </button>
                    <div class="reaction-picker" id="reaction-picker-${post.post_id}" style="display: none;" 
                         onmouseenter="document.getElementById('reaction-picker-${post.post_id}').style.display='flex';"
                         onmouseleave="setTimeout(() => document.getElementById('reaction-picker-${post.post_id}').style.display='none', 200);">
                        <span class="reaction-item" data-reaction="like" data-post-id="${post.post_id}" title="Thích"></span>
                        <span class="reaction-item" data-reaction="love" data-post-id="${post.post_id}" title="Yêu thích"></span>
                        <span class="reaction-item" data-reaction="haha" data-post-id="${post.post_id}" title="Haha"></span>
                        <span class="reaction-item" data-reaction="wow" data-post-id="${post.post_id}" title="Wow"></span>
                        <span class="reaction-item" data-reaction="sad" data-post-id="${post.post_id}" title="Buồn"></span>
                        <span class="reaction-item" data-reaction="angry" data-post-id="${post.post_id}" title="Giận"></span>
                    </div>
                </div>
                <button class="post-action-btn" onclick="toggleComments(${post.post_id})">
                    <i class="far fa-comment"></i> <span>Bình luận</span>
                </button>
                ${!isOwnPost ? `
                <button class="post-action-btn" onclick="startChat(${post.user_id}, '${post.user_name}')">
                    <i class="fas fa-comment-dots"></i> <span>Nhắn tin</span>
                </button>
                ` : ''}
            </div>

            <div id="comments-${post.post_id}" class="comments-section" style="display: none;">
                <div id="commentsList-${post.post_id}" class="comments-list">
                    <div class="text-muted text-center py-3">Chưa có bình luận</div>
                </div>
                <form class="comment-form" onsubmit="submitComment(event, ${post.post_id})">
                    <input type="text" class="comment-input" placeholder="Viết bình luận..." id="commentInput-${post.post_id}" required>
                    <button type="submit" class="comment-submit-btn"><i class="fas fa-paper-plane"></i></button>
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
        const isHidden = section.style.display === 'none';
        section.style.display = isHidden ? 'block' : 'none';
        
        // Load comments when showing
        if (isHidden) {
            loadCommentsForPost(postId);
        }
    }
}

async function loadCommentsForPost(postId) {
    try {
        const token = localStorage.getItem('authToken');
        const commentsList = document.getElementById(`commentsList-${postId}`);
        
        if (!commentsList) return;

        const response = await fetch(`/api/community/posts/${postId}/comments`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (!response.ok) {
            console.error('Failed to load comments:', response.status);
            return;
        }

        const data = await response.json();
        const comments = data.data || [];

        if (comments.length === 0) {
            commentsList.innerHTML = '<div class="text-muted text-center py-3"><small>Chưa có bình luận</small></div>';
        } else {
            commentsList.innerHTML = comments.map(comment => `
                <div class="comment-item mb-2 p-2 border-start border-3 border-primary bg-light rounded">
                    <div class="d-flex justify-content-between align-items-start">
                        <div class="flex-grow-1">
                            <strong>${comment.user_name || 'Anonymous'}</strong>
                            <small class="text-muted ms-2">${formatDate(comment.created_at)}</small>
                            <p class="mb-0 mt-1">${comment.content}</p>
                        </div>
                    </div>
                </div>
            `).join('');
        }
    } catch (error) {
        console.error('Error loading comments:', error);
        const commentsList = document.getElementById(`commentsList-${postId}`);
        if (commentsList) {
            commentsList.innerHTML = '<div class="text-danger text-center py-3"><small>Lỗi tải bình luận</small></div>';
        }
    }
}

// eslint-disable-next-line no-unused-vars
async function submitComment(event, postId) {
    event.preventDefault();
    try {
        const input = document.getElementById(`commentInput-${postId}`);
        const content = input?.value?.trim();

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
            alert('Lỗi: ' + errorMsg);
            return;
        }

        console.log(' Comment submitted successfully:', data);

        // Clear input
        if (input) {
            input.value = '';
        }

        // Reload comments
        await loadCommentsForPost(postId);

        alert(data.message || ' Bình luận đã được gửi!');
    } catch (error) {
        console.error(' Error submitting comment:', error);
        alert('Lỗi: ' + error.message);
    }
}

// eslint-disable-next-line no-unused-vars
function showReactionPicker(postId) {
    const picker = document.getElementById(`reaction-picker-${postId}`);
    if (picker) {
        picker.style.display = 'flex';
        
        // Add click event listeners to reaction items if not already added
        const reactionItems = picker.querySelectorAll('.reaction-item');
        reactionItems.forEach(item => {
            // Remove existing listeners to avoid duplicates
            const newItem = item.cloneNode(true);
            item.parentNode.replaceChild(newItem, item);
            
            // Add click listener
            newItem.addEventListener('click', async (e) => {
                e.stopPropagation();
                e.preventDefault();
                const reactionType = newItem.getAttribute('data-reaction');
                const postIdAttr = newItem.getAttribute('data-post-id');
                const postId = parseInt(postIdAttr);
                console.log(` Clicked reaction: ${reactionType} for post ${postId}`);
                console.log(`   Attributes:`, { reactionType, postIdAttr, postId });
                
                if (window.setReaction && typeof window.setReaction === 'function') {
                    await window.setReaction(postId, reactionType);
                } else {
                    console.error(' setReaction function not found on window');
                    // Fallback: direct call
                    if (typeof setReaction === 'function') {
                        await setReaction(postId, reactionType);
                    } else {
                        alert('Lỗi: Không tìm thấy hàm setReaction');
                    }
                }
            });
        });
    }
}

// eslint-disable-next-line no-unused-vars
function handleLikeButtonClick(event, postId) {
    event.stopPropagation();
    // If click directly on button without hovering, just toggle like
    // Otherwise, let the reaction picker handle it
    const picker = document.getElementById(`reaction-picker-${postId}`);
    if (!picker || picker.style.display === 'none' || picker.style.display === '') {
        // Picker not visible, just toggle like
        toggleLike(postId);
    }
    // If picker is visible, clicking emoji will handle it
}

function hideReactionPicker(postId) {
    const picker = document.getElementById(`reaction-picker-${postId}`);
    if (picker) {
        // Delay để cho phép click vào reaction
        setTimeout(() => {
            if (picker) {
                const isHovering = picker.matches(':hover') || 
                                 picker.querySelector(':hover') !== null ||
                                 document.getElementById(`like-btn-${postId}`)?.matches(':hover');
                if (!isHovering) {
                    picker.style.display = 'none';
                }
            }
        }, 300);
    }
}

async function setReaction(postId, reactionType) {
    try {
        console.log(` Setting reaction ${reactionType} for post ${postId}`);

        const token = localStorage.getItem('authToken');
        if (!token) {
            alert('Vui lòng đăng nhập để thả cảm xúc');
            return;
        }

        const response = await fetch(`/api/community/posts/${postId}/like`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ reactionType })
        });

        const data = await response.json();

        if (!response.ok) {
            console.error(' Reaction failed:', response.status, data);
            const errorMsg = data.message || data.error || 'Không thể thả cảm xúc';
            alert('Lỗi: ' + errorMsg);
            return;
        }

        console.log(' Reaction set successfully:', data);
        console.log('   Full response:', JSON.stringify(data, null, 2));
        
        const reactionData = data.data || data;
        console.log('   Reaction data to use:', reactionData);
        console.log('   Reaction type:', reactionData?.reaction_type || reactionData?.reaction);

        // Update UI
        if (reactionData) {
            await updateReactionUI(postId, reactionData);
        } else {
            console.error(' No reaction data in response');
        }

        // Ẩn picker after a short delay to allow UI update
        setTimeout(() => {
            hideReactionPicker(postId);
        }, 100);
    } catch (error) {
        console.error(' Error setting reaction:', error);
        alert('Lỗi: ' + error.message);
    }
}

async function updateReactionUI(postId, reactionData) {
    console.log(' Updating UI for post:', postId);
    console.log('   Reaction data:', reactionData);
    
    const likeBtn = document.getElementById(`like-btn-${postId}`);
    const likeText = document.getElementById(`like-text-${postId}`);
    const likeCount = document.getElementById(`like-count-${postId}`);
    const likesCountStat = document.getElementById(`likes-count-${postId}`);

    console.log('   Elements found:', {
        likeBtn: !!likeBtn,
        likeText: !!likeText,
        likeCount: !!likeCount,
        likesCountStat: !!likesCountStat
    });

    if (!likeBtn) {
        console.error(' Like button not found for post:', postId);
        return;
    }

    const reaction = reactionData.reaction_type || reactionData.reaction || null;
    const reactionsCount = reactionData.reactions_count || reactionData.likes_count || 0;
    const isReacted = reaction !== null && reaction !== undefined;
    
    console.log('   Reaction:', reaction);
    console.log('   Reactions count:', reactionsCount);
    console.log('   Is reacted:', isReacted);

    // Map reaction types to emojis
    const reactionEmojis = {
        'like': '',
        'love': '',
        'haha': '',
        'wow': '',
        'sad': '',
        'angry': ''
    };

    // Update button
    if (isReacted) {
        likeBtn.classList.add('liked', 'text-danger');
        likeBtn.classList.remove('text-muted');
        
        // Update icon/text based on reaction type
        const icon = likeBtn.querySelector('i');
        if (icon) {
            if (reaction === 'like') {
                icon.className = 'fas fa-thumbs-up';
            } else {
                // For other reactions, show emoji instead of icon
                icon.className = '';
                icon.textContent = reactionEmojis[reaction] || '';
                icon.style.fontSize = '1rem';
            }
        }
        
        // Update text
        const reactionNames = {
            'like': 'Đã thích',
            'love': 'Yêu thích',
            'haha': 'Haha',
            'wow': 'Wow',
            'sad': 'Buồn',
            'angry': 'Giận'
        };
        
        if (likeText) {
            likeText.textContent = reactionNames[reaction] || 'Đã thích';
        }
    } else {
        likeBtn.classList.remove('liked', 'text-danger');
        likeBtn.classList.add('text-muted');
        
        const icon = likeBtn.querySelector('i');
        if (icon) {
            icon.className = 'far fa-thumbs-up';
            icon.textContent = '';
            icon.style.fontSize = '';
        }
        
        if (likeText) {
            likeText.textContent = 'Thích';
        }
    }

    // Update count
    if (likeCount) {
        likeCount.textContent = reactionsCount > 0 ? `(${reactionsCount})` : '';
    }

    // Update stats
    if (likesCountStat) {
        // Show all reactions summary
        const reactions = reactionData.reactions || {};
        let statsText = '';
        if (Object.keys(reactions).length > 0) {
            const reactionList = Object.entries(reactions)
                .filter(([type, count]) => count > 0)
                .map(([type, count]) => `${reactionEmojis[type]} ${count}`)
                .join(' ');
            statsText = reactionList || ` ${reactionsCount}`;
        } else {
            statsText = ` ${reactionsCount}`;
        }
        likesCountStat.textContent = statsText;
    }
}

async function toggleLike(postId) {
    // Call setReaction with 'like' type
    await setReaction(postId, 'like');
}

// Make setReaction available globally after definition
window.setReaction = setReaction;

// eslint-disable-next-line no-unused-vars
async function toggleFollow(userId, userName) {
    try {
        const token = localStorage.getItem('authToken');
        if (!token) {
            alert('Vui lòng đăng nhập để theo dõi');
            return;
        }

        console.log(' Toggling follow for user:', userId, userName);
        console.log('   Current user:', window.currentUser);

        // Kiểm tra xem đã follow chưa
        const checkResponse = await fetch(`/api/community/users/${userId}/is-following`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        let isFollowing = false;
        if (checkResponse.ok) {
            const checkData = await checkResponse.json();
            isFollowing = checkData.data?.is_following || false;
        }

        const endpoint = isFollowing ? `/api/community/unfollow/${userId}` : `/api/community/follow/${userId}`;
        console.log(`   Endpoint: ${endpoint}, Currently following: ${isFollowing}`);

        const response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` }
        });

        const data = await response.json();

        if (!response.ok) {
            console.error(' Follow failed:', response.status, data);
            const errorMsg = data.message || data.error || 'Không thể thực hiện thao tác';
            alert('Lỗi: ' + errorMsg);
            return;
        }

        console.log(' Follow toggled successfully:', data);

        // Update UI
        const followBtn = document.querySelector(`button[onclick*="toggleFollow(${userId}"]`);
        if (followBtn) {
            if (data.success) {
                followBtn.innerHTML = isFollowing 
                    ? `<i class="fas fa-user-plus"></i> + Theo dõi`
                    : `<i class="fas fa-user-check"></i> Đang theo dõi`;
            }
        }

        alert(data.message || (isFollowing ? ` Đã bỏ theo dõi ${userName}` : ` Bạn đang theo dõi ${userName}`));
    } catch (error) {
        console.error(' Error toggling follow:', error);
        alert('Lỗi: ' + error.message);
    }
}

// Profile Modal - Redirect to profile page
// eslint-disable-next-line no-unused-vars
function viewProfile(userId, userName) {
    // Redirect to profile page
    window.location.href = `profile.html?id=${userId}`;
}

// Chat Functions
async function loadOnlineUsers() {
    const token = localStorage.getItem('authToken');
    const container = document.getElementById('onlineUsers');
    const userSelect = document.getElementById('chatUserSelect');
    
    if (!container) return;

    try {
        console.log(' Loading users for chat...');
        
        // Try to get all users for chat (including users we've messaged)
        let response = await fetch('/api/community/users/chat', {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        // If that fails, fallback to followers
        if (!response.ok) {
            console.log(' Failed to get all users, trying followers...');
            response = await fetch('/api/community/users/followers', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
        }

        if (!response.ok) {
            console.error(' Failed to load users:', response.status);
            container.innerHTML = '<div class="text-muted text-center py-2"><small>Không thể tải danh sách người dùng</small></div>';
            return;
        }

        const data = await response.json();
        const users = data.data || [];

        console.log(' Loaded', users.length, 'users for chat');

        if (users.length > 0) {
            // Update members list
            container.innerHTML = users.map(user => {
                const displayName = user.name || user.username || 'Unknown';
                const roleBadge = user.role === 'doctor' ? '<span class="badge bg-success ms-1">BS</span>' : '';
                const unreadCount = parseInt(user.unread_count) || 0;
                const unreadBadge = unreadCount > 0 ? `<span class="badge bg-danger ms-2">${unreadCount} tin nhắn mới</span>` : '';
                const hasConversation = user.has_conversation ? '<small class="text-muted d-block">Đã có tin nhắn</small>' : '';
                
                return `
                    <div class="mb-2 p-2 border rounded d-flex align-items-center justify-content-between hover-shadow ${unreadCount > 0 ? 'border-danger' : ''}" style="cursor: pointer; transition: all 0.2s;" onclick="startChat(${user.user_id}, '${displayName.replace(/'/g, "\\'")}')">
                        <div style="flex: 1;">
                            <div class="d-flex align-items-center gap-1 flex-wrap">
                                <strong>${displayName}</strong>
                                ${roleBadge}
                                ${unreadBadge}
                            </div>
                            ${hasConversation}
                            <small class="text-muted">${user.role === 'doctor' ? '‍ Bác sĩ' : ' Bệnh nhân'}</small>
                        </div>
                        <button class="btn btn-sm btn-primary position-relative" onclick="event.stopPropagation(); startChat(${user.user_id}, '${displayName.replace(/'/g, "\\'")}')">
                            <i class="fas fa-comment"></i>
                            ${unreadCount > 0 ? `<span class="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger" style="font-size: 0.6rem;">${unreadCount > 9 ? '9+' : unreadCount}</span>` : ''}
                        </button>
                    </div>
                `;
            }).join('');

            // Update chat user select dropdown
            if (userSelect) {
                userSelect.innerHTML = '<option value="">Chọn người để chat...</option>' + 
                    users.map(user => {
                        const displayName = user.name || user.username || 'Unknown';
                        return `<option value="${user.user_id}">${displayName} ${user.role === 'doctor' ? '(BS)' : ''}</option>`;
                    }).join('');
            }
        } else {
            container.innerHTML = '<div class="text-muted text-center py-3"><small>Chưa có người dùng nào</small></div>';
            if (userSelect) {
                userSelect.innerHTML = '<option value="">Chưa có người dùng</option>';
            }
        }
    } catch (error) {
        console.error(' Error loading users:', error);
        container.innerHTML = '<div class="text-danger text-center py-2"><small>Lỗi tải dữ liệu: ' + error.message + '</small></div>';
    }
}

// eslint-disable-next-line no-unused-vars
async function startChat(userId, userName) {
    try {
        console.log(' Starting chat with user:', userId, userName);
        console.log('   Current user:', window.currentUser);

        selectedChatUserId = userId;
        selectedChatUserName = userName;
        
        // Switch to messages tab
        const messagesTab = document.getElementById('messages-tab');
        const privateTab = document.getElementById('private-chat-tab');
        
        if (messagesTab) {
            messagesTab.click();
            console.log(' Switched to messages tab');
        }
        
        // Wait a bit for tab to switch
        await new Promise(resolve => setTimeout(resolve, 300));
        
        if (privateTab) {
            privateTab.click();
            console.log(' Switched to private chat tab');
        }

        // Wait a bit more
        await new Promise(resolve => setTimeout(resolve, 300));
        
        // Load chat history
        await loadChatHistory(userId);
        
        // Update user select if exists
        const userSelect = document.getElementById('chatUserSelect');
        if (userSelect) {
            userSelect.value = userId;
            if (typeof selectChatUser === 'function') {
                selectChatUser();
            }
        }

        // Scroll to chat area (chỉ khi mới mở chat)
        const chatArea = document.getElementById('privateChatMessages');
        if (chatArea) {
            // Khi mới mở chat, luôn scroll xuống bottom
            setTimeout(() => {
                chatArea.scrollTop = chatArea.scrollHeight;
            }, 100);
        }

        console.log(' Chat started successfully');
    } catch (error) {
        console.error(' Error starting chat:', error);
        alert('Lỗi khi mở chat: ' + error.message);
    }
}

async function loadChatHistory(userId) {
    const token = localStorage.getItem('authToken');
    const messagesDiv = document.getElementById('privateChatMessages');
    
    if (!messagesDiv) return;

    if (!userId) {
        messagesDiv.innerHTML = '<div class="text-muted text-center py-3"><small>Vui lòng chọn người để trò chuyện</small></div>';
        return;
    }

    // Đảm bảo currentUser có user_id
    if (window.currentUser && !window.currentUser.user_id && window.currentUser.id) {
        window.currentUser.user_id = window.currentUser.id;
    }
    
    console.log(' Loading chat history with user:', userId);
    console.log('   Current user:', window.currentUser);
    console.log('   Current user_id:', window.currentUser?.user_id || window.currentUser?.id);

    try {
        const response = await fetch(`/api/community/messages/${userId}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (!response.ok) {
            const data = await response.json();
            console.error(' Failed to load messages:', response.status, data);
            throw new Error(data.message || data.error || 'Không thể tải tin nhắn');
        }

        const data = await response.json();
        currentChatMessages = data.data || [];

        console.log(' Loaded', currentChatMessages.length, 'messages');

        if (currentChatMessages.length > 0) {
            // Lấy user_id từ nhiều nguồn có thể
            const currentUserId = window.currentUser?.user_id || 
                                  window.currentUser?.id || 
                                  parseInt(window.currentUser?.id);
            
            console.log('   Current User ID for comparison:', currentUserId);
            console.log('   Message sample:', currentChatMessages[0]);
            
            messagesDiv.innerHTML = currentChatMessages.map(msg => {
                // So sánh sender_id với user_id hiện tại
                const senderId = parseInt(msg.sender_id);
                const isSender = senderId === parseInt(currentUserId);
                
                console.log(`   Message from ${senderId}, current ${currentUserId}, isSender: ${isSender}`);
                
                const displayName = msg.sender_name || msg.sender_username || 'Unknown';
                return `
                    <div class="mb-2 p-2 ${isSender ? 'bg-primary text-white ms-auto' : 'bg-light'} rounded" style="max-width: 80%; ${isSender ? 'margin-left: auto;' : ''}">
                        <small><strong>${displayName}</strong></small>
                        <p class="mb-1">${msg.content}</p>
                        <small class="opacity-75">${new Date(msg.sent_at).toLocaleTimeString('vi-VN')}</small>
                    </div>
                `;
            }).join('');
            
            // Chỉ scroll nếu đang ở gần bottom
            const isNearBottom = messagesDiv.scrollHeight - messagesDiv.scrollTop - messagesDiv.clientHeight < 100;
            if (isNearBottom) {
                messagesDiv.scrollTop = messagesDiv.scrollHeight;
            }
            
            // Mark conversation as read after loading
            try {
                await fetch(`/api/community/messages/${userId}/mark-read`, {
                    method: 'POST',
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                // Update badge after marking as read
                setTimeout(() => updateUnreadBadge(), 500);
            } catch (error) {
                console.error('Error marking conversation as read:', error);
            }
        } else {
            messagesDiv.innerHTML = '<div class="text-muted text-center py-3"><small>Bắt đầu cuộc trò chuyện</small></div>';
        }
    } catch (error) {
        console.error(' Error loading chat history:', error);
        messagesDiv.innerHTML = `<div class="text-danger text-center py-3"><small>Lỗi: ${error.message}</small></div>`;
    }
}

function selectChatUser() {
    const userSelect = document.getElementById('chatUserSelect');
    const privateInput = document.getElementById('privateMessageInput');
    const sendBtn = document.querySelector('button[onclick="sendPrivateMessage()"]');
    
    if (userSelect && userSelect.value) {
        selectedChatUserId = parseInt(userSelect.value);
        loadChatHistory(selectedChatUserId);
        if (privateInput) privateInput.disabled = false;
        if (sendBtn) sendBtn.disabled = false;
    } else {
        if (privateInput) privateInput.disabled = true;
        if (sendBtn) sendBtn.disabled = true;
    }
}

async function sendPrivateMessage() {
    const token = localStorage.getItem('authToken');
    const input = document.getElementById('privateMessageInput');
    const message = input.value.trim();
    
    if (!message) {
        alert('Vui lòng nhập nội dung tin nhắn');
        return;
    }
    
    if (!selectedChatUserId) {
        alert('Vui lòng chọn người nhận tin nhắn');
        return;
    }
    
    if (!token) {
        alert('Vui lòng đăng nhập để gửi tin nhắn');
        return;
    }

    console.log(' Sending private message');
    console.log('   Receiver ID:', selectedChatUserId);
    console.log('   Content:', message);
    console.log('   User:', window.currentUser);

    try {
        const response = await fetch('/api/community/messages', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                receiver_id: selectedChatUserId,
                content: message
            })
        });

        const data = await response.json();

        if (!response.ok) {
            console.error(' Message send failed:', response.status, data);
            const errorMsg = data.message || data.error || 'Không thể gửi tin nhắn';
            alert('Lỗi: ' + errorMsg);
            return;
        }

        console.log(' Message sent successfully:', data);
        input.value = '';
        
        // Reload chat history để hiển thị tin nhắn vừa gửi
        await loadChatHistory(selectedChatUserId);
        await updateUnreadBadge(); // Update badge after sending
        
        // Scroll to bottom after a short delay (chỉ nếu đang ở gần bottom)
        setTimeout(() => {
            const messagesDiv = document.getElementById('privateChatMessages');
            if (messagesDiv) {
                const isNearBottom = messagesDiv.scrollHeight - messagesDiv.scrollTop - messagesDiv.clientHeight < 100;
                if (isNearBottom) {
                    messagesDiv.scrollTop = messagesDiv.scrollHeight;
                }
            }
        }, 100);
        
        // Show success message
        if (data.message) {
            console.log('Success:', data.message);
        }
    } catch (error) {
        console.error(' Error sending message:', error);
        alert('Lỗi: ' + error.message);
    }
}

async function sendPublicMessage() {
    const input = document.getElementById('publicMessageInput');
    const message = input.value.trim();
    
    if (!message) {
        alert('Vui lòng nhập nội dung tin nhắn');
        return;
    }

    const token = localStorage.getItem('authToken');
    if (!token) {
        alert('Vui lòng đăng nhập để gửi tin nhắn');
        return;
    }

    try {
        console.log(' Sending public message:', message);

        const response = await fetch('/api/community/messages', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                content: message,
                receiver_id: null  // null = public message
            })
        });

        const data = await response.json();

        if (!response.ok) {
            console.error(' Public message failed:', response.status, data);
            const errorMsg = data.message || data.error || 'Không thể gửi tin nhắn';
            alert('Lỗi: ' + errorMsg);
            return;
        }

        console.log(' Public message sent successfully:', data);

        // Update UI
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
        
        // Chỉ scroll nếu đang ở gần bottom
        const isNearBottom = messagesDiv.scrollHeight - messagesDiv.scrollTop - messagesDiv.clientHeight < 100;
        if (isNearBottom) {
            messagesDiv.scrollTop = messagesDiv.scrollHeight;
        }

        // Reload public messages
        await loadPublicMessages();
    } catch (error) {
        console.error(' Error sending public message:', error);
        alert('Lỗi: ' + error.message);
    }
}

async function loadPublicMessages() {
    const token = localStorage.getItem('authToken');
    const messagesDiv = document.getElementById('publicChatMessages');
    
    if (!messagesDiv || !token) return;

    try {
        console.log(' Loading public messages...');
        
        const response = await fetch('/api/community/messages?public=true', {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (!response.ok) {
            console.error('Failed to load public messages:', response.status);
            return;
        }

        const data = await response.json();
        const messages = data.data || [];

        console.log(' Loaded', messages.length, 'public messages');

        if (messages.length > 0) {
            const currentUserId = window.currentUser?.user_id || window.currentUser?.id;
            
            messagesDiv.innerHTML = messages.map(msg => {
                const senderId = parseInt(msg.sender_id);
                const isMe = senderId === parseInt(currentUserId);
                const time = new Date(msg.sent_at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
                
                return `
                    <div class="mb-2 p-2 ${isMe ? 'bg-primary text-white ms-auto' : 'bg-light'} rounded" style="max-width: 80%; ${isMe ? 'margin-left: auto;' : ''}">
                        <small><strong>${msg.sender_name || msg.sender_username || 'Anonymous'}</strong></small>
                        <p class="mb-1">${msg.content}</p>
                        <small class="opacity-75">${time}</small>
                    </div>
                `;
            }).join('');
            
            // Chỉ scroll nếu đang ở gần bottom
            const isNearBottom = messagesDiv.scrollHeight - messagesDiv.scrollTop - messagesDiv.clientHeight < 100;
            if (isNearBottom) {
                messagesDiv.scrollTop = messagesDiv.scrollHeight;
            }
        }
    } catch (error) {
        console.error(' Error loading public messages:', error);
    }
}

// Unread Messages Functions
let unreadPollingInterval = null;

async function updateUnreadBadge() {
    try {
        const token = localStorage.getItem('authToken');
        if (!token) return;

        const response = await fetch('/api/community/messages/unread-count', {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (!response.ok) return;

        const data = await response.json();
        const totalUnread = data.data?.total_unread || 0;
        
        console.log(' Unread messages:', totalUnread);

        // Update badge on "Tin nhắn" tab
        const messagesTab = document.getElementById('messages-tab');
        if (messagesTab) {
            let badge = messagesTab.querySelector('.unread-badge');
            if (totalUnread > 0) {
                if (!badge) {
                    badge = document.createElement('span');
                    badge.className = 'unread-badge badge bg-danger ms-2';
                    badge.style.fontSize = '0.7rem';
                    messagesTab.appendChild(badge);
                }
                badge.textContent = totalUnread > 9 ? '9+' : totalUnread;
                badge.style.display = 'inline-block';
            } else if (badge) {
                badge.style.display = 'none';
            }
        }

        // Also update page title
        if (totalUnread > 0) {
            document.title = `(${totalUnread}) Cộng đồng - Healthcare App`;
        } else {
            document.title = 'Cộng đồng - Healthcare App';
        }

        // Update user list with unread counts (but don't reload if tab is active)
        const messagesTabActive = document.querySelector('#messages-tab.active');
        if (!messagesTabActive) {
            await loadOnlineUsers();
        }
    } catch (error) {
        console.error(' Error updating unread badge:', error);
    }
}

function startUnreadPolling() {
    // Clear any existing interval
    if (unreadPollingInterval) {
        clearInterval(unreadPollingInterval);
    }

    // Poll every 10 seconds
    unreadPollingInterval = setInterval(async () => {
        await updateUnreadBadge();
    }, 10000); // 10 seconds

    console.log(' Started unread messages polling (every 10s)');
}

// eslint-disable-next-line no-unused-vars
function stopUnreadPolling() {
    if (unreadPollingInterval) {
        clearInterval(unreadPollingInterval);
        unreadPollingInterval = null;
        console.log('⏹ Stopped unread messages polling');
    }
}

// Show reaction details modal
// eslint-disable-next-line no-unused-vars
async function showReactionDetails(postId) {
    try {
        console.log(' Loading reaction details for post:', postId);
        
        const token = localStorage.getItem('authToken');
        if (!token) {
            alert('Vui lòng đăng nhập để xem chi tiết cảm xúc');
            return;
        }

        const response = await fetch(`/api/community/posts/${postId}/reactions`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (!response.ok) {
            console.error('Failed to load reaction details:', response.status);
            alert('Không thể tải chi tiết cảm xúc');
            return;
        }

        const data = await response.json();
        const reactions = data.data || [];

        if (reactions.length === 0) {
            alert('Chưa có ai thả cảm xúc cho bài đăng này');
            return;
        }

        // Group reactions by type
        const reactionsByType = {};
        reactions.forEach(reaction => {
            const type = reaction.reaction_type || 'like';
            if (!reactionsByType[type]) {
                reactionsByType[type] = [];
            }
            reactionsByType[type].push(reaction);
        });

        // Create modal content
        let modalContent = '<div class="reaction-details">';
        
        const reactionEmojis = {
            'like': '',
            'love': '',
            'haha': '',
            'wow': '',
            'sad': '',
            'angry': ''
        };

        const reactionNames = {
            'like': 'Thích',
            'love': 'Yêu thích',
            'haha': 'Haha',
            'wow': 'Wow',
            'sad': 'Buồn',
            'angry': 'Giận'
        };

        Object.keys(reactionsByType).forEach(type => {
            const users = reactionsByType[type];
            modalContent += `
                <div class="reaction-type-group mb-3">
                    <h6 class="mb-2">
                        ${reactionEmojis[type]} ${reactionNames[type]} (${users.length})
                    </h6>
                    <div class="reaction-users">
                        ${users.map(user => `
                            <div class="reaction-user d-flex align-items-center mb-2 p-2 border rounded">
                                <div class="user-avatar me-2" style="width: 32px; height: 32px; background: #007bff; color: white; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: bold;">
                                    ${(user.user_name || 'U').charAt(0).toUpperCase()}
                                </div>
                                <div class="user-info flex-grow-1">
                                    <div class="user-name fw-bold">${user.user_name || 'Anonymous'}</div>
                                    <small class="text-muted">${formatDate(user.created_at)}</small>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        });

        modalContent += '</div>';

        // Show modal
        showReactionModal(modalContent);
        
    } catch (error) {
        console.error(' Error loading reaction details:', error);
        alert('Lỗi: ' + error.message);
    }
}

function showReactionModal(content) {
    // Remove existing modal if any
    const existingModal = document.getElementById('reactionDetailsModal');
    if (existingModal) {
        existingModal.remove();
    }

    // Create modal
    const modal = document.createElement('div');
    modal.id = 'reactionDetailsModal';
    modal.className = 'modal fade';
    modal.setAttribute('tabindex', '-1');
    modal.innerHTML = `
        <div class="modal-dialog modal-lg">
            <div class="modal-content">
                <div class="modal-header">
                    <h5 class="modal-title">Chi tiết cảm xúc</h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                </div>
                <div class="modal-body" style="max-height: 400px; overflow-y: auto;">
                    ${content}
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Đóng</button>
                </div>
            </div>
        </div>
    `;

    // Add to body and show
    document.body.appendChild(modal);
    const bsModal = new bootstrap.Modal(modal);
    bsModal.show();

    // Remove modal when hidden
    modal.addEventListener('hidden.bs.modal', () => {
        modal.remove();
    });
}

// Create Post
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
        collapseCreatePostForm();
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

// Expand/Collapse
// eslint-disable-next-line no-unused-vars
function expandCreatePostForm() {
    const form = document.getElementById('expandedForm');
    if (form) {
        form.style.display = 'block';
        document.getElementById('postTitle').focus();
    }
}

function collapseCreatePostForm() {
    const form = document.getElementById('expandedForm');
    const createForm = document.getElementById('createPostForm');
    if (form) {
        form.style.display = 'none';
        createForm.reset();
        const preview = document.getElementById('imagePreview');
        if (preview) preview.innerHTML = '';
    }
}
