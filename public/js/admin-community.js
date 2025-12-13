// Admin Community Management JavaScript
let currentUser = null;
let currentPostId = null;
let currentReportId = null;
let pendingPosts = [];
let reports = [];
let users = [];

// Initialize when page loads
document.addEventListener('DOMContentLoaded', async () => {
    try {
        // Check authentication
        const token = localStorage.getItem('token');
        if (!token) {
            window.location.href = '/';
            return;
        }

        // Check if user is admin
        currentUser = await getUserInfo();
        if (currentUser.role !== 'admin') {
            showNotification('Bạn không có quyền truy cập trang này', 'error');
            window.location.href = 'dashboard.html';
            return;
        }

        updateUserDisplay();
        await loadStats();
        await loadPendingPosts();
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
    // Tab change events
    const tabs = document.querySelectorAll('#adminTabs button[data-bs-toggle="tab"]');
    tabs.forEach(tab => {
        tab.addEventListener('shown.bs.tab', (event) => {
            const target = event.target.getAttribute('data-bs-target');
            switch (target) {
                case '#pending':
                    loadPendingPosts();
                    break;
                case '#reports':
                    loadReports();
                    break;
                case '#users':
                    loadUsers();
                    break;
                case '#stats':
                    loadDetailedStats();
                    break;
            }
        });
    });

    // Search and filter events
    const searchUsers = document.getElementById('searchUsers');
    if (searchUsers) {
        let searchTimeout;
        searchUsers.addEventListener('input', (e) => {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                filterUsers();
            }, 500);
        });
    }

    const filterUsers = document.getElementById('filterUsers');
    if (filterUsers) {
        filterUsers.addEventListener('change', filterUsers);
    }

    const sortUsers = document.getElementById('sortUsers');
    if (sortUsers) {
        sortUsers.addEventListener('change', filterUsers);
    }

    // Modal events
    const approvePostBtn = document.getElementById('approvePostBtn');
    if (approvePostBtn) {
        approvePostBtn.addEventListener('click', approvePost);
    }

    const rejectPostBtn = document.getElementById('rejectPostBtn');
    if (rejectPostBtn) {
        rejectPostBtn.addEventListener('click', showRejectModal);
    }

    const deletePostBtn = document.getElementById('deletePostBtn');
    if (deletePostBtn) {
        deletePostBtn.addEventListener('click', deletePostFromReport);
    }

    const dismissReportBtn = document.getElementById('dismissReportBtn');
    if (dismissReportBtn) {
        dismissReportBtn.addEventListener('click', dismissReport);
    }

    // Logout
    const logoutLink = document.getElementById('logoutLink');
    if (logoutLink) {
        logoutLink.addEventListener('click', handleLogout);
    }
}

// Load community stats
async function loadStats() {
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

        const result = await response.json();
        const stats = result.data;

        // Update stats cards
        document.getElementById('totalPosts').textContent = stats.posts?.total_posts || 0;
        document.getElementById('pendingPosts').textContent = stats.posts?.pending_posts || 0;
        document.getElementById('totalReports').textContent = stats.reports?.pending_reports || 0;
        document.getElementById('totalUsers').textContent = stats.users?.total_users || 0;

    } catch (error) {
        console.error('Error loading stats:', error);
        showNotification('Không thể tải thống kê', 'error');
    }
}

// Load pending posts
async function loadPendingPosts() {
    const token = localStorage.getItem('token');
    const pendingPostsList = document.getElementById('pendingPostsList');
    
    pendingPostsList.innerHTML = '<div class="text-center text-muted py-4"><i class="fas fa-spinner fa-spin fa-2x mb-2"></i><p>Đang tải...</p></div>';

    try {
        const response = await fetch('/api/community/posts/pending', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Failed to load pending posts');
        }

        const result = await response.json();
        pendingPosts = result.data || [];

        if (pendingPosts.length === 0) {
            pendingPostsList.innerHTML = '<div class="alert alert-info">Không có bài viết nào chờ duyệt</div>';
            return;
        }

        let html = '';
        pendingPosts.forEach(post => {
            html += createPendingPostCard(post);
        });
        pendingPostsList.innerHTML = html;

    } catch (error) {
        console.error('Error loading pending posts:', error);
        pendingPostsList.innerHTML = '<div class="alert alert-danger">Không thể tải bài viết chờ duyệt</div>';
    }
}

// Create pending post card
function createPendingPostCard(post) {
    const isDoctor = post.user_role === 'doctor';
    const isVerified = post.is_verified;
    
    return `
        <div class="card mb-3 border-start border-warning border-4">
            <div class="card-body">
                <div class="d-flex justify-content-between align-items-start mb-3">
                    <div class="d-flex align-items-center">
                        <div class="user-avatar bg-primary text-white me-3" style="position: relative;">
                            ${post.user_name.charAt(0).toUpperCase()}
                            ${isDoctor ? '<i class="fas fa-check-circle" style="position: absolute; bottom: 0; right: 0; background: white; border-radius: 50%; color: #0056b3; font-size: 0.8em;"></i>' : ''}
                        </div>
                        <div>
                            <h6 class="mb-1">
                                ${escapeHtml(post.user_name)}
                                ${isVerified ? '<span class="badge bg-success ms-1"><i class="fas fa-check me-1"></i>Xác thực</span>' : ''}
                                ${isDoctor ? '<span class="badge bg-primary ms-1"><i class="fas fa-stethoscope me-1"></i>Bác sĩ</span>' : ''}
                            </h6>
                            <small class="text-muted">${formatDate(post.created_at)}</small>
                        </div>
                    </div>
                    <div class="dropdown">
                        <button class="btn btn-sm btn-outline-secondary dropdown-toggle" data-bs-toggle="dropdown">
                            <i class="fas fa-ellipsis-v"></i>
                        </button>
                        <ul class="dropdown-menu">
                            <li><a class="dropdown-item" href="#" onclick="reviewPost(${post.post_id})">
                                <i class="fas fa-eye me-2"></i>Xem chi tiết
                            </a></li>
                            <li><a class="dropdown-item text-success" href="#" onclick="quickApprove(${post.post_id})">
                                <i class="fas fa-check me-2"></i>Duyệt nhanh
                            </a></li>
                            <li><a class="dropdown-item text-danger" href="#" onclick="quickReject(${post.post_id})">
                                <i class="fas fa-times me-2"></i>Từ chối nhanh
                            </a></li>
                        </ul>
                    </div>
                </div>
                
                <h5 class="card-title">${escapeHtml(post.title)}</h5>
                <p class="card-text">${escapeHtml(post.content.substring(0, 200))}${post.content.length > 200 ? '...' : ''}</p>
                
                ${post.image_url ? `<img src="${post.image_url}" class="img-fluid rounded mb-3" style="max-height: 200px; object-fit: cover;">` : ''}
                
                <div class="d-flex justify-content-between align-items-center">
                    <div class="text-muted">
                        <small>
                            <i class="fas fa-heart me-1"></i>${post.likes_count || 0} 
                            <i class="fas fa-comment me-1 ms-2"></i>${post.comments_count || 0}
                            ${post.report_count > 0 ? `<i class="fas fa-flag me-1 ms-2 text-danger"></i>${post.report_count} báo cáo` : ''}
                        </small>
                    </div>
                    <div>
                        <button class="btn btn-success btn-sm me-2" onclick="quickApprove(${post.post_id})">
                            <i class="fas fa-check me-1"></i>Duyệt
                        </button>
                        <button class="btn btn-danger btn-sm" onclick="quickReject(${post.post_id})">
                            <i class="fas fa-times me-1"></i>Từ chối
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;
}

// Load reports
async function loadReports() {
    const token = localStorage.getItem('token');
    const reportsList = document.getElementById('reportsList');
    
    reportsList.innerHTML = '<div class="text-center text-muted py-4"><i class="fas fa-spinner fa-spin fa-2x mb-2"></i><p>Đang tải...</p></div>';

    try {
        const response = await fetch('/api/community/reports/pending', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Failed to load reports');
        }

        const result = await response.json();
        reports = result.data || [];

        if (reports.length === 0) {
            reportsList.innerHTML = '<div class="alert alert-info">Không có báo cáo nào cần xử lý</div>';
            return;
        }

        let html = '';
        reports.forEach(report => {
            html += createReportCard(report);
        });
        reportsList.innerHTML = html;

    } catch (error) {
        console.error('Error loading reports:', error);
        reportsList.innerHTML = '<div class="alert alert-danger">Không thể tải báo cáo</div>';
    }
}

// Create report card
function createReportCard(report) {
    return `
        <div class="card mb-3 border-start border-danger border-4">
            <div class="card-body">
                <div class="d-flex justify-content-between align-items-start mb-3">
                    <div>
                        <h6 class="mb-1">
                            <i class="fas fa-flag text-danger me-2"></i>
                            Báo cáo từ ${escapeHtml(report.reported_by_name)}
                        </h6>
                        <small class="text-muted">${formatDate(report.created_at)}</small>
                    </div>
                    <div class="dropdown">
                        <button class="btn btn-sm btn-outline-secondary dropdown-toggle" data-bs-toggle="dropdown">
                            <i class="fas fa-ellipsis-v"></i>
                        </button>
                        <ul class="dropdown-menu">
                            <li><a class="dropdown-item" href="#" onclick="reviewReport(${report.report_id})">
                                <i class="fas fa-eye me-2"></i>Xem chi tiết
                            </a></li>
                            <li><a class="dropdown-item text-warning" href="#" onclick="quickDismiss(${report.report_id})">
                                <i class="fas fa-times me-2"></i>Bỏ qua
                            </a></li>
                            <li><a class="dropdown-item text-danger" href="#" onclick="quickDeletePost(${report.post_id})">
                                <i class="fas fa-trash me-2"></i>Xóa bài
                            </a></li>
                        </ul>
                    </div>
                </div>
                
                <div class="alert alert-warning">
                    <strong>Lý do:</strong> ${escapeHtml(report.reason)}
                    ${report.description ? `<br><strong>Mô tả:</strong> ${escapeHtml(report.description)}` : ''}
                </div>
                
                <div class="card bg-light">
                    <div class="card-body">
                        <h6 class="card-title">Bài viết bị báo cáo:</h6>
                        <h5>${escapeHtml(report.post_title)}</h5>
                        <p class="card-text">${escapeHtml(report.post_content.substring(0, 200))}${report.post_content.length > 200 ? '...' : ''}</p>
                        <small class="text-muted">Tác giả: ${escapeHtml(report.post_author_name)}</small>
                    </div>
                </div>
                
                <div class="d-flex justify-content-end mt-3">
                    <button class="btn btn-warning btn-sm me-2" onclick="quickDismiss(${report.report_id})">
                        <i class="fas fa-times me-1"></i>Bỏ qua
                    </button>
                    <button class="btn btn-danger btn-sm" onclick="quickDeletePost(${report.post_id})">
                        <i class="fas fa-trash me-1"></i>Xóa bài
                    </button>
                </div>
            </div>
        </div>
    `;
}

// Load users
async function loadUsers() {
    const token = localStorage.getItem('token');
    const usersList = document.getElementById('usersList');
    
    usersList.innerHTML = '<div class="text-center text-muted py-4"><i class="fas fa-spinner fa-spin fa-2x mb-2"></i><p>Đang tải...</p></div>';

    try {
        const response = await fetch('/api/admin/users', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Failed to load users');
        }

        const result = await response.json();
        users = result.data || [];

        if (users.length === 0) {
            usersList.innerHTML = '<div class="alert alert-info">Không có thành viên nào</div>';
            return;
        }

        let html = '';
        users.forEach(user => {
            html += createUserCard(user);
        });
        usersList.innerHTML = html;

    } catch (error) {
        console.error('Error loading users:', error);
        usersList.innerHTML = '<div class="alert alert-danger">Không thể tải danh sách thành viên</div>';
    }
}

// Create user card
function createUserCard(user) {
    const roleBadge = {
        'admin': '<span class="badge bg-danger">Quản trị</span>',
        'doctor': '<span class="badge bg-primary">Bác sĩ</span>',
        'patient': '<span class="badge bg-success">Bệnh nhân</span>'
    };

    return `
        <div class="card mb-3">
            <div class="card-body">
                <div class="d-flex justify-content-between align-items-start">
                    <div class="d-flex align-items-center">
                        <div class="user-avatar bg-primary text-white me-3">
                            ${user.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                            <h6 class="mb-1">
                                ${escapeHtml(user.name)}
                                ${user.is_verified ? '<span class="badge bg-success ms-1"><i class="fas fa-check me-1"></i>Xác thực</span>' : ''}
                                ${roleBadge[user.role] || ''}
                            </h6>
                            <small class="text-muted">${escapeHtml(user.email)}</small>
                            <br>
                            <small class="text-muted">
                                Tham gia: ${formatDate(user.created_at)} | 
                                Bài viết: ${user.posts_count || 0} | 
                                Theo dõi: ${user.followers_count || 0}
                            </small>
                        </div>
                    </div>
                    <div class="dropdown">
                        <button class="btn btn-sm btn-outline-secondary dropdown-toggle" data-bs-toggle="dropdown">
                            <i class="fas fa-ellipsis-v"></i>
                        </button>
                        <ul class="dropdown-menu">
                            <li><a class="dropdown-item" href="#" onclick="viewUserProfile(${user.user_id})">
                                <i class="fas fa-user me-2"></i>Xem hồ sơ
                            </a></li>
                            ${user.role !== 'admin' ? `
                                <li><a class="dropdown-item" href="#" onclick="toggleUserStatus(${user.user_id}, '${user.status === 'active' ? 'ban' : 'unban'}')">
                                    <i class="fas fa-${user.status === 'active' ? 'ban' : 'unlock'} me-2"></i>${user.status === 'active' ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}
                                </a></li>
                            ` : ''}
                            ${user.role === 'doctor' && !user.is_verified ? `
                                <li><a class="dropdown-item text-success" href="#" onclick="verifyDoctor(${user.user_id})">
                                    <i class="fas fa-check me-2"></i>Xác thực bác sĩ
                                </a></li>
                            ` : ''}
                        </ul>
                    </div>
                </div>
            </div>
        </div>
    `;
}

// Load detailed stats
async function loadDetailedStats() {
    const token = localStorage.getItem('token');
    const detailedStats = document.getElementById('detailedStats');
    
    detailedStats.innerHTML = '<div class="text-center text-muted py-4"><i class="fas fa-spinner fa-spin fa-2x mb-2"></i><p>Đang tải...</p></div>';

    try {
        const response = await fetch('/api/admin/stats', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Failed to load detailed stats');
        }

        const result = await response.json();
        const stats = result.data;

        // Create detailed stats HTML
        let html = `
            <div class="row">
                <div class="col-md-4">
                    <div class="card bg-primary text-white">
                        <div class="card-body">
                            <h5 class="card-title">Tổng bài viết</h5>
                            <h2>${stats.posts?.total_posts || 0}</h2>
                            <small>Đã duyệt: ${stats.posts?.approved_posts || 0}</small>
                        </div>
                    </div>
                </div>
                <div class="col-md-4">
                    <div class="card bg-warning text-white">
                        <div class="card-body">
                            <h5 class="card-title">Chờ duyệt</h5>
                            <h2>${stats.posts?.pending_posts || 0}</h2>
                            <small>Bị từ chối: ${stats.posts?.rejected_posts || 0}</small>
                        </div>
                    </div>
                </div>
                <div class="col-md-4">
                    <div class="card bg-danger text-white">
                        <div class="card-body">
                            <h5 class="card-title">Báo cáo</h5>
                            <h2>${stats.reports?.pending_reports || 0}</h2>
                            <small>Đã xử lý: ${stats.reports?.resolved_reports || 0}</small>
                        </div>
                    </div>
                </div>
            </div>
        `;

        detailedStats.innerHTML = html;

        // Load charts
        loadCharts(stats);

    } catch (error) {
        console.error('Error loading detailed stats:', error);
        detailedStats.innerHTML = '<div class="alert alert-danger">Không thể tải thống kê chi tiết</div>';
    }
}

// Load charts
function loadCharts(stats) {
    // Posts chart
    const postsCtx = document.getElementById('postsChart');
    if (postsCtx) {
        new Chart(postsCtx, {
            type: 'doughnut',
            data: {
                labels: ['Đã duyệt', 'Chờ duyệt', 'Bị từ chối'],
                datasets: [{
                    data: [
                        stats.posts?.approved_posts || 0,
                        stats.posts?.pending_posts || 0,
                        stats.posts?.rejected_posts || 0
                    ],
                    backgroundColor: ['#28a745', '#ffc107', '#dc3545']
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false
            }
        });
    }

    // Activity chart
    const activityCtx = document.getElementById('activityChart');
    if (activityCtx) {
        new Chart(activityCtx, {
            type: 'line',
            data: {
                labels: ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'],
                datasets: [{
                    label: 'Bài viết mới',
                    data: [12, 19, 3, 5, 2, 3, 8],
                    borderColor: '#007bff',
                    backgroundColor: 'rgba(0, 123, 255, 0.1)',
                    tension: 0.4
                }, {
                    label: 'Báo cáo',
                    data: [2, 3, 1, 4, 2, 1, 3],
                    borderColor: '#dc3545',
                    backgroundColor: 'rgba(220, 53, 69, 0.1)',
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true
                    }
                }
            }
        });
    }
}

// Review post
function reviewPost(postId) {
    const post = pendingPosts.find(p => p.post_id === postId);
    if (!post) return;

    currentPostId = postId;
    const modal = new bootstrap.Modal(document.getElementById('postReviewModal'));
    
    const content = document.getElementById('postReviewContent');
    content.innerHTML = `
        <div class="card">
            <div class="card-body">
                <div class="d-flex align-items-center mb-3">
                    <div class="user-avatar bg-primary text-white me-3">
                        ${post.user_name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                        <h6 class="mb-1">${escapeHtml(post.user_name)}</h6>
                        <small class="text-muted">${formatDate(post.created_at)}</small>
                    </div>
                </div>
                <h5>${escapeHtml(post.title)}</h5>
                <p>${escapeHtml(post.content)}</p>
                ${post.image_url ? `<img src="${post.image_url}" class="img-fluid rounded">` : ''}
            </div>
        </div>
    `;
    
    modal.show();
}

// Review report
function reviewReport(reportId) {
    const report = reports.find(r => r.report_id === reportId);
    if (!report) return;

    currentReportId = reportId;
    const modal = new bootstrap.Modal(document.getElementById('reportReviewModal'));
    
    const content = document.getElementById('reportReviewContent');
    content.innerHTML = `
        <div class="alert alert-warning">
            <strong>Lý do báo cáo:</strong> ${escapeHtml(report.reason)}
            ${report.description ? `<br><strong>Mô tả:</strong> ${escapeHtml(report.description)}` : ''}
        </div>
        <div class="card">
            <div class="card-body">
                <h6>Bài viết bị báo cáo:</h6>
                <h5>${escapeHtml(report.post_title)}</h5>
                <p>${escapeHtml(report.post_content)}</p>
            </div>
        </div>
    `;
    
    modal.show();
}

// Quick approve post
async function quickApprove(postId) {
    if (!confirm('Bạn có chắc chắn muốn duyệt bài viết này?')) {
        return;
    }

    const token = localStorage.getItem('token');
    
    try {
        const response = await fetch(`/api/community/posts/${postId}/approve`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Failed to approve post');
        }

        showNotification('Duyệt bài thành công', 'success');
        await loadPendingPosts();
        await loadStats();

    } catch (error) {
        console.error('Error approving post:', error);
        showNotification('Không thể duyệt bài', 'error');
    }
}

// Quick reject post
async function quickReject(postId) {
    const reason = prompt('Vui lòng nhập lý do từ chối:');
    if (!reason) return;

    const token = localStorage.getItem('token');
    
    try {
        const response = await fetch(`/api/community/posts/${postId}/reject`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ reason })
        });

        if (!response.ok) {
            throw new Error('Failed to reject post');
        }

        showNotification('Từ chối bài thành công', 'success');
        await loadPendingPosts();
        await loadStats();

    } catch (error) {
        console.error('Error rejecting post:', error);
        showNotification('Không thể từ chối bài', 'error');
    }
}

// Approve post from modal
async function approvePost() {
    if (currentPostId) {
        await quickApprove(currentPostId);
        const modal = bootstrap.Modal.getInstance(document.getElementById('postReviewModal'));
        modal.hide();
    }
}

// Show reject modal
function showRejectModal() {
    const reason = prompt('Vui lòng nhập lý do từ chối:');
    if (reason && currentPostId) {
        quickReject(currentPostId);
        const modal = bootstrap.Modal.getInstance(document.getElementById('postReviewModal'));
        modal.hide();
    }
}

// Quick dismiss report
async function quickDismiss(reportId) {
    if (!confirm('Bạn có chắc chắn muốn bỏ qua báo cáo này?')) {
        return;
    }

    const token = localStorage.getItem('token');
    
    try {
        const response = await fetch(`/api/community/reports/${reportId}/resolve`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ action: 'dismiss' })
        });

        if (!response.ok) {
            throw new Error('Failed to dismiss report');
        }

        showNotification('Bỏ qua báo cáo thành công', 'success');
        await loadReports();
        await loadStats();

    } catch (error) {
        console.error('Error dismissing report:', error);
        showNotification('Không thể bỏ qua báo cáo', 'error');
    }
}

// Quick delete post from report
async function quickDeletePost(postId) {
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

        showNotification('Xóa bài viết thành công', 'success');
        await loadReports();
        await loadStats();

    } catch (error) {
        console.error('Error deleting post:', error);
        showNotification('Không thể xóa bài viết', 'error');
    }
}

// Dismiss report from modal
async function dismissReport() {
    if (currentReportId) {
        await quickDismiss(currentReportId);
        const modal = bootstrap.Modal.getInstance(document.getElementById('reportReviewModal'));
        modal.hide();
    }
}

// Delete post from report modal
async function deletePostFromReport() {
    if (currentReportId) {
        const report = reports.find(r => r.report_id === currentReportId);
        if (report) {
            await quickDeletePost(report.post_id);
            const modal = bootstrap.Modal.getInstance(document.getElementById('reportReviewModal'));
            modal.hide();
        }
    }
}

// Filter users
// eslint-disable-next-line no-unused-vars
function filterUsers() {
    const searchTerm = document.getElementById('searchUsers').value.toLowerCase();
    const filterRole = document.getElementById('filterUsers').value;
    const sortBy = document.getElementById('sortUsers').value;

    let filteredUsers = users;

    // Filter by search term
    if (searchTerm) {
        filteredUsers = filteredUsers.filter(user => 
            user.name.toLowerCase().includes(searchTerm) ||
            user.email.toLowerCase().includes(searchTerm)
        );
    }

    // Filter by role
    if (filterRole !== 'all') {
        filteredUsers = filteredUsers.filter(user => user.role === filterRole);
    }

    // Sort users
    switch (sortBy) {
        case 'newest':
            filteredUsers.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
            break;
        case 'oldest':
            filteredUsers.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
            break;
        case 'name':
            filteredUsers.sort((a, b) => a.name.localeCompare(b.name));
            break;
        case 'posts':
            filteredUsers.sort((a, b) => (b.posts_count || 0) - (a.posts_count || 0));
            break;
    }

    // Update display
    const usersList = document.getElementById('usersList');
    if (filteredUsers.length === 0) {
        usersList.innerHTML = '<div class="alert alert-info">Không tìm thấy thành viên nào</div>';
        return;
    }

    let html = '';
    filteredUsers.forEach(user => {
        html += createUserCard(user);
    });
    usersList.innerHTML = html;
}

// View user profile
function viewUserProfile(userId) {
    // Implement user profile view
    showNotification('Tính năng xem hồ sơ đang được phát triển', 'info');
}

// Toggle user status
async function toggleUserStatus(userId, action) {
    const actionText = action === 'ban' ? 'khóa' : 'mở khóa';
    if (!confirm(`Bạn có chắc chắn muốn ${actionText} tài khoản này?`)) {
        return;
    }

    const token = localStorage.getItem('token');
    
    try {
        const response = await fetch(`/api/admin/users/${userId}/${action}`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error(`Failed to ${action} user`);
        }

        showNotification(`${actionText.charAt(0).toUpperCase() + actionText.slice(1)} tài khoản thành công`, 'success');
        await loadUsers();

    } catch (error) {
        console.error(`Error ${action}ing user:`, error);
        showNotification(`Không thể ${actionText} tài khoản`, 'error');
    }
}

// Verify doctor
async function verifyDoctor(userId) {
    if (!confirm('Bạn có chắc chắn muốn xác thực bác sĩ này?')) {
        return;
    }

    const token = localStorage.getItem('token');
    
    try {
        const response = await fetch(`/api/admin/users/${userId}/verify`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Failed to verify doctor');
        }

        showNotification('Xác thực bác sĩ thành công', 'success');
        await loadUsers();

    } catch (error) {
        console.error('Error verifying doctor:', error);
        showNotification('Không thể xác thực bác sĩ', 'error');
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
window.reviewPost = reviewPost;
window.reviewReport = reviewReport;
window.quickApprove = quickApprove;
window.quickReject = quickReject;
window.quickDismiss = quickDismiss;
window.quickDeletePost = quickDeletePost;
window.viewUserProfile = viewUserProfile;
window.toggleUserStatus = toggleUserStatus;
window.verifyDoctor = verifyDoctor;
