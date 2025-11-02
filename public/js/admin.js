/**
 * ADMIN.JS - Admin dashboard logic handler
 * Author: Nguyen Ngoc Duy
 * Function: Manage users, patients, doctors, appointments, reports
 */

// Global variables to store data
let dashboardStats = {};
let currentSection = 'overview';
// eslint-disable-next-line no-unused-vars
let userGrowthChart = null;

// Initialize when page is loaded
document.addEventListener('DOMContentLoaded', function() {
    console.log('Initializing Admin page...');
    
    // Check authentication and admin permissions
    checkAdminAuthentication();
    
    // Load initial data
    loadInitialData();
    
    // Setup event listeners
    setupEventListeners();
    
    // Load dashboard stats
    loadDashboardStats();
    
    console.log('Admin page initialized successfully');
});

/**
 * Check authentication and admin permissions
 */
function checkAdminAuthentication() {
    // Use function from auth.js
    if (typeof isAuthenticated === 'function' && !isAuthenticated()) {
        console.warn('No authentication found, redirecting to login');
        window.location.href = 'index.html';
        return;
    }
    
    // Get token and user data correctly
    const token = localStorage.getItem('authToken');
    const userData = localStorage.getItem('userData');
    
    if (!token) {
        console.warn('No authentication token found, redirecting to login');
        window.location.href = 'index.html';
        return;
    }
    
    // Check admin permissions
    if (userData) {
        try {
            const user = JSON.parse(userData);
            
            if (user.role !== 'admin') {
                console.warn('User is not admin, redirecting to dashboard');
                alert('You do not have permission to access this page!');
                window.location.href = 'dashboard.html';
                return;
            }
            
            // Cập nhật tên user trên navbar
            const userDisplayName = document.getElementById('userDisplayName');
            if (userDisplayName) {
                // Display both name and role
                const roleText = user.role === 'admin' ? 'Admin' : 
                               user.role === 'doctor' ? 'Doctor' : 'Patient';
                userDisplayName.innerHTML = `${user.name || user.username} <small style="opacity: 0.8; font-size: 0.85em;">(${roleText})</small>`;
                console.log('User display name updated:', user.name || user.username, roleText);
            } else {
                console.warn('userDisplayName element not found');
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
 * Load initial data
 */
async function loadInitialData() {
    try {
        console.log('Loading initial admin data...');
        
        // Load system status
        await loadSystemStatus();
        
        console.log('Initial admin data loaded successfully');
    } catch (error) {
        console.error('Error loading initial admin data:', error);
        showAlert('Error loading initial data', 'danger');
    }
}

/**
 * Load dashboard statistics
 */
async function loadDashboardStats() {
    try {
        console.log('Loading dashboard stats...');
        
        const response = await authenticatedFetch('/api/admin/stats');
        const data = await response.json();
        
        if (data.success) {
            // Controller returns: data.data = { posts, reports, users, comments }
            // users is object containing stats about users
            dashboardStats = {
                totalUsers: data.data.users?.total || 0,
                totalPatients: data.data.users?.patient || 0,
                totalDoctors: data.data.users?.doctor || 0,
                totalAppointments: 0, // Not in current stats
                totalPosts: data.data.posts?.total || 0,
                totalReports: data.data.reports?.total || 0,
                totalComments: data.data.comments?.total || 0,
                userGrowth: []
            };
            updateStatsCards();
            initializeCharts();
            console.log('Dashboard stats loaded');
        } else {
            throw new Error(data.message || 'Failed to load dashboard stats');
        }
    } catch (error) {
        console.error('Error loading dashboard stats:', error);
        // Fallback to default stats
        loadDefaultStats();
    }
}

/**
 * Load default statistics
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
    console.log('Default stats loaded');
}

/**
 * Update statistics cards
 */
function updateStatsCards() {
    const elements = {
        totalUsers: document.getElementById('totalUsers'),
        totalPatients: document.getElementById('totalPatients'),
        totalDoctors: document.getElementById('totalDoctors'),
        totalAppointments: document.getElementById('totalAppointments')
    };
    
    // Update each card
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
    
    // Update additional cards if any
    const totalPostsEl = document.getElementById('totalPosts');
    if (totalPostsEl) {
        totalPostsEl.textContent = dashboardStats.totalPosts || 0;
    }
    
    console.log('Stats cards updated');
}

/**
 * Initialize charts
 */
function initializeCharts() {
    try {
        console.log('Initializing charts...');
        
        // User growth chart
        const userGrowthCtx = document.getElementById('userGrowthChart');
        if (userGrowthCtx) {
            const userGrowthData = dashboardStats.userGrowth || [];
            
            userGrowthChart = new Chart(userGrowthCtx, {
                type: 'line',
                data: {
                    labels: userGrowthData.map(item => item.date),
                    datasets: [{
                        label: 'New Users',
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
                            text: 'User Growth Over Time'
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
        
        console.log('Charts initialized');
    } catch (error) {
        console.error('Error initializing charts:', error);
    }
}

/**
 * Load system status
 */
async function loadSystemStatus() {
    try {
        console.log('Loading system status...');
        
        // This endpoint doesn't exist yet, use fallback status
        // Can test by calling a simple endpoint
        try {
            const response = await authenticatedFetch('/api/admin/stats');
            if (response.ok) {
                updateSystemStatus({
                    database: 'online',
                    apiServices: 'online',
                    emailService: 'online',
                    aiServices: 'online'
                });
                console.log('System status loaded (inferred from API)');
            } else {
                throw new Error('API not accessible');
            }
        } catch (apiError) {
            throw new Error('Failed to check system status');
        }
    } catch (error) {
        console.error('Error loading system status:', error);
        // Fallback to default status
        updateSystemStatus({
            database: 'offline',
            apiServices: 'offline',
            emailService: 'offline',
            aiServices: 'offline'
        });
    }
}

/**
 * Update system status
 */
function updateSystemStatus(status) {
    const statusElements = {
        database: document.querySelector('.system-status .status-item:nth-child(1) .badge'),
        apiServices: document.querySelector('.system-status .status-item:nth-child(2) .badge'),
        emailService: document.querySelector('.system-status .status-item:nth-child(3) .badge'),
        aiServices: document.querySelector('.system-status .status-item:nth-child(4) .badge')
    };
    
    // Update status
    Object.keys(statusElements).forEach(key => {
        const element = statusElements[key];
        if (element) {
            const isOnline = status[key] === 'online';
            element.className = `badge ${isOnline ? 'bg-success' : 'bg-danger'}`;
            element.textContent = isOnline ? 'Online' : 'Offline';
        }
    });
    
    console.log('System status updated');
}

/**
 * Setup event listeners
 */
function setupEventListeners() {
    console.log('Setting up admin event listeners...');
    
    // Admin navbar navigation (moved from sidebar to navbar)
    // Use event delegation to ensure it works even when menu collapses
    document.addEventListener('click', function(event) {
        const clickedLink = event.target.closest('.admin-nav-link');
        if (clickedLink) {
            handleAdminNavigation(event);
        }
    });
    
    // Also attach directly to be sure
    const adminNavLinks = document.querySelectorAll('.admin-nav-link');
    console.log('Found admin nav links:', adminNavLinks.length);
    adminNavLinks.forEach((link, index) => {
        link.addEventListener('click', handleAdminNavigation);
        console.log(`Attached listener to link ${index}:`, link.getAttribute('href'));
    });
    
    // Handle hash navigation on page load
    if (window.location.hash) {
        const section = window.location.hash.substring(1);
        console.log('Initial hash:', section);
        showSection(section);
        updateActiveNavLink(section);
    } else {
        // Default show overview
        showSection('overview');
        updateActiveNavLink('overview');
    }
    
    // Handle hash changes
    window.addEventListener('hashchange', function() {
        const section = window.location.hash.substring(1);
        console.log('Hash changed to:', section);
        if (section) {
            showSection(section);
            updateActiveNavLink(section);
        }
    });
    
    // Setup logout button
    const logoutLink = document.getElementById('logoutLink');
    if (logoutLink) {
        console.log('Found logoutLink element:', logoutLink);
        logoutLink.addEventListener('click', handleLogout);
        console.log('Logout button listener attached');
    } else {
        console.error('logoutLink element NOT FOUND!');
    }
    
    // Setup user dropdown - ensure dropdown works
    const userDropdown = document.getElementById('userDropdown');
    if (userDropdown) {
        console.log('Found userDropdown element:', userDropdown);
        
        // Try to initialize Bootstrap Dropdown manually
        try {
            if (typeof bootstrap !== 'undefined' && bootstrap.Dropdown) {
                new bootstrap.Dropdown(userDropdown);
                console.log('Bootstrap Dropdown initialized');
            } else {
                console.warn('Bootstrap not loaded yet, waiting...');
                // Retry after Bootstrap loads
                setTimeout(() => {
                    if (typeof bootstrap !== 'undefined' && bootstrap.Dropdown) {
                        new bootstrap.Dropdown(userDropdown);
                        console.log('Bootstrap Dropdown initialized (delayed)');
                    }
                }, 1000);
            }
        } catch (error) {
            console.error('Error initializing dropdown:', error);
        }
    } else {
        console.error('userDropdown element NOT FOUND!');
    }
    
    console.log('Admin event listeners setup complete');
}

/**
 * Handle navigation from navbar
 */
function handleAdminNavigation(event) {
    event.preventDefault();
    event.stopPropagation();
    
    // Tìm link từ event target (có thể là link hoặc icon bên trong)
    const link = event.target.closest('.admin-nav-link') || event.currentTarget;
    const target = link.getAttribute('href');
    
    console.log('Navigation clicked, target:', target);
    
    if (target && target.startsWith('#')) {
        const section = target.substring(1);
        console.log('Navigating to section:', section);
        
        // Đóng mobile menu nếu đang mở
        const navbarCollapse = document.getElementById('adminNavMenu');
        if (navbarCollapse && navbarCollapse.classList.contains('show')) {
            const bsCollapse = bootstrap.Collapse.getInstance(navbarCollapse);
            if (bsCollapse) {
                bsCollapse.hide();
            }
        }
        
        showSection(section);
        updateActiveNavLink(section);
        
        // Update URL hash
        window.location.hash = target;
        
        // Scroll to top smoothly
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
}

/**
 * Cập nhật active nav link
 */
function updateActiveNavLink(section) {
    // Cập nhật cho tất cả admin nav links (bao gồm cả Tổng quan bên cạnh logo và trong menu)
    document.querySelectorAll('.admin-nav-link').forEach(link => {
        link.classList.remove('active');
        const href = link.getAttribute('href');
        if (href === '#' + section) {
            link.classList.add('active');
        }
    });
}

/**
 * Show section
 */
function showSection(section) {
    console.log('Showing section:', section);
    
    // Hide all management sections
    const managementSections = document.getElementById('managementSections');
    const overviewSection = document.getElementById('overviewSection');
    
    // Ẩn tất cả sections trước
    if (overviewSection) {
        overviewSection.style.display = 'none';
    }
    
    if (managementSections) {
        managementSections.style.display = 'none';
    }
    
    // Ẩn tất cả management sections
    document.querySelectorAll('.management-section').forEach(sec => {
        sec.style.display = 'none';
    });
    
    if (section === 'overview') {
        // Show overview section
        if (overviewSection) {
            overviewSection.style.display = 'block';
            overviewSection.classList.remove('d-none');
            console.log('Overview section shown');
        } else {
            console.error('overviewSection not found');
        }
    } else {
        // Show management sections container
        if (managementSections) {
            // Show container first
            managementSections.style.display = 'block';
            managementSections.classList.remove('d-none');
            
            // Convert section name from kebab-case to camelCase (e.g., community-posts -> communityPosts)
            // Then add 'Section' at the end
            const sectionNameToCamelCase = section.replace(/-([a-z])/g, (g) => g[1].toUpperCase());
            const sectionId = sectionNameToCamelCase + 'Section';
            console.log('Section:', section, '-> Looking for section ID:', sectionId);
            
            // Hiển thị specific section
            const targetSection = document.getElementById(sectionId);
            if (targetSection) {
                // Ẩn tất cả management sections trước
                const allSections = managementSections.querySelectorAll('.management-section');
                allSections.forEach(sec => {
                    sec.style.display = 'none';
                    sec.classList.add('d-none');
                });
                
                // Show target section
                targetSection.style.display = 'block';
                targetSection.classList.remove('d-none');
                console.log('Section found and shown:', sectionId);
                
                // Load section data
                loadSectionData(section);
            } else {
                console.error('Section not found:', sectionId);
                // List all available sections for debug
                const availableSections = managementSections.querySelectorAll('.management-section');
                console.log('Available sections:', Array.from(availableSections).map(s => s.id));
                
                // Show notification
                const alertDiv = document.createElement('div');
                alertDiv.className = 'alert alert-warning';
                alertDiv.innerHTML = `<i class="fas fa-exclamation-triangle me-2"></i>Section "${section}" is under development or does not exist.`;
                managementSections.appendChild(alertDiv);
            }
        } else {
            console.error('managementSections container not found');
        }
    }
    
    currentSection = section;
    console.log('Section display completed:', section);
}

/**
 * Load data for section
 */
async function loadSectionData(section) {
    try {
        console.log('Loading data for section:', section);
        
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
            case 'community':
                await loadCommunityStats();
                break;
            case 'community-posts':
                await loadCommunityPostsData();
                break;
            case 'community-reports':
                await loadReportsData();
                break;
            default:
                console.log('No specific data loading for section:', section);
        }
        
        console.log('Section data loaded:', section);
    } catch (error) {
        console.error('Error loading section data:', error);
        showAlert('Error loading data', 'danger');
    }
}

/**
 * Load users data
 */
async function loadUsersData() {
    try {
        console.log('Loading users data...');
        
        const response = await authenticatedFetch('/api/admin/users');
        const data = await response.json();
        
        if (data.success) {
            // Controller returns: data.data is array of users directly, not data.data.users
            displayUsersTable(data.data);
            console.log(`Loaded ${data.data.length} users`);
        } else {
            throw new Error(data.message || 'Failed to load users');
        }
    } catch (error) {
        console.error('Error loading users data:', error);
        showAlert('Cannot load users list: ' + error.message, 'danger');
    }
}

/**
 * Display users table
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
        const displayName = user.name || user.username || 'N/A';
        const statusBadge = user.status === 'banned' 
            ? '<span class="badge bg-danger ms-2">Đã khóa</span>' 
            : '<span class="badge bg-success ms-2">Hoạt động</span>';
        
        return `
            <tr>
                <td>${user.user_id}</td>
                <td>
                    ${displayName}
                    ${statusBadge}
                    ${user.role === 'doctor' && user.is_verified ? '<span class="badge bg-info ms-1"><i class="fas fa-check-circle"></i> Xác thực</span>' : ''}
                </td>
                <td>${user.email}</td>
                <td>
                    <span class="badge ${getRoleBadgeClass(user.role)}">
                        ${getRoleDisplayName(user.role)}
                    </span>
                </td>
                <td>${formattedDate}</td>
                <td>
                    <div class="btn-group btn-group-sm">
                        <button class="btn btn-outline-primary" onclick="editUser(${user.user_id})" title="Chỉnh sửa">
                            <i class="fas fa-edit"></i>
                        </button>
                        ${user.status === 'banned' 
                            ? `<button class="btn btn-outline-success" onclick="unbanUser(${user.user_id})" title="Mở khóa">
                                <i class="fas fa-unlock"></i>
                               </button>`
                            : `<button class="btn btn-outline-warning" onclick="banUser(${user.user_id})" title="Khóa tài khoản">
                                <i class="fas fa-lock"></i>
                               </button>`}
                    </div>
                </td>
            </tr>
        `;
    }).join('');
    
    tbody.innerHTML = usersHTML;
    console.log('Users table displayed');
}

/**
 * Load patients data
 */
async function loadPatientsData() {
    try {
        console.log('Loading patients data...');
        
        // Filter users with role = 'patient' from users endpoint
        const response = await authenticatedFetch('/api/admin/users?role=patient');
        const data = await response.json();
        
        if (data.success) {
            // data.data is array of users, filter to get patients
            const patients = data.data.filter(user => user.role === 'patient');
            displayPatientsTable(patients);
            console.log(`Loaded ${patients.length} patients`);
        } else {
            throw new Error(data.message || 'Failed to load patients');
        }
    } catch (error) {
        console.error('Error loading patients data:', error);
        showAlert('Cannot load patients list: ' + error.message, 'danger');
    }
}

/**
 * Display patients table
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
        // Tính tuổi từ ngày sinh nếu có, nếu không thì hiển thị N/A
        let age = 'N/A';
        if (patient.date_of_birth) {
            const birthDate = new Date(patient.date_of_birth);
            const today = new Date();
            age = Math.floor((today - birthDate) / (365.25 * 24 * 60 * 60 * 1000));
        }
        
        return `
            <tr>
                <td>${patient.user_id}</td>
                <td>${patient.name || patient.username}</td>
                <td>${age}</td>
                <td>${getGenderDisplayName(patient.gender || 'N/A')}</td>
                <td>${patient.email}</td>
                <td>
                    <div class="btn-group btn-group-sm">
                        <button class="btn btn-outline-primary" onclick="editPatient(${patient.user_id})">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-outline-danger" onclick="deletePatient(${patient.user_id})">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
    
    tbody.innerHTML = patientsHTML;
    console.log('Patients table displayed');
}

/**
 * Load doctors data
 */
async function loadDoctorsData() {
    try {
        console.log('Loading doctors data...');
        
        // Filter users with role = 'doctor' from users endpoint
        const response = await authenticatedFetch('/api/admin/users?role=doctor');
        const data = await response.json();
        
        if (data.success) {
            // data.data is array of users, filter to get doctors
            const doctors = data.data.filter(user => user.role === 'doctor');
            displayDoctorsTable(doctors);
            console.log(`Loaded ${doctors.length} doctors`);
        } else {
            throw new Error(data.message || 'Failed to load doctors');
        }
    } catch (error) {
        console.error('Error loading doctors data:', error);
        showAlert('Cannot load doctors list: ' + error.message, 'danger');
    }
}

/**
 * Display doctors table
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
                <td>${doctor.user_id}</td>
                <td>${doctor.name || doctor.username}</td>
                <td>${doctor.specialization || 'Chưa cập nhật'}</td>
                <td>${doctor.email || doctor.contact_info || 'N/A'}</td>
                <td>
                    <div class="btn-group btn-group-sm">
                        <button class="btn btn-outline-primary" onclick="editDoctor(${doctor.user_id})">
                            <i class="fas fa-edit"></i>
                        </button>
                        ${doctor.is_verified ? '<span class="badge bg-success ms-2"><i class="fas fa-check"></i> Đã xác thực</span>' : ''}
                        <button class="btn btn-outline-danger" onclick="deleteDoctor(${doctor.user_id})">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
    
    tbody.innerHTML = doctorsHTML;
    console.log('Doctors table displayed');
}

/**
 * Load appointments data
 */
async function loadAppointmentsData() {
    try {
        console.log('Loading appointments data...');
        
        const response = await authenticatedFetch('/api/admin/appointments');
        const data = await response.json();
        
        if (data.success) {
            displayAppointmentsTable(data.data);
            console.log(`Loaded ${data.data.length} appointments`);
        } else {
            throw new Error(data.message || 'Failed to load appointments');
        }
    } catch (error) {
        console.error('Error loading appointments data:', error);
        showAlert('Cannot load appointments list: ' + error.message, 'danger');
    }
}

/**
 * Display appointments table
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
    console.log('Appointments table displayed');
}

/**
 * Load diseases data
 */
async function loadDiseasesData() {
    try {
        console.log('Loading diseases data...');
        
        const response = await authenticatedFetch('/api/admin/diseases');
        const data = await response.json();
        
        if (data.success) {
            displayDiseasesTable(data.data);
            console.log(`Loaded ${data.data.length} diseases`);
        } else {
            throw new Error(data.message || 'Failed to load diseases');
        }
    } catch (error) {
        console.error('Error loading diseases data:', error);
        showAlert('Cannot load diseases list: ' + error.message, 'danger');
    }
}

/**
 * Display diseases table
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
    console.log('Diseases table displayed');
}

/**
 * Load Community Stats
 */
async function loadCommunityStats() {
    try {
        console.log('Loading community stats...');
        
        // Load posts stats
        const postsResponse = await authenticatedFetch('/api/admin/posts/pending');
        const postsData = await postsResponse.json();
        
        // Load reports stats
        const reportsResponse = await authenticatedFetch('/api/admin/reports');
        const reportsData = await reportsResponse.json();
        
        // Update stats cards
        const totalPosts = (postsData.pagination?.total || 0);
        const pendingPosts = postsData.data?.length || 0;
        const totalReports = reportsData.data?.filter(r => r.status === 'pending').length || 0;
        
        // Calculate approved posts (estimate)
        const approvedPosts = Math.max(0, totalPosts - pendingPosts);
        
        // Update UI
        const totalPostsEl = document.getElementById('totalPosts');
        const pendingPostsCountEl = document.getElementById('pendingPostsCount');
        const approvedPostsCountEl = document.getElementById('approvedPostsCount');
        const totalReportsEl = document.getElementById('totalReports');
        
        if (totalPostsEl) totalPostsEl.textContent = totalPosts;
        if (pendingPostsCountEl) pendingPostsCountEl.textContent = pendingPosts;
        if (approvedPostsCountEl) approvedPostsCountEl.textContent = approvedPosts;
        if (totalReportsEl) totalReportsEl.textContent = totalReports;
        
        console.log('Community stats loaded');
    } catch (error) {
        console.error('Error loading community stats:', error);
        showAlert('Error loading community statistics', 'danger');
    }
}

/**
 * Load community posts data (pending)
 */
async function loadCommunityPostsData() {
    try {
        console.log('Loading pending community posts...');
        
        const response = await authenticatedFetch('/api/admin/posts/pending');
        const data = await response.json();
        
        if (data.success) {
            displayCommunityPostsTable(data.data);
            console.log(`Loaded ${data.data.length} pending posts`);
        } else {
            throw new Error(data.message || 'Failed to load pending posts');
        }
    } catch (error) {
        console.error('Error loading pending posts:', error);
        showAlert('Cannot load pending posts list: ' + error.message, 'danger');
    }
}

/**
 * Display community posts table
 */
function displayCommunityPostsTable(posts) {
    const postsTable = document.getElementById('communityPostsTable');
    if (!postsTable) return;
    
    const tbody = postsTable.querySelector('tbody');
    if (!tbody) return;
    
    if (posts.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center text-muted py-4">
                    <i class="fas fa-check-circle fa-2x mb-2"></i>
                    <p>Không có bài viết nào chờ duyệt</p>
                </td>
            </tr>
        `;
        return;
    }
    
    const postsHTML = posts.map(post => {
        const createdDate = new Date(post.created_at).toLocaleString('vi-VN');
        const content = post.content ? post.content.substring(0, 100) + '...' : 'N/A';
        
        return `
            <tr>
                <td>${post.post_id}</td>
                <td>${post.author_name || 'Unknown'}</td>
                <td>${content}</td>
                <td><span class="badge bg-warning">Chờ duyệt</span></td>
                <td>${createdDate}</td>
                <td>
                    <div class="btn-group" role="group">
                        <button class="btn btn-sm btn-success" onclick="approvePost(${post.post_id})" title="Duyệt">
                            <i class="fas fa-check"></i>
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="rejectPost(${post.post_id})" title="Từ chối">
                            <i class="fas fa-times"></i>
                        </button>
                        <button class="btn btn-sm btn-info" onclick="viewPost(${post.post_id})" title="Xem chi tiết">
                            <i class="fas fa-eye"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
    
    tbody.innerHTML = postsHTML;
    console.log('Community posts table displayed');
}

/**
 * Approve post
 */
async function approvePost(postId) {
    if (!confirm('Are you sure you want to approve this post?')) return;
    
    try {
        const response = await authenticatedFetch(`/api/admin/posts/${postId}/approve`, {
            method: 'POST'
        });
        const data = await response.json();
        
        if (data.success) {
            showAlert('Đã duyệt bài viết thành công!', 'success');
            await loadCommunityPostsData();
        } else {
            throw new Error(data.message || 'Failed to approve post');
        }
    } catch (error) {
        console.error('Error approving post:', error);
        showAlert('Error approving post: ' + error.message, 'danger');
    }
}

/**
 * Reject post
 */
async function rejectPost(postId) {
    const reason = prompt('Enter rejection reason (optional):');
    if (reason === null) return; // User cancelled
    
    try {
        const response = await authenticatedFetch(`/api/admin/posts/${postId}/reject`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ reason })
        });
        const data = await response.json();
        
        if (data.success) {
            showAlert('Đã từ chối bài viết!', 'success');
            await loadCommunityPostsData();
        } else {
            throw new Error(data.message || 'Failed to reject post');
        }
    } catch (error) {
        console.error('Error rejecting post:', error);
        showAlert('Error rejecting post: ' + error.message, 'danger');
    }
}

/**
 * View post details
 */
function viewPost(postId) {
    // Open post detail in new tab or modal
    window.open(`/community.html?post=${postId}`, '_blank');
}

/**
 * Delete post
 */
async function deletePost(postId) {
    if (!confirm('Are you sure you want to delete this post? This action cannot be undone!')) {
        return;
    }
    
    try {
        const response = await authenticatedFetch(`/api/admin/posts/${postId}`, {
            method: 'DELETE'
        });
        const data = await response.json();
        
        if (data.success) {
            showAlert('Đã xóa bài viết thành công!', 'success');
            // Reload the current section data
            if (currentSection === 'community-posts') {
                await loadCommunityPostsData();
            } else {
                await loadSectionData(currentSection);
            }
        } else {
            throw new Error(data.message || 'Failed to delete post');
        }
    } catch (error) {
        console.error('Error deleting post:', error);
        showAlert('Error deleting post: ' + error.message, 'danger');
    }
}

/**
 * Load reports data
 */
async function loadReportsData() {
    try {
        console.log('Loading reports data...');
        
        const response = await authenticatedFetch('/api/admin/reports');
        const data = await response.json();
        
        if (data.success) {
            displayReportsTable(data.data);
            console.log(`Loaded ${data.data.length} reports`);
        } else {
            throw new Error(data.message || 'Failed to load reports');
        }
    } catch (error) {
        console.error('Error loading reports:', error);
        showAlert('Cannot load reports list: ' + error.message, 'danger');
    }
}

/**
 * Display reports table
 */
function displayReportsTable(reports) {
    const reportsTable = document.getElementById('reportsTable');
    if (!reportsTable) return;
    
    const tbody = reportsTable.querySelector('tbody');
    if (!tbody) return;
    
    if (reports.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" class="text-center text-muted py-4">
                    <i class="fas fa-flag fa-2x mb-2"></i>
                    <p>Không có báo cáo nào</p>
                </td>
            </tr>
        `;
        return;
    }
    
    const reportsHTML = reports.map(report => {
        const createdDate = new Date(report.created_at).toLocaleString('vi-VN');
        let statusBadge = '';
        
        switch (report.status) {
            case 'pending':
                statusBadge = '<span class="badge bg-warning">Chờ xử lý</span>';
                break;
            case 'resolved':
                statusBadge = '<span class="badge bg-success">Đã xử lý</span>';
                break;
            case 'rejected':
                statusBadge = '<span class="badge bg-danger">Đã từ chối</span>';
                break;
            default:
                statusBadge = '<span class="badge bg-secondary">N/A</span>';
        }
        
        return `
            <tr>
                <td>${report.report_id}</td>
                <td>${report.post_id || 'N/A'}</td>
                <td>${report.reporter_name || 'Unknown'}</td>
                <td>${report.reason || 'N/A'}</td>
                <td>${statusBadge}</td>
                <td>${createdDate}</td>
                <td>
                    <div class="btn-group" role="group">
                        <button class="btn btn-sm btn-info" onclick="viewReport(${report.report_id})" title="Xem chi tiết">
                            <i class="fas fa-eye"></i>
                        </button>
                        ${report.status === 'pending' ? `
                            <button class="btn btn-sm btn-success" onclick="resolveReport(${report.report_id})" title="Giải quyết">
                                <i class="fas fa-check"></i>
                            </button>
                        ` : ''}
                    </div>
                </td>
            </tr>
        `;
    }).join('');
    
    tbody.innerHTML = reportsHTML;
    console.log('Reports table displayed');
}

/**
 * View report details
 */
async function viewReport(reportId) {
    try {
        // Get report details
        const response = await authenticatedFetch(`/api/admin/reports?reportId=${reportId}`);
        const data = await response.json();
        
        if (data.success && data.data.length > 0) {
            const report = data.data[0];
            
            // Show report details in modal or alert
            const details = `
Báo cáo ID: ${report.report_id}
Người báo cáo: ${report.reporter_name}
Bài viết: ${report.post_title || 'N/A'}
Lý do: ${report.reason || 'N/A'}
Mô tả: ${report.description || 'N/A'}
Trạng thái: ${report.status}
Ngày báo cáo: ${new Date(report.created_at).toLocaleString('vi-VN')}
            `;
            
            alert(details);
        }
    } catch (error) {
        console.error('Error viewing report:', error);
        showAlert('Error viewing report details', 'danger');
    }
}

/**
 * Giải quyết report
 */
async function resolveReport(reportId) {
    const action = prompt('Chọn hành động:\n- delete_post: Xóa bài viết\n- warn_user: Cảnh báo người dùng\n- dismiss: Bỏ qua\n\nNhập hành động:');
    
    if (!action || !['delete_post', 'warn_user', 'dismiss'].includes(action)) {
        showAlert('Hành động không hợp lệ', 'warning');
        return;
    }
    
    if (!confirm(`Bạn có chắc chắn muốn ${action === 'delete_post' ? 'xóa bài viết' : action === 'warn_user' ? 'cảnh báo người dùng' : 'bỏ qua'}?`)) {
        return;
    }
    
    try {
        const response = await authenticatedFetch(`/api/admin/reports/${reportId}/resolve`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ action })
        });
        const data = await response.json();
        
        if (data.success) {
            showAlert('Đã xử lý báo cáo thành công!', 'success');
            await loadReportsData();
        } else {
            throw new Error(data.message || 'Failed to resolve report');
        }
    } catch (error) {
        console.error('Error resolving report:', error);
        showAlert('Error resolving report: ' + error.message, 'danger');
    }
}

/**
 * Refresh dashboard
 */
async function refreshDashboard() {
    console.log('Refreshing dashboard...');
    showAlert('Refreshing data...', 'info');
    
    try {
        await Promise.all([
            loadDashboardStats(),
            loadSystemStatus()
        ]);
        
        if (currentSection !== 'overview') {
            await loadSectionData(currentSection);
        }
        
        showAlert('Data refreshed successfully!', 'success');
        console.log('Dashboard refreshed');
    } catch (error) {
        console.error('Error refreshing dashboard:', error);
        showAlert('Error refreshing data', 'danger');
    }
}

/**
 * Export all data
 */
async function exportAllData() {
    try {
        console.log('Exporting all data...');
        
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
            
            showAlert('Data exported successfully!', 'success');
            console.log('All data exported');
        } else {
            throw new Error(data.error || 'Failed to export data');
        }
        
    } catch (error) {
        console.error('Error exporting data:', error);
        showAlert('Error exporting data', 'danger');
    } finally {
        showLoading(false);
    }
}

/**
 * Export report
 */
async function exportReport(type) {
    try {
        console.log('Exporting report:', type);
        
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
            
            showAlert(`Report ${type} exported successfully!`, 'success');
            console.log('Report exported:', type);
        } else {
            throw new Error(data.error || 'Failed to export report');
        }
        
    } catch (error) {
        console.error('Error exporting report:', error);
        showAlert('Error exporting report', 'danger');
    } finally {
        showLoading(false);
    }
}

/**
 * Show detailed stats
 */
function showDetailedStats(type) {
    console.log('Showing detailed stats:', type);
    
    // Can open modal or navigate to details page
    showAlert(`Showing detailed statistics for ${type}`, 'info');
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
    console.log(' Adding new user...');
    showAlert('Chức năng thêm user đang được phát triển', 'info');
}

function editUser(userId) {
    console.log(' Editing user:', userId);
    showAlert('Chức năng chỉnh sửa user đang được phát triển', 'info');
}

function deleteUser(userId) {
    console.log(' Deleting user:', userId);
    if (confirm('Bạn có chắc chắn muốn xóa user này?')) {
        showAlert('Chức năng xóa user đang được phát triển', 'info');
    }
}

/**
 * Ban user
 */
async function banUser(userId) {
    const reason = prompt('Nhập lý do khóa tài khoản (để trống nếu không có):') || 'Vi phạm quy định';
    
    if (reason === null) {
        return; // User cancelled
    }
    
    try {
        const response = await authenticatedFetch(`/api/admin/users/${userId}/ban`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ reason })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showAlert('Đã khóa tài khoản thành công', 'success');
            // Reload users data
            if (currentSection === 'users') {
                await loadUsersData();
            }
        } else {
            throw new Error(data.message || 'Failed to ban user');
        }
    } catch (error) {
        console.error('Error banning user:', error);
        showAlert('Lỗi khi khóa tài khoản: ' + error.message, 'danger');
    }
}

/**
 * Unban user
 */
async function unbanUser(userId) {
    if (!confirm('Bạn có chắc chắn muốn mở khóa tài khoản này?')) {
        return;
    }
    
    try {
        const response = await authenticatedFetch(`/api/admin/users/${userId}/unban`, {
            method: 'POST'
        });
        
        const data = await response.json();
        
        if (data.success) {
            showAlert('Đã mở khóa tài khoản thành công', 'success');
            // Reload users data
            if (currentSection === 'users') {
                await loadUsersData();
            }
        } else {
            throw new Error(data.message || 'Failed to unban user');
        }
    } catch (error) {
        console.error('Error unbanning user:', error);
        showAlert('Lỗi khi mở khóa tài khoản: ' + error.message, 'danger');
    }
}

function addPatient() {
    console.log(' Adding new patient...');
    showAlert('Chức năng thêm bệnh nhân đang được phát triển', 'info');
}

function editPatient(patientId) {
    console.log(' Editing patient:', patientId);
    showAlert('Chức năng chỉnh sửa bệnh nhân đang được phát triển', 'info');
}

function deletePatient(patientId) {
    console.log(' Deleting patient:', patientId);
    if (confirm('Bạn có chắc chắn muốn xóa bệnh nhân này?')) {
        showAlert('Chức năng xóa bệnh nhân đang được phát triển', 'info');
    }
}

function addDoctor() {
    console.log(' Adding new doctor...');
    showAlert('Chức năng thêm bác sĩ đang được phát triển', 'info');
}

function editDoctor(doctorId) {
    console.log(' Editing doctor:', doctorId);
    showAlert('Chức năng chỉnh sửa bác sĩ đang được phát triển', 'info');
}

function deleteDoctor(doctorId) {
    console.log(' Deleting doctor:', doctorId);
    if (confirm('Bạn có chắc chắn muốn xóa bác sĩ này?')) {
        showAlert('Chức năng xóa bác sĩ đang được phát triển', 'info');
    }
}

function viewAppointment(appointmentId) {
    console.log(' Viewing appointment:', appointmentId);
    showAlert('Chức năng xem chi tiết lịch hẹn đang được phát triển', 'info');
}

function editAppointment(appointmentId) {
    console.log(' Editing appointment:', appointmentId);
    showAlert('Chức năng chỉnh sửa lịch hẹn đang được phát triển', 'info');
}

function addDisease() {
    console.log(' Adding new disease...');
    showAlert('Chức năng thêm bệnh đang được phát triển', 'info');
}

function editDisease(diseaseId) {
    console.log(' Editing disease:', diseaseId);
    showAlert('Chức năng chỉnh sửa bệnh đang được phát triển', 'info');
}

function deleteDisease(diseaseId) {
    console.log(' Deleting disease:', diseaseId);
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
window.banUser = banUser;
window.unbanUser = unbanUser;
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
window.loadPendingPosts = loadPendingPosts;
window.loadCommunityReports = loadCommunityReports;
window.loadCommunityStats = loadCommunityStats;
window.approvePost = approvePost;
window.rejectPost = rejectPost;
window.deletePost = deletePost;
window.handleReport = handleReport;
window.viewReport = viewReport;
window.resolveReport = resolveReport;
window.viewPost = viewPost;

/**
 * Community Management Functions
 */

/**
 * Load pending posts for moderation
 */
async function loadPendingPosts() {
    try {
        showLoading(true);
        const token = localStorage.getItem('authToken');
        const response = await fetch('/api/community/posts/pending?limit=50', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (!response.ok) {
            throw new Error('Failed to load pending posts');
        }
        
        const data = await response.json();
        const posts = data.data || [];
        
        let html = '';
        if (posts.length === 0) {
            html = '<div class="alert alert-success"><i class="fas fa-check-circle me-2"></i>Không có bài đăng nào chờ duyệt!</div>';
        } else {
            html = `<div class="alert alert-info"><i class="fas fa-info-circle me-2"></i>Có ${posts.length} bài đăng chờ duyệt</div>`;
            posts.forEach(post => {
                const createdDate = new Date(post.created_at).toLocaleDateString('vi-VN');
                html += `
                    <div class="card mb-3">
                        <div class="card-body">
                            <div class="row">
                                <div class="col-md-8">
                                    <h5 class="card-title">${post.title}</h5>
                                    <p class="card-text text-muted">${post.content.substring(0, 150)}...</p>
                                    <small class="text-muted">
                                        <strong>Tác giả:</strong> ${post.user_name} (${post.user_email})<br>
                                        <strong>Ngày đăng:</strong> ${createdDate}
                                    </small>
                                </div>
                                <div class="col-md-4">
                                    <div class="d-grid gap-2">
                                        <button class="btn btn-success btn-sm" onclick="approvePost(${post.post_id})">
                                            <i class="fas fa-check me-1"></i>Duyệt
                                        </button>
                                        <button class="btn btn-danger btn-sm" onclick="rejectPost(${post.post_id})">
                                            <i class="fas fa-times me-1"></i>Từ chối
                                        </button>
                                        <button class="btn btn-secondary btn-sm" onclick="deletePost(${post.post_id})">
                                            <i class="fas fa-trash me-1"></i>Xóa
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                `;
            });
        }
        
        document.getElementById('pendingPostsList').innerHTML = html;
        showLoading(false);
    } catch (error) {
        console.error('Error loading pending posts:', error);
        showAlert('Lỗi tải bài chờ duyệt: ' + error.message, 'danger');
        showLoading(false);
    }
}

/**
 * Load community reports
 */
async function loadCommunityReports() {
    try {
        showLoading(true);
        const token = localStorage.getItem('authToken');
        const response = await fetch('/api/community/reports/pending?limit=50', {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (!response.ok) {
            throw new Error('Failed to load reports');
        }
        
        const data = await response.json();
        const reports = data.data || [];
        
        document.getElementById('reportCount').innerText = reports.length;
        
        let html = '';
        if (reports.length === 0) {
            html = '<div class="alert alert-success"><i class="fas fa-check-circle me-2"></i>Không có báo cáo nào chờ xử lý!</div>';
        } else {
            reports.forEach(report => {
                const reportedDate = new Date(report.created_at).toLocaleDateString('vi-VN');
                html += `
                    <div class="card mb-3 border-danger">
                        <div class="card-body">
                            <div class="row">
                                <div class="col-md-8">
                                    <h5 class="card-title">
                                        <span class="badge bg-danger">${report.reason}</span>
                                    </h5>
                                    <p><strong>Bài đăng:</strong> ${report.post_title}</p>
                                    <p class="text-muted">${report.post_content.substring(0, 100)}...</p>
                                    <small class="text-muted">
                                        <strong>Báo cáo bởi:</strong> ${report.reported_by_name}<br>
                                        <strong>Ngày báo cáo:</strong> ${reportedDate}
                                    </small>
                                </div>
                                <div class="col-md-4">
                                    <div class="d-grid gap-2">
                                        <button class="btn btn-danger btn-sm" onclick="handleReport(${report.report_id}, 'delete_post')">
                                            <i class="fas fa-trash me-1"></i>Xóa bài
                                        </button>
                                        <button class="btn btn-warning btn-sm" onclick="handleReport(${report.report_id}, 'dismiss')">
                                            <i class="fas fa-times me-1"></i>Bỏ qua
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                `;
            });
        }
        
        document.getElementById('reportsList').innerHTML = html;
        showLoading(false);
    } catch (error) {
        console.error('Error loading reports:', error);
        showAlert('Lỗi tải báo cáo: ' + error.message, 'danger');
        showLoading(false);
    }
}

/**
 * Handle report action
 */
async function handleReport(reportId, action) {
    try {
        const token = localStorage.getItem('authToken');
        const response = await fetch(`/api/community/reports/${reportId}/resolve`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ action })
        });
        
        if (!response.ok) {
            throw new Error('Failed to handle report');
        }
        
        showAlert('Xử lý báo cáo thành công!', 'success');
        loadCommunityReports();
    } catch (error) {
        console.error('Error handling report:', error);
        showAlert('Lỗi xử lý báo cáo: ' + error.message, 'danger');
    }
}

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

/**
 * Xử lý đăng xuất
 */
function handleLogout(event) {
    console.log(' handleLogout called!', event);
    event.preventDefault();
    event.stopPropagation();
    
    // Confirm trước khi đăng xuất
    if (confirm('Bạn có chắc chắn muốn đăng xuất?')) {
        console.log(' Logging out confirmed...');
        
        // Xóa thông tin đăng nhập
        localStorage.removeItem('authToken');
        localStorage.removeItem('userData');
        
        console.log(' Tokens cleared, redirecting...');
        
        // Hiển thị thông báo
        alert('Đã đăng xuất thành công!');
        
        // Chuyển hướng về trang đăng nhập
        window.location.href = 'index.html';
    } else {
        console.log(' Logout cancelled by user');
    }
}
