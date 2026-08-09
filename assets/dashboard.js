/* ==========================================================================
   Ms. Engly Khun Salon — Admin Dashboard Logic
   Booking Management + Staff Incentive Management (Demo / Front-end only)
   ========================================================================== */

(function () {
  "use strict";

  /* ============================================================
     STORAGE KEYS
     ============================================================ */
  const KEY_BOOKINGS = "c039_bookings_all";      // master booking list (dashboard)
  const KEY_WEBSITE_BOOKINGS = "c039_salon_bookings"; // written by public website
  const KEY_STAFF = "c039_staff";
  const KEY_SCHEMES = "c039_incentive_schemes";
  const KEY_RECORDS = "c039_incentive_records";
  const KEY_SETTINGS = "c039_dashboard_settings";
  const KEY_IMPORTED = "c039_imported_web_ids";

  /* ============================================================
     SERVICE CATALOGUE (category mapping — mirrors public site)
     ============================================================ */
  const SERVICE_CATALOG = [
    { name: "Hair Cut & Styling", category: "Hair Styling", price: 8 },
    { name: "Hair Coloring", category: "Hair Coloring", price: 25 },
    { name: "Hair Treatment", category: "Hair Treatment", price: 18 },
    { name: "Hair Wash / Scalp Care", category: "Scalp Care", price: 5 },
    { name: "Makeup", category: "Makeup", price: 20 },
    { name: "Manicure", category: "Nail Care", price: 7 },
    { name: "Pedicure", category: "Nail Care", price: 9 },
    { name: "Facial Treatment", category: "Facial", price: 22 },
    { name: "Lash / Brow Beauty", category: "Facial", price: 15 }
  ];

  function categoryOf(serviceName) {
    const s = SERVICE_CATALOG.find((s) => s.name === serviceName);
    return s ? s.category : "General";
  }
  function priceOf(serviceName) {
    const s = SERVICE_CATALOG.find((s) => s.name === serviceName);
    return s ? s.price : 0;
  }

  /* ============================================================
     SEED DATA
     ============================================================ */
  const SEED_STAFF = [
    { id: "sokha", name: "Sokha", role: "Senior Stylist", specialty: "Hair Styling", active: true },
    { id: "dara", name: "Dara", role: "Hair Color Specialist", specialty: "Hair Coloring / Treatment", active: true },
    { id: "sreyneang", name: "Sreyneang", role: "Nail Artist", specialty: "Nail Care", active: true },
    { id: "ratha", name: "Ratha", role: "Makeup Artist", specialty: "Makeup", active: true },
    { id: "lina", name: "Lina", role: "Beauty Therapist", specialty: "Facial", active: true }
  ];

  const SEED_SCHEMES = {
    sokha: [{ category: "Hair Styling", type: "percent", rate: 10 }, { category: "Hair Coloring", type: "percent", rate: 12 }],
    dara: [{ category: "Scalp Care", type: "fixed", rate: 3 }, { category: "Hair Treatment", type: "percent", rate: 10 }],
    sreyneang: [{ category: "Nail Care", type: "percent", rate: 15 }],
    ratha: [{ category: "Makeup", type: "percent", rate: 10 }],
    lina: [{ category: "Facial", type: "percent", rate: 10 }]
  };

  const SEED_BOOKINGS = [
    bk("BK-001", "Sophea Ros", "012 111 222", "Hair Cut & Styling", "Sokha", "Walk-in", -3, "10:00", "Completed"),
    bk("BK-002", "Dara Chan", "012 222 333", "Hair Coloring", "Dara", "Website", -3, "13:00", "Completed"),
    bk("BK-003", "Lida Sok", "012 333 444", "Manicure", "Sreyneang", "Walk-in", -2, "09:30", "Completed"),
    bk("BK-004", "Channary Pen", "012 444 555", "Facial Treatment", "Lina", "Website", -2, "15:00", "In Service"),
    bk("BK-005", "Vanna Kim", "012 555 666", "Makeup", "Ratha", "Walk-in", -1, "11:00", "Confirmed"),
    bk("BK-006", "Sreymom Ly", "012 666 777", "Pedicure", "Sreyneang", "Website", -1, "16:00", "New"),
    bk("BK-007", "Bopha Heng", "012 777 888", "Hair Treatment", "Dara", "Walk-in", 0, "10:30", "Completed"),
    bk("BK-008", "Sina Ort", "012 888 999", "Hair Wash / Scalp Care", "", "Website", 0, "14:00", "New"),
    bk("BK-009", "Maly Chea", "012 999 000", "Lash / Brow Beauty", "Lina", "Walk-in", -4, "09:00", "Cancelled"),
    bk("BK-010", "Rithy Van", "012 000 111", "Hair Cut & Styling", "", "Website", 1, "11:30", "New"),
    bk("BK-011", "Chenda Ly", "012 112 233", "Facial Treatment", "Lina", "Walk-in", -5, "13:30", "Completed"),
    bk("BK-012", "Pisey Nov", "012 223 344", "Hair Coloring", "Dara", "Website", -6, "10:00", "Completed")
  ];

  function bk(id, name, phone, service, staff, source, dayOffset, time, status) {
    const d = new Date();
    d.setDate(d.getDate() + dayOffset);
    const date = d.toISOString().split("T")[0];
    return {
      id, customerName: name, phone, service,
      category: categoryOf(service),
      price: priceOf(service),
      staff: staff || "",
      source, date, time, status,
      notes: "",
      createdAt: new Date().toISOString()
    };
  }

  /* ============================================================
     STATE / STORAGE HELPERS
     ============================================================ */
  function load(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function save(key, val) { localStorage.setItem(key, JSON.stringify(val)); }

  function initData() {
    if (!localStorage.getItem(KEY_BOOKINGS)) save(KEY_BOOKINGS, SEED_BOOKINGS);
    if (!localStorage.getItem(KEY_STAFF)) save(KEY_STAFF, SEED_STAFF);
    if (!localStorage.getItem(KEY_SCHEMES)) save(KEY_SCHEMES, SEED_SCHEMES);
    if (!localStorage.getItem(KEY_RECORDS)) save(KEY_RECORDS, generateInitialRecords());
    if (!localStorage.getItem(KEY_SETTINGS)) save(KEY_SETTINGS, { lang: "km", role: "owner" });
    if (!localStorage.getItem(KEY_IMPORTED)) save(KEY_IMPORTED, []);
    importWebsiteBookings();
  }

  function generateInitialRecords() {
    const records = [];
    let n = 1;
    SEED_BOOKINGS.filter((b) => b.status === "Completed" && b.staff).forEach((b) => {
      const calc = computeIncentive(b, SEED_SCHEMES);
      if (calc) {
        records.push({
          id: "INC-" + String(n++).padStart(3, "0"),
          bookingId: b.id,
          date: b.date,
          customer: b.customerName,
          service: b.service,
          staff: b.staff,
          price: b.price,
          type: calc.type,
          rate: calc.rate,
          amount: calc.amount,
          status: "Confirmed"
        });
      }
    });
    return records;
  }

  // Pull any bookings submitted via the public website into the master list
  function importWebsiteBookings() {
    const webBookings = load(KEY_WEBSITE_BOOKINGS, []);
    if (!webBookings.length) return;
    const imported = load(KEY_IMPORTED, []);
    const master = load(KEY_BOOKINGS, []);
    let changed = false;
    webBookings.forEach((wb) => {
      if (imported.includes(wb.id)) return;
      master.push({
        id: wb.id,
        customerName: wb.customerName,
        phone: wb.phone,
        service: wb.service,
        category: categoryOf(wb.service),
        price: wb.price || priceOf(wb.service),
        staff: wb.staff && wb.staff !== "Any Available" ? wb.staff : "",
        source: "Website",
        date: wb.date,
        time: wb.time,
        status: "New",
        notes: wb.notes || "",
        createdAt: wb.createdAt || new Date().toISOString()
      });
      imported.push(wb.id);
      changed = true;
    });
    if (changed) {
      save(KEY_BOOKINGS, master);
      save(KEY_IMPORTED, imported);
    }
  }

  /* ============================================================
     INCENTIVE CALCULATION LOGIC
     ============================================================ */
  function computeIncentive(booking, schemesOverride) {
    const schemes = schemesOverride || load(KEY_SCHEMES, {});
    const staffList = load(KEY_STAFF, SEED_STAFF);
    const staffObj = staffList.find((s) => s.name === booking.staff);
    if (!staffObj) return null;
    const rules = schemes[staffObj.id] || [];
    let rule = rules.find((r) => r.category === booking.category);
    if (!rule) {
      // fallback default rate if no specific rule configured for this category
      rule = { category: booking.category, type: "percent", rate: 8 };
    }
    const amount = rule.type === "fixed" ? rule.rate : +(booking.price * (rule.rate / 100)).toFixed(2);
    return { type: rule.type, rate: rule.rate, amount };
  }

  function generateIncentiveRecordIfNeeded(booking) {
    const records = load(KEY_RECORDS, []);
    const exists = records.some((r) => r.bookingId === booking.id);
    if (exists) return; // avoid duplicates
    const calc = computeIncentive(booking);
    if (!calc) return;
    const nextNum = records.reduce((max, r) => {
      const m = /INC-(\d+)/.exec(r.id || "");
      return m ? Math.max(max, parseInt(m[1], 10)) : max;
    }, 0) + 1;
    records.push({
      id: "INC-" + String(nextNum).padStart(3, "0"),
      bookingId: booking.id,
      date: booking.date,
      customer: booking.customerName,
      service: booking.service,
      staff: booking.staff,
      price: booking.price,
      type: calc.type,
      rate: calc.rate,
      amount: calc.amount,
      status: "Confirmed"
    });
    save(KEY_RECORDS, records);
  }

  /* ============================================================
     I18N
     ============================================================ */
  const I18N = {
    km: {
      "sidebar.subtitle": "ប្រព័ន្ធគ្រប់គ្រងសាឡន",
      "sidebar.backToSite": "← ត្រឡប់ទៅគេហទំព័រ",
      "nav.overview": "ទិដ្ឋភាពទូទៅ",
      "nav.bookings": "គ្រប់គ្រងការកក់",
      "nav.walkin": "អតិថិជន Walk-in",
      "nav.webinbox": "ការកក់ពី Website",
      "nav.staff": "បុគ្គលិក",
      "nav.incentiveScheme": "កំណត់ Incentive",
      "nav.incentiveRecords": "កំណត់ត្រា Incentive",
      "nav.reports": "របាយការណ៍",
      "nav.settings": "ការកំណត់",
      "page.incentiveScheme": "កំណត់ Incentive សម្រាប់បុគ្គលិក",
      "topbar.role": "តួនាទី",
      "topbar.colon": "៖",
      "kpi.todayBookings": "ការកក់ថ្ងៃនេះ",
      "kpi.monthBookings": "ការកក់ខែនេះ",
      "kpi.walkin": "អតិថិជនចូលផ្ទាល់",
      "kpi.website": "ការកក់តាមគេហទំព័រ",
      "kpi.completed": "សេវាកម្មបានបញ្ចប់",
      "kpi.incentive": "កម្រៃជើងសារខែនេះ",
      "overview.recentBookings": "ការកក់ថ្មីៗ",
      "overview.staffPerformance": "សមិទ្ធិផលបុគ្គលិក",
      "overview.bySource": "ការកក់តាមប្រភព",
      "overview.byStatus": "ការកក់តាមស្ថានភាព",
      "overview.topStaff": "បុគ្គលិកឈានមុខ (កម្រៃជើងសារ)",
      "th.id": "លេខកក់",
      "th.customer": "អតិថិជន",
      "th.phone": "លេខទូរស័ព្ទ",
      "th.service": "សេវាកម្ម",
      "th.staff": "បុគ្គលិក",
      "th.source": "ប្រភព",
      "th.date": "កាលបរិច្ឆេទ",
      "th.time": "ម៉ោង",
      "th.status": "ស្ថានភាព",
      "th.price": "តម្លៃ",
      "th.actions": "សកម្មភាព",
      "th.recordId": "លេខកំណត់ត្រា",
      "th.bookingId": "លេខកក់",
      "th.incentiveType": "ប្រភេទ",
      "th.incentiveRate": "អត្រា",
      "th.incentiveAmount": "ចំនួនទឹកប្រាក់",
      "status.New": "ថ្មី",
      "status.Confirmed": "បានបញ្ជាក់",
      "status.In Service": "កំពុងបម្រើ",
      "status.Completed": "បានបញ្ចប់",
      "status.Cancelled": "បានលុបចោល",
      "source.Walk-in": "ចូលផ្ទាល់",
      "source.Website": "គេហទំព័រ",
      "filters.date": "កាលបរិច្ឆេទ",
      "filters.clear": "សម្អាតតម្រង",
      "filters.all": "ទាំងអស់",
      "walkin.title": "បន្ថែមអតិថិជនចូលផ្ទាល់",
      "webinbox.title": "ការកក់តាមគេហទំព័រ",
      "form.customerName": "ឈ្មោះអតិថិជន",
      "form.phone": "លេខទូរស័ព្ទ",
      "form.service": "សេវាកម្ម",
      "form.staff": "បុគ្គលិកទទួលបន្ទុក",
      "form.date": "កាលបរិច្ឆេទ",
      "form.time": "ម៉ោង",
      "form.price": "តម្លៃសេវាកម្ម ($)",
      "form.notes": "កំណត់ចំណាំ",
      "form.addBooking": "បន្ថែមការកក់",
      "staff.specialty": "ជំនាញ",
      "staff.status": "ស្ថានភាព",
      "staff.active": "កំពុងបម្រើការ",
      "staff.inactive": "ឈប់សម្រាក",
      "staff.scheme": "គម្រោងកម្រៃជើងសារ",
      "incentiveScheme.viewOnlyNote": "អ្នកកំពុងមើលក្នុងនាមជាអ្នកគិតលុយ/ជំនួយការ — កំណត់ Incentive អាចមើលបានតែប៉ុណ្ណោះ។",
      "incentiveScheme.category": "ជ្រើសរើសសេវាកម្ម",
      "incentiveScheme.type": "ប្រភេទ Incentive",
      "incentiveScheme.rate": "តម្លៃ Incentive",
      "incentiveScheme.percent": "ភាគរយ (%)",
      "incentiveScheme.fixed": "ចំនួនថេរ ($)",
      "incentiveScheme.addRule": "+ បន្ថែមជួរ",
      "incentiveScheme.save": "រក្សាទុក",
      "incentiveScheme.colService": "សេវាកម្ម",
      "incentiveScheme.colType": "ប្រភេទ",
      "incentiveScheme.colValue": "តម្លៃ",
      "incentiveRecords.title": "កំណត់ត្រាកម្រៃជើងសារ",
      "reports.bookingSummary": "សរុបការកក់",
      "reports.sourceSummary": "សរុបប្រភពការកក់",
      "reports.incentiveByStaff": "កម្រៃជើងសារសរុបតាមបុគ្គលិក",
      "reports.topStaff": "បុគ្គលិកឈានមុខតាមសេវាកម្មបញ្ចប់",
      "reports.servicePopularity": "ប្រជាប្រិយភាពសេវាកម្ម",
      "reports.revenue": "ប៉ាន់ស្មានចំណូល (សាកល្បង)",
      "reports.today": "ថ្ងៃនេះ",
      "reports.week": "សប្តាហ៍នេះ",
      "reports.month": "ខែនេះ",
      "settings.title": "ការគ្រប់គ្រងសាកល្បង",
      "settings.language": "ភាសា",
      "settings.roleView": "មើលតាមតួនាទី",
      "settings.owner": "ម្ចាស់",
      "settings.cashier": "អ្នកគិតលុយ/ជំនួយការ",
      "settings.resetData": "កំណត់ទិន្នន័យឡើងវិញ",
      "settings.resetBtn": "កំណត់ទិន្នន័យទាំងអស់ឡើងវិញ",
      "actions.view": "មើល",
      "actions.assign": "កំណត់បុគ្គលិក",
      "actions.updateStatus": "ប្តូរស្ថានភាព",
      "actions.markCompleted": "បញ្ចប់សេវាកម្ម",
      "actions.confirm": "បញ្ជាក់",
      "modal.bookingDetail": "ព័ត៌មានលម្អិតការកក់",
      "modal.assignStaff": "កំណត់បុគ្គលិក",
      "modal.updateStatus": "ប្តូរស្ថានភាព",
      "modal.close": "បិទ",
      "toast.saved": "រក្សាទុកបានជោគជ័យ",
      "toast.completedNeedsStaff": "សូមកំណត់បុគ្គលិកមុននឹងបញ្ចប់សេវាកម្ម",
      "toast.statusUpdated": "បានធ្វើបច្ចុប្បន្នភាពស្ថានភាព",
      "toast.staffAssigned": "បានកំណត់បុគ្គលិកដោយជោគជ័យ",
      "toast.bookingAdded": "បានបន្ថែមការកក់ដោយជោគជ័យ",
      "toast.reset": "ទិន្នន័យសាកល្បងត្រូវបានកំណត់ឡើងវិញ",
      "toast.noPermission": "អ្នកគ្មានសិទ្ធិកែប្រែផ្នែកនេះទេ",
      "common.any": "គ្មានកំណត់"
    },
    en: {
      "sidebar.subtitle": "Salon Admin",
      "sidebar.backToSite": "← Back to Website",
      "nav.overview": "Overview",
      "nav.bookings": "Booking Management",
      "nav.walkin": "Walk-in Entry",
      "nav.webinbox": "Website Inbox",
      "nav.staff": "Staff",
      "nav.incentiveScheme": "Incentive Scheme",
      "nav.incentiveRecords": "Incentive Records",
      "nav.reports": "Reports",
      "nav.settings": "Settings",
      "page.incentiveScheme": "Staff Incentive Scheme",
      "topbar.role": "Role",
      "topbar.colon": ":",
      "kpi.todayBookings": "Bookings Today",
      "kpi.monthBookings": "Bookings This Month",
      "kpi.walkin": "Walk-in Customers",
      "kpi.website": "Website Bookings",
      "kpi.completed": "Completed Services",
      "kpi.incentive": "Total Incentive This Month",
      "overview.recentBookings": "Recent Bookings",
      "overview.staffPerformance": "Staff Performance",
      "overview.bySource": "Bookings by Source",
      "overview.byStatus": "Bookings by Status",
      "overview.topStaff": "Top Staff by Incentive",
      "th.id": "Booking ID",
      "th.customer": "Customer",
      "th.phone": "Phone",
      "th.service": "Service",
      "th.staff": "Staff",
      "th.source": "Source",
      "th.date": "Date",
      "th.time": "Time",
      "th.status": "Status",
      "th.price": "Price",
      "th.actions": "Actions",
      "th.recordId": "Record ID",
      "th.bookingId": "Booking ID",
      "th.incentiveType": "Type",
      "th.incentiveRate": "Rate",
      "th.incentiveAmount": "Amount",
      "status.New": "New",
      "status.Confirmed": "Confirmed",
      "status.In Service": "In Service",
      "status.Completed": "Completed",
      "status.Cancelled": "Cancelled",
      "source.Walk-in": "Walk-in",
      "source.Website": "Website",
      "filters.date": "Date",
      "filters.clear": "Clear",
      "filters.all": "All",
      "walkin.title": "Add Walk-in Customer",
      "webinbox.title": "Website Booking Inbox",
      "form.customerName": "Customer Name",
      "form.phone": "Phone Number",
      "form.service": "Service",
      "form.staff": "Assigned Staff",
      "form.date": "Booking Date",
      "form.time": "Time",
      "form.price": "Service Price ($)",
      "form.notes": "Notes",
      "form.addBooking": "Add Booking",
      "staff.specialty": "Specialty",
      "staff.status": "Status",
      "staff.active": "Active",
      "staff.inactive": "Inactive",
      "staff.scheme": "Incentive Scheme",
      "incentiveScheme.viewOnlyNote": "You are viewing as Cashier/Admin — incentive scheme is view-only.",
      "incentiveScheme.category": "Service Category",
      "incentiveScheme.type": "Rate Type",
      "incentiveScheme.rate": "Rate",
      "incentiveScheme.percent": "Percentage",
      "incentiveScheme.fixed": "Fixed ($)",
      "incentiveScheme.addRule": "+ Add Rule",
      "incentiveScheme.save": "Save",
      "incentiveScheme.colService": "Service",
      "incentiveScheme.colType": "Type",
      "incentiveScheme.colValue": "Value",
      "incentiveRecords.title": "Incentive Records",
      "reports.bookingSummary": "Booking Summary",
      "reports.sourceSummary": "Booking Source Summary",
      "reports.incentiveByStaff": "Incentive Total by Staff",
      "reports.topStaff": "Top Staff by Completed Services",
      "reports.servicePopularity": "Service Popularity",
      "reports.revenue": "Revenue Estimate (Demo)",
      "reports.today": "Today",
      "reports.week": "This Week",
      "reports.month": "This Month",
      "settings.title": "Demo Controls",
      "settings.language": "Language",
      "settings.roleView": "Role Preview",
      "settings.owner": "Owner",
      "settings.cashier": "Cashier / Admin",
      "settings.resetData": "Reset Demo Data",
      "settings.resetBtn": "Reset All Data",
      "actions.view": "View",
      "actions.assign": "Assign Staff",
      "actions.updateStatus": "Update Status",
      "actions.markCompleted": "Mark Completed",
      "actions.confirm": "Confirm",
      "modal.bookingDetail": "Booking Detail",
      "modal.assignStaff": "Assign Staff",
      "modal.updateStatus": "Update Status",
      "modal.close": "Close",
      "toast.saved": "Saved successfully",
      "toast.completedNeedsStaff": "Please assign a staff member before marking completed",
      "toast.statusUpdated": "Status updated",
      "toast.staffAssigned": "Staff assigned successfully",
      "toast.bookingAdded": "Booking added successfully",
      "toast.reset": "Demo data has been reset",
      "toast.noPermission": "You do not have permission to edit this section",
      "common.any": "Unassigned"
    }
  };

  function t(key) {
    const settings = load(KEY_SETTINGS, { lang: "km", role: "owner" });
    const dict = I18N[settings.lang] || I18N.km;
    return dict[key] || key;
  }

  function applyStaticI18n() {
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      el.textContent = t(el.getAttribute("data-i18n"));
    });
    document.documentElement.lang = getSettings().lang === "km" ? "km" : "en";
  }

  /* ============================================================
     SETTINGS HELPERS
     ============================================================ */
  function getSettings() { return load(KEY_SETTINGS, { lang: "km", role: "owner" }); }
  function setSettings(patch) {
    const s = Object.assign(getSettings(), patch);
    save(KEY_SETTINGS, s);
    return s;
  }

  /* ============================================================
     TOAST
     ============================================================ */
  let toastTimer;
  function showToast(msg, type) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.className = "toast show" + (type ? " " + type : "");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.className = "toast"; }, 2600);
  }

  /* ============================================================
     STATUS BADGE HELPERS
     ============================================================ */
  function statusBadgeClass(status) {
    return {
      "New": "badge-new",
      "Confirmed": "badge-confirmed",
      "In Service": "badge-inservice",
      "Completed": "badge-completed",
      "Cancelled": "badge-cancelled"
    }[status] || "badge-new";
  }
  function sourceBadgeClass(source) {
    return source === "Walk-in" ? "badge-walkin" : "badge-website";
  }

  /* ============================================================
     DATE HELPERS
     ============================================================ */
  function isToday(dateStr) {
    return dateStr === new Date().toISOString().split("T")[0];
  }
  function isThisMonth(dateStr) {
    if (!dateStr) return false;
    const d = new Date(dateStr), now = new Date();
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  }
  function isThisWeek(dateStr) {
    if (!dateStr) return false;
    const d = new Date(dateStr), now = new Date();
    const start = new Date(now); start.setDate(now.getDate() - now.getDay());
    start.setHours(0,0,0,0);
    const end = new Date(start); end.setDate(start.getDate() + 7);
    return d >= start && d < end;
  }

  /* ============================================================
     NAVIGATION
     ============================================================ */
  function setupNav() {
    document.querySelectorAll(".nav-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        const page = btn.dataset.page;
        goToPage(page);
      });
    });
    document.getElementById("hamburger").addEventListener("click", () => {
      document.getElementById("sidebar").classList.toggle("open");
    });
  }

  const PAGE_TITLE_KEYS = {
    overview: "nav.overview", bookings: "nav.bookings", walkin: "nav.walkin",
    webinbox: "nav.webinbox", staff: "nav.staff", "incentive-scheme": "page.incentiveScheme",
    "incentive-records": "nav.incentiveRecords", reports: "nav.reports", settings: "nav.settings"
  };

  function updatePageTitle(page) {
    document.getElementById("pageTitle").textContent = t(PAGE_TITLE_KEYS[page]);
  }

  function goToPage(page) {
    document.querySelectorAll(".nav-item").forEach((b) => b.classList.toggle("active", b.dataset.page === page));
    document.querySelectorAll(".page").forEach((p) => p.classList.toggle("active", p.id === "page-" + page));
    document.getElementById("sidebar").classList.remove("open");
    updatePageTitle(page);
    renderPage(page);
  }

  function renderPage(page) {
    if (page === "overview") renderOverview();
    if (page === "bookings") renderBookingsPage();
    if (page === "walkin") renderWalkinPage();
    if (page === "webinbox") renderWebInbox();
    if (page === "staff") renderStaffPage();
    if (page === "incentive-scheme") renderIncentiveScheme();
    if (page === "incentive-records") renderIncentiveRecords();
    if (page === "reports") renderReports();
  }

  /* ============================================================
     ROLE APPLICATION
     ============================================================ */
  function applyRole() {
    const role = getSettings().role;
    document.body.classList.toggle("role-cashier", role === "cashier");
    document.getElementById("roleLabel").textContent = role === "owner" ? t("settings.owner") : t("settings.cashier");
    document.querySelectorAll(".owner-only").forEach((el) => {
      el.classList.toggle("hidden", role !== "owner");
    });
    // If cashier currently viewing incentive-scheme page and it becomes restricted, fine (view-only, not hidden by request)
  }

  /* ============================================================
     RENDER: OVERVIEW
     ============================================================ */
  function renderOverview() {
    const bookings = load(KEY_BOOKINGS, []);
    const records = load(KEY_RECORDS, []);

    const todayCount = bookings.filter((b) => isToday(b.date)).length;
    const monthCount = bookings.filter((b) => isThisMonth(b.date)).length;
    const walkinCount = bookings.filter((b) => b.source === "Walk-in").length;
    const websiteCount = bookings.filter((b) => b.source === "Website").length;
    const completedCount = bookings.filter((b) => b.status === "Completed").length;
    const incentiveMonth = records.filter((r) => isThisMonth(r.date)).reduce((sum, r) => sum + r.amount, 0);

    const kpis = [
      { label: t("kpi.todayBookings"), value: todayCount },
      { label: t("kpi.monthBookings"), value: monthCount },
      { label: t("kpi.walkin"), value: walkinCount },
      { label: t("kpi.website"), value: websiteCount },
      { label: t("kpi.completed"), value: completedCount },
      { label: t("kpi.incentive"), value: "$" + incentiveMonth.toFixed(2), gold: true }
    ];
    document.getElementById("kpiGrid").innerHTML = kpis.map((k) => `
      <div class="kpi-card ${k.gold ? "gold" : ""}">
        <div class="kpi-label">${k.label}</div>
        <div class="kpi-value">${k.value}</div>
      </div>
    `).join("");

    // Recent bookings table (latest 6 by date/time)
    const recent = [...bookings].sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time)).slice(0, 6);
    renderTableGeneric("recentBookingsTable", recent, false);

    // Staff performance (completed count + incentive total)
    const staff = load(KEY_STAFF, SEED_STAFF);
    const perf = staff.map((s) => {
      const completed = bookings.filter((b) => b.staff === s.name && b.status === "Completed").length;
      const incentive = records.filter((r) => r.staff === s.name).reduce((sum, r) => sum + r.amount, 0);
      return { name: s.name, role: s.role, completed, incentive };
    }).sort((a, b) => b.incentive - a.incentive);

    document.getElementById("staffPerformanceList").innerHTML = perf.map((p) => `
      <div class="staff-perf-item">
        <div>
          <div class="name">${p.name}</div>
          <div class="sub">${p.role} · ${p.completed} ${t("kpi.completed")}</div>
        </div>
        <div class="val">$${p.incentive.toFixed(2)}</div>
      </div>
    `).join("");

    // Charts
    renderBarChart("chartSource", [
      { label: t("source.Walk-in"), value: walkinCount },
      { label: t("source.Website"), value: websiteCount }
    ]);

    const statuses = ["New", "Confirmed", "In Service", "Completed", "Cancelled"];
    renderBarChart("chartStatus", statuses.map((s) => ({
      label: t("status." + s),
      value: bookings.filter((b) => b.status === s).length
    })));

    renderBarChart("chartTopStaff", perf.slice(0, 5).map((p) => ({
      label: p.name, value: +p.incentive.toFixed(2), isMoney: true
    })));
  }

  function renderBarChart(containerId, data) {
    const max = Math.max(1, ...data.map((d) => d.value));
    const el = document.getElementById(containerId);
    el.innerHTML = data.map((d) => `
      <div class="bar-row">
        <span class="bar-label">${d.label}</span>
        <span class="bar-track"><span class="bar-fill" style="width:${(d.value / max) * 100}%"></span></span>
        <span class="bar-value">${d.isMoney ? "$" + d.value : d.value}</span>
      </div>
    `).join("");
  }

  /* ============================================================
     GENERIC BOOKING TABLE RENDERER
     ============================================================ */
  function bookingRowHtml(b, showActions) {
    const staffName = b.staff || `<em style="color:#B7ABA0">${t("common.any")}</em>`;
    const canComplete = b.staff && b.status !== "Completed" && b.status !== "Cancelled";
    return `
      <tr data-id="${b.id}">
        <td>${b.id}</td>
        <td>${b.customerName}</td>
        <td>${b.phone}</td>
        <td>${b.service}</td>
        <td>${staffName}</td>
        <td><span class="badge ${sourceBadgeClass(b.source)}">${t("source." + b.source)}</span></td>
        <td>${b.date}</td>
        <td>${b.time}</td>
        <td><span class="badge ${statusBadgeClass(b.status)}">${t("status." + b.status)}</span></td>
        <td>$${b.price}</td>
        ${showActions ? `<td>
          <div class="row-actions">
            <button class="icon-btn" data-action="view" data-id="${b.id}">${t("actions.view")}</button>
            <button class="icon-btn" data-action="assign" data-id="${b.id}">${t("actions.assign")}</button>
            <button class="icon-btn primary" data-action="complete" data-id="${b.id}" ${canComplete ? "" : "disabled"}>${t("actions.markCompleted")}</button>
          </div>
        </td>` : ""}
      </tr>
    `;
  }

  function renderTableGeneric(tableId, list, showActions) {
    const table = document.getElementById(tableId);
    const headers = ["th.id","th.customer","th.phone","th.service","th.staff","th.source","th.date","th.time","th.status","th.price"];
    let headHtml = headers.map((h) => `<th>${t(h)}</th>`).join("");
    if (showActions) headHtml += `<th>${t("th.actions")}</th>`;
    table.querySelector("thead").innerHTML = `<tr>${headHtml}</tr>`;
    table.querySelector("tbody").innerHTML = list.map((b) => bookingRowHtml(b, showActions)).join("") ||
      `<tr><td colspan="${headers.length + (showActions ? 1 : 0)}" style="text-align:center;color:#B7ABA0;padding:24px;">—</td></tr>`;

    if (showActions) {
      table.querySelectorAll("[data-action]").forEach((btn) => {
        btn.addEventListener("click", () => handleRowAction(btn.dataset.action, btn.dataset.id));
      });
    }
  }

  /* ============================================================
     RENDER: BOOKING MANAGEMENT PAGE
     ============================================================ */
  function populateFilterOptions() {
    const bookings = load(KEY_BOOKINGS, []);
    const staff = load(KEY_STAFF, SEED_STAFF);

    const serviceSel = document.getElementById("filterService");
    serviceSel.innerHTML = `<option value="">${t("filters.all")} - ${t("form.service")}</option>` +
      SERVICE_CATALOG.map((s) => `<option value="${s.name}">${s.name}</option>`).join("");

    const staffSel = document.getElementById("filterStaff");
    staffSel.innerHTML = `<option value="">${t("filters.all")} - ${t("form.staff")}</option>` +
      staff.map((s) => `<option value="${s.name}">${s.name}</option>`).join("");

    const statusSel = document.getElementById("filterStatus");
    statusSel.innerHTML = `<option value="">${t("filters.all")} - ${t("th.status")}</option>` +
      ["New","Confirmed","In Service","Completed","Cancelled"].map((s) => `<option value="${s}">${t("status."+s)}</option>`).join("");

    const sourceSel = document.getElementById("filterSource");
    sourceSel.innerHTML = `<option value="">${t("filters.all")} - ${t("th.source")}</option>` +
      ["Walk-in","Website"].map((s) => `<option value="${s}">${t("source."+s)}</option>`).join("");
  }

  function renderBookingsPage() {
    populateFilterOptions();
    applyBookingFilters();
  }

  function applyBookingFilters() {
    let bookings = load(KEY_BOOKINGS, []);
    const date = document.getElementById("filterDate").value;
    const service = document.getElementById("filterService").value;
    const staff = document.getElementById("filterStaff").value;
    const status = document.getElementById("filterStatus").value;
    const source = document.getElementById("filterSource").value;

    if (date) bookings = bookings.filter((b) => b.date === date);
    if (service) bookings = bookings.filter((b) => b.service === service);
    if (staff) bookings = bookings.filter((b) => b.staff === staff);
    if (status) bookings = bookings.filter((b) => b.status === status);
    if (source) bookings = bookings.filter((b) => b.source === source);

    bookings.sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
    renderTableGeneric("bookingsTable", bookings, true);
  }

  function setupBookingFilters() {
    ["filterDate","filterService","filterStaff","filterStatus","filterSource"].forEach((id) => {
      document.getElementById(id).addEventListener("change", applyBookingFilters);
    });
    document.getElementById("clearFilters").addEventListener("click", () => {
      document.getElementById("filterDate").value = "";
      document.getElementById("filterService").value = "";
      document.getElementById("filterStaff").value = "";
      document.getElementById("filterStatus").value = "";
      document.getElementById("filterSource").value = "";
      applyBookingFilters();
    });
  }

  /* ============================================================
     ROW ACTIONS: view / assign / complete
     ============================================================ */
  function handleRowAction(action, id) {
    const bookings = load(KEY_BOOKINGS, []);
    const booking = bookings.find((b) => b.id === id);
    if (!booking) return;

    if (action === "view") openViewModal(booking);
    if (action === "assign") openAssignModal(booking);
    if (action === "complete") markCompleted(booking.id);
  }

  function markCompleted(id) {
    const bookings = load(KEY_BOOKINGS, []);
    const booking = bookings.find((b) => b.id === id);
    if (!booking) return;
    if (!booking.staff) {
      showToast(t("toast.completedNeedsStaff"), "error");
      return;
    }
    booking.status = "Completed";
    save(KEY_BOOKINGS, bookings);
    generateIncentiveRecordIfNeeded(booking);
    showToast(t("toast.statusUpdated"), "success");
    refreshCurrentPage();
  }

  function openViewModal(booking) {
    document.getElementById("modalTitle").textContent = t("modal.bookingDetail");
    document.getElementById("modalBody").innerHTML = `
      <div class="detail-row"><strong>${t("th.id")}</strong><span>${booking.id}</span></div>
      <div class="detail-row"><strong>${t("th.customer")}</strong><span>${booking.customerName}</span></div>
      <div class="detail-row"><strong>${t("th.phone")}</strong><span>${booking.phone}</span></div>
      <div class="detail-row"><strong>${t("th.service")}</strong><span>${booking.service}</span></div>
      <div class="detail-row"><strong>${t("th.staff")}</strong><span>${booking.staff || t("common.any")}</span></div>
      <div class="detail-row"><strong>${t("th.source")}</strong><span>${t("source."+booking.source)}</span></div>
      <div class="detail-row"><strong>${t("th.date")}</strong><span>${booking.date}</span></div>
      <div class="detail-row"><strong>${t("th.time")}</strong><span>${booking.time}</span></div>
      <div class="detail-row"><strong>${t("th.status")}</strong><span>${t("status."+booking.status)}</span></div>
      <div class="detail-row"><strong>${t("th.price")}</strong><span>$${booking.price}</span></div>
      <div class="detail-row"><strong>${t("form.notes")}</strong><span>${booking.notes || "—"}</span></div>
      <div class="modal-actions">
        <select id="modalStatusSelect" style="margin-bottom:0;">
          ${["New","Confirmed","In Service","Completed","Cancelled"].map((s) => `<option value="${s}" ${s===booking.status?"selected":""}>${t("status."+s)}</option>`).join("")}
        </select>
        <button class="btn-primary" id="modalStatusSave">${t("actions.updateStatus")}</button>
      </div>
    `;
    openModal();
    document.getElementById("modalStatusSave").addEventListener("click", () => {
      const newStatus = document.getElementById("modalStatusSelect").value;
      if (newStatus === "Completed" && !booking.staff) {
        showToast(t("toast.completedNeedsStaff"), "error");
        return;
      }
      const bookings = load(KEY_BOOKINGS, []);
      const b2 = bookings.find((b) => b.id === booking.id);
      b2.status = newStatus;
      save(KEY_BOOKINGS, bookings);
      if (newStatus === "Completed") generateIncentiveRecordIfNeeded(b2);
      showToast(t("toast.statusUpdated"), "success");
      closeModal();
      refreshCurrentPage();
    });
  }

  function openAssignModal(booking) {
    const staff = load(KEY_STAFF, SEED_STAFF).filter((s) => s.active);
    document.getElementById("modalTitle").textContent = t("modal.assignStaff");
    document.getElementById("modalBody").innerHTML = `
      <div class="detail-row"><strong>${t("th.id")}</strong><span>${booking.id}</span></div>
      <div class="detail-row"><strong>${t("th.customer")}</strong><span>${booking.customerName}</span></div>
      <div class="detail-row"><strong>${t("th.service")}</strong><span>${booking.service}</span></div>
      <select id="modalStaffSelect" style="margin-top:16px;">
        <option value="">${t("common.any")}</option>
        ${staff.map((s) => `<option value="${s.name}" ${s.name===booking.staff?"selected":""}>${s.name} — ${s.role}</option>`).join("")}
      </select>
      <div class="modal-actions">
        <button class="btn-primary" id="modalAssignSave">${t("actions.assign")}</button>
      </div>
    `;
    openModal();
    document.getElementById("modalAssignSave").addEventListener("click", () => {
      const val = document.getElementById("modalStaffSelect").value;
      const bookings = load(KEY_BOOKINGS, []);
      const b2 = bookings.find((b) => b.id === booking.id);
      b2.staff = val;
      if (b2.status === "New") b2.status = "Confirmed";
      save(KEY_BOOKINGS, bookings);
      showToast(t("toast.staffAssigned"), "success");
      closeModal();
      refreshCurrentPage();
    });
  }

  function openModal() { document.getElementById("modalOverlay").classList.add("show"); }
  function closeModal() { document.getElementById("modalOverlay").classList.remove("show"); }

  function setupModal() {
    document.getElementById("modalClose").addEventListener("click", closeModal);
    document.getElementById("modalOverlay").addEventListener("click", (e) => {
      if (e.target.id === "modalOverlay") closeModal();
    });
  }

  /* ============================================================
     RENDER: WALK-IN ENTRY PAGE
     ============================================================ */
  function renderWalkinPage() {
    const serviceSel = document.getElementById("wService");
    serviceSel.innerHTML = SERVICE_CATALOG.map((s) => `<option value="${s.name}">${s.name} — $${s.price}</option>`).join("");
    serviceSel.onchange = () => {
      document.getElementById("wPrice").value = priceOf(serviceSel.value);
    };
    serviceSel.dispatchEvent(new Event("change"));

    const staffSel = document.getElementById("wStaff");
    const staff = load(KEY_STAFF, SEED_STAFF).filter((s) => s.active);
    staffSel.innerHTML = staff.map((s) => `<option value="${s.name}">${s.name} — ${s.role}</option>`).join("");

    document.getElementById("wDate").min = new Date().toISOString().split("T")[0];
    document.getElementById("wDate").value = new Date().toISOString().split("T")[0];
  }

  function setupWalkinForm() {
    document.getElementById("walkinForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const bookings = load(KEY_BOOKINGS, []);
      const nextNum = bookings.reduce((max, b) => {
        const m = /BK-(\d+)/.exec(b.id || "");
        return m ? Math.max(max, parseInt(m[1], 10)) : max;
      }, 0) + 1;
      const service = document.getElementById("wService").value;
      const booking = {
        id: "BK-" + String(nextNum).padStart(3, "0"),
        customerName: document.getElementById("wCustName").value.trim(),
        phone: document.getElementById("wPhone").value.trim(),
        service,
        category: categoryOf(service),
        price: parseFloat(document.getElementById("wPrice").value) || priceOf(service),
        staff: document.getElementById("wStaff").value,
        source: "Walk-in",
        date: document.getElementById("wDate").value,
        time: document.getElementById("wTime").value,
        status: "Confirmed",
        notes: document.getElementById("wNotes").value.trim(),
        createdAt: new Date().toISOString()
      };
      bookings.push(booking);
      save(KEY_BOOKINGS, bookings);
      showToast(t("toast.bookingAdded"), "success");
      e.target.reset();
      renderWalkinPage();
    });
  }

  /* ============================================================
     RENDER: WEBSITE INBOX PAGE
     ============================================================ */
  function renderWebInbox() {
    importWebsiteBookings(); // catch any new submissions
    const bookings = load(KEY_BOOKINGS, []).filter((b) => b.source === "Website");
    bookings.sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
    renderTableInto("webinboxTable", bookings, true);
  }

  function renderTableInto(tableId, list, showActions) {
    renderTableGeneric(tableId, list, showActions);
  }

  /* ============================================================
     RENDER: STAFF PAGE
     ============================================================ */
  function renderStaffPage() {
    const staff = load(KEY_STAFF, SEED_STAFF);
    const schemes = load(KEY_SCHEMES, SEED_SCHEMES);
    document.getElementById("staffCards").innerHTML = staff.map((s) => {
      const rules = schemes[s.id] || [];
      const summary = rules.map((r) => r.type === "fixed" ? `${r.category}: $${r.rate}` : `${r.category}: ${r.rate}%`).join(" · ") || "—";
      const initials = s.name.slice(0,2).toUpperCase();
      return `
        <div class="staff-card">
          <div class="staff-card-head">
            <div class="staff-avatar">${initials}</div>
            <div>
              <h4>${s.name}</h4>
              <div class="staff-role">${s.role}</div>
            </div>
            <span class="staff-status ${s.active ? "active" : "inactive"}">${s.active ? t("staff.active") : t("staff.inactive")}</span>
          </div>
          <div class="staff-meta-row"><span>${t("staff.specialty")}</span><strong>${s.specialty}</strong></div>
          <div class="staff-meta-row"><span>${t("staff.scheme")}</span><strong style="text-align:right;max-width:60%;">${summary}</strong></div>
        </div>
      `;
    }).join("");
  }

  /* ============================================================
     RENDER: INCENTIVE SCHEME PAGE (Owner editable / Cashier view-only)
     ============================================================ */
  function renderIncentiveScheme() {
    const staff = load(KEY_STAFF, SEED_STAFF);
    const schemes = load(KEY_SCHEMES, SEED_SCHEMES);
    const isOwner = getSettings().role === "owner";
    const categories = [...new Set(SERVICE_CATALOG.map((s) => s.category))];

    document.getElementById("incentiveSchemeCards").innerHTML = staff.map((s) => {
      const rules = schemes[s.id] || [];
      const rowsHtml = rules.map((r, idx) => `
        <div class="scheme-row ${isOwner ? "" : "readonly"}" data-staff="${s.id}" data-idx="${idx}">
          <select class="rule-category" ${isOwner ? "" : "disabled"}>
            ${categories.map((c) => `<option value="${c}" ${c===r.category?"selected":""}>${c}</option>`).join("")}
          </select>
          <select class="rule-type" ${isOwner ? "" : "disabled"}>
            <option value="percent" ${r.type==="percent"?"selected":""}>${t("incentiveScheme.percent")}</option>
            <option value="fixed" ${r.type==="fixed"?"selected":""}>${t("incentiveScheme.fixed")}</option>
          </select>
          <div class="rule-value-wrap">
            <input type="number" class="rule-rate" value="${r.rate}" min="0" step="0.5" ${isOwner ? "" : "disabled"}>
            <span class="rule-unit">${r.type === "fixed" ? "$" : "%"}</span>
          </div>
        </div>
      `).join("");
      return `
        <div class="incentive-card">
          <div class="incentive-card-head">
            <h4>${s.name}</h4>
            <span class="staff-role">${s.role}</span>
          </div>
          ${rules.length ? `
            <div class="scheme-col-labels">
              <span>${t("incentiveScheme.colService")}</span>
              <span>${t("incentiveScheme.colType")}</span>
              <span>${t("incentiveScheme.colValue")}</span>
            </div>` : ""}
          <div class="scheme-rows">
            ${rowsHtml || `<p class="scheme-empty">—</p>`}
          </div>
          ${isOwner ? `<button class="add-rule-btn" data-staff="${s.id}" data-action="add-rule">${t("incentiveScheme.addRule")}</button>` : ""}
        </div>
      `;
    }).join("");

    if (isOwner) {
      // Save on change (auto-save demo)
      document.querySelectorAll(".scheme-row").forEach((row) => {
        row.querySelectorAll("select, input").forEach((input) => {
          input.addEventListener("change", () => saveSchemeRow(row));
        });
        // Live-update the $ / % unit suffix when rate type changes
        const typeSelect = row.querySelector(".rule-type");
        const unitEl = row.querySelector(".rule-unit");
        typeSelect.addEventListener("change", () => {
          unitEl.textContent = typeSelect.value === "fixed" ? "$" : "%";
        });
      });
      document.querySelectorAll('[data-action="add-rule"]').forEach((btn) => {
        btn.addEventListener("click", () => addSchemeRule(btn.dataset.staff));
      });
    }
  }

  function saveSchemeRow(row) {
    const staffId = row.dataset.staff;
    const idx = parseInt(row.dataset.idx, 10);
    const schemes = load(KEY_SCHEMES, SEED_SCHEMES);
    const rules = schemes[staffId] || [];
    rules[idx] = {
      category: row.querySelector(".rule-category").value,
      type: row.querySelector(".rule-type").value,
      rate: parseFloat(row.querySelector(".rule-rate").value) || 0
    };
    schemes[staffId] = rules;
    save(KEY_SCHEMES, schemes);
    showToast(t("toast.saved"), "success");
  }

  function addSchemeRule(staffId) {
    const schemes = load(KEY_SCHEMES, SEED_SCHEMES);
    const rules = schemes[staffId] || [];
    const categories = [...new Set(SERVICE_CATALOG.map((s) => s.category))];
    rules.push({ category: categories[0], type: "percent", rate: 10 });
    schemes[staffId] = rules;
    save(KEY_SCHEMES, schemes);
    renderIncentiveScheme();
  }

  /* ============================================================
     RENDER: INCENTIVE RECORDS PAGE
     ============================================================ */
  function renderIncentiveRecords() {
    const records = load(KEY_RECORDS, []).slice().sort((a,b) => (b.date).localeCompare(a.date));
    const table = document.getElementById("incentiveRecordsTable");
    const headers = ["th.recordId","th.bookingId","th.date","th.customer","th.service","th.staff","th.price","th.incentiveType","th.incentiveRate","th.incentiveAmount","th.status"];
    table.querySelector("thead").innerHTML = `<tr>${headers.map((h) => `<th>${t(h)}</th>`).join("")}</tr>`;
    table.querySelector("tbody").innerHTML = records.map((r) => `
      <tr>
        <td>${r.id}</td>
        <td>${r.bookingId}</td>
        <td>${r.date}</td>
        <td>${r.customer}</td>
        <td>${r.service}</td>
        <td>${r.staff}</td>
        <td>$${r.price}</td>
        <td>${r.type === "fixed" ? t("incentiveScheme.fixed") : t("incentiveScheme.percent")}</td>
        <td>${r.type === "fixed" ? "$" + r.rate : r.rate + "%"}</td>
        <td><strong>$${r.amount.toFixed(2)}</strong></td>
        <td><span class="badge badge-completed">${r.status}</span></td>
      </tr>
    `).join("") || `<tr><td colspan="11" style="text-align:center;color:#B7ABA0;padding:24px;">—</td></tr>`;
  }

  /* ============================================================
     RENDER: REPORTS PAGE
     ============================================================ */
  function renderReports() {
    const bookings = load(KEY_BOOKINGS, []);
    const records = load(KEY_RECORDS, []);
    const staff = load(KEY_STAFF, SEED_STAFF);

    // Booking summary
    document.getElementById("reportBookingSummary").innerHTML = `
      <div class="report-line"><span>${t("reports.today")}</span><strong>${bookings.filter(b=>isToday(b.date)).length}</strong></div>
      <div class="report-line"><span>${t("reports.week")}</span><strong>${bookings.filter(b=>isThisWeek(b.date)).length}</strong></div>
      <div class="report-line"><span>${t("reports.month")}</span><strong>${bookings.filter(b=>isThisMonth(b.date)).length}</strong></div>
    `;

    // Source summary
    const walkin = bookings.filter(b=>b.source==="Walk-in").length;
    const website = bookings.filter(b=>b.source==="Website").length;
    document.getElementById("reportSourceSummary").innerHTML = `
      <div class="report-line"><span>${t("source.Walk-in")}</span><strong>${walkin}</strong></div>
      <div class="report-line"><span>${t("source.Website")}</span><strong>${website}</strong></div>
    `;

    // Incentive by staff
    document.getElementById("reportIncentiveByStaff").innerHTML = staff.map((s) => {
      const total = records.filter(r=>r.staff===s.name).reduce((sum,r)=>sum+r.amount,0);
      return `<div class="report-line"><span>${s.name}</span><strong>$${total.toFixed(2)}</strong></div>`;
    }).join("");

    // Top staff by completed services
    const completedByStaff = staff.map((s) => ({
      name: s.name,
      count: bookings.filter(b=>b.staff===s.name && b.status==="Completed").length
    })).sort((a,b)=>b.count-a.count);
    document.getElementById("reportTopStaff").innerHTML = completedByStaff.map((s) =>
      `<div class="report-line"><span>${s.name}</span><strong>${s.count}</strong></div>`
    ).join("");

    // Service popularity
    const svcCount = {};
    bookings.forEach((b) => { svcCount[b.service] = (svcCount[b.service]||0) + 1; });
    const svcSorted = Object.entries(svcCount).sort((a,b)=>b[1]-a[1]);
    document.getElementById("reportServicePopularity").innerHTML = svcSorted.map(([name,count]) =>
      `<div class="report-line"><span>${name}</span><strong>${count}</strong></div>`
    ).join("") || `<div class="report-line"><span>—</span></div>`;

    // Revenue estimate (completed bookings only, demo only)
    const revenue = bookings.filter(b=>b.status==="Completed").reduce((sum,b)=>sum+b.price,0);
    const incentiveTotal = records.reduce((sum,r)=>sum+r.amount,0);
    document.getElementById("reportRevenue").innerHTML = `
      <div class="report-line"><span>${t("kpi.completed")}</span><strong>$${revenue.toFixed(2)}</strong></div>
      <div class="report-line"><span>${t("nav.incentiveRecords")}</span><strong>-$${incentiveTotal.toFixed(2)}</strong></div>
      <div class="report-line"><span><strong>Net (Demo)</strong></span><strong>$${(revenue-incentiveTotal).toFixed(2)}</strong></div>
    `;
  }

  /* ============================================================
     SETTINGS: LANGUAGE / ROLE / RESET
     ============================================================ */
  function setupSettings() {
    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        setSettings({ lang: btn.dataset.lang });
        document.querySelectorAll(".lang-btn").forEach((b) => b.classList.toggle("active", b.dataset.lang === btn.dataset.lang));
        fullRerender();
      });
    });
    document.querySelectorAll(".role-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        setSettings({ role: btn.dataset.role });
        document.querySelectorAll(".role-btn").forEach((b) => b.classList.toggle("active", b.dataset.role === btn.dataset.role));
        applyRole();
        fullRerender();
      });
    });
    document.getElementById("resetDataBtn").addEventListener("click", () => {
      if (!confirm("Reset all demo data? This cannot be undone.")) return;
      [KEY_BOOKINGS, KEY_STAFF, KEY_SCHEMES, KEY_RECORDS, KEY_IMPORTED, KEY_WEBSITE_BOOKINGS].forEach((k) => localStorage.removeItem(k));
      initData();
      showToast(t("toast.reset"), "success");
      fullRerender();
      goToPage("overview");
    });
  }

  function syncSettingsUI() {
    const s = getSettings();
    document.querySelectorAll(".lang-btn").forEach((b) => b.classList.toggle("active", b.dataset.lang === s.lang));
    document.querySelectorAll(".role-btn").forEach((b) => b.classList.toggle("active", b.dataset.role === s.role));
  }

  /* ============================================================
     REFRESH HELPERS
     ============================================================ */
  function currentPage() {
    const active = document.querySelector(".nav-item.active");
    return active ? active.dataset.page : "overview";
  }
  function refreshCurrentPage() { renderPage(currentPage()); }

  function fullRerender() {
    applyStaticI18n();
    syncSettingsUI();
    applyRole();
    updatePageTitle(currentPage());
    renderPage(currentPage());
  }

  /* ============================================================
     INIT
     ============================================================ */
  document.addEventListener("DOMContentLoaded", () => {
    initData();
    setupNav();
    setupModal();
    setupBookingFilters();
    setupWalkinForm();
    setupSettings();

    applyStaticI18n();
    syncSettingsUI();
    applyRole();
    goToPage("overview");
  });
})();
