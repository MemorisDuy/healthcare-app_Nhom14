/**
 * ADMIN.JS - Xử lý logic cho trang admin dashboard
 * Tác giả: Nguyễn Ngọc Duy
 * Chức năng: Quản lý users, patients, doctors, appointments, báo cáo
 */

// Biến global để lưu trữ dữ liệu
let dashboardStats = {};
let currentSection = 'overview';
let userGrowthChart = null;

// Khởi tạo khi trang được tải
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 Khởi tạo trang Admin...');
    
    // Kiểm tra authentication và quyền admin
    checkAdminAuthentication();
    
    // Load dữ liệu ban đầu
    loadInitialData();
    
    // Setup event listeners
    setupEventListeners();
    
    // Load dashboard stats
    loadDashboardStats();
    
    console.log('✅ Admin page initialized successfully');
});

/**
 * Kiểm tra authentication và quyền admin
 */
function checkAdminAuthentication() {
    // Sử dụng function từ auth.js
    if (typeof isAuthenticated === 'function' && !isAuthenticated()) {
        console.warn('No authentication found, redirecting to login');
        window.location.href = 'index.html';
        return;
    }
    
    // Lấy token và user data đúng cách
    const token = localStorage.getItem('authToken');
    const userData = localStorage.getItem('userData');
    
    if (!token) {
        console.warn('No authentication token found, redirecting to login');
        window.location.href = 'index.html';
        return;
    }
    
    // Kiểm tra quyền admin
    if (userData) {
        try {
            const user = JSON.parse(userData);
            
            if (user.role !== 'admin') {
                console.warn('User is not admin, redirecting to dashboard');
                alert('Bạn không có quyền truy cập trang này!');
                window.location.href = 'dashboard.html';
                return;
            }
            
            // Cập nhật tên user trên navbar
            const userDisplayName = document.getElementById('userDisplayName');
            if (userDisplayName) {
                userDisplayName.textContent = user.name || user.username;
            }
            
            console.log(`Admin authenticated: ${user.username}`);
        } catch (error) {
            console.error('Error parsing user data:', error);
            window.location.href = 'index.html';
        }
    } else {
        window.location.href = 'index.html';
    }
}

/**
 * Load dữ liệu ban đầu
 */
async function loadInitialData() {
    try {
        console.log('Loading initial admin data...');
        
        // Load system status
        await loadSystemStatus();
        
        console.log('✅ Initial admin data loaded successfully');
    } catch (error) {
        console.error('❌ Error loading initial admin data:', error);
        showAlert('Lỗi khi tải dữ liệu ban đầu', 'danger');
    }
}

/**
 * Load thống kê dashboard
 */
async function loadDashboardStats() {
    try {
        console.log('📈 Loading dashboard stats...');
        
        const response = await authenticatedFetch('/api/admin/stats');
        const data = await response.json();
        
        if (data.success) {
            dashboardStats = data.data.stats;
            updateStatsCards();
            initializeCharts();
            console.log('✅ Dashboard stats loaded');
        } else {
            throw new Error(data.error || 'Failed to load dashboard stats');
        }
    } catch (error) {
        console.error('❌ Error loading dashboard stats:', error);
        // Fallback to default stats
        loadDefaultStats();
    }
}

/**
 * Load thống kê mặc định
 */
function loadDefaultStats() {
    dashboardStats = {
        totalUsers: 0,
        totalPatients: 0,
        totalDoctors: 0,
        totalAppointments: 0,
        userGrowth: []
    };
    
    updateStatsCards();
    initializeCharts();
    console.log('✅ Default stats loaded');
}

/**
 * Cập nhật các thẻ thống kê
 */
function updateStatsCards() {
    const elements = {
        totalUsers: document.getElementById('totalUsers'),
        totalPatients: document.getElementById('totalPatients'),
        totalDoctors: document.getElementById('totalDoctors'),
        totalAppointments: document.getElementById('totalAppointments')
    };
    
    // Cập nhật từng thẻ
    if (elements.totalUsers) {
        elements.totalUsers.textContent = dashboardStats.totalUsers || 0;
    }
    if (elements.totalPatients) {
        elements.totalPatients.textContent = dashboardStats.totalPatients || 0;
    }
    if (elements.totalDoctors) {
        elements.totalDoctors.textContent = dashboardStats.totalDoctors || 0;
    }
    if (elements.totalAppointments) {
        elements.totalAppointments.textContent = dashboardStats.totalAppointments || 0;
    }
    
    console.log('✅ Stats cards updated');
}

/**
 * Khởi tạo biểu đồ
 */
function initializeCharts() {
    try {
        console.log('📊 Initializing charts...');
        
        // User growth chart
        const userGrowthCtx = document.getElementById('userGrowthChart');
        if (userGrowthCtx) {
            const userGrowthData = dashboardStats.userGrowth || [];
            
            userGrowthChart = new Chart(userGrowthCtx, {
                type: 'line',
                data: {
                    labels: userGrowthData.map(item => item.date),
                    datasets: [{
                        label: 'Người dùng mới',
                        data: userGrowthData.map(item => item.count),
                        borderColor: 'rgb(75, 192, 192)',
                        backgroundColor: 'rgba(75, 192, 192, 0.2)',
                        tension: 0.1
                    }]
                },
                options: {
                    responsive: true,
                    plugins: {
                        title: {
                            display: true,
                            text: 'Tăng trưởng người dùng theo thời gian'
                        }
                    },
                    scales: {
                        y: {
                            beginAtZero: true
                        }
                    }
                }
            });
        }
        
        console.log('✅ Charts initialized');
    } catch (error) {
        console.error('❌ Error initializing charts:', error);
    }
}

/**
 * Load trạng thái hệ thống
 */
async function loadSystemStatus() {
    try {
        console.log('🔧 Loading system status...');
        
        const response = await authenticatedFetch('/api/admin/system-status');
        const data = await response.json();
        
        if (data.success) {
            updateSystemStatus(data.data.status);
            console.log('✅ System status loaded');
        } else {
            throw new Error(data.error || 'Failed to load system status');
        }
    } catch (error) {
        console.error('❌ Error loading system status:', error);
        // Fallback to default status
        updateSystemStatus({
            database: 'online',
            apiServices: 'online',
            emailService: 'online',
            aiServices: 'online'
        });
    }
}

/**
 * Cập nhật trạng thái hệ thống
 */
function updateSystemStatus(status) {
    const statusElements = {
        database: document.querySelector('.system-status .status-item:nth-child(1) .badge'),
        apiServices: document.querySelector('.system-status .status-item:nth-child(2) .badge'),
        emailService: document.querySelector('.system-status .status-item:nth-child(3) .badge'),
        aiServices: document.querySelector('.system-status .status-item:nth-child(4) .badge')
    };
    
    // Cập nhật trạng thái
    Object.keys(statusElements).forEach(key => {
        const element = statusElements[key];
        if (element) {
            const isOnline = status[key] === 'online';
            element.className = `badge ${isOnline ? 'bg-success' : 'bg-danger'}`;
            element.textContent = isOnline ? 'Online' : 'Offline';
        }
    });
    
    console.log('✅ System status updated');
}

/**
 * Setup event listeners
 */
function setupEventListeners() {
    console.log('🎧 Setting up admin event listeners...');
    
    // Sidebar navigation
    const sidebarLinks = document.querySelectorAll('.sidebar .nav-link');
    sidebarLinks.forEach(link => {
        link.addEventListener('click', handleSidebarNavigation);
    });
    
    console.log('✅ Admin event listeners setup complete');
}

/**
 * Xử lý navigation sidebar
 */
function handleSidebarNavigation(event) {
    event.preventDefault();
    
    const target = event.target.getAttribute('href');
    if (target && target.startsWith('#')) {
        const section = target.substring(1);
        showSection(section);
        
        // Update active link
        document.querySelectorAll('.sidebar .nav-link').forEach(link => {
            link.classList.remove('active');
        });
        event.target.classList.add('active');
    }
}

/**
 * Hiển thị section
 */
function showSection(section) {
    console.log('📄 Showing section:', section);
    
    // Hide all management sections
    const managementSections = document.getElementById('managementSections');
    const overviewSection = document.getElementById('overviewSection');
    
    if (section === 'overview') {
        overviewSection.style.display = 'block';
        if (managementSections) {
            managementSections.style.display = 'none';
        }
    } else {
        overviewSection.style.display = 'none';
        if (managementSections) {
            managementSections.style.display = 'block';
        }
        
        // Show specific section
        document.querySelectorAll('.management-section').forEach(sec => {
            sec.style.display = 'none';
        });
        
        const targetSection = document.getElementById(section + 'Section');
        if (targetSection) {
            targetSection.style.display = 'block';
        }
        
        // Load section data
        loadSectionData(section);
    }
    
    currentSection = section;
    console.log('✅ Section shown:', section);
}

/**
 * Load dữ liệu cho section
 */
async function loadSectionData(section) {
    try {
        console.log('📊 Loading data for section:', section);
        
        switch (section) {
            case 'users':
                await loadUsersData();
                break;
            case 'patients':
                await loadPatientsData();
                break;
            case 'doctors':
                await loadDoctorsData();
                break;
            case 'appointments':
                await loadAppointmentsData();
                break;
            case 'diseases':
                await loadDiseasesData();
                break;
            default:
                console.log('No specific data loading for section:', section);
        }
        
        console.log('✅ Section data loaded:', section);
    } catch (error) {
        console.error('❌ Error loading section data:', error);
        showAlert('Lỗi khi tải dữ liệu', 'danger');
    }
}

/**
 * Load dữ liệu users
 */
async function loadUsersData() {
    try {
        console.log('👥 Loading users data...');
        
        const response = await authenticatedFetch('/api/admin/users');
        const data = await response.json();
        
        if (data.success) {
            displayUsersTable(data.data.users);
            console.log(`✅ Loaded ${data.data.users.length} users`);
        } else {
            throw new Error(data.error || 'Failed to load users');
        }
    } catch (error) {
        console.error('❌ Error loading users data:', error);
        showAlert('Không thể tải danh sách users', 'danger');
    }
}

/**
 * Hiển thị bảng users
 */
function displayUsersTable(users) {
    const usersTable = document.getElementById('usersTable');
    if (!usersTable) return;
    
    const tbody = usersTable.querySelector('tbody');
    if (!tbody) return;
    
    if (users.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center text-muted py-4">
                    <i class="fas fa-users fa-2x mb-2"></i>
                    <p>Chưa có users nào</p>
                </td>
            </tr>
        `;
        return;
    }
    
    const usersHTML = users.map(user => {
        const createdDate = new Date(user.created_at);
        const formattedDate = createdDate.toLocaleDateString('vi-VN');
        
        return `
            <tr>
                <td>${user.user_id}</td>
                <td>${user.username}</td>
                <td>${user.email}</td>
                <td>
                    <span class="badge ${getRoleBadgeClass(user.role)}">
                        ${getRoleDisplayName(user.role)}
                    </span>
                </td>
                <td>${formattedDate}</td>
                <td>
                    <div class="btn-group btn-group-sm">
                        <button class="btn btn-outline-primary" onclick="editUser(${user.user_id})">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-outline-danger" onclick="deleteUser(${user.user_id})">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
    
    tbody.innerHTML = usersHTML;
    console.log('✅ Users table displayed');
}

/**
 * Load dữ liệu patients
 */
async function loadPatientsData() {
    try {
        console.log('🏥 Loading patients data...');
        
        const response = await authenticatedFetch('/api/admin/patients');
        const data = await response.json();
        
        if (data.success) {
            displayPatientsTable(data.data.patients);
            console.log(`✅ Loaded ${data.data.patients.length} patients`);
        } else {
            throw new Error(data.error || 'Failed to load patients');
        }
    } catch (error) {
        console.error('❌ Error loading patients data:', error);
        showAlert('Không thể tải danh sách bệnh nhân', 'danger');
    }
}

/**
 * Hiển thị bảng patients
 */
function displayPatientsTable(patients) {
    const patientsTable = document.getElementById('patientsTable');
    if (!patientsTable) return;
    
    const tbody = patientsTable.querySelector('tbody');
    if (!tbody) return;
    
    if (patients.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center text-muted py-4">
                    <i class="fas fa-user-injured fa-2x mb-2"></i>
                    <p>Chưa có bệnh nhân nào</p>
                </td>
            </tr>
        `;
        return;
    }
    
    const patientsHTML = patients.map(patient => {
        return `
            <tr>
                <td>${patient.patient_id}</td>
                <td>${patient.name}</td>
                <td>${patient.age}</td>
                <td>${getGenderDisplayName(patient.gender)}</td>
                <td>${patient.email}</td>
                <td>
                    <div class="btn-group btn-group-sm">
                        <button class="btn btn-outline-primary" onclick="editPatient(${patient.patient_id})">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-outline-danger" onclick="deletePatient(${patient.patient_id})">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
    
    tbody.innerHTML = patientsHTML;
    console.log('✅ Patients table displayed');
}

/**
 * Load dữ liệu doctors
 */
async function loadDoctorsData() {
    try {
        console.log('👨‍⚕️ Loading doctors data...');
        
        const response = await authenticatedFetch('/api/admin/doctors');
        const data = await response.json();
        
        if (data.success) {
            displayDoctorsTable(data.data.doctors);
            console.log(`✅ Loaded ${data.data.doctors.length} doctors`);
        } else {
            throw new Error(data.error || 'Failed to load doctors');
        }
    } catch (error) {
        console.error('❌ Error loading doctors data:', error);
        showAlert('Không thể tải danh sách bác sĩ', 'danger');
    }
}

/**
 * Hiển thị bảng doctors
 */
function displayDoctorsTable(doctors) {
    const doctorsTable = document.getElementById('doctorsTable');
    if (!doctorsTable) return;
    
    const tbody = doctorsTable.querySelector('tbody');
    if (!tbody) return;
    
    if (doctors.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5" class="text-center text-muted py-4">
                    <i class="fas fa-user-md fa-2x mb-2"></i>
                    <p>Chưa có bác sĩ nào</p>
                </td>
            </tr>
        `;
        return;
    }
    
    const doctorsHTML = doctors.map(doctor => {
        return `
            <tr>
                <td>${doctor.doctor_id}</td>
                <td>${doctor.name}</td>
                <td>${doctor.specialization}</td>
                <td>${doctor.contact_info || 'N/A'}</td>
                <td>
                    <div class="btn-group btn-group-sm">
                        <button class="btn btn-outline-primary" onclick="editDoctor(${doctor.doctor_id})">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-outline-danger" onclick="deleteDoctor(${doctor.doctor_id})">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
    
    tbody.innerHTML = doctorsHTML;
    console.log('✅ Doctors table displayed');
}

/**
 * Load dữ liệu appointments
 */
async function loadAppointmentsData() {
    try {
        console.log('📅 Loading appointments data...');
        
        const response = await authenticatedFetch('/api/admin/appointments');
        const data = await response.json();
        
        if (data.success) {
            displayAppointmentsTable(data.data.appointments);
            console.log(`✅ Loaded ${data.data.appointments.length} appointments`);
        } else {
            throw new Error(data.error || 'Failed to load appointments');
        }
    } catch (error) {
        console.error('❌ Error loading appointments data:', error);
        showAlert('Không thể tải danh sách lịch hẹn', 'danger');
    }
}

/**
 * Hiển thị bảng appointments
 */
function displayAppointmentsTable(appointments) {
    const appointmentsTable = document.getElementById('appointmentsTable');
    if (!appointmentsTable) return;
    
    const tbody = appointmentsTable.querySelector('tbody');
    if (!tbody) return;
    
    if (appointments.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center text-muted py-4">
                    <i class="fas fa-calendar-check fa-2x mb-2"></i>
                    <p>Chưa có lịch hẹn nào</p>
                </td>
            </tr>
        `;
        return;
    }
    
    const appointmentsHTML = appointments.map(appointment => {
        const dateTime = new Date(appointment.date_time);
        const formattedDate = dateTime.toLocaleDateString('vi-VN');
        const formattedTime = dateTime.toLocaleTimeString('vi-VN', { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
        
        return `
            <tr>
                <td>${appointment.appointment_id}</td>
                <td>${appointment.patient_name}</td>
                <td>${appointment.doctor_name}</td>
                <td>${formattedDate} ${formattedTime}</td>
                <td>${getStatusBadge(appointment.status)}</td>
                <td>
                    <div class="btn-group btn-group-sm">
                        <button class="btn btn-outline-primary" onclick="viewAppointment(${appointment.appointment_id})">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="btn btn-outline-warning" onclick="editAppointment(${appointment.appointment_id})">
                            <i class="fas fa-edit"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
    
    tbody.innerHTML = appointmentsHTML;
    console.log('✅ Appointments table displayed');
}

/**
 * Load dữ liệu diseases
 */
async function loadDiseasesData() {
    try {
        console.log('🦠 Loading diseases data...');
        
        const response = await authenticatedFetch('/api/admin/diseases');
        const data = await response.json();
        
        if (data.success) {
            displayDiseasesTable(data.data.diseases);
            console.log(`✅ Loaded ${data.data.diseases.length} diseases`);
        } else {
            throw new Error(data.error || 'Failed to load diseases');
        }
    } catch (error) {
        console.error('❌ Error loading diseases data:', error);
        showAlert('Không thể tải danh sách bệnh', 'danger');
    }
}

/**
 * Hiển thị bảng diseases
 */
function displayDiseasesTable(diseases) {
    const diseasesTable = document.getElementById('diseasesTable');
    if (!diseasesTable) return;
    
    const tbody = diseasesTable.querySelector('tbody');
    if (!tbody) return;
    
    if (diseases.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5" class="text-center text-muted py-4">
                    <i class="fas fa-virus fa-2x mb-2"></i>
                    <p>Chưa có bệnh nào</p>
                </td>
            </tr>
        `;
        return;
    }
    
    const diseasesHTML = diseases.map(disease => {
        return `
            <tr>
                <td>${disease.disease_id}</td>
                <td>${disease.name}</td>
                <td>${disease.icd_code || 'N/A'}</td>
                <td>${disease.description ? disease.description.substring(0, 50) + '...' : 'N/A'}</td>
                <td>
                    <div class="btn-group btn-group-sm">
                        <button class="btn btn-outline-primary" onclick="editDisease(${disease.disease_id})">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-outline-danger" onclick="deleteDisease(${disease.disease_id})">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
    
    tbody.innerHTML = diseasesHTML;
    console.log('✅ Diseases table displayed');
}

/**
 * Refresh dashboard
 */
async function refreshDashboard() {
    console.log('🔄 Refreshing dashboard...');
    showAlert('Đang làm mới dữ liệu...', 'info');
    
    try {
        await Promise.all([
            loadDashboardStats(),
            loadSystemStatus()
        ]);
        
        if (currentSection !== 'overview') {
            await loadSectionData(currentSection);
        }
        
        showAlert('Làm mới dữ liệu thành công!', 'success');
        console.log('✅ Dashboard refreshed');
    } catch (error) {
        console.error('❌ Error refreshing dashboard:', error);
        showAlert('Lỗi khi làm mới dữ liệu', 'danger');
    }
}

/**
 * Export all data
 */
async function exportAllData() {
    try {
        console.log('📤 Exporting all data...');
        
        showLoading(true);
        
        const response = await authenticatedFetch('/api/admin/export');
        const data = await response.json();
        
        if (data.success) {
            // Download file
            const blob = new Blob([JSON.stringify(data.data, null, 2)], { 
                type: 'application/json' 
            });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `healthcare-data-${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            showAlert('Xuất dữ liệu thành công!', 'success');
            console.log('✅ All data exported');
        } else {
            throw new Error(data.error || 'Failed to export data');
        }
        
    } catch (error) {
        console.error('❌ Error exporting data:', error);
        showAlert('Lỗi khi xuất dữ liệu', 'danger');
    } finally {
        showLoading(false);
    }
}

/**
 * Export report
 */
async function exportReport(type) {
    try {
        console.log('📊 Exporting report:', type);
        
        showLoading(true);
        
        const response = await authenticatedFetch(`/api/admin/reports/${type}`);
        const data = await response.json();
        
        if (data.success) {
            // Download file
            const blob = new Blob([data.data.content], { 
                type: 'text/csv' 
            });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${type}-report-${new Date().toISOString().split('T')[0]}.csv`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
            showAlert(`Xuất báo cáo ${type} thành công!`, 'success');
            console.log('✅ Report exported:', type);
        } else {
            throw new Error(data.error || 'Failed to export report');
        }
        
    } catch (error) {
        console.error('❌ Error exporting report:', error);
        showAlert('Lỗi khi xuất báo cáo', 'danger');
    } finally {
        showLoading(false);
    }
}

/**
 * Show detailed stats
 */
function showDetailedStats(type) {
    console.log('📈 Showing detailed stats:', type);
    
    // Có thể mở modal hoặc chuyển đến trang chi tiết
    showAlert(`Hiển thị thống kê chi tiết cho ${type}`, 'info');
}

/**
 * Utility functions
 */
function getRoleBadgeClass(role) {
    const roleClasses = {
        'admin': 'bg-danger',
        'patient': 'bg-primary',
        'doctor': 'bg-success'
    };
    return roleClasses[role] || 'bg-secondary';
}

function getRoleDisplayName(role) {
    const roleNames = {
        'admin': 'Admin',
        'patient': 'Bệnh nhân',
        'doctor': 'Bác sĩ'
    };
    return roleNames[role] || role;
}

function getGenderDisplayName(gender) {
    const genderNames = {
        'male': 'Nam',
        'female': 'Nữ',
        'other': 'Khác'
    };
    return genderNames[gender] || gender;
}

function getStatusBadge(status) {
    const statusConfig = {
        'pending': { class: 'bg-warning', text: 'Chờ xác nhận' },
        'confirmed': { class: 'bg-success', text: 'Đã xác nhận' },
        'cancelled': { class: 'bg-danger', text: 'Đã hủy' },
        'completed': { class: 'bg-info', text: 'Hoàn thành' }
    };
    
    const config = statusConfig[status] || { class: 'bg-secondary', text: status };
    return `<span class="badge ${config.class}">${config.text}</span>`;
}

/**
 * CRUD operations (placeholder functions)
 */
function addUser() {
    console.log('➕ Adding new user...');
    showAlert('Chức năng thêm user đang được phát triển', 'info');
}

function editUser(userId) {
    console.log('✏️ Editing user:', userId);
    showAlert('Chức năng chỉnh sửa user đang được phát triển', 'info');
}

function deleteUser(userId) {
    console.log('🗑️ Deleting user:', userId);
    if (confirm('Bạn có chắc chắn muốn xóa user này?')) {
        showAlert('Chức năng xóa user đang được phát triển', 'info');
    }
}

function addPatient() {
    console.log('➕ Adding new patient...');
    showAlert('Chức năng thêm bệnh nhân đang được phát triển', 'info');
}

function editPatient(patientId) {
    console.log('✏️ Editing patient:', patientId);
    showAlert('Chức năng chỉnh sửa bệnh nhân đang được phát triển', 'info');
}

function deletePatient(patientId) {
    console.log('🗑️ Deleting patient:', patientId);
    if (confirm('Bạn có chắc chắn muốn xóa bệnh nhân này?')) {
        showAlert('Chức năng xóa bệnh nhân đang được phát triển', 'info');
    }
}

function addDoctor() {
    console.log('➕ Adding new doctor...');
    showAlert('Chức năng thêm bác sĩ đang được phát triển', 'info');
}

function editDoctor(doctorId) {
    console.log('✏️ Editing doctor:', doctorId);
    showAlert('Chức năng chỉnh sửa bác sĩ đang được phát triển', 'info');
}

function deleteDoctor(doctorId) {
    console.log('🗑️ Deleting doctor:', doctorId);
    if (confirm('Bạn có chắc chắn muốn xóa bác sĩ này?')) {
        showAlert('Chức năng xóa bác sĩ đang được phát triển', 'info');
    }
}

function viewAppointment(appointmentId) {
    console.log('👁️ Viewing appointment:', appointmentId);
    showAlert('Chức năng xem chi tiết lịch hẹn đang được phát triển', 'info');
}

function editAppointment(appointmentId) {
    console.log('✏️ Editing appointment:', appointmentId);
    showAlert('Chức năng chỉnh sửa lịch hẹn đang được phát triển', 'info');
}

function addDisease() {
    console.log('➕ Adding new disease...');
    showAlert('Chức năng thêm bệnh đang được phát triển', 'info');
}

function editDisease(diseaseId) {
    console.log('✏️ Editing disease:', diseaseId);
    showAlert('Chức năng chỉnh sửa bệnh đang được phát triển', 'info');
}

function deleteDisease(diseaseId) {
    console.log('🗑️ Deleting disease:', diseaseId);
    if (confirm('Bạn có chắc chắn muốn xóa bệnh này?')) {
        showAlert('Chức năng xóa bệnh đang được phát triển', 'info');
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
 */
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

// Export functions for global access
window.refreshDashboard = refreshDashboard;
window.exportAllData = exportAllData;
window.exportReport = exportReport;
window.showDetailedStats = showDetailedStats;
window.addUser = addUser;
window.editUser = editUser;
window.deleteUser = deleteUser;
window.addPatient = addPatient;
window.editPatient = editPatient;
window.deletePatient = deletePatient;
window.addDoctor = addDoctor;
window.editDoctor = editDoctor;
window.deleteDoctor = deleteDoctor;
window.viewAppointment = viewAppointment;
window.editAppointment = editAppointment;
window.addDisease = addDisease;
window.editDisease = editDisease;
window.deleteDisease = deleteDisease;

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
    
    return fetch(url, fetchOptions);
}
