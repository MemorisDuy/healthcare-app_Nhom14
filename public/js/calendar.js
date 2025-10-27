/**
 * CALENDAR.JS - Xử lý logic cho trang quản lý lịch hẹn
 * Tác giả: Nguyễn Ngọc Duy
 * Chức năng: Quản lý lịch hẹn, đặt lịch, xem chi tiết, hủy lịch
 */

// Biến global để lưu trữ dữ liệu
let appointments = [];
let doctors = [];
let currentAppointment = null;

// Khởi tạo khi trang được tải
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 Khởi tạo trang Calendar...');
    
    // Kiểm tra authentication
    checkAuthentication();
    
    // Load dữ liệu ban đầu
    loadInitialData();
    
    // Setup event listeners
    setupEventListeners();
    
    // Load appointments
    loadAppointments();
    
    console.log('✅ Calendar page initialized successfully');
});
function initializeCalendar() {
    console.log("📅 initializeCalendar() called — Khởi tạo trang lịch hẹn");

    // Nếu muốn có gì đó chạy lúc mở trang, ví dụ:
    checkAuthentication();
    loadInitialData();
    setupEventListeners();
    loadAppointments();
}

/**
 * Kiểm tra authentication và redirect nếu cần
 */
function checkAuthentication() {
    // Sử dụng function từ auth.js
    if (typeof isAuthenticated === 'function' && !isAuthenticated()) {
        console.warn('No authentication found, redirecting to login');
        window.location.href = 'index.html';
        return;
    }
    
    // Lấy token đúng cách
    const token = localStorage.getItem('authToken');
    
    if (!token) {
        console.warn('No authentication token found, redirecting to login');
        window.location.href = 'index.html';
        return;
    }
    
    // Cập nhật tên user trên navbar
    const userData = localStorage.getItem('userData');
    if (userData) {
        try {
            const user = JSON.parse(userData);
            const userDisplayName = document.getElementById('userDisplayName');
            if (userDisplayName) {
                userDisplayName.textContent = user.name || user.username;
            }
            
            // Gán biến để không lỗi
            const userName = user.name || user.username || 'Người dùng';
            const userRole = user.role || 'unknown';
            console.log(`✅ User authenticated: ${userName} (${userRole})`);
        } catch (error) {
            console.error('Error parsing user data:', error);
        }
    }
}

/**
 * Load dữ liệu ban đầu
 */
async function loadInitialData() {
    try {
        console.log('📊 Loading initial data...');
        
        // Load doctors và appointments song song
        await Promise.all([
            loadDoctors(),
            loadAppointmentStats()
        ]);
        
        console.log('✅ Initial data loaded successfully');
    } catch (error) {
        console.error('❌ Error loading initial data:', error);
        showAlert('Lỗi khi tải dữ liệu ban đầu', 'danger');
    }
}

/**
 * Load danh sách bác sĩ
 */
async function loadDoctors() {
    try {
        console.log('👨‍⚕️ Loading doctors...');
        
        // ✅ SỬA: /api/doctors → /api/calendar/doctors
        const response = await authenticatedFetch('/api/calendar/doctors');
        const data = await response.json();
        
        console.log('API Response:', data);
        
        if (data.success) {
            // ✅ SỬA: Xử lý cấu trúc response mới
            doctors = data.data.doctors || [];
            populateDoctorSelect();
            console.log(`✅ Loaded ${doctors.length} doctors`);
        } else {
            throw new Error(data.error || 'Failed to load doctors');
        }
    } catch (error) {
        console.error('❌ Error loading doctors:', error);
        showAlert('Không thể tải danh sách bác sĩ', 'warning');
    }
}

/**
 * Populate doctor select dropdown
 */
function populateDoctorSelect() {
    const doctorSelect = document.getElementById('doctorSelect');
    if (!doctorSelect) return;
    
    // Clear existing options
    doctorSelect.innerHTML = '<option value="">Chọn bác sĩ</option>';
    
    // Add doctor options
    doctors.forEach(doctor => {
        const option = document.createElement('option');
        option.value = doctor.doctor_id;
        option.textContent = `${doctor.name} - ${doctor.specialization}`;
        doctorSelect.appendChild(option);
    });
    
    console.log(`✅ Populated doctor select with ${doctors.length} options`);
}

/**
 * Load thống kê lịch hẹn
 */
async function loadAppointmentStats() {
    try {
        console.log('📈 Loading appointment stats...');
        
        // ✅ SỬA: /api/appointments/stats → /api/calendar/stats
        const response = await authenticatedFetch('/api/calendar/stats');
        const data = await response.json();
        
        if (data.success) {
            updateStatsCards(data.data);
            console.log('✅ Appointment stats loaded');
        } else {
            throw new Error(data.error || 'Failed to load stats');
        }
    } catch (error) {
        console.error('❌ Error loading appointment stats:', error);
        // Không hiển thị alert cho stats vì không quan trọng lắm
    }
}

/**
 * Cập nhật các thẻ thống kê
 */
function updateStatsCards(stats) {
    console.log('=== UPDATE STATS CARDS ===');
    console.log('Stats data:', stats);
    
    const elements = {
        totalAppointments: document.getElementById('totalAppointments'),
        confirmedAppointments: document.getElementById('confirmedAppointments'),
        pendingAppointments: document.getElementById('pendingAppointments'),
        cancelledAppointments: document.getElementById('cancelledAppointments')
    };
    
    // Cập nhật từng thẻ
    if (elements.totalAppointments) {
        elements.totalAppointments.textContent = stats.total || 0;
        console.log('Total:', stats.total);
    }
    if (elements.confirmedAppointments) {
        elements.confirmedAppointments.textContent = stats.confirmed || 0;
        console.log('Confirmed:', stats.confirmed);
    }
    if (elements.pendingAppointments) {
        elements.pendingAppointments.textContent = stats.pending || 0;
        console.log('Pending:', stats.pending);
    }
    if (elements.cancelledAppointments) {
        elements.cancelledAppointments.textContent = stats.cancelled || 0;
        console.log('Cancelled:', stats.cancelled);
    }
    
    console.log('✅ Stats cards updated');
}

/**
 * Load danh sách lịch hẹn
 */
async function loadAppointments() {
    try {
        console.log('📅 Loading appointments...');
        
        // ✅ SỬA: /api/appointments → /api/calendar
        const response = await authenticatedFetch('/api/calendar');
        const data = await response.json();
        
        if (data.success) {
            appointments = data.data.appointments || [];
            displayAppointments(appointments);
            console.log(`✅ Loaded ${appointments.length} appointments`);
        } else {
            throw new Error(data.error || 'Failed to load appointments');
        }
    } catch (error) {
        console.error('❌ Error loading appointments:', error);
        showAlert('Không thể tải danh sách lịch hẹn', 'danger');
    }
}

/**
 * Hiển thị danh sách lịch hẹn
 */
function displayAppointments(appointmentsList) {
    const appointmentsListElement = document.getElementById('appointmentsList');
    if (!appointmentsListElement) return;
    
    if (appointmentsList.length === 0) {
        appointmentsListElement.innerHTML = `
            <div class="text-center text-muted py-4">
                <i class="fas fa-calendar-times fa-3x mb-3"></i>
                <h5>Chưa có lịch hẹn nào</h5>
                <p>Hãy đặt lịch hẹn đầu tiên của bạn!</p>
                <button class="btn btn-primary" data-bs-toggle="modal" data-bs-target="#appointmentModal">
                    <i class="fas fa-plus me-1"></i>Đặt lịch hẹn
                </button>
            </div>
        `;
        return;
    }
    
    // Tạo HTML cho danh sách lịch hẹn
    const appointmentsHTML = appointmentsList.map(appointment => {
        const statusBadge = getStatusBadge(appointment.status);
        const dateTime = new Date(appointment.date_time);
        const formattedDate = dateTime.toLocaleDateString('vi-VN');
        const formattedTime = dateTime.toLocaleTimeString('vi-VN', { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
        
        return `
            <div class="appointment-card border rounded p-3 mb-3" data-appointment-id="${appointment.appointment_id}">
                <div class="row align-items-center">
                    <div class="col-md-8">
                        <div class="d-flex align-items-center mb-2">
                            <i class="fas fa-user-md text-primary me-2"></i>
                            <strong>${appointment.doctor_name}</strong>
                            <span class="badge bg-secondary ms-2">${appointment.specialization}</span>
                        </div>
                        <div class="d-flex align-items-center mb-2">
                            <i class="fas fa-calendar text-info me-2"></i>
                            <span>${formattedDate} lúc ${formattedTime}</span>
                        </div>
                        ${appointment.notes ? `
                            <div class="d-flex align-items-start">
                                <i class="fas fa-sticky-note text-warning me-2 mt-1"></i>
                                <span class="text-muted">${appointment.notes}</span>
                            </div>
                        ` : ''}
                    </div>
                    <div class="col-md-4 text-end">
                        <div class="mb-2">
                            ${statusBadge}
                        </div>
                        <div class="btn-group">
                            <button class="btn btn-sm btn-outline-primary" onclick="viewAppointmentDetail(${appointment.appointment_id})">
                                <i class="fas fa-eye"></i>
                            </button>
                            ${appointment.status === 'pending' ? `
                                <button class="btn btn-sm btn-outline-warning" onclick="cancelAppointment(${appointment.appointment_id})">
                                    <i class="fas fa-times"></i>
                                </button>
                            ` : ''}
                        </div>
                    </div>
                </div>
            </div>
        `;
    }).join('');
    
    appointmentsListElement.innerHTML = appointmentsHTML;
    console.log('✅ Appointments displayed');
}

/**
 * Tạo badge trạng thái
 */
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
 * Setup event listeners
 */
function setupEventListeners() {
    console.log('🎧 Setting up event listeners...');
    
    // Appointment form submission
    const appointmentForm = document.getElementById('appointmentForm');
    if (appointmentForm) {
        appointmentForm.addEventListener('submit', handleAppointmentSubmit);
    }
    
    // Submit button click
    const submitButton = document.getElementById('submitAppointment');
    if (submitButton) {
        submitButton.addEventListener('click', handleAppointmentSubmit);
    }
    
    // Status filter change
    const statusFilters = document.querySelectorAll('input[name="statusFilter"]');
    statusFilters.forEach(filter => {
        filter.addEventListener('change', handleStatusFilter);
    });
    
    // Date input change
    const appointmentDate = document.getElementById('appointmentDate');
    if (appointmentDate) {
        appointmentDate.addEventListener('change', handleDateChange);
    }
    
    // Doctor select change
    const doctorSelect = document.getElementById('doctorSelect');
    if (doctorSelect) {
        doctorSelect.addEventListener('change', handleDoctorChange);
    }
    
    console.log('✅ Event listeners setup complete');
}


// Xử lý submit form đặt lịch hẹn
async function handleAppointmentSubmit(event) {
    event && event.preventDefault && event.preventDefault();
    
    try {
        console.log('📝 Submitting appointment form...');

        // Lấy dữ liệu từ form (chú ý field names phải match backend)
        const formData = {
            doctor_id: document.getElementById('doctorSelect') ? document.getElementById('doctorSelect').value : '',
            appointment_date: document.getElementById('appointmentDate') ? document.getElementById('appointmentDate').value : '',
            appointment_time: document.getElementById('appointmentTime') ? document.getElementById('appointmentTime').value : '',
            duration: document.getElementById('appointmentDuration') ? document.getElementById('appointmentDuration').value : '',
            notes: document.getElementById('appointmentNotes') ? document.getElementById('appointmentNotes').value : '',
            email_reminder: document.getElementById('emailReminder') ? document.getElementById('emailReminder').checked : false
        };

        // Debug: log payload trước khi gửi
        console.log('📤 Appointment payload:', formData);

        // Validate form (hàm bên dưới)
        if (!validateAppointmentForm(formData)) {
            return;
        }

        showLoading(true);

        // Gửi yêu cầu tới API (authenticatedFetch sẽ đính token)
        const response = await authenticatedFetch('/api/calendar', {
            method: 'POST',
            body: JSON.stringify(formData)
        });

        const data = await response.json();

        if (data.success) {
            showAlert('Đặt lịch hẹn thành công!', 'success');

            // Đóng modal nếu có
            const modalEl = document.getElementById('appointmentModal');
            const modal = modalEl ? bootstrap.Modal.getInstance(modalEl) : null;
            if (modal) modal.hide();

            // Reset form
            const form = document.getElementById('appointmentForm');
            if (form) form.reset();

            // Reload data
            await loadAppointments();
            await loadAppointmentStats();

            console.log('✅ Appointment created successfully', data);
        } else {
            // Nếu backend trả message cụ thể thì hiển thị
            const errMsg = data.error || data.message || 'Failed to create appointment';
            throw new Error(errMsg);
        }
    } catch (error) {
        console.error('❌ Error creating appointment:', error);
        showAlert(`Lỗi khi đặt lịch hẹn: ${error.message}`, 'danger');
    } finally {
        showLoading(false);
    }
}

// Validate appointment form (sử dụng cùng keys)
function validateAppointmentForm(formData) {
    const errors = [];

    if (!formData.doctor_id) {
        errors.push('Vui lòng chọn bác sĩ');
    }

    if (!formData.appointment_date) {
        errors.push('Vui lòng chọn ngày hẹn');
    }

    if (!formData.appointment_time) {
        errors.push('Vui lòng chọn giờ hẹn');
    }

    // Nếu ngày/giờ hợp lệ, kiểm tra không phải quá khứ
    if (formData.appointment_date && formData.appointment_time) {
        // tạo dạng ISO: YYYY-MM-DDTHH:mm
        const selectedDate = new Date(`${formData.appointment_date}T${formData.appointment_time}`);
        const now = new Date();

        if (isNaN(selectedDate.getTime())) {
            errors.push('Ngày hoặc giờ không hợp lệ');
        } else if (selectedDate <= now) {
            errors.push('Thời gian hẹn phải trong tương lai');
        }
    }

    if (errors.length > 0) {
        showAlert(errors.join('<br>'), 'warning');
        return false;
    }

    return true;
}


/**
 * Xử lý thay đổi bộ lọc trạng thái
 */
function handleStatusFilter(event) {
    const status = event.target.value;
    console.log(`🔍 Filtering appointments by status: ${status}`);
    
    let filteredAppointments = appointments;
    
    if (status !== 'all') {
        filteredAppointments = appointments.filter(apt => apt.status === status);
    }
    
    displayAppointments(filteredAppointments);
    console.log(`✅ Filtered to ${filteredAppointments.length} appointments`);
}

/**
 * Xử lý thay đổi ngày
 */
function handleDateChange(event) {
    const selectedDate = event.target.value;
    console.log(`📅 Date changed to: ${selectedDate}`);
    
    // Có thể load available time slots cho ngày được chọn
    // loadAvailableTimeSlots(selectedDate);
}

/**
 * Xử lý thay đổi bác sĩ
 */
function handleDoctorChange(event) {
    const doctorId = event.target.value;
    console.log(`👨‍⚕️ Doctor changed to: ${doctorId}`);
    
    // Có thể load available time slots cho bác sĩ được chọn
    // loadAvailableTimeSlots(null, doctorId);
}

/**
 * Xem chi tiết lịch hẹn
 */
async function viewAppointmentDetail(appointmentId) {
    try {
        console.log(`👁️ Viewing appointment detail: ${appointmentId}`);
        
        const appointment = appointments.find(apt => apt.appointment_id === appointmentId);
        if (!appointment) {
            throw new Error('Không tìm thấy lịch hẹn');
        }
        
        currentAppointment = appointment;
        
        // Hiển thị modal chi tiết
        const modal = new bootstrap.Modal(document.getElementById('appointmentDetailModal'));
        const content = document.getElementById('appointmentDetailContent');
        
        const dateTime = new Date(appointment.date_time);
        const formattedDate = dateTime.toLocaleDateString('vi-VN');
        const formattedTime = dateTime.toLocaleTimeString('vi-VN', { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
        
        content.innerHTML = `
            <div class="row">
                <div class="col-md-6">
                    <h6><i class="fas fa-user-md me-2"></i>Bác sĩ</h6>
                    <p><strong>${appointment.doctor_name}</strong><br>
                    <span class="text-muted">${appointment.specialization}</span></p>
                </div>
                <div class="col-md-6">
                    <h6><i class="fas fa-calendar me-2"></i>Thời gian</h6>
                    <p><strong>${formattedDate}</strong><br>
                    <span class="text-muted">${formattedTime}</span></p>
                </div>
            </div>
            <div class="row">
                <div class="col-md-6">
                    <h6><i class="fas fa-info-circle me-2"></i>Trạng thái</h6>
                    <p>${getStatusBadge(appointment.status)}</p>
                </div>
                <div class="col-md-6">
                    <h6><i class="fas fa-clock me-2"></i>Thời gian dự kiến</h6>
                    <p>${appointment.duration || 60} phút</p>
                </div>
            </div>
            ${appointment.notes ? `
                <div class="row">
                    <div class="col-12">
                        <h6><i class="fas fa-sticky-note me-2"></i>Ghi chú</h6>
                        <p class="text-muted">${appointment.notes}</p>
                    </div>
                </div>
            ` : ''}
        `;
        
        // Hiển thị các nút action
        const cancelBtn = document.getElementById('cancelAppointmentBtn');
        const confirmBtn = document.getElementById('confirmAppointmentBtn');
        
        if (appointment.status === 'pending') {
            cancelBtn.style.display = 'inline-block';
            cancelBtn.onclick = () => cancelAppointment(appointmentId);
        } else {
            cancelBtn.style.display = 'none';
        }
        
        confirmBtn.style.display = 'none';
        
        modal.show();
        console.log('✅ Appointment detail modal shown');
        
    } catch (error) {
        console.error('❌ Error viewing appointment detail:', error);
        showAlert('Không thể xem chi tiết lịch hẹn', 'danger');
    }
}

async function cancelAppointment(appointmentId) {
  try {
    console.log(`❌ Cancelling appointment: ${appointmentId}`);
    
    // ✅ SweetAlert2 - Đẹp và hiện đại
    const result = await Swal.fire({
      title: 'Xác nhận hủy lịch hẹn',
      text: 'Bạn có chắc chắn muốn hủy lịch hẹn này?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Có, hủy lịch!',
      cancelButtonText: 'Không'
    });
    
    if (!result.isConfirmed) {
      return;
    }
    
    showLoading(true);
    
    const response = await authenticatedFetch(`/api/calendar/${appointmentId}/cancel`, {
      method: 'PUT'
    });
    
    const data = await response.json();
    
    if (data.success) {
      // ✅ Thông báo thành công
      Swal.fire({
        title: 'Thành công!',
        text: 'Lịch hẹn đã được hủy',
        icon: 'success',
        timer: 2000
      });
      
      // Đóng modal
      const modal = bootstrap.Modal.getInstance(document.getElementById('appointmentDetailModal'));
      if (modal) {
        modal.hide();
      }
      
      // Reload data
      await loadAppointments();
      await loadAppointmentStats();
    } else {
      throw new Error(data.error || 'Failed to cancel appointment');
    }
    
  } catch (error) {
    console.error('❌ Error:', error);
    Swal.fire({
      title: 'Lỗi!',
      text: `Lỗi khi hủy lịch hẹn: ${error.message}`,
      icon: 'error'
    });
  } finally {
    showLoading(false);
  }
}

/**
 * Refresh appointments
 */
async function refreshAppointments() {
    console.log('🔄 Refreshing appointments...');
    showAlert('Đang làm mới dữ liệu...', 'info');
    
    try {
        await Promise.all([
            loadAppointments(),
            loadAppointmentStats(),
            loadDoctors()
        ]);
        
        showAlert('Làm mới dữ liệu thành công!', 'success');
        console.log('✅ Appointments refreshed');
    } catch (error) {
        console.error('❌ Error refreshing appointments:', error);
        showAlert('Lỗi khi làm mới dữ liệu', 'danger');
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
window.viewAppointmentDetail = viewAppointmentDetail;
window.cancelAppointment = cancelAppointment;
window.refreshAppointments = refreshAppointments;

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