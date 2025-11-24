// ==================== إدارة البيانات ====================

class DataManager {
  constructor() {
    this.teachers = this.loadTeachers();
    this.students = this.loadStudents();
    this.centerName = this.loadCenterName();
    this.adminPhone = this.loadAdminPhone();
    this.adminPhone2 = this.loadAdminPhone2();
  }

  // ===== المدرسون =====
  loadTeachers() {
    const data = localStorage.getItem('teachers');
    return data ? JSON.parse(data) : [];
  }

  saveTeachers() {
    localStorage.setItem('teachers', JSON.stringify(this.teachers));
  }

  addTeacher(teacher) {
    teacher.id = Date.now();
    this.teachers.push(teacher);
    this.saveTeachers();
    return teacher;
  }

  deleteTeacher(id) {
    this.teachers = this.teachers.filter(t => t.id !== id);
    this.saveTeachers();
  }

  // ===== الطلاب =====
  loadStudents() {
    const data = localStorage.getItem('students');
    return data ? JSON.parse(data) : [];
  }

  saveStudents() {
    localStorage.setItem('students', JSON.stringify(this.students));
  }

  addStudent(student) {
    student.id = Date.now();
    student.date = new Date().toISOString().split('T')[0];
    this.students.push(student);
    this.saveStudents();
    return student;
  }

  deleteStudent(id) {
    this.students = this.students.filter(s => s.id !== id);
    this.saveStudents();
  }

  // ===== اسم المركز =====
  loadCenterName() {
    return localStorage.getItem('centerName') || 'نظام مركز إشراقة النجاح';
  }

  saveCenterName(name) {
    localStorage.setItem('centerName', name);
    this.centerName = name;
  }

  // ===== أرقام الهواتف =====
  loadAdminPhone() {
    return localStorage.getItem('adminPhone') || '';
  }

  saveAdminPhone(phone) {
    localStorage.setItem('adminPhone', phone);
    this.adminPhone = phone;
  }

  loadAdminPhone2() {
    return localStorage.getItem('adminPhone2') || '';
  }

  saveAdminPhone2(phone) {
    localStorage.setItem('adminPhone2', phone);
    this.adminPhone2 = phone;
  }

  // ===== الحسابات =====
  getTeacherStudents(teacherId, dateFilter = null) {
    let students = this.students.filter(s => s.teacherId === teacherId);
    if (dateFilter) {
      students = students.filter(s => s.date === dateFilter);
    }
    return students;
  }

  calculateTeacherTotal(teacherId, dateFilter = null) {
    const students = this.getTeacherStudents(teacherId, dateFilter);
    let total = 0;
    let centerShare = 0;

    students.forEach(s => {
      if (s.status === 'paid') {
        total += s.amount || 0;
        centerShare += s.centerShare || 0;
      }
    });

    return {
      total,
      centerShare,
      teacherShare: total - centerShare,
      studentCount: students.filter(s => s.status === 'paid').length
    };
  }

  getTodayData() {
    const today = new Date().toISOString().split('T')[0];
    return this.students.filter(s => s.date === today);
  }

  getWeekData() {
    const today = new Date();
    const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    const todayStr = today.toISOString().split('T')[0];
    const weekAgoStr = weekAgo.toISOString().split('T')[0];

    return this.students.filter(s => {
      return s.date >= weekAgoStr && s.date <= todayStr;
    });
  }

  getMonthData() {
    const today = new Date();
    const monthAgo = new Date(today.getFullYear(), today.getMonth(), 1);
    const todayStr = today.toISOString().split('T')[0];
    const monthAgoStr = monthAgo.toISOString().split('T')[0];

    return this.students.filter(s => {
      return s.date >= monthAgoStr && s.date <= todayStr;
    });
  }

  getTeachersWithData(dataArray) {
    const teacherIds = new Set(dataArray.map(s => s.teacherId));
    return this.teachers.filter(t => teacherIds.has(t.id));
  }

  calculateTotalSummary(dataArray) {
    let totalRevenue = 0;
    let totalCenterShare = 0;
    let totalTeacherShare = 0;
    let totalStudents = 0;

    this.teachers.forEach(teacher => {
      const teacherStudents = dataArray.filter(s => s.teacherId === teacher.id && s.status === 'paid');
      const total = teacherStudents.reduce((sum, s) => sum + (s.amount || 0), 0);
      const centerShare = teacherStudents.reduce((sum, s) => sum + (s.centerShare || 0), 0);

      totalRevenue += total;
      totalCenterShare += centerShare;
      totalTeacherShare += (total - centerShare);
      totalStudents += teacherStudents.length;
    });

    return {
      totalRevenue,
      totalCenterShare,
      totalTeacherShare,
      totalStudents,
      totalTeachers: this.teachers.length
    };
  }

  clearAllData() {
    if (confirm('هل أنت متأكد من حذف جميع البيانات؟ هذا الإجراء لا يمكن التراجع عنه!')) {
      localStorage.clear();
      this.teachers = [];
      this.students = [];
      return true;
    }
    return false;
  }
}

// ==================== إدارة الواجهة ====================

class UIManager {
  constructor(dataManager) {
    this.data = dataManager;
    this.currentPage = 'welcome';
    this.init();
  }

  init() {
    this.updateCenterName();
    this.setupEventListeners();
    this.setupTabListeners();
  }

  setupEventListeners() {
    document.getElementById('goToMain')?.addEventListener('click', () => this.goToPage('main'));
    document.getElementById('teachersBtn')?.addEventListener('click', () => this.goToPage('teachers'));
    document.getElementById('studentsBtn')?.addEventListener('click', () => this.goToPage('students'));
    document.getElementById('settingsBtn')?.addEventListener('click', () => this.goToPage('settings'));
    document.getElementById('summaryBtn')?.addEventListener('click', () => this.goToPage('summary'));

    document.querySelectorAll('.back-btn').forEach(btn => {
      btn.addEventListener('click', () => this.goToPage('main'));
    });

    document.getElementById('addTeacherForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleAddTeacher();
    });

    document.getElementById('addStudentForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleAddStudent();
    });

    document.getElementById('endDayBtn')?.addEventListener('click', () => {
      this.handleEndDay();
    });

    setTimeout(() => {
      document.getElementById('centerNameInput').value = this.data.centerName;
      document.getElementById('adminPhone').value = this.data.adminPhone;
      document.getElementById('adminPhone2').value = this.data.adminPhone2;
    }, 100);
  }

  setupTabListeners() {
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const tabName = e.target.getAttribute('data-tab');
        this.switchTab(tabName);
      });
    });
  }

  switchTab(tabName) {
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));

    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
    document.getElementById(`${tabName}Tab`).classList.add('active');

    if (tabName === 'daily') {
      this.renderDailySummary();
    } else if (tabName === 'weekly') {
      this.renderWeeklySummary();
    } else if (tabName === 'monthly') {
      this.renderMonthlySummary();
    }
  }

  goToPage(pageName) {
    document.querySelectorAll('.page').forEach(page => page.classList.remove('active'));
    const page = document.getElementById(`${pageName}Page`);
    if (page) {
      page.classList.add('active');
      this.currentPage = pageName;

      if (pageName === 'teachers') {
        this.renderTeachersTable();
      } else if (pageName === 'students') {
        this.renderStudentsForm();
      } else if (pageName === 'summary') {
        this.renderDailySummary();
      }
    }
  }

  updateCenterName() {
    document.getElementById('centerName').textContent = this.data.centerName;
  }

  // ===== المدرسون =====
  handleAddTeacher() {
    const name = document.getElementById('teacherName').value.trim();
    const phone = document.getElementById('teacherPhone').value.trim();
    const days = Array.from(document.querySelectorAll('input[name="days"]:checked')).map(cb => cb.value);
    const time = document.getElementById('teacherTime').value;
    const amount = parseFloat(document.getElementById('teacherAmount').value);

    if (!name || !phone || days.length === 0 || !time || !amount) {
      this.showAlert('الرجاء ملء جميع الحقول', 'error');
      return;
    }

    this.data.addTeacher({
      name,
      phone,
      days: days.join(', '),
      time,
      amount
    });

    document.getElementById('addTeacherForm').reset();
    this.renderTeachersTable();
    this.renderStudentsForm();
    this.showAlert('تم إضافة المدرس بنجاح', 'success');
  }

  renderTeachersTable() {
    const container = document.getElementById('teachersTableContainer');
    if (!container) return;

    if (this.data.teachers.length === 0) {
      container.innerHTML = '<p style="text-align: center; color: var(--gray);">لم يتم إضافة مدرسين بعد</p>';
      return;
    }

    let html = '<table><thead><tr><th>م</th><th>اسم المدرس</th><th>الهاتف</th><th>الأيام</th><th>الوقت</th><th>سعر الحصة</th><th>الإجراءات</th></tr></thead><tbody>';

    this.data.teachers.forEach((teacher, index) => {
      html += `<tr>
        <td>${index + 1}</td>
        <td>${teacher.name}</td>
        <td>${teacher.phone}</td>
        <td>${teacher.days}</td>
        <td>${teacher.time}</td>
        <td>${teacher.amount} ج</td>
        <td>
          <button class="btn btn-small btn-danger" onclick="ui.deleteTeacher(${teacher.id})">حذف</button>
        </td>
      </tr>`;
    });

    html += '</tbody></table>';
    container.innerHTML = html;
  }

  deleteTeacher(id) {
    if (confirm('هل أنت متأكد من حذف هذا المدرس؟')) {
      this.data.deleteTeacher(id);
      this.renderTeachersTable();
      this.renderStudentsForm();
      this.showAlert('تم حذف المدرس بنجاح', 'success');
    }
  }

  // ===== الطلاب =====
  handleAddStudent() {
    const teacherId = parseInt(document.getElementById('studentTeacher').value);
    const studentName = document.getElementById('studentName').value.trim();
    const amount = parseFloat(document.getElementById('studentAmount').value);
    const centerShare = parseFloat(document.getElementById('studentCenterShare').value);
    const status = document.getElementById('studentStatus').value;

    if (!teacherId || !studentName || !amount || !centerShare) {
      this.showAlert('الرجاء ملء جميع الحقول المطلوبة', 'error');
      return;
    }

    this.data.addStudent({
      teacherId,
      studentName,
      amount: status === 'paid' ? amount : 0,
      centerShare: status === 'paid' ? centerShare : 0,
      status
    });

    document.getElementById('addStudentForm').reset();
    this.renderStudentsForm();
    this.showAlert('تم إضافة الطالب بنجاح', 'success');
  }

  renderStudentsForm() {
    const select = document.getElementById('studentTeacher');
    select.innerHTML = '<option value="">اختر المدرس</option>';

    this.data.teachers.forEach(teacher => {
      const option = document.createElement('option');
      option.value = teacher.id;
      option.textContent = teacher.name;
      select.appendChild(option);
    });

    this.renderTodayStudentsTable();
  }

  renderTodayStudentsTable() {
    const container = document.getElementById('todayStudentsContainer');
    if (!container) return;

    const todayData = this.data.getTodayData();

    if (todayData.length === 0) {
      container.innerHTML = '<p style="text-align: center; color: var(--gray);">لم يتم إضافة طلاب بعد</p>';
      return;
    }

    let html = '<table><thead><tr><th>م</th><th>المدرس</th><th>اسم الطالب</th><th>المبلغ</th><th>نسبة السنتر</th><th>الحالة</th><th>الإجراءات</th></tr></thead><tbody>';

    todayData.forEach((student, index) => {
      const teacher = this.data.teachers.find(t => t.id === student.teacherId);
      html += `<tr>
        <td>${index + 1}</td>
        <td>${teacher?.name || 'غير محدد'}</td>
        <td>${student.studentName}</td>
        <td>${student.amount} ج</td>
        <td>${student.centerShare} ج</td>
        <td>${student.status === 'paid' ? 'مدفوع' : 'متابعة'}</td>
        <td>
          <button class="btn btn-small btn-danger" onclick="ui.deleteStudent(${student.id})">حذف</button>
        </td>
      </tr>`;
    });

    html += '</tbody></table>';
    container.innerHTML = html;
  }

  deleteStudent(id) {
    if (confirm('هل أنت متأكد من حذف هذا الطالب؟')) {
      this.data.deleteStudent(id);
      this.renderTodayStudentsTable();
      this.showAlert('تم حذف الطالب بنجاح', 'success');
    }
  }

  // ===== الملخصات =====
  renderDailySummary() {
    const container = document.getElementById('dailySummaryContainer');
    if (!container) return;

    const todayData = this.data.getTodayData();
    const summary = this.data.calculateTotalSummary(todayData);

    let html = '';

    this.data.teachers.forEach(teacher => {
      const teacherStudents = todayData.filter(s => s.teacherId === teacher.id && s.status === 'paid');
      if (teacherStudents.length > 0) {
        const total = teacherStudents.reduce((sum, s) => sum + (s.amount || 0), 0);
        const centerShare = teacherStudents.reduce((sum, s) => sum + (s.centerShare || 0), 0);
        const teacherShare = total - centerShare;

        html += `<div class="summary-section">
          <h3>${teacher.name}</h3>
          <table>
            <thead>
              <tr>
                <th>م</th>
                <th>اسم الطالب</th>
                <th>المبلغ</th>
                <th>نسبة السنتر</th>
                <th>صافي المدرس</th>
              </tr>
            </thead>
            <tbody>`;

        teacherStudents.forEach((student, index) => {
          const studentShare = student.amount - student.centerShare;
          html += `<tr>
            <td>${index + 1}</td>
            <td>${student.studentName}</td>
            <td>${student.amount} ج</td>
            <td>${student.centerShare} ج</td>
            <td>${studentShare} ج</td>
          </tr>`;
        });

        html += `</tbody></table>
          <div class="summary-row">
            <div class="summary-item">
              <h4>إجمالي الإيرادات</h4>
              <div class="value">${total} ج</div>
            </div>
            <div class="summary-item">
              <h4>إجمالي حصة السنتر</h4>
              <div class="value">${centerShare} ج</div>
            </div>
            <div class="summary-item">
              <h4>صافي المدرس</h4>
              <div class="value">${teacherShare} ج</div>
            </div>
          </div>
        </div>`;
      }
    });

    html += `<div class="summary-section" style="background: linear-gradient(135deg, var(--primary-blue) 0%, var(--light-blue) 100%); color: white;">
      <h3 style="color: white;">الإجمالي الكلي ليوم اليوم</h3>
      <div class="summary-row">
        <div class="summary-item" style="background: rgba(255,255,255,0.1); border-right-color: white;">
          <h4 style="color: rgba(255,255,255,0.8);">إجمالي الإيرادات</h4>
          <div class="value" style="color: white;">${summary.totalRevenue} ج</div>
        </div>
        <div class="summary-item" style="background: rgba(255,255,255,0.1); border-right-color: white;">
          <h4 style="color: rgba(255,255,255,0.8);">إجمالي حصة السنتر</h4>
          <div class="value" style="color: white;">${summary.totalCenterShare} ج</div>
        </div>
        <div class="summary-item" style="background: rgba(255,255,255,0.1); border-right-color: white;">
          <h4 style="color: rgba(255,255,255,0.8);">صافي اليوم</h4>
          <div class="value" style="color: white;">${summary.totalTeacherShare} ج</div>
        </div>
        <div class="summary-item" style="background: rgba(255,255,255,0.1); border-right-color: white;">
          <h4 style="color: rgba(255,255,255,0.8);">عدد الطلاب</h4>
          <div class="value" style="color: white;">${summary.totalStudents}</div>
        </div>
      </div>
    </div>`;

    container.innerHTML = html || '<p style="text-align: center; color: var(--gray);">لا توجد بيانات لهذا اليوم</p>';
  }

  renderWeeklySummary() {
    const container = document.getElementById('weeklySummaryContainer');
    if (!container) return;

    const weekData = this.data.getWeekData();
    const summary = this.data.calculateTotalSummary(weekData);

    let html = '';

    this.data.teachers.forEach(teacher => {
      const teacherStudents = weekData.filter(s => s.teacherId === teacher.id && s.status === 'paid');
      if (teacherStudents.length > 0) {
        const total = teacherStudents.reduce((sum, s) => sum + (s.amount || 0), 0);
        const centerShare = teacherStudents.reduce((sum, s) => sum + (s.centerShare || 0), 0);
        const teacherShare = total - centerShare;

        html += `<div class="summary-section">
          <h3>${teacher.name}</h3>
          <div class="summary-row">
            <div class="summary-item">
              <h4>إجمالي الإيرادات</h4>
              <div class="value">${total} ج</div>
            </div>
            <div class="summary-item">
              <h4>إجمالي حصة السنتر</h4>
              <div class="value">${centerShare} ج</div>
            </div>
            <div class="summary-item">
              <h4>صافي الأسبوع</h4>
              <div class="value">${teacherShare} ج</div>
            </div>
          </div>
        </div>`;
      }
    });

    html += `<div class="summary-section" style="background: linear-gradient(135deg, var(--primary-blue) 0%, var(--light-blue) 100%); color: white;">
      <h3 style="color: white;">الإجمالي الكلي للأسبوع</h3>
      <div class="summary-row">
        <div class="summary-item" style="background: rgba(255,255,255,0.1); border-right-color: white;">
          <h4 style="color: rgba(255,255,255,0.8);">إجمالي الإيرادات</h4>
          <div class="value" style="color: white;">${summary.totalRevenue} ج</div>
        </div>
        <div class="summary-item" style="background: rgba(255,255,255,0.1); border-right-color: white;">
          <h4 style="color: rgba(255,255,255,0.8);">إجمالي حصة السنتر</h4>
          <div class="value" style="color: white;">${summary.totalCenterShare} ج</div>
        </div>
        <div class="summary-item" style="background: rgba(255,255,255,0.1); border-right-color: white;">
          <h4 style="color: rgba(255,255,255,0.8);">صافي الأسبوع</h4>
          <div class="value" style="color: white;">${summary.totalTeacherShare} ج</div>
        </div>
      </div>
    </div>`;

    container.innerHTML = html || '<p style="text-align: center; color: var(--gray);">لا توجد بيانات لهذا الأسبوع</p>';
  }

  renderMonthlySummary() {
    const container = document.getElementById('monthlySummaryContainer');
    if (!container) return;

    const monthData = this.data.getMonthData();
    const summary = this.data.calculateTotalSummary(monthData);

    let html = '';

    this.data.teachers.forEach(teacher => {
      const teacherStudents = monthData.filter(s => s.teacherId === teacher.id && s.status === 'paid');
      if (teacherStudents.length > 0) {
        const total = teacherStudents.reduce((sum, s) => sum + (s.amount || 0), 0);
        const centerShare = teacherStudents.reduce((sum, s) => sum + (s.centerShare || 0), 0);
        const teacherShare = total - centerShare;

        html += `<div class="summary-section">
          <h3>${teacher.name}</h3>
          <div class="summary-row">
            <div class="summary-item">
              <h4>إجمالي الإيرادات</h4>
              <div class="value">${total} ج</div>
            </div>
            <div class="summary-item">
              <h4>إجمالي حصة السنتر</h4>
              <div class="value">${centerShare} ج</div>
            </div>
            <div class="summary-item">
              <h4>صافي الشهر</h4>
              <div class="value">${teacherShare} ج</div>
            </div>
          </div>
        </div>`;
      }
    });

    html += `<div class="summary-section" style="background: linear-gradient(135deg, var(--primary-blue) 0%, var(--light-blue) 100%); color: white;">
      <h3 style="color: white;">الإجمالي الكلي للشهر</h3>
      <div class="summary-row">
        <div class="summary-item" style="background: rgba(255,255,255,0.1); border-right-color: white;">
          <h4 style="color: rgba(255,255,255,0.8);">إجمالي الإيرادات</h4>
          <div class="value" style="color: white;">${summary.totalRevenue} ج</div>
        </div>
        <div class="summary-item" style="background: rgba(255,255,255,0.1); border-right-color: white;">
          <h4 style="color: rgba(255,255,255,0.8);">إجمالي حصة السنتر</h4>
          <div class="value" style="color: white;">${summary.totalCenterShare} ج</div>
        </div>
        <div class="summary-item" style="background: rgba(255,255,255,0.1); border-right-color: white;">
          <h4 style="color: rgba(255,255,255,0.8);">صافي الشهر</h4>
          <div class="value" style="color: white;">${summary.totalTeacherShare} ج</div>
        </div>
      </div>
    </div>`;

    container.innerHTML = html || '<p style="text-align: center; color: var(--gray);">لا توجد بيانات لهذا الشهر</p>';
  }

  // ===== إنهاء اليوم =====
  handleEndDay() {
    const todayData = this.data.getTodayData();

    if (todayData.length === 0) {
      this.showAlert('لا توجد بيانات لهذا اليوم', 'error');
      return;
    }

    const teachersWithData = this.data.getTeachersWithData(todayData);
    this.showTeacherSelectionModal(teachersWithData, todayData);
  }

  showTeacherSelectionModal(teachers, todayData) {
    let html = '<div style="max-height: 600px; overflow-y: auto; direction: rtl;">';
    html += '<h3 style="text-align: right;">اختر دفاتر المدرسين المراد إغلاقها</h3>';
    html += '<p style="color: var(--gray); font-size: 0.9em; text-align: right;">اختر المدرسين الذين تريد إرسال تقاريرهم</p>';

    teachers.forEach(teacher => {
      const teacherStudents = todayData.filter(s => s.teacherId === teacher.id && s.status === 'paid');
      const calc = this.data.calculateTeacherTotal(teacher.id, new Date().toISOString().split('T')[0]);
      
      html += `<div style="margin-bottom: 15px; padding: 15px; background: var(--light-gray); border-radius: 8px; direction: rtl;">`;
      html += `<div style="display: flex; justify-content: space-between; align-items: center; direction: rtl;">`;
      html += `<button class="btn btn-primary" onclick="ui.openTeacherReport(${teacher.id}, '${teacher.name}', '${teacher.phone}')">`;
      html += `فتح الدفتر</button>`;
      html += `<div style="text-align: right;">`;
      html += `<h4 style="margin: 0;">${teacher.name}</h4>`;
      html += `<p style="margin: 5px 0 0 0; color: var(--gray); font-size: 0.9em;">`;
      html += `عدد الطلاب: ${teacherStudents.length} | الإجمالي: ${calc.total} ج | صافي: ${calc.teacherShare} ج`;
      html += `</p>`;
      html += `</div>`;
      html += `</div>`;
      html += `</div>`;
    });

    html += `<div style="text-align: center; margin-top: 20px;">`;
    html += `<button class="btn btn-secondary" onclick="ui.closeModal()">إلغاء</button>`;
    html += `</div>`;
    html += `</div>`;

    const modal = document.createElement('div');
    modal.id = 'endDayModal';
    modal.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0,0,0,0.5);
      display: flex;
      justify-content: center;
      align-items: center;
      z-index: 1000;
      direction: rtl;
    `;

    const content = document.createElement('div');
    content.style.cssText = `
      background: white;
      padding: 30px;
      border-radius: 15px;
      max-width: 600px;
      width: 90%;
      max-height: 80vh;
      overflow-y: auto;
      box-shadow: 0 20px 60px rgba(0,0,0,0.3);
      direction: rtl;
    `;
    content.innerHTML = html;
    modal.appendChild(content);
    document.body.appendChild(modal);
  }

  openTeacherReport(teacherId, teacherName, teacherPhone) {
    const teacher = this.data.teachers.find(t => t.id === teacherId);
    if (!teacher) return;

    const today = new Date().toISOString().split('T')[0];
    const students = this.data.getTeacherStudents(teacherId, today).filter(s => s.status === 'paid');
    const calc = this.data.calculateTeacherTotal(teacherId, today);

    let html = '<div class="main-container" style="padding-top: 20px; direction: rtl;">';
    html += '<div style="text-align: right; margin-bottom: 20px;">';
    html += `<h2>${teacher.name}</h2>`;
    html += `<p>الهاتف: ${teacher.phone} | الأيام: ${teacher.days} | الوقت: ${teacher.time}</p>`;
    html += `</div>`;

    html += '<div class="table-container">';
    html += '<h3 style="text-align: right;">بيان اليوم</h3>';
    html += '<table>';
    html += '<thead><tr><th>م</th><th>اسم الطالب</th><th>المبلغ</th><th>نسبة السنتر</th><th>صافي المدرس</th></tr></thead>';
    html += '<tbody>';

    students.forEach((student, index) => {
      const teacherShare = student.amount - student.centerShare;
      html += `<tr>`;
      html += `<td>${index + 1}</td>`;
      html += `<td>${student.studentName}</td>`;
      html += `<td>${student.amount} ج</td>`;
      html += `<td>${student.centerShare} ج</td>`;
      html += `<td>${teacherShare} ج</td>`;
      html += `</tr>`;
    });

    html += '</tbody></table>';
    html += '</div>';

    html += '<div class="summary-section">';
    html += '<h3 style="text-align: right;">الملخص</h3>';
    html += '<div class="summary-row">';
    html += `<div class="summary-item"><h4>إجمالي الإيرادات</h4><div class="value">${calc.total} ج</div></div>`;
    html += `<div class="summary-item"><h4>إجمالي حصة السنتر</h4><div class="value">${calc.centerShare} ج</div></div>`;
    html += `<div class="summary-item"><h4>صافي المدرس</h4><div class="value">${calc.teacherShare} ج</div></div>`;
    html += '</div>';
    html += '</div>';

    html += '<div style="text-align: center; margin-top: 20px;">';
    html += `<button class="btn btn-success" onclick="ui.sendTeacherReportAndClose(${teacherId}, '${teacher.name}', '${teacher.phone}')">`;
    html += `إرسال التقرير عبر WhatsApp وإغلاق</button>`;
    html += `<button class="btn btn-secondary" onclick="ui.closeTeacherReport()" style="margin-right: 10px;">`;
    html += `إلغاء</button>`;
    html += '</div>';
    html += '</div>';

    const page = document.createElement('div');
    page.className = 'page active';
    page.setAttribute('data-teacher-report', 'true');
    page.style.position = 'fixed';
    page.style.top = '0';
    page.style.left = '0';
    page.style.right = '0';
    page.style.bottom = '0';
    page.style.background = 'var(--light-gray)';
    page.style.zIndex = '1001';
    page.style.overflow = 'auto';
    page.style.direction = 'rtl';
    page.innerHTML = html;

    document.body.appendChild(page);
    this.closeModal();
  }

  sendTeacherReportAndClose(teacherId, teacherName, teacherPhone) {
    const teacher = this.data.teachers.find(t => t.id === teacherId);
    if (!teacher) return;

    const today = new Date().toISOString().split('T')[0];
    const students = this.data.getTeacherStudents(teacherId, today).filter(s => s.status === 'paid');
    const calc = this.data.calculateTeacherTotal(teacherId, today);

    const message = this.generateTeacherReport(teacher, students, calc);
    this.openWhatsApp(teacher.phone, message);
    
    this.closeTeacherReport();
  }

  generateTeacherReport(teacher, students, calc) {
    const today = new Date().toLocaleDateString('ar-EG');
    let message = `السلام عليكم ورحمة الله وبركاته\n\n`;
    message += `استاذ/ة: ${teacher.name}\n`;
    message += `تقرير اليوم: ${today}\n\n`;
    message += `الطلاب:\n`;

    students.forEach((student, index) => {
      const teacherShare = student.amount - student.centerShare;
      message += `${index + 1}. ${student.studentName}\n`;
      message += `   المبلغ: ${student.amount} ج | حصة السنتر: ${student.centerShare} ج | الصافي: ${teacherShare} ج\n`;
    });

    message += `\n━━━━━━━━━━━━━━━━━━━━━━━\n`;
    message += `إجمالي الإيرادات: ${calc.total} ج\n`;
    message += `إجمالي حصة السنتر: ${calc.centerShare} ج\n`;
    message += `إجمالي صافي المدرس: ${calc.teacherShare} ج\n`;
    message += `━━━━━━━━━━━━━━━━━━━━━━━\n\n`;
    message += `شكراً لك على تعاونك معنا`;

    return message;
  }

  closeTeacherReport() {
    const page = document.querySelector('[data-teacher-report="true"]');
    if (page) page.remove();
  }

  closeModal() {
    const modal = document.getElementById('endDayModal');
    if (modal) modal.remove();
  }

  openWhatsApp(phone, message) {
    if (!phone) {
      this.showAlert('الرجاء إدخال رقم الهاتف للمدرس أولاً', 'error');
      return;
    }

    const encodedMessage = encodeURIComponent(message);
    const whatsappUrl = `https://wa.me/${phone}?text=${encodedMessage}`;
    window.open(whatsappUrl, '_blank');
  }

  // ===== الإعدادات =====
  saveCenterName() {
    const name = document.getElementById('centerNameInput').value.trim();
    if (!name) {
      this.showAlert('الرجاء إدخال اسم المركز', 'error');
      return;
    }

    this.data.saveCenterName(name);
    this.updateCenterName();
    this.showAlert('تم حفظ اسم المركز بنجاح', 'success');
  }

  saveAdminPhone() {
    const phone = document.getElementById('adminPhone').value.trim();
    if (!phone) {
      this.showAlert('الرجاء إدخال رقم الهاتف', 'error');
      return;
    }

    this.data.saveAdminPhone(phone);
    this.showAlert('تم حفظ رقم المدير العام بنجاح', 'success');
  }

  saveAdminPhone2() {
    const phone = document.getElementById('adminPhone2').value.trim();
    if (!phone) {
      this.showAlert('الرجاء إدخال رقم الهاتف', 'error');
      return;
    }

    this.data.saveAdminPhone2(phone);
    this.showAlert('تم حفظ رقم المدير الإداري بنجاح', 'success');
  }

  clearAllData() {
    if (this.data.clearAllData()) {
      location.reload();
    }
  }

  // ===== التنبيهات =====
  showAlert(message, type = 'success') {
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type}`;
    alertDiv.textContent = message;
    alertDiv.style.direction = 'rtl';

    const container = document.querySelector('.main-container') || document.body;
    container.insertBefore(alertDiv, container.firstChild);

    setTimeout(() => {
      alertDiv.remove();
    }, 3000);
  }
}

// ==================== تهيئة التطبيق ====================

let dataManager;
let ui;

document.addEventListener('DOMContentLoaded', () => {
  dataManager = new DataManager();
  ui = new UIManager(dataManager);
});
