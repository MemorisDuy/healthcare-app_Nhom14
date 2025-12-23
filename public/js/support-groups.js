// Support Groups JavaScript
let currentUser = null;
let currentGroups = [];
let currentCategories = [];
let currentGroupId = null;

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

        // Load initial data
        await loadCategories();
        await loadGroups();

        // Setup event listeners
        setupEventListeners();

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

// Update user display
function updateUserDisplay() {
    const userDisplayName = document.getElementById('userDisplayName');
    if (userDisplayName && currentUser) {
        userDisplayName.textContent = currentUser.name;
    }
}

// Setup event listeners
function setupEventListeners() {
    // Search
    const searchGroups = document.getElementById('searchGroups');
    if (searchGroups) {
        let searchTimeout;
        searchGroups.addEventListener('input', (e) => {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                searchGroups(e.target.value);
            }, 500);
        });
    }

    // Create group button
    const createGroupBtn = document.getElementById('createGroupBtn');
    if (createGroupBtn) {
        createGroupBtn.addEventListener('click', showCreateGroupModal);
    }

    // My groups button
    const myGroupsBtn = document.getElementById('myGroupsBtn');
    if (myGroupsBtn) {
        myGroupsBtn.addEventListener('click', loadMyGroups);
    }

    // Filter and sort
    const filterCategory = document.getElementById('filterCategory');
    if (filterCategory) {
        filterCategory.addEventListener('change', filterGroups);
    }

    const sortGroups = document.getElementById('sortGroups');
    if (sortGroups) {
        sortGroups.addEventListener('change', filterGroups);
    }

    // Create group form
    const confirmCreateGroup = document.getElementById('confirmCreateGroup');
    if (confirmCreateGroup) {
        confirmCreateGroup.addEventListener('click', handleCreateGroup);
    }

    // Join group button
    const joinGroupBtn = document.getElementById('joinGroupBtn');
    if (joinGroupBtn) {
        joinGroupBtn.addEventListener('click', handleJoinGroup);
    }

    // Logout
    const logoutLink = document.getElementById('logoutLink');
    if (logoutLink) {
        logoutLink.addEventListener('click', handleLogout);
    }
}

// Load categories
async function loadCategories() {
    const token = localStorage.getItem('token');
    const categoriesList = document.getElementById('categoriesList');
    
    try {
        const response = await fetch('/api/support-groups/categories', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Failed to load categories');
        }

        const result = await response.json();
        currentCategories = result.data.categories || [];

        if (currentCategories.length === 0) {
            categoriesList.innerHTML = '<div class="alert alert-info">Chưa có danh mục nào</div>';
            return;
        }

        let html = '<div class="d-flex flex-wrap gap-2">';
        currentCategories.forEach(category => {
            const categoryNames = {
                'diabetes': 'Tiểu đường',
                'cancer': 'Ung thư',
                'mental_health': 'Sức khỏe tâm thần',
                'heart_disease': 'Bệnh tim',
                'arthritis': 'Viêm khớp',
                'asthma': 'Hen suyễn',
                'other': 'Khác'
            };
            
            html += `
                <button class="btn btn-outline-primary btn-sm" onclick="filterByCategory('${category.category}')">
                    ${categoryNames[category.category] || category.category} (${category.group_count})
                </button>
            `;
        });
        html += '</div>';
        categoriesList.innerHTML = html;

    } catch (error) {
        console.error('Error loading categories:', error);
        categoriesList.innerHTML = '<div class="alert alert-danger">Không thể tải danh mục</div>';
    }
}

// Load groups
async function loadGroups() {
    const token = localStorage.getItem('token');
    const groupsList = document.getElementById('groupsList');
    
    groupsList.innerHTML = '<div class="text-center text-muted py-4"><i class="fas fa-spinner fa-spin fa-2x mb-2"></i><p>Đang tải...</p></div>';

    try {
        const response = await fetch('/api/support-groups', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Failed to load groups');
        }

        const result = await response.json();
        currentGroups = result.data || [];

        if (currentGroups.length === 0) {
            groupsList.innerHTML = '<div class="alert alert-info">Chưa có nhóm hỗ trợ nào</div>';
            return;
        }

        let html = '';
        currentGroups.forEach(group => {
            html += createGroupCard(group);
        });
        groupsList.innerHTML = html;

    } catch (error) {
        console.error('Error loading groups:', error);
        groupsList.innerHTML = '<div class="alert alert-danger">Không thể tải nhóm hỗ trợ</div>';
    }
}

// Create group card
function createGroupCard(group) {
    const categoryNames = {
        'diabetes': 'Tiểu đường',
        'cancer': 'Ung thư',
        'mental_health': 'Sức khỏe tâm thần',
        'heart_disease': 'Bệnh tim',
        'arthritis': 'Viêm khớp',
        'asthma': 'Hen suyễn',
        'other': 'Khác'
    };

    return `
        <div class="card mb-3 border-0 shadow-sm">
            <div class="card-body">
                <div class="d-flex justify-content-between align-items-start mb-3">
                    <div class="flex-grow-1">
                        <h5 class="card-title mb-1">
                            <i class="fas fa-heart text-danger me-2"></i>
                            ${escapeHtml(group.name)}
                        </h5>
                        <p class="card-text text-muted mb-2">${escapeHtml(group.description)}</p>
                        <div class="d-flex align-items-center gap-3">
                            <span class="badge bg-primary">${categoryNames[group.category] || group.category}</span>
                            <small class="text-muted">
                                <i class="fas fa-users me-1"></i>${group.member_count} thành viên
                            </small>
                            <small class="text-muted">
                                <i class="fas fa-file-alt me-1"></i>${group.post_count} bài viết
                            </small>
                            <small class="text-muted">
                                <i class="fas fa-clock me-1"></i>${formatDate(group.created_at)}
                            </small>
                        </div>
                    </div>
                    <div class="dropdown">
                        <button class="btn btn-sm btn-outline-secondary dropdown-toggle" data-bs-toggle="dropdown">
                            <i class="fas fa-ellipsis-v"></i>
                        </button>
                        <ul class="dropdown-menu">
                            <li><a class="dropdown-item" href="#" onclick="viewGroupDetail(${group.group_id})">
                                <i class="fas fa-eye me-2"></i>Xem chi tiết
                            </a></li>
                            ${group.is_member ? `
                                <li><a class="dropdown-item text-danger" href="#" onclick="leaveGroup(${group.group_id})">
                                    <i class="fas fa-sign-out-alt me-2"></i>Rời nhóm
                                </a></li>
                            ` : `
                                <li><a class="dropdown-item text-success" href="#" onclick="joinGroup(${group.group_id})">
                                    <i class="fas fa-plus me-2"></i>Tham gia
                                </a></li>
                            `}
                        </ul>
                    </div>
                </div>
                
                <div class="d-flex justify-content-between align-items-center">
                    <div class="text-muted">
                        <small>
                            <i class="fas fa-user me-1"></i>Tạo bởi ${escapeHtml(group.creator_name)}
                        </small>
                    </div>
                    <div>
                        ${group.is_member ? `
                            <span class="badge bg-success">Đã tham gia</span>
                        ` : `
                            <button class="btn btn-primary btn-sm" onclick="joinGroup(${group.group_id})">
                                <i class="fas fa-plus me-1"></i>Tham gia
                            </button>
                        `}
                    </div>
                </div>
            </div>
        </div>
    `;
}

// Search groups
// eslint-disable-next-line no-unused-vars
async function searchGroups(query) {
    if (!query) {
        await loadGroups();
        return;
    }

    const token = localStorage.getItem('token');
    const groupsList = document.getElementById('groupsList');
    
    groupsList.innerHTML = '<div class="text-center text-muted py-4"><i class="fas fa-spinner fa-spin fa-2x mb-2"></i><p>Đang tìm kiếm...</p></div>';

    try {
        const response = await fetch(`/api/support-groups/search?q=${encodeURIComponent(query)}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Failed to search groups');
        }

        const result = await response.json();
        currentGroups = result.data || [];

        if (currentGroups.length === 0) {
            groupsList.innerHTML = '<div class="alert alert-info">Không tìm thấy nhóm nào</div>';
            return;
        }

        let html = '';
        currentGroups.forEach(group => {
            html += createGroupCard(group);
        });
        groupsList.innerHTML = html;

    } catch (error) {
        console.error('Error searching groups:', error);
        groupsList.innerHTML = '<div class="alert alert-danger">Không thể tìm kiếm</div>';
    }
}

// Filter groups
function filterGroups() {
    const category = document.getElementById('filterCategory').value;
    const sort = document.getElementById('sortGroups').value;

    let filteredGroups = [...currentGroups];

    // Filter by category
    if (category) {
        filteredGroups = filteredGroups.filter(group => group.category === category);
    }

    // Sort groups
    switch (sort) {
        case 'oldest':
            filteredGroups.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
            break;
        case 'most_members':
            filteredGroups.sort((a, b) => (b.member_count || 0) - (a.member_count || 0));
            break;
        case 'most_posts':
            filteredGroups.sort((a, b) => (b.post_count || 0) - (a.post_count || 0));
            break;
        case 'newest':
        default:
            filteredGroups.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
            break;
    }

    // Update display
    const groupsList = document.getElementById('groupsList');
    if (filteredGroups.length === 0) {
        groupsList.innerHTML = '<div class="alert alert-info">Không có nhóm nào phù hợp</div>';
        return;
    }

    let html = '';
    filteredGroups.forEach(group => {
        html += createGroupCard(group);
    });
    groupsList.innerHTML = html;
}

// Filter by category
function filterByCategory(category) {
    document.getElementById('filterCategory').value = category;
    filterGroups();
}

// Show create group modal
function showCreateGroupModal() {
    const modal = new bootstrap.Modal(document.getElementById('createGroupModal'));
    document.getElementById('createGroupForm').reset();
    modal.show();
}

// Handle create group
async function handleCreateGroup() {
    const name = document.getElementById('groupName').value.trim();
    const description = document.getElementById('groupDescription').value.trim();
    const category = document.getElementById('groupCategory').value;
    const isPublic = document.getElementById('groupPublic').checked;

    if (!name || !description || !category) {
        showNotification('Vui lòng điền đầy đủ thông tin', 'error');
        return;
    }

    const token = localStorage.getItem('token');
    
    try {
        const response = await fetch('/api/support-groups', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                name,
                description,
                category,
                isPublic
            })
        });

        if (!response.ok) {
            throw new Error('Failed to create group');
        }

        showNotification('Tạo nhóm thành công!', 'success');
        
        // Close modal
        const modal = bootstrap.Modal.getInstance(document.getElementById('createGroupModal'));
        modal.hide();
        
        // Reload groups
        await loadGroups();

    } catch (error) {
        console.error('Error creating group:', error);
        showNotification('Không thể tạo nhóm', 'error');
    }
}

// View group detail
async function viewGroupDetail(groupId) {
    const token = localStorage.getItem('token');
    
    try {
        const response = await fetch(`/api/support-groups/${groupId}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Failed to load group details');
        }

        const result = await response.json();
        const group = result.data;

        currentGroupId = groupId;
        
        const modal = new bootstrap.Modal(document.getElementById('groupDetailModal'));
        document.getElementById('groupDetailTitle').textContent = group.name;
        
        const content = document.getElementById('groupDetailContent');
        content.innerHTML = `
            <div class="row">
                <div class="col-md-8">
                    <div class="card">
                        <div class="card-body">
                            <h6 class="card-title">Mô tả nhóm</h6>
                            <p class="card-text">${escapeHtml(group.description)}</p>
                            
                            <div class="row">
                                <div class="col-md-6">
                                    <h6>Thông tin nhóm</h6>
                                    <ul class="list-unstyled">
                                        <li><i class="fas fa-users me-2"></i>${group.member_count} thành viên</li>
                                        <li><i class="fas fa-file-alt me-2"></i>${group.post_count} bài viết</li>
                                        <li><i class="fas fa-calendar me-2"></i>Tạo ngày ${formatDate(group.created_at)}</li>
                                        <li><i class="fas fa-user me-2"></i>Tạo bởi ${escapeHtml(group.creator_name)}</li>
                                    </ul>
                                </div>
                                <div class="col-md-6">
                                    <h6>Thành viên gần đây</h6>
                                    <div id="recentMembers">
                                        <div class="text-center text-muted">
                                            <i class="fas fa-spinner fa-spin"></i> Đang tải...
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="col-md-4">
                    <div class="card">
                        <div class="card-header">
                            <h6 class="mb-0">Bài viết gần đây</h6>
                        </div>
                        <div class="card-body">
                            <div id="recentPosts">
                                <div class="text-center text-muted">
                                    <i class="fas fa-spinner fa-spin"></i> Đang tải...
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        // Update join button
        const joinBtn = document.getElementById('joinGroupBtn');
        if (group.is_member) {
            joinBtn.textContent = 'Đã tham gia';
            joinBtn.disabled = true;
            joinBtn.classList.remove('btn-primary');
            joinBtn.classList.add('btn-success');
        } else {
            joinBtn.textContent = 'Tham gia';
            joinBtn.disabled = false;
            joinBtn.classList.remove('btn-success');
            joinBtn.classList.add('btn-primary');
        }
        
        modal.show();
        
        // Load recent members and posts
        await loadRecentMembers(groupId);
        await loadRecentPosts(groupId);

    } catch (error) {
        console.error('Error loading group details:', error);
        showNotification('Không thể tải chi tiết nhóm', 'error');
    }
}

// Load recent members
async function loadRecentMembers(groupId) {
    const token = localStorage.getItem('token');
    
    try {
        const response = await fetch(`/api/support-groups/${groupId}/members?limit=5`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Failed to load members');
        }

        const result = await response.json();
        const members = result.data || [];

        const recentMembers = document.getElementById('recentMembers');
        if (members.length === 0) {
            recentMembers.innerHTML = '<p class="text-muted">Chưa có thành viên nào</p>';
            return;
        }

        let html = '';
        members.forEach(member => {
            html += `
                <div class="d-flex align-items-center mb-2">
                    <div class="user-avatar bg-primary text-white me-2" style="width: 30px; height: 30px; font-size: 0.8em;">
                        ${member.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                        <div class="fw-bold">${escapeHtml(member.name)}</div>
                        <small class="text-muted">${formatDate(member.joined_at)}</small>
                    </div>
                </div>
            `;
        });
        recentMembers.innerHTML = html;

    } catch (error) {
        console.error('Error loading recent members:', error);
        document.getElementById('recentMembers').innerHTML = '<p class="text-muted">Không thể tải thành viên</p>';
    }
}

// Load recent posts
async function loadRecentPosts(groupId) {
    const token = localStorage.getItem('token');
    
    try {
        const response = await fetch(`/api/support-groups/${groupId}/posts?limit=5`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Failed to load posts');
        }

        const result = await response.json();
        const posts = result.data || [];

        const recentPosts = document.getElementById('recentPosts');
        if (posts.length === 0) {
            recentPosts.innerHTML = '<p class="text-muted">Chưa có bài viết nào</p>';
            return;
        }

        let html = '';
        posts.forEach(post => {
            html += `
                <div class="mb-3">
                    <h6 class="mb-1">${escapeHtml(post.title)}</h6>
                    <p class="text-muted small mb-1">${escapeHtml(post.content.substring(0, 100))}${post.content.length > 100 ? '...' : ''}</p>
                    <small class="text-muted">
                        <i class="fas fa-user me-1"></i>${escapeHtml(post.author_name)}
                        <i class="fas fa-clock me-1 ms-2"></i>${formatDate(post.created_at)}
                    </small>
                </div>
            `;
        });
        recentPosts.innerHTML = html;

    } catch (error) {
        console.error('Error loading recent posts:', error);
        document.getElementById('recentPosts').innerHTML = '<p class="text-muted">Không thể tải bài viết</p>';
    }
}

// Join group
async function joinGroup(groupId) {
    const token = localStorage.getItem('token');
    
    try {
        const response = await fetch(`/api/support-groups/${groupId}/join`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Failed to join group');
        }

        showNotification('Tham gia nhóm thành công!', 'success');
        await loadGroups();

    } catch (error) {
        console.error('Error joining group:', error);
        showNotification('Không thể tham gia nhóm', 'error');
    }
}

// Leave group
async function leaveGroup(groupId) {
    if (!confirm('Bạn có chắc chắn muốn rời khỏi nhóm này?')) {
        return;
    }

    const token = localStorage.getItem('token');
    
    try {
        const response = await fetch(`/api/support-groups/${groupId}/leave`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Failed to leave group');
        }

        showNotification('Rời khỏi nhóm thành công', 'success');
        await loadGroups();

    } catch (error) {
        console.error('Error leaving group:', error);
        showNotification('Không thể rời khỏi nhóm', 'error');
    }
}

// Handle join group from modal
async function handleJoinGroup() {
    if (currentGroupId) {
        await joinGroup(currentGroupId);
        const modal = bootstrap.Modal.getInstance(document.getElementById('groupDetailModal'));
        modal.hide();
    }
}

// Load my groups
async function loadMyGroups() {
    const token = localStorage.getItem('token');
    const groupsList = document.getElementById('groupsList');
    
    groupsList.innerHTML = '<div class="text-center text-muted py-4"><i class="fas fa-spinner fa-spin fa-2x mb-2"></i><p>Đang tải nhóm của bạn...</p></div>';

    try {
        const response = await fetch('/api/support-groups/user/my-groups', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Failed to load my groups');
        }

        const result = await response.json();
        currentGroups = result.data || [];

        if (currentGroups.length === 0) {
            groupsList.innerHTML = '<div class="alert alert-info">Bạn chưa tham gia nhóm nào</div>';
            return;
        }

        let html = '';
        currentGroups.forEach(group => {
            html += createGroupCard(group);
        });
        groupsList.innerHTML = html;

    } catch (error) {
        console.error('Error loading my groups:', error);
        groupsList.innerHTML = '<div class="alert alert-danger">Không thể tải nhóm của bạn</div>';
    }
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

// Make functions available globally
window.viewGroupDetail = viewGroupDetail;
window.joinGroup = joinGroup;
window.leaveGroup = leaveGroup;
window.filterByCategory = filterByCategory;
