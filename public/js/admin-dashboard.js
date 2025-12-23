/**
 * ADMIN DASHBOARD
 * Hệ thống quản trị toàn diện cho admin
 */

// eslint-disable-next-line no-unused-vars
let currentSection = 'dashboard';
let activityChart = null;
let userRoleChart = null;

// Initialize admin dashboard
document.addEventListener('DOMContentLoaded', async () => {
    console.log(' Initializing Admin Dashboard...');
    
    // Check if user is admin
    if (!window.currentUser || window.currentUser.role !== 'admin') {
        alert('Bạn không có quyền truy cập trang này');
        window.location.href = 'dashboard.html';
        return;
    }
    
    // Update time
    updateTime();
    setInterval(updateTime, 1000);
    
    // Load initial data
    await loadDashboardData();
    
    console.log(' Admin Dashboard initialized');
});

/**
 * Update current time
 */
function updateTime() {
    const now = new Date();
    const timeString = now.toLocaleString('vi-VN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
    document.getElementById('currentTime').textContent = timeString;
}

/**
 * Show specific section
 */
// eslint-disable-next-line no-unused-vars
function showSection(section) {
    // Hide all sections
    document.querySelectorAll('.admin-section').forEach(el => {
        el.style.display = 'none';
    });
    
    // Remove active class from all nav links
    document.querySelectorAll('.admin-sidebar .nav-link').forEach(el => {
        el.classList.remove('active');
    });
    
    // Show selected section
    document.getElementById(section + '-section').style.display = 'block';
    
    // Add active class to clicked nav link
    event.target.classList.add('active');
    
    // Update title
    const titles = {
        'dashboard': 'Dashboard Tổng Quan',
        'users': 'Quản lý Users',
        'posts': 'Quản lý Posts',
        'reports': 'Quản lý Báo cáo',
        'messages': 'Quản lý Tin nhắn',
        'settings': 'Cài đặt Hệ thống'
    };
    
    const subtitles = {
        'dashboard': 'Thống kê và quản lý hệ thống',
        'users': 'Quản lý người dùng và phân quyền',
        'posts': 'Kiểm duyệt và quản lý bài viết',
        'reports': 'Xử lý báo cáo vi phạm',
        'messages': 'Giám sát tin nhắn',
        'settings': 'Cấu hình hệ thống'
    };
    
    document.getElementById('sectionTitle').textContent = titles[section];
    document.getElementById('sectionSubtitle').textContent = subtitles[section];
    
    currentSection = section;
    
    // Load section-specific data
    switch (section) {
        case 'dashboard':
            loadDashboardData();
            break;
        case 'users':
            loadUsers();
            break;
        case 'posts':
            loadPosts();
            break;
        case 'reports':
            loadReports();
            break;
        case 'messages':
            loadMessages();
            break;
        case 'settings':
            loadSettings();
            break;
    }
}

/**
 * Load dashboard data
 */
async function loadDashboardData() {
    try {
        const token = localStorage.getItem('authToken');
        
        // Load stats
        const statsResponse = await fetch('/api/admin/stats', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (statsResponse.ok) {
            const statsData = await statsResponse.json();
            updateStatsCards(statsData.data);
        }
        
        // Load detailed stats for charts
        const detailedResponse = await fetch('/api/admin/stats/detailed', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (detailedResponse.ok) {
            const detailedData = await detailedResponse.json();
            updateCharts(detailedData.data);
        }
        
        // Load recent activity
        await loadRecentActivity();
        
    } catch (error) {
        console.error(' Error loading dashboard data:', error);
    }
}

/**
 * Update stats cards
 */
function updateStatsCards(data) {
    document.getElementById('totalUsers').textContent = data.users?.total || 0;
    document.getElementById('totalPosts').textContent = data.posts?.total || 0;
    document.getElementById('pendingReports').textContent = data.reports?.pending || 0;
    document.getElementById('bannedUsers').textContent = data.users?.banned || 0;
}

/**
 * Update charts
 */
function updateCharts(data) {
    // Activity Chart
    const activityCtx = document.getElementById('activityChart').getContext('2d');
    if (activityChart) {
        activityChart.destroy();
    }
    
    activityChart = new Chart(activityCtx, {
        type: 'line',
        data: {
            labels: data.activity?.labels || ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'],
            datasets: [{
                label: 'Posts mới',
                data: data.activity?.posts || [0, 0, 0, 0, 0, 0, 0],
                borderColor: '#007bff',
                backgroundColor: 'rgba(0, 123, 255, 0.1)',
                tension: 0.4
            }, {
                label: 'Users mới',
                data: data.activity?.users || [0, 0, 0, 0, 0, 0, 0],
                borderColor: '#28a745',
                backgroundColor: 'rgba(40, 167, 69, 0.1)',
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'top'
                }
            }
        }
    });
    
    // User Role Chart
    const userRoleCtx = document.getElementById('userRoleChart').getContext('2d');
    if (userRoleChart) {
        userRoleChart.destroy();
    }
    
    userRoleChart = new Chart(userRoleCtx, {
        type: 'doughnut',
        data: {
            labels: ['Admin', 'Bác sĩ', 'Bệnh nhân'],
            datasets: [{
                data: [
                    data.users?.admin || 0,
                    data.users?.doctor || 0,
                    data.users?.patient || 0
                ],
                backgroundColor: ['#dc3545', '#28a745', '#007bff']
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom'
                }
            }
        }
    });
}

/**
 * Load recent activity
 */
async function loadRecentActivity() {
    try {
        const token = localStorage.getItem('authToken');
        const response = await fetch('/api/admin/activity', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (response.ok) {
            const data = await response.json();
            displayRecentActivity(data.data);
        } else {
            // Fallback: show sample data
            displayRecentActivity([
                { type: 'user', message: 'User mới đăng ký: Bacsi247', time: '2 phút trước' },
                { type: 'post', message: 'Bài viết mới: "Cảm cúm mùa đông"', time: '15 phút trước' },
                { type: 'report', message: 'Báo cáo mới từ Benhnhan247', time: '1 giờ trước' }
            ]);
        }
    } catch (error) {
        console.error(' Error loading recent activity:', error);
        displayRecentActivity([]);
    }
}

/**
 * Display recent activity
 */
function displayRecentActivity(activities) {
    const container = document.getElementById('recentActivity');
    
    if (activities.length === 0) {
        container.innerHTML = '<p class="text-muted text-center">Không có hoạt động gần đây</p>';
        return;
    }
    
    const html = activities.map(activity => `
        <div class="d-flex align-items-center py-2 border-bottom">
            <div class="me-3">
                <i class="fas fa-${getActivityIcon(activity.type)} text-${getActivityColor(activity.type)}"></i>
            </div>
            <div class="flex-grow-1">
                <p class="mb-0">${activity.message}</p>
                <small class="text-muted">${activity.time}</small>
            </div>
        </div>
    `).join('');
    
    container.innerHTML = html;
}

/**
 * Get activity icon
 */
function getActivityIcon(type) {
    const icons = {
        'user': 'user-plus',
        'post': 'newspaper',
        'report': 'flag',
        'comment': 'comment',
        'message': 'envelope'
    };
    return icons[type] || 'circle';
}

/**
 * Get activity color
 */
function getActivityColor(type) {
    const colors = {
        'user': 'success',
        'post': 'primary',
        'report': 'warning',
        'comment': 'info',
        'message': 'secondary'
    };
    return colors[type] || 'muted';
}

/**
 * Load users
 */
async function loadUsers() {
    try {
        const token = localStorage.getItem('authToken');
        const roleFilter = document.getElementById('userRoleFilter').value;
        const search = document.getElementById('userSearch').value;
        
        let url = '/api/admin/users?page=1&limit=20';
        if (roleFilter !== 'all') url += `&role=${roleFilter}`;
        if (search) url += `&search=${encodeURIComponent(search)}`;
        
        const response = await fetch(url, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (response.ok) {
            const data = await response.json();
            displayUsers(data.data);
        } else {
            throw new Error('Không thể tải danh sách users');
        }
    } catch (error) {
        console.error(' Error loading users:', error);
        document.getElementById('usersTable').innerHTML = `
            <div class="text-center text-danger py-4">
                <p>Lỗi tải users: ${error.message}</p>
            </div>
        `;
    }
}

/**
 * Display users
 */
function displayUsers(users) {
    const container = document.getElementById('usersTable');
    
    if (users.length === 0) {
        container.innerHTML = '<p class="text-muted text-center">Không có users nào</p>';
        return;
    }
    
    const html = `
        <div class="table-responsive">
            <table class="table table-hover">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Tên</th>
                        <th>Email</th>
                        <th>Vai trò</th>
                        <th>Posts</th>
                        <th>Followers</th>
                        <th>Trạng thái</th>
                        <th>Hành động</th>
                    </tr>
                </thead>
                <tbody>
                    ${users.map(user => `
                        <tr>
                            <td>${user.user_id}</td>
                            <td>${user.name || user.username}</td>
                            <td>${user.email}</td>
                            <td>
                                <span class="badge ${getRoleBadgeClass(user.role)}">
                                    ${getRoleText(user.role)}
                                </span>
                            </td>
                            <td>${user.posts_count || 0}</td>
                            <td>${user.followers_count || 0}</td>
                            <td>
                                <span class="badge ${user.is_banned ? 'bg-danger' : 'bg-success'}">
                                    ${user.is_banned ? 'Bị khóa' : 'Hoạt động'}
                                </span>
                            </td>
                            <td>
                                <div class="btn-group btn-group-sm">
                                    <button class="btn btn-outline-primary" onclick="viewUser(${user.user_id})">
                                        <i class="fas fa-eye"></i>
                                    </button>
                                    ${user.is_banned ? 
                                        `<button class="btn btn-outline-success" onclick="unbanUser(${user.user_id})">
                                            <i class="fas fa-unlock"></i>
                                        </button>` :
                                        `<button class="btn btn-outline-warning" onclick="banUser(${user.user_id})">
                                            <i class="fas fa-lock"></i>
                                        </button>`
                                    }
                                </div>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
    
    container.innerHTML = html;
}

/**
 * Load posts
 */
async function loadPosts() {
    try {
        const token = localStorage.getItem('authToken');
        const statusFilter = document.getElementById('postStatusFilter').value;
        
        let url = '/api/community/posts?page=1&limit=20';
        if (statusFilter !== 'all') url += `&status=${statusFilter}`;
        
        const response = await fetch(url, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (response.ok) {
            const data = await response.json();
            displayPosts(data.data);
        } else {
            throw new Error('Không thể tải danh sách posts');
        }
    } catch (error) {
        console.error(' Error loading posts:', error);
        document.getElementById('postsTable').innerHTML = `
            <div class="text-center text-danger py-4">
                <p>Lỗi tải posts: ${error.message}</p>
            </div>
        `;
    }
}

/**
 * Display posts
 */
function displayPosts(posts) {
    const container = document.getElementById('postsTable');
    
    if (posts.length === 0) {
        container.innerHTML = '<p class="text-muted text-center">Không có posts nào</p>';
        return;
    }
    
    const html = `
        <div class="table-responsive">
            <table class="table table-hover">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Tiêu đề</th>
                        <th>Tác giả</th>
                        <th>Trạng thái</th>
                        <th>Ngày tạo</th>
                        <th>Hành động</th>
                    </tr>
                </thead>
                <tbody>
                    ${posts.map(post => `
                        <tr>
                            <td>${post.post_id}</td>
                            <td>${post.title}</td>
                            <td>${post.author_name || 'Unknown'}</td>
                            <td>
                                <span class="badge ${getStatusBadgeClass(post.status)}">
                                    ${getStatusText(post.status)}
                                </span>
                            </td>
                            <td>${formatDate(post.created_at)}</td>
                            <td>
                                <div class="btn-group btn-group-sm">
                                    <button class="btn btn-outline-primary" onclick="viewPost(${post.post_id})">
                                        <i class="fas fa-eye"></i>
                                    </button>
                                    ${post.status === 'pending' ? `
                                        <button class="btn btn-outline-success" onclick="approvePost(${post.post_id})">
                                            <i class="fas fa-check"></i>
                                        </button>
                                        <button class="btn btn-outline-danger" onclick="rejectPost(${post.post_id})">
                                            <i class="fas fa-times"></i>
                                        </button>
                                    ` : ''}
                                </div>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
    
    container.innerHTML = html;
}

/**
 * Load reports
 */
async function loadReports() {
    try {
        const token = localStorage.getItem('authToken');
        const response = await fetch('/api/community/reports?page=1&limit=20', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (response.ok) {
            const data = await response.json();
            displayReports(data.data);
        } else {
            throw new Error('Không thể tải danh sách báo cáo');
        }
    } catch (error) {
        console.error(' Error loading reports:', error);
        document.getElementById('reportsTable').innerHTML = `
            <div class="text-center text-danger py-4">
                <p>Lỗi tải báo cáo: ${error.message}</p>
            </div>
        `;
    }
}

/**
 * Display reports
 */
function displayReports(reports) {
    const container = document.getElementById('reportsTable');
    
    if (reports.length === 0) {
        container.innerHTML = '<p class="text-muted text-center">Không có báo cáo nào</p>';
        return;
    }
    
    const html = `
        <div class="table-responsive">
            <table class="table table-hover">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Loại</th>
                        <th>Mô tả</th>
                        <th>Người báo cáo</th>
                        <th>Trạng thái</th>
                        <th>Ngày tạo</th>
                        <th>Hành động</th>
                    </tr>
                </thead>
                <tbody>
                    ${reports.map(report => `
                        <tr>
                            <td>${report.report_id}</td>
                            <td>${report.report_type}</td>
                            <td>${report.description}</td>
                            <td>${report.reporter_name || 'Unknown'}</td>
                            <td>
                                <span class="badge ${getReportStatusBadgeClass(report.status)}">
                                    ${getReportStatusText(report.status)}
                                </span>
                            </td>
                            <td>${formatDate(report.created_at)}</td>
                            <td>
                                <div class="btn-group btn-group-sm">
                                    <button class="btn btn-outline-primary" onclick="viewReport(${report.report_id})">
                                        <i class="fas fa-eye"></i>
                                    </button>
                                    <button class="btn btn-outline-success" onclick="resolveReport(${report.report_id})">
                                        <i class="fas fa-check"></i>
                                    </button>
                                </div>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
    
    container.innerHTML = html;
}

/**
 * Load messages
 */
async function loadMessages() {
    try {
        const token = localStorage.getItem('authToken');
        const response = await fetch('/api/community/messages?page=1&limit=20', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (response.ok) {
            const data = await response.json();
            displayMessages(data.data);
        } else {
            throw new Error('Không thể tải danh sách tin nhắn');
        }
    } catch (error) {
        console.error(' Error loading messages:', error);
        document.getElementById('messagesTable').innerHTML = `
            <div class="text-center text-danger py-4">
                <p>Lỗi tải tin nhắn: ${error.message}</p>
            </div>
        `;
    }
}

/**
 * Display messages
 */
function displayMessages(messages) {
    const container = document.getElementById('messagesTable');
    
    if (messages.length === 0) {
        container.innerHTML = '<p class="text-muted text-center">Không có tin nhắn nào</p>';
        return;
    }
    
    const html = `
        <div class="table-responsive">
            <table class="table table-hover">
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Người gửi</th>
                        <th>Người nhận</th>
                        <th>Nội dung</th>
                        <th>Loại</th>
                        <th>Ngày gửi</th>
                        <th>Hành động</th>
                    </tr>
                </thead>
                <tbody>
                    ${messages.map(message => `
                        <tr>
                            <td>${message.message_id}</td>
                            <td>${message.sender_name || 'Unknown'}</td>
                            <td>${message.receiver_name || 'Unknown'}</td>
                            <td>${truncateText(message.content, 50)}</td>
                            <td>
                                <span class="badge ${message.is_public ? 'bg-info' : 'bg-secondary'}">
                                    ${message.is_public ? 'Công khai' : 'Riêng tư'}
                                </span>
                            </td>
                            <td>${formatDate(message.created_at)}</td>
                            <td>
                                <div class="btn-group btn-group-sm">
                                    <button class="btn btn-outline-primary" onclick="viewMessage(${message.message_id})">
                                        <i class="fas fa-eye"></i>
                                    </button>
                                    <button class="btn btn-outline-danger" onclick="deleteMessage(${message.message_id})">
                                        <i class="fas fa-trash"></i>
                                    </button>
                                </div>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
    
    container.innerHTML = html;
}

/**
 * Load settings
 */
async function loadSettings() {
    // Load system stats
    try {
        const token = localStorage.getItem('authToken');
        const response = await fetch('/api/admin/stats', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (response.ok) {
            const data = await response.json();
            displaySystemStats(data.data);
        }
    } catch (error) {
        console.error(' Error loading settings:', error);
    }
}

/**
 * Display system stats
 */
function displaySystemStats(data) {
    const container = document.getElementById('systemStats');
    
    const html = `
        <div class="row">
            <div class="col-6 mb-3">
                <div class="text-center">
                    <h4 class="text-primary">${data.users?.total || 0}</h4>
                    <small class="text-muted">Tổng Users</small>
                </div>
            </div>
            <div class="col-6 mb-3">
                <div class="text-center">
                    <h4 class="text-success">${data.posts?.total || 0}</h4>
                    <small class="text-muted">Tổng Posts</small>
                </div>
            </div>
            <div class="col-6 mb-3">
                <div class="text-center">
                    <h4 class="text-warning">${data.reports?.pending || 0}</h4>
                    <small class="text-muted">Báo cáo chờ</small>
                </div>
            </div>
            <div class="col-6 mb-3">
                <div class="text-center">
                    <h4 class="text-info">${data.comments?.total || 0}</h4>
                    <small class="text-muted">Tổng Comments</small>
                </div>
            </div>
        </div>
    `;
    
    container.innerHTML = html;
}

// Helper functions
function getRoleBadgeClass(role) {
    const classes = {
        'admin': 'bg-danger',
        'doctor': 'bg-success',
        'patient': 'bg-info'
    };
    return classes[role] || 'bg-secondary';
}

function getRoleText(role) {
    const texts = {
        'admin': 'Admin',
        'doctor': 'Bác sĩ',
        'patient': 'Bệnh nhân'
    };
    return texts[role] || 'Unknown';
}

function getStatusBadgeClass(status) {
    const classes = {
        'pending': 'bg-warning',
        'approved': 'bg-success',
        'rejected': 'bg-danger'
    };
    return classes[status] || 'bg-secondary';
}

function getStatusText(status) {
    const texts = {
        'pending': 'Chờ duyệt',
        'approved': 'Đã duyệt',
        'rejected': 'Từ chối'
    };
    return texts[status] || 'Unknown';
}

function getReportStatusBadgeClass(status) {
    const classes = {
        'pending': 'bg-warning',
        'resolved': 'bg-success',
        'dismissed': 'bg-secondary'
    };
    return classes[status] || 'bg-secondary';
}

function getReportStatusText(status) {
    const texts = {
        'pending': 'Chờ xử lý',
        'resolved': 'Đã xử lý',
        'dismissed': 'Đã bỏ qua'
    };
    return texts[status] || 'Unknown';
}

function formatDate(dateStr) {
    const date = new Date(dateStr);
    return date.toLocaleDateString('vi-VN');
}

function truncateText(text, maxLength) {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
}

// Action functions (to be implemented)
// eslint-disable-next-line no-unused-vars
function viewUser(userId) {
    window.open(`profile.html?id=${userId}`, '_blank');
}

// eslint-disable-next-line no-unused-vars
function banUser(userId) {
    if (confirm('Bạn có chắc muốn khóa user này?')) {
        // Implement ban user
        console.log('Ban user:', userId);
    }
}

// eslint-disable-next-line no-unused-vars
function unbanUser(userId) {
    if (confirm('Bạn có chắc muốn mở khóa user này?')) {
        // Implement unban user
        console.log('Unban user:', userId);
    }
}

// eslint-disable-next-line no-unused-vars
function viewPost(postId) {
    // Implement view post
    console.log('View post:', postId);
}

// eslint-disable-next-line no-unused-vars
function approvePost(postId) {
    if (confirm('Bạn có chắc muốn duyệt bài viết này?')) {
        // Implement approve post
        console.log('Approve post:', postId);
    }
}

// eslint-disable-next-line no-unused-vars
function rejectPost(postId) {
    if (confirm('Bạn có chắc muốn từ chối bài viết này?')) {
        // Implement reject post
        console.log('Reject post:', postId);
    }
}

// eslint-disable-next-line no-unused-vars
function viewReport(reportId) {
    // Implement view report
    console.log('View report:', reportId);
}

// eslint-disable-next-line no-unused-vars
function resolveReport(reportId) {
    if (confirm('Bạn có chắc muốn đánh dấu báo cáo này đã xử lý?')) {
        // Implement resolve report
        console.log('Resolve report:', reportId);
    }
}

// eslint-disable-next-line no-unused-vars
function viewMessage(messageId) {
    // Implement view message
    console.log('View message:', messageId);
}

// eslint-disable-next-line no-unused-vars
function deleteMessage(messageId) {
    if (confirm('Bạn có chắc muốn xóa tin nhắn này?')) {
        // Implement delete message
        console.log('Delete message:', messageId);
    }
}
