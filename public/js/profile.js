/**
 * PROFILE PAGE
 * Xử lý trang profile cá nhân giống Facebook
 */

let currentProfileUserId = null;
let isOwnProfile = false;

// Initialize profile page
document.addEventListener('DOMContentLoaded', async () => {
    console.log(' Initializing Profile Page...');
    
    // Get user ID from URL
    const urlParams = new URLSearchParams(window.location.search);
    currentProfileUserId = urlParams.get('id') || urlParams.get('userId');
    
    if (!currentProfileUserId) {
        // Nếu không có ID, lấy profile của user hiện tại
        if (window.currentUser && window.currentUser.user_id) {
            currentProfileUserId = window.currentUser.user_id;
        } else {
            alert('Không tìm thấy thông tin người dùng');
            window.location.href = 'dashboard.html';
            return;
        }
    }
    
    currentProfileUserId = parseInt(currentProfileUserId);
    
    // Check if viewing own profile
    if (window.currentUser && window.currentUser.user_id === currentProfileUserId) {
        isOwnProfile = true;
    }
    
    console.log(' Loading profile for user:', currentProfileUserId);
    console.log('   Is own profile:', isOwnProfile);
    
    // Load profile data
    await loadProfileData();
});

/**
 * Load profile data
 */
async function loadProfileData() {
    try {
        const token = localStorage.getItem('authToken');
        if (!token) {
            alert('Vui lòng đăng nhập');
            window.location.href = 'index.html';
            return;
        }

        // Load profile info
        const profileResponse = await fetch(`/api/user/${currentProfileUserId}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (!profileResponse.ok) {
            throw new Error('Không thể tải thông tin profile');
        }

        const profileData = await profileResponse.json();
        
        if (!profileData.success || !profileData.data) {
            throw new Error(profileData.error || 'Không tìm thấy thông tin');
        }

        const user = profileData.data;
        
        // Display profile header
        displayProfileHeader(user);
        
        // Display about section
        displayAboutSection(user);
        
        // Load user posts
        await loadUserPosts();
        
        // Load stats (followers, following, posts count)
        await loadProfileStats();
        
    } catch (error) {
        console.error(' Error loading profile:', error);
        document.getElementById('profileName').textContent = 'Lỗi tải thông tin';
        alert('Lỗi: ' + error.message);
    }
}

/**
 * Display profile header
 */
function displayProfileHeader(user) {
    const avatar = document.getElementById('profileAvatar');
    const name = document.getElementById('profileName');
    const role = document.getElementById('profileRole');
    const joinDate = document.getElementById('profileJoinDate');
    const actions = document.getElementById('profileActions');
    
    // Avatar
    const initial = (user.name || user.username || 'U').charAt(0).toUpperCase();
    avatar.textContent = initial;
    avatar.style.backgroundColor = getColorFromName(user.name || user.username);
    avatar.style.color = 'white';
    
    // Name
    name.textContent = user.name || user.username || 'Người dùng';
    
    // Role badge
    const roleText = user.role === 'doctor' ? 
        '‍ Bác sĩ' : 
        user.role === 'admin' ? 
        ' Quản trị viên' : 
        ' Bệnh nhân';
    
    role.innerHTML = `<span class="badge ${user.role === 'doctor' ? 'bg-success' : user.role === 'admin' ? 'bg-danger' : 'bg-info'}">${roleText}</span>`;
    
    // Join date
    const joinDateObj = new Date(user.created_at);
    joinDate.textContent = `Tham gia: ${joinDateObj.toLocaleDateString('vi-VN')}`;
    
    // Actions
    if (isOwnProfile) {
        actions.innerHTML = `
            <button class="btn btn-light" onclick="window.location.href='dashboard.html'">
                <i class="fas fa-edit me-2"></i>Chỉnh sửa hồ sơ
            </button>
        `;
    } else {
        // Check follow status
        checkFollowStatus().then(isFollowing => {
            actions.innerHTML = `
                <button class="btn btn-primary" id="followBtn" onclick="toggleFollowOnProfile()">
                    <i class="fas fa-${isFollowing ? 'user-check' : 'user-plus'} me-2"></i>
                    ${isFollowing ? 'Đang theo dõi' : 'Theo dõi'}
                </button>
                <button class="btn btn-outline-primary" onclick="startChatFromProfile()">
                    <i class="fas fa-comment-dots me-2"></i>Nhắn tin
                </button>
            `;
        });
    }
}

/**
 * Display about section
 */
function displayAboutSection(user) {
    const aboutDiv = document.getElementById('userAbout');
    
    const aboutHTML = `
        <div class="row">
            <div class="col-md-6 mb-3">
                <label class="text-muted mb-1">
                    <i class="fas fa-envelope me-2"></i>Email
                </label>
                <p class="mb-0">${user.email || 'Chưa cập nhật'}</p>
            </div>
            <div class="col-md-6 mb-3">
                <label class="text-muted mb-1">
                    <i class="fas fa-calendar me-2"></i>Tham gia
                </label>
                <p class="mb-0">${new Date(user.created_at).toLocaleDateString('vi-VN')}</p>
            </div>
            ${user.address ? `
            <div class="col-md-12 mb-3">
                <label class="text-muted mb-1">
                    <i class="fas fa-map-marker-alt me-2"></i>Địa chỉ
                </label>
                <p class="mb-0">${user.address}</p>
            </div>
            ` : ''}
            ${user.bio ? `
            <div class="col-md-12 mb-3">
                <label class="text-muted mb-1">
                    <i class="fas fa-info-circle me-2"></i>Giới thiệu
                </label>
                <p class="mb-0">${user.bio}</p>
            </div>
            ` : ''}
        </div>
    `;
    
    aboutDiv.innerHTML = aboutHTML;
}

/**
 * Load user posts
 */
async function loadUserPosts() {
    try {
        const token = localStorage.getItem('authToken');
        const postsDiv = document.getElementById('userPosts');
        
        const response = await fetch(`/api/community/posts/user/my-posts?userId=${currentProfileUserId}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (!response.ok) {
            throw new Error('Không thể tải bài viết');
        }

        const data = await response.json();
        const posts = data.data?.posts || [];

        if (posts.length === 0) {
            postsDiv.innerHTML = `
                <div class="text-center text-muted py-5">
                    <i class="fas fa-newspaper fa-3x mb-3 opacity-50"></i>
                    <p>Chưa có bài viết nào</p>
                </div>
            `;
            return;
        }

        // Use existing post card creation from community-realworld.js if available
        if (typeof createPostCard !== 'undefined') {
            postsDiv.innerHTML = '';
            posts.forEach(post => {
                const card = createPostCard(post);
                postsDiv.appendChild(card);
            });
        } else {
            // Fallback: simple post display
            postsDiv.innerHTML = posts.map(post => `
                <div class="card mb-3">
                    <div class="card-body">
                        <h5 class="card-title">${post.title}</h5>
                        <p class="card-text">${post.content}</p>
                        <small class="text-muted">${formatDate(post.created_at)}</small>
                    </div>
                </div>
            `).join('');
        }
        
    } catch (error) {
        console.error(' Error loading user posts:', error);
        document.getElementById('userPosts').innerHTML = `
            <div class="text-center text-danger py-5">
                <p>Lỗi tải bài viết: ${error.message}</p>
            </div>
        `;
    }
}

/**
 * Load profile stats
 */
async function loadProfileStats() {
    try {
        const token = localStorage.getItem('authToken');
        
        // Get followers and following count
        const followersResponse = await fetch(`/api/community/users/${currentProfileUserId}/followers?limit=1`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        const followingResponse = await fetch(`/api/community/users/${currentProfileUserId}/following?limit=1`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        let followersCount = 0;
        let followingCount = 0;
        
        if (followersResponse.ok) {
            const followersData = await followersResponse.json();
            followersCount = followersData.data?.total || followersData.data?.length || 0;
        }
        
        if (followingResponse.ok) {
            const followingData = await followingResponse.json();
            followingCount = followingData.data?.total || followingData.data?.length || 0;
        }
        
        // Get posts count (from posts already loaded)
        const postsDiv = document.getElementById('userPosts');
        const postsCount = postsDiv.querySelectorAll('.post-card, .card').length;
        
        // Update stats
        document.getElementById('followersCount').textContent = followersCount;
        document.getElementById('followingCount').textContent = followingCount;
        document.getElementById('postsCount').textContent = postsCount;
        
    } catch (error) {
        console.error(' Error loading profile stats:', error);
    }
}

/**
 * Check follow status
 */
async function checkFollowStatus() {
    try {
        const token = localStorage.getItem('authToken');
        const response = await fetch(`/api/community/users/${currentProfileUserId}/is-following`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (response.ok) {
            const data = await response.json();
            return data.data?.is_following || false;
        }
        
        return false;
    } catch (error) {
        console.error('Error checking follow status:', error);
        return false;
    }
}

/**
 * Toggle follow on profile page
 */
// eslint-disable-next-line no-unused-vars
async function toggleFollowOnProfile() {
    const btn = document.getElementById('followBtn');
    if (!btn) return;
    
    try {
        const token = localStorage.getItem('authToken');
        const isFollowing = btn.innerHTML.includes('Đang theo dõi');
        
        const endpoint = isFollowing ? 
            `/api/community/unfollow/${currentProfileUserId}` : 
            `/api/community/follow/${currentProfileUserId}`;
        
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` }
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Không thể thực hiện thao tác');
        }

        // Update button
        btn.innerHTML = isFollowing ? 
            '<i class="fas fa-user-plus me-2"></i>Theo dõi' : 
            '<i class="fas fa-user-check me-2"></i>Đang theo dõi';
        
        // Update followers count
        await loadProfileStats();
        
        alert(data.message || (isFollowing ? 'Đã bỏ theo dõi' : 'Đã theo dõi'));
        
    } catch (error) {
        console.error('Error toggling follow:', error);
        alert('Lỗi: ' + error.message);
    }
}

/**
 * Start chat from profile
 */
// eslint-disable-next-line no-unused-vars
function startChatFromProfile() {
    window.location.href = `community.html?chat=${currentProfileUserId}`;
}

/**
 * Format date
 */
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

/**
 * Get color from name (for avatar)
 */
function getColorFromName(name) {
    const colors = ['#667eea', '#764ba2', '#f093fb', '#4facfe', '#00f2fe', '#43e97b', '#fa709a'];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
        hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
}
