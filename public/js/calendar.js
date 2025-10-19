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
    let userName = 'Unknown';
    let userRole = 'Unknown';
    
    if (userData) {
        try {
            const user = JSON.parse(userData);
            userName = user.name || user.username || 'Unknown';
            userRole = user.role || 'Unknown';
            
            const userDisplayName = document.getElementById('userDisplayName');
            if (userDisplayName) {
                userDisplayName.textContent = userName;
            }
            
            // Điều chỉnh giao diện dựa trên role
            adjustUIForUserRole(userRole);
        } catch (error) {
            console.error('Error parsing user data:', error);
        }
    }
    
    console.log(`✅ User authenticated: ${userName} (${userRole})`);
}

/**
 * Điều chỉnh giao diện dựa trên role của user
 */
function adjustUIForUserRole(role) {
    console.log(`🎨 Adjusting UI for role: ${role}`);
    
    // Nếu là bệnh nhân, ẩn các chức năng chỉ dành cho bác sĩ
    if (role === 'patient') {
        // Ẩn tab "Chờ xác nhận" trong filter (tab này để bác sĩ xem lịch cần duyệt)
        // Bệnh nhân chỉ cần biết lịch của mình: Tất cả, Đã xác nhận, Đã hủy
        const pendingFilter = document.getElementById('pending');
        if (pendingFilter && pendingFilter.parentElement) {
            // Không ẩn hoàn toàn vì bệnh nhân cũng cần xem lịch pending của mình
            // Nhưng đổi label cho rõ ràng hơn
            const pendingLabel = document.querySelector('label[for="pending"]');
            if (pendingLabel) {
                pendingLabel.innerHTML = 'Chờ bác sĩ duyệt';
            }
        }
        
        console.log('✅ UI adjusted for patient role');
    } else if (role === 'doctor' || role === 'admin') {
        // Bác sĩ/Admin thấy đầy đủ chức năng
        console.log('✅ UI adjusted for doctor/admin role');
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
        console.log('Token:', localStorage.getItem('authToken') ? 'exists' : 'missing');
        
        const response = await authenticatedFetch('/api/calendar/doctors');
        console.log('Response status:', response.status);
        
        const data = await response.json();
        console.log('Response data:', data);
        
        if (data.success) {
            doctors = data.data || [];
            console.log(`Got ${doctors.length} doctors:`, doctors);
            populateDoctorSelect();
            console.log(`✅ Loaded ${doctors.length} doctors`);
        } else {
            throw new Error(data.error || 'Failed to load doctors');
        }
    } catch (error) {
        console.error('❌ Error loading doctors:', error);
        console.error('Error details:', error.message, error.stack);
        showAlert('Không thể tải danh sách bác sĩ: ' + error.message, 'warning');
        // Fallback: tạo dropdown trống
        doctors = [];
        populateDoctorSelect();
    }
}

/**
 * Populate doctor select dropdown
 */
function populateDoctorSelect() {
    console.log('📝 Populating doctor select with', doctors.length, 'doctors');
    
    const doctorSelect = document.getElementById('doctorSelect');
    if (!doctorSelect) {
        console.error('❌ doctorSelect element not found!');
        return;
    }
    
    console.log('✅ Found doctorSelect element');
    
    // Clear existing options
    doctorSelect.innerHTML = '<option value="">Chọn bác sĩ theo chuyên khoa</option>';
    
    if (doctors.length === 0) {
        console.warn('⚠️ No doctors to display');
        return;
    }
    
    // Nhóm bác sĩ theo chuyên khoa
    const doctorsBySpecialty = {};
    doctors.forEach(doctor => {
        const specialty = doctor.specialization || 'Khác';
        if (!doctorsBySpecialty[specialty]) {
            doctorsBySpecialty[specialty] = [];
        }
        doctorsBySpecialty[specialty].push(doctor);
    });
    
    console.log('Doctors by specialty:', doctorsBySpecialty);
    
    // Sắp xếp chuyên khoa theo alphabet
    const specialties = Object.keys(doctorsBySpecialty).sort();
    console.log('Specialties:', specialties);
    
    // Tạo optgroup cho từng chuyên khoa
    specialties.forEach(specialty => {
        const optgroup = document.createElement('optgroup');
        optgroup.label = `🏥 ${specialty}`;
        
        // Sắp xếp bác sĩ trong chuyên khoa theo tên
        doctorsBySpecialty[specialty].sort((a, b) => a.name.localeCompare(b.name));
        
        doctorsBySpecialty[specialty].forEach(doctor => {
            const option = document.createElement('option');
            option.value = doctor.doctor_id;
            
            // Debug: Kiểm tra doctor data
            console.log('Doctor:', doctor.name, 'Address:', doctor.address);
            
            // Hiển thị tên, SĐT và địa chỉ (lấy địa điểm đầu tiên nếu có nhiều)
            let displayText = `${doctor.name} - ${doctor.contact || 'Chưa có SĐT'}`;
            if (doctor.address) {
                const locations = doctor.address.split('|').map(loc => loc.trim()).filter(loc => loc);
                if (locations.length > 0) {
                    // Lấy tên ngắn gọn của địa điểm đầu tiên
                    const firstLocation = locations[0].split('-')[0].trim();
                    displayText += ` | 📍 ${firstLocation}`;
                    if (locations.length > 1) {
                        displayText += ` (+${locations.length - 1} địa điểm)`;
                    }
                }
            }
            
            option.textContent = displayText;
            optgroup.appendChild(option);
        });
        
        doctorSelect.appendChild(optgroup);
    });
    
    console.log(`✅ Populated doctor select with ${doctors.length} doctors in ${specialties.length} specialties`);
}

/**
 * Load thống kê lịch hẹn
 */
async function loadAppointmentStats() {
    try {
        console.log('📈 Loading appointment stats...');
        
        const response = await authenticatedFetch('/api/calendar/appointments/stats');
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
    const elements = {
        totalAppointments: document.getElementById('totalAppointments'),
        confirmedAppointments: document.getElementById('confirmedAppointments'),
        pendingAppointments: document.getElementById('pendingAppointments'),
        cancelledAppointments: document.getElementById('cancelledAppointments')
    };
    
    // Cập nhật từng thẻ
    if (elements.totalAppointments) {
        elements.totalAppointments.textContent = stats.total || 0;
    }
    if (elements.confirmedAppointments) {
        elements.confirmedAppointments.textContent = stats.confirmed || 0;
    }
    if (elements.pendingAppointments) {
        elements.pendingAppointments.textContent = stats.pending || 0;
    }
    if (elements.cancelledAppointments) {
        elements.cancelledAppointments.textContent = stats.cancelled || 0;
    }
    
    console.log('✅ Stats cards updated');
}

/**
 * Load danh sách lịch hẹn
 */
async function loadAppointments() {
    try {
        console.log('📅 Loading appointments...');
        
        const response = await authenticatedFetch('/api/calendar/appointments');
        const data = await response.json();
        
        if (data.success) {
            appointments = data.data;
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
    
    // Lấy role của user
    const userData = localStorage.getItem('userData');
    let userRole = 'patient';
    if (userData) {
        try {
            const user = JSON.parse(userData);
            userRole = user.role || 'patient';
        } catch (error) {
            console.error('Error parsing user data:', error);
        }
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
        
        // Tạo description cho bệnh nhân về trạng thái
        let statusDescription = '';
        if (userRole === 'patient' && appointment.status === 'pending') {
            statusDescription = '<small class="text-muted d-block mt-1"><i class="fas fa-info-circle"></i> Chờ bác sĩ xác nhận</small>';
        } else if (userRole === 'patient' && appointment.status === 'confirmed') {
            statusDescription = '<small class="text-success d-block mt-1"><i class="fas fa-check-circle"></i> Bạn có thể đến khám</small>';
        }
        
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
                            ${statusDescription}
                        </div>
                        <div class="btn-group">
                            <button class="btn btn-sm btn-outline-primary" onclick="viewAppointmentDetail(${appointment.appointment_id})" title="Xem chi tiết">
                                <i class="fas fa-eye"></i> Xem
                            </button>
                            ${appointment.status === 'pending' ? `
                                <button class="btn btn-sm btn-outline-danger" onclick="cancelAppointment(${appointment.appointment_id})" title="Hủy lịch hẹn">
                                    <i class="fas fa-times"></i> Hủy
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

/**
 * Xử lý submit form đặt lịch hẹn
 */
async function handleAppointmentSubmit(event) {
    event.preventDefault();
    
    try {
        console.log('📝 Submitting appointment form...');
        
        // Lấy dữ liệu từ form
        const locationSelect = document.getElementById('locationSelect');
        const selectedLocation = locationSelect.value || locationSelect.options[0]?.value || '';
        
        const formData = {
            doctor_id: document.getElementById('doctorSelect').value,
            date: document.getElementById('appointmentDate').value,
            time: document.getElementById('appointmentTime').value,
            duration: document.getElementById('appointmentDuration').value,
            notes: document.getElementById('appointmentNotes').value,
            location: selectedLocation, // Địa điểm khám đã chọn
            // THÔNG TIN LIÊN HỆ BỆNH NHÂN
            patient_email: document.getElementById('patientEmail').value,
            patient_phone: document.getElementById('patientPhone').value
        };
        
        console.log('📧 Patient contact info:', {
            email: formData.patient_email,
            phone: formData.patient_phone
        });
        
        // Validate form
        if (!validateAppointmentForm(formData)) {
            return;
        }
        
        // Show loading
        showLoading(true);
        
        // Gửi request
        const response = await authenticatedFetch('/api/calendar', {
            method: 'POST',
            body: JSON.stringify(formData)
        });
        
        const data = await response.json();
        
        if (data.success) {
            showAlert('Đặt lịch hẹn thành công!', 'success');
            
            // Đóng modal
            const modal = bootstrap.Modal.getInstance(document.getElementById('appointmentModal'));
            if (modal) {
                modal.hide();
            }
            
            // Reset form
            document.getElementById('appointmentForm').reset();
            
            // Reload appointments
            await loadAppointments();
            await loadAppointmentStats();
            
            console.log('✅ Appointment created successfully');
        } else {
            throw new Error(data.error || 'Failed to create appointment');
        }
        
    } catch (error) {
        console.error('❌ Error creating appointment:', error);
        showAlert(`Lỗi khi đặt lịch hẹn: ${error.message}`, 'danger');
    } finally {
        showLoading(false);
    }
}

/**
 * Validate appointment form
 */
function validateAppointmentForm(formData) {
    const errors = [];
    
    if (!formData.doctor_id) {
        errors.push('Vui lòng chọn bác sĩ');
    }
    
    if (!formData.date) {
        errors.push('Vui lòng chọn ngày hẹn');
    }
    
    if (!formData.time) {
        errors.push('Vui lòng chọn giờ hẹn');
    }
    
    // Validate patient email
    if (!formData.patient_email) {
        errors.push('Vui lòng nhập email của bạn');
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.patient_email)) {
        errors.push('Email không hợp lệ');
    }
    
    // Validate patient phone
    if (!formData.patient_phone) {
        errors.push('Vui lòng nhập số điện thoại');
    } else if (!/^[0-9]{10,11}$/.test(formData.patient_phone)) {
        errors.push('Số điện thoại phải có 10-11 chữ số');
    }
    
    // Kiểm tra ngày không được trong quá khứ
    const selectedDate = new Date(`${formData.date}T${formData.time}`);
    const now = new Date();
    
    if (selectedDate <= now) {
        errors.push('Thời gian hẹn phải trong tương lai');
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
    
    // Hiển thị dropdown chọn địa điểm khám
    const locationContainer = document.getElementById('locationSelectContainer');
    const locationSelect = document.getElementById('locationSelect');
    
    if (!doctorId) {
        // Nếu không chọn bác sĩ, ẩn dropdown location
        locationContainer.style.display = 'none';
        locationSelect.innerHTML = '<option value="">-- Chọn địa điểm --</option>';
        return;
    }
    
    // Tìm bác sĩ được chọn
    const selectedDoctor = doctors.find(d => d.doctor_id == doctorId);
    if (!selectedDoctor || !selectedDoctor.address) {
        locationContainer.style.display = 'none';
        return;
    }
    
    // Parse địa chỉ (ngăn cách bởi |)
    const locations = selectedDoctor.address.split('|').map(loc => loc.trim()).filter(loc => loc);
    
    if (locations.length === 0) {
        locationContainer.style.display = 'none';
        return;
    }
    
    // Nếu chỉ có 1 địa điểm, tự động chọn và ẩn dropdown
    if (locations.length === 1) {
        locationSelect.innerHTML = `<option value="${locations[0]}" selected>${locations[0]}</option>`;
        locationContainer.style.display = 'none';
        return;
    }
    
    // Nhiều địa điểm: hiển thị dropdown để chọn
    locationSelect.innerHTML = '<option value="">-- Chọn địa điểm --</option>';
    locations.forEach((location, index) => {
        const option = document.createElement('option');
        option.value = location;
        option.textContent = location;
        locationSelect.appendChild(option);
    });
    
    locationContainer.style.display = 'block';
    console.log(`📍 Loaded ${locations.length} locations for doctor ${selectedDoctor.name}`);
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
        
        // Hiển thị thông tin đầy đủ, đặc biệt khi đã xác nhận
        const isConfirmed = appointment.status === 'confirmed';
        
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
            ${appointment.location || appointment.doctor_address ? `
                <div class="row">
                    <div class="col-12">
                        <h6><i class="fas fa-map-marker-alt me-2"></i>Địa chỉ khám bệnh</h6>
                        <p><strong class="text-primary">${appointment.location || appointment.doctor_address}</strong></p>
                        ${appointment.location ? '<small class="text-muted"><i class="fas fa-check-circle text-success me-1"></i>Địa điểm bạn đã chọn</small>' : ''}
                    </div>
                </div>
            ` : ''}
            ${appointment.doctor_contact ? `
                <div class="row">
                    <div class="col-12">
                        <h6><i class="fas fa-phone me-2"></i>Liên hệ bác sĩ</h6>
                        <p>${appointment.doctor_contact}</p>
                    </div>
                </div>
            ` : ''}
            ${appointment.notes ? `
                <div class="row">
                    <div class="col-12">
                        <h6><i class="fas fa-sticky-note me-2"></i>Ghi chú</h6>
                        <p class="text-muted">${appointment.notes}</p>
                    </div>
                </div>
            ` : ''}
            ${isConfirmed ? `
                <div class="alert alert-warning border-warning mt-3" role="alert">
                    <h6 class="alert-heading"><i class="fas fa-exclamation-triangle me-2"></i>Lưu ý quan trọng</h6>
                    <ul class="mb-0 ps-3">
                        <li><strong>Đến trước 15 phút</strong> để làm thủ tục khám bệnh</li>
                        <li>Mang theo <strong>CMND/CCCD</strong> và <strong>thẻ BHYT</strong> (nếu có)</li>
                        <li>Chuẩn bị danh sách <strong>triệu chứng</strong> và <strong>câu hỏi</strong> muốn hỏi bác sĩ</li>
                        <li>Mang theo <strong>kết quả xét nghiệm cũ</strong> (nếu có)</li>
                        <li>Nếu cần <strong>hủy/đổi lịch</strong>, vui lòng thông báo trước <strong>24 giờ</strong></li>
                    </ul>
                </div>
            ` : ''}
        `;
        
        // Hiển thị các nút action dựa trên role và trạng thái
        const deleteBtn = document.getElementById('deleteAppointmentBtn');
        const cancelBtn = document.getElementById('cancelAppointmentBtn');
        const confirmBtn = document.getElementById('confirmAppointmentBtn');
        
        // Lấy role của user
        const userData = localStorage.getItem('userData');
        let userRole = 'patient';
        if (userData) {
            try {
                const user = JSON.parse(userData);
                userRole = user.role || 'patient';
                console.log('🔍 DEBUG - User role:', userRole);
                console.log('🔍 DEBUG - Appointment status:', appointment.status);
            } catch (error) {
                console.error('Error parsing user data:', error);
            }
        }
        
        const isDoctor = userRole === 'doctor' || userRole === 'admin';
        const isPatient = userRole === 'patient';
        
        // Nút XÓA:
        // - Bệnh nhân: Chỉ hiển thị nếu lịch ĐÃ HỦY
        // - Bác sĩ/Admin: Hiển thị với mọi lịch hẹn
        if ((isPatient && appointment.status === 'cancelled') || isDoctor) {
            deleteBtn.style.display = 'inline-block';
            deleteBtn.classList.remove('d-none');
            deleteBtn.onclick = () => deleteAppointmentAction(appointmentId);
            console.log('✅ Showing delete button');
        } else {
            deleteBtn.style.display = 'none';
            deleteBtn.classList.add('d-none');
            console.log('❌ Hiding delete button');
        }
        
        // Nút HỦY: Chỉ hiển thị khi status = pending (bất kỳ ai cũng có thể hủy)
        if (appointment.status === 'pending') {
            cancelBtn.style.display = 'inline-block';
            cancelBtn.classList.remove('d-none');
            cancelBtn.onclick = () => cancelAppointment(appointmentId);
            console.log('✅ Showing cancel button');
        } else {
            cancelBtn.style.display = 'none';
            cancelBtn.classList.add('d-none');
            console.log('❌ Hiding cancel button');
        }
        
        // Nút XÁC NHẬN: CHỈ hiển thị cho doctor/admin và khi status = pending
        if (isDoctor && appointment.status === 'pending') {
            confirmBtn.style.display = 'inline-block';
            confirmBtn.classList.remove('d-none');
            confirmBtn.onclick = () => confirmAppointmentAction(appointmentId);
            console.log('✅ Showing confirm button for doctor/admin');
        } else {
            // Force ẩn nút bằng nhiều cách
            confirmBtn.style.display = 'none';
            confirmBtn.style.visibility = 'hidden';
            confirmBtn.classList.add('d-none');
            confirmBtn.disabled = true;
            console.log('❌ Hiding confirm button');
        }
        
        modal.show();
        console.log('✅ Appointment detail modal shown');
        
    } catch (error) {
        console.error('❌ Error viewing appointment detail:', error);
        showAlert('Không thể xem chi tiết lịch hẹn', 'danger');
    }
}

/**
 * Xác nhận lịch hẹn (CHỈ DÀNH CHO BÁC SĨ/ADMIN)
 */
async function confirmAppointmentAction(appointmentId) {
    try {
        console.log(`✅ Confirming appointment: ${appointmentId}`);
        
        // Kiểm tra quyền
        const userData = localStorage.getItem('userData');
        let userRole = 'patient';
        if (userData) {
            try {
                const user = JSON.parse(userData);
                userRole = user.role || 'patient';
            } catch (error) {
                console.error('Error parsing user data:', error);
            }
        }
        
        // Chỉ doctor/admin mới được xác nhận
        if (userRole !== 'doctor' && userRole !== 'admin') {
            showAlert('Bạn không có quyền xác nhận lịch hẹn. Chỉ bác sĩ và quản trị viên mới có quyền này.', 'danger');
            return;
        }
        
        if (!confirm('Xác nhận lịch hẹn này? Bệnh nhân sẽ nhận được email thông báo.')) {
            return;
        }
        
        showLoading(true);
        
        const response = await authenticatedFetch(`/api/calendar/${appointmentId}/confirm`, {
            method: 'PUT'
        });
        
        const data = await response.json();
        
        if (data.success) {
            showAlert('Xác nhận lịch hẹn thành công! Bệnh nhân đã nhận được email thông báo.', 'success');
            
            // Đóng modal
            const modal = bootstrap.Modal.getInstance(document.getElementById('appointmentDetailModal'));
            if (modal) {
                modal.hide();
            }
            
            // Reload appointments
            await loadAppointments();
            await loadAppointmentStats();
            
            console.log('✅ Appointment confirmed successfully');
        } else {
            throw new Error(data.error || 'Failed to confirm appointment');
        }
        
    } catch (error) {
        console.error('❌ Error confirming appointment:', error);
        showAlert(`Lỗi khi xác nhận lịch hẹn: ${error.message}`, 'danger');
    } finally {
        showLoading(false);
    }
}

/**
 * Hủy lịch hẹn
 */
async function cancelAppointment(appointmentId) {
    try {
        console.log(`❌ Cancelling appointment: ${appointmentId}`);
        
        if (!confirm('Bạn có chắc chắn muốn hủy lịch hẹn này?')) {
            return;
        }
        
        showLoading(true);
        
        const response = await authenticatedFetch(`/api/calendar/${appointmentId}/cancel`, {
            method: 'PUT'
        });
        
        const data = await response.json();
        
        if (data.success) {
            showAlert('Hủy lịch hẹn thành công!', 'success');
            
            // Đóng modal
            const modal = bootstrap.Modal.getInstance(document.getElementById('appointmentDetailModal'));
            if (modal) {
                modal.hide();
            }
            
            // Reload appointments
            await loadAppointments();
            await loadAppointmentStats();
            
            console.log('✅ Appointment cancelled successfully');
        } else {
            throw new Error(data.error || 'Failed to cancel appointment');
        }
        
    } catch (error) {
        console.error('❌ Error cancelling appointment:', error);
        showAlert(`Lỗi khi hủy lịch hẹn: ${error.message}`, 'danger');
    } finally {
        showLoading(false);
    }
}

/**
 * Xóa lịch hẹn vĩnh viễn
 */
async function deleteAppointmentAction(appointmentId) {
    try {
        console.log(`🗑️ Deleting appointment: ${appointmentId}`);
        
        const appointment = appointments.find(apt => apt.appointment_id === appointmentId);
        if (!appointment) {
            throw new Error('Không tìm thấy lịch hẹn');
        }
        
        // Kiểm tra quyền
        const userData = localStorage.getItem('userData');
        let userRole = 'patient';
        if (userData) {
            try {
                const user = JSON.parse(userData);
                userRole = user.role || 'patient';
            } catch (error) {
                console.error('Error parsing user data:', error);
            }
        }
        
        const isDoctor = userRole === 'doctor' || userRole === 'admin';
        const isPatient = userRole === 'patient';
        
        // Kiểm tra quyền xóa
        if (isPatient && appointment.status !== 'cancelled') {
            showAlert('Bạn chỉ có thể xóa lịch hẹn đã hủy. Vui lòng hủy lịch trước khi xóa.', 'warning');
            return;
        }
        
        const confirmMessage = isDoctor 
            ? 'Bạn có chắc chắn muốn XÓA VĨNH VIỄN lịch hẹn này? Hành động này không thể hoàn tác!'
            : 'Xóa lịch hẹn đã hủy này khỏi danh sách?';
        
        if (!confirm(confirmMessage)) {
            return;
        }
        
        showLoading(true);
        
        const response = await authenticatedFetch(`/api/calendar/${appointmentId}`, {
            method: 'DELETE'
        });
        
        const data = await response.json();
        
        if (data.success) {
            showAlert('Xóa lịch hẹn thành công!', 'success');
            
            // Đóng modal
            const modal = bootstrap.Modal.getInstance(document.getElementById('appointmentDetailModal'));
            if (modal) {
                modal.hide();
            }
            
            // Reload appointments
            await loadAppointments();
            await loadAppointmentStats();
            
            console.log('✅ Appointment deleted successfully');
        } else {
            throw new Error(data.error || 'Failed to delete appointment');
        }
        
    } catch (error) {
        console.error('❌ Error deleting appointment:', error);
        showAlert(`Lỗi khi xóa lịch hẹn: ${error.message}`, 'danger');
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
window.deleteAppointmentAction = deleteAppointmentAction;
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
