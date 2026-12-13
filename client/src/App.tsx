import React, { useState, useEffect } from 'react';
import { api, authStorage, User, TimeSlot, Appointment } from './services/api';

export interface ClinicBrand {
  id: string;
  name: string;
  nameEn: string;
  tagline: string;
  taglineEn: string;
  shortName: string;
}

export const CLINIC_OPTIONS: ClinicBrand[] = [
  {
    id: 'smilesync',
    name: 'SmileSync คลินิกทันตกรรม',
    nameEn: 'SmileSync Dental Clinic',
    tagline: 'คลินิกทันตกรรมสมัยใหม่ ดูแลรอยยิ้มอย่างอ่อนโยนและตรงเวลา · Final Release v1.0',
    taglineEn: 'Contemporary Aesthetic Dentistry & Precision Scheduling · Final Release v1.0',
    shortName: 'SS',
  },
];

export interface DentistInfo {
  id: string;
  name: string;
  nameEn: string;
  specialty: string;
  specialtyEn: string;
}

const DEFAULT_DENTISTS: DentistInfo[] = [
  {
    id: 'dentist-somchai',
    name: 'ทพ.สมชาย ใจดี',
    nameEn: 'Dr. Somchai Jaidee, D.D.S.',
    specialty: 'ทันตกรรมทั่วไปและทันตศัลยศาสตร์',
    specialtyEn: 'General Dentistry & Oral Surgery',
  },
  {
    id: 'dentist-suda',
    name: 'ทพญ.สุดา รักฟัน',
    nameEn: 'Dr. Suda Rakfun, D.D.S.',
    specialty: 'ทันตกรรมจัดฟันและทันตกรรมเพื่อความงาม',
    specialtyEn: 'Orthodontics & Aesthetic Dentistry',
  },
];

export interface DentalProcedure {
  id: string;
  code: string;
  name: string;
  nameEn: string;
  category: string;
  categoryEn: string;
  description: string;
  descriptionEn: string;
  durationMinutes: number;
  priceRange: string;
  priceRangeEn: string;
  recommendedDentistId: string;
}

export const DENTAL_SERVICES_CATALOG: DentalProcedure[] = [
  {
    id: 'scaling',
    code: 'GEN-01',
    name: 'ขูดหินปูนและขัดฟัน',
    nameEn: 'Scaling & Air-Flow Polishing',
    category: 'ทันตกรรมทั่วไป',
    categoryEn: 'General Dentistry',
    description: 'ขจัดคราบหินปูนและคราบสะสมบนผิวฟันเพื่อสุขภาพเหงือกที่ดี ลดกลิ่นปากและป้องกันโรคปริทันต์อักเสบ',
    descriptionEn: 'Deep tartar and plaque removal with gentle polishing for healthy gums and fresh breath.',
    durationMinutes: 30,
    priceRange: '800 - 1,200 บาท',
    priceRangeEn: '800 - 1,200 THB',
    recommendedDentistId: 'dentist-somchai',
  },
  {
    id: 'filling',
    code: 'GEN-02',
    name: 'อุดฟันด้วยวัสดุสีเหมือนฟัน',
    nameEn: 'Composite Resin Dental Filling',
    category: 'ทันตกรรมทั่วไป',
    categoryEn: 'General Dentistry',
    description: 'บูรณะฟันผุหรือฟันแตกบิ่นด้วยเรซินคอมโพสิตคุณภาพสูง สีเนียนกลมกลืนเป็นธรรมชาติ',
    descriptionEn: 'Tooth-colored composite restoration to repair cavities and chips naturally and seamlessly.',
    durationMinutes: 30,
    priceRange: '900 - 1,800 บาท/ซี่',
    priceRangeEn: '900 - 1,800 THB/tooth',
    recommendedDentistId: 'dentist-somchai',
  },
  {
    id: 'checkup',
    code: 'GEN-03',
    name: 'ตรวจสุขภาพฟันและช่องปากประจำปี',
    nameEn: 'Annual Comprehensive Dental Checkup',
    category: 'ทันตกรรมทั่วไป',
    categoryEn: 'General Dentistry',
    description: 'ตรวจเช็กสุขภาพฟัน เหงือก และเนื้อเยื่อในช่องปากอย่างละเอียดโดยทันตแพทย์ เพื่อคัดกรองปัญหาก่อนลุกลาม',
    descriptionEn: 'Detailed visual and radiographic dental examination to diagnose oral issues early.',
    durationMinutes: 30,
    priceRange: '300 - 500 บาท (ฟรีเมื่อทำหัตถการ)',
    priceRangeEn: '300 - 500 THB (Complimentary with treatment)',
    recommendedDentistId: 'dentist-somchai',
  },
  {
    id: 'extraction',
    code: 'SURG-01',
    name: 'ถอนฟันธรรมดา',
    nameEn: 'Simple Tooth Extraction',
    category: 'ทันตกรรมทั่วไป',
    categoryEn: 'General Dentistry',
    description: 'ถอนฟันที่ไม่สามารถบูรณะได้ ด้วยเทคนิคที่นุ่มนวลและลดการบาดเจ็บของเนื้อเยื่อ',
    descriptionEn: 'Gentle extraction of non-restorable teeth with minimally invasive techniques.',
    durationMinutes: 30,
    priceRange: '800 - 1,500 บาท/ซี่',
    priceRangeEn: '800 - 1,500 THB/tooth',
    recommendedDentistId: 'dentist-somchai',
  },
  {
    id: 'wisdom-tooth',
    code: 'SURG-02',
    name: 'ผ่าฟันคุดและถอนฟันคุด',
    nameEn: 'Wisdom Tooth Minor Oral Surgery',
    category: 'ทันตกรรมเฉพาะทาง',
    categoryEn: 'Specialized Care',
    description: 'ผ่าตัดและถอนฟันคุดที่ฝังใต้เหงือกหรือเบียดฟันข้างเคียง โดยทันตแพทย์ผู้เชี่ยวชาญศัลยศาสตร์ช่องปาก',
    descriptionEn: 'Surgical extraction of impacted third molars by certified oral surgeons.',
    durationMinutes: 30,
    priceRange: '2,000 - 4,500 บาท/ซี่',
    priceRangeEn: '2,000 - 4,500 THB/tooth',
    recommendedDentistId: 'dentist-somchai',
  },
  {
    id: 'ortho-braces',
    code: 'ORTHO-01',
    name: 'ปรึกษาและวางแผนจัดฟัน (จัดฟันธรรมดา / จัดฟันโลหะ)',
    nameEn: 'Orthodontic Consultation (Conventional Braces)',
    category: 'ทันตกรรมเฉพาะทาง',
    categoryEn: 'Specialized Care',
    description: 'ตรวจประเมินโครงสร้างฟันและการสบฟัน วางแผนการรักษาจัดฟันแบบธรรมดา/โลหะ พร้อมรับฟังแผนการรักษากับทันตแพทย์เฉพาะทาง',
    descriptionEn: 'Comprehensive bite analysis and treatment planning for conventional metal braces with certified orthodontist.',
    durationMinutes: 30,
    priceRange: 'ฟรีค่าตรวจ (คอร์ส 35,000 - 65,000 บาท)',
    priceRangeEn: 'Complimentary (Treatment 35,000 - 65,000 THB)',
    recommendedDentistId: 'dentist-suda',
  },
  {
    id: 'teeth-whitening',
    code: 'COSM-01',
    name: 'ฟอกสีฟันระบบ Cool Light',
    nameEn: 'In-Clinic Cool Light Whitening',
    category: 'ทันตกรรมเพื่อความงาม',
    categoryEn: 'Cosmetic Dentistry',
    description: 'ปรับเฉดฟันให้ขาวกระจ่างใสอย่างปลอดภัย ไม่ทำลายเคลือบฟัน พร้อมเคลือบสารลดอาการเสียวฟัน',
    descriptionEn: 'Safe and effective in-office whitening brightening your smile up to 5-8 shades in one visit.',
    durationMinutes: 30,
    priceRange: '4,500 - 6,500 บาท',
    priceRangeEn: '4,500 - 6,500 THB',
    recommendedDentistId: 'dentist-suda',
  },
  {
    id: 'custom-service',
    code: 'CUSTOM-01',
    name: 'ตรวจวินิจฉัยเฉพาะบุคคล หรือบริการอื่นๆ',
    nameEn: 'Custom Consultation & Other Dental Procedures',
    category: 'ตรวจรักษาเฉพาะบุคคล',
    categoryEn: 'Custom Consultation',
    description: 'ปรึกษาอาการปวดฟัน ฟันคุด ตรวจสุขภาพช่องปาก หรือหัตถการอื่นๆ พร้อมประเมินค่ารักษาก่อนเริ่ม',
    descriptionEn: 'Oral exam, toothache consultation, wisdom tooth review, or custom dental procedures.',
    durationMinutes: 30,
    priceRange: 'ประเมินตามหัตถการ (เริ่มต้น 500 บาท)',
    priceRangeEn: 'Case-by-case assessment (Starting from 500 THB)',
    recommendedDentistId: 'dentist-somchai',
  },
];

export type Language = 'th' | 'en';

export const I18N = {
  th: {
    clinicTitle: 'SmileSync คลินิกทันตกรรม',
    tagline: 'คลินิกทันตกรรมสมัยใหม่ ดูแลรอยยิ้มอย่างอ่อนโยนและตรงเวลา · Final Release v1.0',
    signInHeader: 'เข้าสู่ระบบบัญชี SmileSync',
    signInSub: 'ระบบนัดหมายออนไลน์และติดตามสถานะการรักษา (v1.0)',
    emailLabel: 'อีเมลบัญชีผู้ใช้',
    passwordLabel: 'รหัสผ่าน',
    signInBtn: 'เข้าสู่ระบบ',
    signingIn: 'กำลังตรวจสอบ...',
    quickLoginTitle: 'เลือกบัญชีทดสอบด่วน:',
    quickCust1: 'คนไข้ 1 (สมศักดิ์ รักฟันดี)',
    quickCust2: 'คนไข้ 2 (วิภาดา ยิ้มสวย)',
    quickStaff: 'เจ้าหน้าที่คลินิก (สมหญิง ผู้ช่วยทันตแพทย์)',
    logoutBtn: 'ออกจากระบบ',
    staffBadge: 'เจ้าหน้าที่คลินิก',
    customerBadge: 'คนไข้',
    // Nav tabs
    tabCatalog: 'รายการบริการและค่ารักษา',
    tabBooking: 'จองเวลานัดหมาย',
    tabMyAppointments: 'นัดหมายของฉัน',
    tabStaffDashboard: 'จัดการนัดหมาย',
    tabStaffPlanner: 'วางแผนตารางเวร',
    tabCustomerView: 'มุมมองคนไข้',
    // Hero Banner
    heroTitle: 'ยกระดับรอยยิ้มอย่างมั่นใจ ด้วยทันตกรรมสไตล์โมเดิร์นบูติก',
    heroSub: 'สัมผัสประสบการณ์ตรวจรักษาที่ผ่อนคลาย อบอุ่น และตรงเวลา โดยทีมทันตแพทย์เฉพาะทาง',
    heroBadge1: '✓ นัดหมายตรงเวลา ไม่ต้องรอนาน',
    heroBadge2: '✓ ทันตแพทย์เฉพาะทางผู้เชี่ยวชาญ',
    heroBadge3: '✓ เครื่องมือสะอาดมาตรฐานสากล',
    heroActionCatalog: 'ดูรายการบริการและราคา',
    heroActionBook: 'จองเวลานัดหมายทันที',
    // Catalog
    catalogTitle: 'สารบัญบริการและอัตราค่ารักษาทันตกรรม',
    catalogSub: 'เลือกดูรายละเอียดหัตถการ ระยะเวลาที่ใช้ และราคาประเมินเบื้องต้น หรือกด "จองบริการนี้" เพื่อเข้าสู่ขั้นตอนเลือกวันเวลาตรวจ',
    catAll: 'ทั้งหมด',
    searchPlaceholder: 'พิมพ์ค้นหาหัตถการ เช่น ขูดหินปูน, อุดฟัน, ฟอกสีฟัน...',
    durationLabel: 'ระยะเวลาตรวจ:',
    priceLabel: 'อัตราค่าบริการประเมิน:',
    doctorLabel: 'ทันตแพทย์ผู้ดูแล:',
    bookThisService: 'จองบริการนี้',
    // Booking
    bookingTitle: 'ค้นหารอบเวลาตรวจของทันตแพทย์',
    bookingSub: 'เลือกรอบตรวจ 30 นาทีกับทันตแพทย์ผู้เชี่ยวชาญ ระบบจะบันทึกพร้อมป้องกันการจองซ้ำอัตโนมัติ',
    selectedNoticePrefix: 'บริการที่เลือก:',
    changeService: 'เปลี่ยนบริการ',
    clearSelection: 'ยกเลิกตัวเลือก',
    catalogShortcutText: 'ต้องการตรวจสอบรายละเอียดหัตถการ ระยะเวลา และอัตราค่าบริการประเมินก่อนจอง?',
    catalogShortcutBtn: 'เปิดดูรายการบริการและค่ารักษา',
    selectDentist: 'เลือกทันตแพทย์',
    selectDate: 'เลือกวันที่ต้องการนัดหมาย',
    slotsHeaderPrefix: 'รอบเวลาตรวจประจำวันที่',
    availableLegend: 'ว่าง (จองได้ทันที)',
    bookedLegend: 'มีผู้จองแล้ว',
    loadingSlots: 'กำลังโหลดรอบเวลาตรวจ...',
    noSlots: 'ไม่พบรอบตรวจที่ว่างในวันที่เลือก กรุณาเลือกวันอื่นหรือเลือกทันตแพทย์ท่านอื่น',
    slotBookBtn: 'จองรอบนี้',
    slotBookedBtn: 'จองแล้ว',
    // Booking Modal
    modalTitle: 'ยืนยันการจองเวลานัดหมาย',
    modalCode: 'รอบเวลาที่เลือก:',
    modalServiceLabel: 'เลือกประเภทบริการทันตกรรม',
    modalReasonLabel: 'อาการเบื้องต้น หรือข้อมูลเพิ่มเติมถึงทันตแพทย์',
    modalReasonPlaceholder: 'เช่น ตรวจสุขภาพฟันประจำปี, มีอาการเสียวฟันเวลาดื่มน้ำเย็น',
    modalConfirmBtn: 'ยืนยันการจองเวลานี้',
    modalCancelBtn: 'ยกเลิก',
    modalSaving: 'กำลังบันทึกข้อมูล...',
    successTitle: 'ยืนยันการจองเวลานัดหมายเรียบร้อยแล้ว',
    successPrefix: 'รหัสการนัดหมายของคุณคือ:',
    successStatusNote: '(สถานะ: รอยืนยันจากคลินิก)',
    closeAlert: 'ปิด',
    // My Appointments
    myApptTitle: 'ประวัติและสถานะการนัดหมายของฉัน',
    myApptSub: 'ติดตามความคืบหน้านัดหมาย หรือกดยกเลิกนัดหมายล่วงหน้าเพื่อให้สิทธิ์ผู้อื่น',
    loadingAppts: 'กำลังโหลดรายการนัดหมาย...',
    noAppts: 'ยังไม่มีรายการนัดหมายในระบบ เริ่มต้นจองคิวตรวจได้ทันที',
    startBookingBtn: 'ไปยังหน้าจองเวลานัดหมาย',
    apptCodeLabel: 'รหัสนัดหมาย:',
    reasonPrefix: 'อาการ/ข้อมูลเพิ่มเติม:',
    staffNotesPrefix: 'หมายเหตุจากคลินิก:',
    cancelApptBtn: 'ขอยกเลิกนัดหมายนี้',
    // Staff Dashboard
    staffDashboardTitle: 'ภาพรวมการจัดการนัดหมายคลินิก',
    staffDashboardSub: 'ตรวจสอบคำขอนัดหมายของคนไข้ อนุมัติยืนยันคิวตรวจ และจัดการกรณีเวลาชนกัน',
    refreshBtn: 'รีเฟรชข้อมูล',
    filterAll: 'ทั้งหมด',
    filterPending: 'รอยืนยัน',
    filterConfirmed: 'ยืนยันแล้ว',
    filterConflict: 'เวลาชนกัน',
    filterCancelledCust: 'คนไข้ยกเลิก',
    patientLabel: 'คนไข้:',
    phoneLabel: 'โทร:',
    dentistLabel: 'ทันตแพทย์:',
    serviceLabel: 'บริการ:',
    slotTimeLabel: 'รอบเวลา:',
    confirmBtn: 'ยืนยันนัดหมาย',
    rejectConflictBtn: 'ปฏิเสธ (เวลาชนกัน)',
    noAdminAppts: 'ไม่พบนัดหมายในหมวดหมู่นี้',
    doctorRosterTitle: 'ตารางเวลาเข้าเวรของทันตแพทย์ (Clinic Dentist Schedules)',
    doctorRosterSub: 'ตรวจสอบวันและช่วงเวลาเข้าตรวจของแพทย์เพื่อประกอบการตัดสินใจยืนยันคิวหรือจัดการเวลาชนกัน',
    goToPlanner: 'วางแผนตารางเวรหมอ',
    staffPreviewNotice: 'กำลังเปิดดู "มุมมองจองคิวคนไข้" (เจ้าหน้าที่สามารถดูรอบตรวจว่าง/จองได้ แต่ไม่สามารถส่งคำขอจองคิวแทนคนไข้ได้)',
    staffPreviewBadge: 'มุมมองตรวจสอบ (คนไข้เท่านั้นที่จองได้)',
    // Reject Modal
    rejectModalTitle: 'ระบุเหตุผลการปฏิเสธ หรือยกเลิกเนื่องจากเวลาชนกัน',
    rejectModalDesc: 'เมื่อยืนยันปฏิเสธ สถานะนัดหมายจะเปลี่ยนเป็น "เวลาชนกัน" และระบบจะปลดล็อกรอบเวลาตรวจคืนเป็นสถานะว่างทันทีเพื่อให้คนไข้อื่นสามารถจองได้',
    staffNotesFormLabel: 'หมายเหตุเจ้าหน้าที่ (แจ้งคนไข้) *',
    staffNotesPlaceholder: 'เช่น ทันตแพทย์ติดเคสผ่าตัดฉุกเฉิน กรุณาติดต่อคลินิกเพื่อเลือกรอบใหม่',
    confirmRejectAction: 'ยืนยันปฏิเสธนัดหมาย',
    savingReject: 'กำลังบันทึก...',
    // Schedule Planner
    plannerTitle: 'วางแผนและสร้างตารางเวรทันตแพทย์',
    plannerSub: 'กำหนดวันเวลาเข้าเวรของทันตแพทย์ ระบบจะคำนวณและแตกสร้างรอบเวลาว่างละ 30 นาทีให้อัตโนมัติ',
    workDateLabel: 'วันที่เข้าตรวจ',
    startTimeLabel: 'เวลาเริ่มเข้าเวร',
    endTimeLabel: 'เวลาสิ้นสุดเวร',
    createScheduleBtn: 'สร้างตารางเวรและแตกสร้างรอบเวลา 30 นาที',
    creatingSchedule: 'กำลังสร้างรอบตรวจ...',
    existingRostersTitle: 'ตารางเวรที่บันทึกแล้วในระบบ',
    loadingRosters: 'กำลังโหลดตารางเวร...',
    noRosters: 'ยังไม่มีตารางเวรในระบบ เริ่มสร้างตารางเวรแรกได้ด้านบน',
    slotCountSuffix: 'ช่วงเวลาตรวจ',
    // Status text
    statusConfirmed: 'ยืนยันนัดหมายแล้ว',
    statusPending: 'รอยืนยันจากคลินิก',
    statusConflict: 'ยกเลิกเนื่องจากเวลาชนกัน',
    statusCancelledCust: 'ยกเลิกโดยคนไข้',
    // Staff Service Management & Calendar
    managePricingBtn: '⚙️ จัดการราคาและข้อมูล',
    addProcedureBtn: '+ เพิ่มหัตถการใหม่',
    editServiceModalTitle: 'จัดการข้อมูลและอัตราค่ารักษาทันตกรรม',
    addServiceModalTitle: 'เพิ่มรายการหัตถการทันตกรรมใหม่',
    saveServiceBtn: 'บันทึกข้อมูลหัตถการ',
    deleteServiceBtn: 'ลบหัตถการนี้',
    procNameThLabel: 'ชื่อบริการ (ภาษาไทย) *',
    procNameEnLabel: 'ชื่อบริการ (ภาษาอังกฤษ)',
    procCategoryLabel: 'หมวดหมู่การรักษา',
    procPriceThLabel: 'อัตราค่าบริการประเมิน (ภาษาไทย เช่น 800 - 1,200 บาท) *',
    procPriceEnLabel: 'อัตราค่าบริการประเมิน (ภาษาอังกฤษ เช่น 800 - 1,200 THB)',
    procDurationLabel: 'ระยะเวลาตรวจประเมิน (นาที) *',
    procDescThLabel: 'คำอธิบายหัตถการ (ภาษาไทย)',
    procDescEnLabel: 'คำอธิบายหัตถการ (ภาษาอังกฤษ)',
    calendarViewTab: '📅 ปฏิทินเวรคลินิก (Calendar)',
    listViewTab: '📋 รายการตารางเวร (List)',
    dutyTimelineTitle: 'ตารางเวลาปฏิบัติงานและช่วงเวลาตรวจ 30 นาทีประจำวัน',
    noShiftsOnDate: 'ไม่มีตารางเวรของทันตแพทย์ในวันที่เลือก',
    scheduleForThisDateBtn: 'จัดตารางเวรสำหรับวันนี้',
  },
  en: {
    clinicTitle: 'SmileSync Dental Clinic',
    tagline: 'Contemporary Aesthetic Dentistry & Precision Scheduling · Final Release v1.0',
    signInHeader: 'Sign in to SmileSync',
    signInSub: 'Online appointment scheduling and dental care tracking (v1.0)',
    emailLabel: 'Email Address',
    passwordLabel: 'Password',
    signInBtn: 'Sign In',
    signingIn: 'Verifying...',
    quickLoginTitle: 'Quick Demo Accounts:',
    quickCust1: 'Patient 1 (Somchai Rakfundee)',
    quickCust2: 'Patient 2 (Wiphada Yimsuay)',
    quickStaff: 'Clinic Staff (Somying Dental Assistant)',
    logoutBtn: 'Sign Out',
    staffBadge: 'Clinic Staff',
    customerBadge: 'Patient',
    // Nav tabs
    tabCatalog: 'Services & Pricing',
    tabBooking: 'Book Appointment',
    tabMyAppointments: 'My Appointments',
    tabStaffDashboard: 'Appointments Overview',
    tabStaffPlanner: 'Doctor Schedule Planner',
    tabCustomerView: 'Patient View',
    // Hero Banner
    heroTitle: 'Elevate Your Smile with Modern Boutique Dental Care',
    heroSub: 'Experience calm, personalized, and on-time dental visits with our specialized dental team.',
    heroBadge1: '✓ Punctual Scheduling & Minimal Wait',
    heroBadge2: '✓ Certified Dental Specialists',
    heroBadge3: '✓ Hospital-Grade Sterilization',
    heroActionCatalog: 'Explore Services & Pricing',
    heroActionBook: 'Book an Appointment Now',
    // Catalog
    catalogTitle: 'Dental Services & Treatment Catalog',
    catalogSub: 'Review procedure details, estimated duration, and pricing, or click "Book This Service" to proceed directly to scheduling.',
    catAll: 'All',
    searchPlaceholder: 'Search procedures (e.g., Scaling, Filling, Whitening)...',
    durationLabel: 'Duration:',
    priceLabel: 'Estimated Price:',
    doctorLabel: 'Recommended Dentist:',
    bookThisService: 'Book This Service',
    // Booking
    bookingTitle: 'Select Dentist & Consultation Time',
    bookingSub: 'Select a 30-minute private consultation slot with atomic double-booking protection.',
    selectedNoticePrefix: 'Selected Service:',
    changeService: 'Change Service',
    clearSelection: 'Clear Selection',
    catalogShortcutText: 'Looking for treatment details, duration, and estimated pricing before booking?',
    catalogShortcutBtn: 'Open Services & Pricing Catalog',
    selectDentist: 'Select Dentist',
    selectDate: 'Select Appointment Date',
    slotsHeaderPrefix: 'Available Time Slots for',
    availableLegend: 'Available (Immediate Booking)',
    bookedLegend: 'Booked / Unavailable',
    loadingSlots: 'Loading available time slots...',
    noSlots: 'No available slots found for this date. Please select another date or dentist.',
    slotBookBtn: 'Reserve Slot',
    slotBookedBtn: 'Booked',
    // Booking Modal
    modalTitle: 'Confirm Appointment Details',
    modalCode: 'Selected Time Slot:',
    modalServiceLabel: 'Treatment / Service Type',
    modalReasonLabel: 'Symptoms / Additional Information for Dentist',
    modalReasonPlaceholder: 'e.g., Annual dental checkup, sensitive tooth when drinking cold water',
    modalConfirmBtn: 'Confirm & Reserve Slot',
    modalCancelBtn: 'Cancel',
    modalSaving: 'Saving reservation...',
    successTitle: 'Appointment Successfully Reserved',
    successPrefix: 'Your Appointment Code is:',
    successStatusNote: '(Status: Pending Clinic Confirmation)',
    closeAlert: 'Close',
    // My Appointments
    myApptTitle: 'My Appointment History & Status',
    myApptSub: 'Track your upcoming appointments or cancel in advance to release the slot for others.',
    loadingAppts: 'Loading appointment records...',
    noAppts: 'No appointment records found. Book your first visit today.',
    startBookingBtn: 'Go to Appointment Booking',
    apptCodeLabel: 'Appointment Code:',
    reasonPrefix: 'Symptoms / Details:',
    staffNotesPrefix: 'Clinic Staff Notes:',
    cancelApptBtn: 'Cancel This Appointment',
    // Staff Dashboard
    staffDashboardTitle: 'Clinic Master Appointments Overview',
    staffDashboardSub: 'Review incoming requests, confirm appointments, and manage scheduling conflicts.',
    refreshBtn: 'Refresh Data',
    filterAll: 'All',
    filterPending: 'Pending Review',
    filterConfirmed: 'Confirmed',
    filterConflict: 'Conflict Cancelled',
    filterCancelledCust: 'Patient Cancelled',
    patientLabel: 'Patient:',
    phoneLabel: 'Phone:',
    dentistLabel: 'Dentist:',
    serviceLabel: 'Treatment:',
    slotTimeLabel: 'Time Slot:',
    confirmBtn: 'Confirm Appointment',
    rejectConflictBtn: 'Reject (Conflict)',
    noAdminAppts: 'No appointments found in this category.',
    doctorRosterTitle: 'Clinic Dentist Duty Rosters & Shift Hours',
    doctorRosterSub: 'Review active provider shift hours to facilitate appointment approvals and conflict handling.',
    goToPlanner: 'Schedule Planner',
    staffPreviewNotice: 'Viewing "Customer Booking Preview" (Staff can inspect availability, but cannot submit bookings on behalf of patients).',
    staffPreviewBadge: 'Staff Preview (Patient Only)',
    // Reject Modal
    rejectModalTitle: 'State Reason for Rejection / Schedule Conflict',
    rejectModalDesc: 'Upon rejection, status changes to "Conflict Cancelled" and the time slot is immediately recycled back to Available for other patients.',
    staffNotesFormLabel: 'Staff Notes (Sent to Patient) *',
    staffNotesPlaceholder: 'e.g., Dentist called for emergency surgery. Please contact clinic to reschedule.',
    confirmRejectAction: 'Confirm Rejection',
    savingReject: 'Saving...',
    // Schedule Planner
    plannerTitle: 'Dentist Schedule & Duty Planner',
    plannerSub: 'Configure doctor shifts. The system will automatically calculate and generate 30-minute intervals.',
    workDateLabel: 'Duty Date',
    startTimeLabel: 'Shift Start Time',
    endTimeLabel: 'Shift End Time',
    createScheduleBtn: 'Generate 30-Minute Duty Slots',
    creatingSchedule: 'Generating slots...',
    existingRostersTitle: 'Registered Clinic Duty Rosters',
    loadingRosters: 'Loading duty rosters...',
    noRosters: 'No rosters found in system. Create the first doctor shift above.',
    slotCountSuffix: 'Time Slots',
    // Status text
    statusConfirmed: 'Confirmed',
    statusPending: 'Pending Review',
    statusConflict: 'Cancelled (Schedule Conflict)',
    statusCancelledCust: 'Cancelled by Patient',
    // Staff Service Management & Calendar
    managePricingBtn: '⚙️ Manage Price & Info',
    addProcedureBtn: '+ Add New Procedure',
    editServiceModalTitle: 'Manage Procedure & Pricing Details',
    addServiceModalTitle: 'Add New Dental Procedure',
    saveServiceBtn: 'Save Procedure Details',
    deleteServiceBtn: 'Delete Procedure',
    procNameThLabel: 'Procedure Name (Thai) *',
    procNameEnLabel: 'Procedure Name (English)',
    procCategoryLabel: 'Treatment Category',
    procPriceThLabel: 'Estimated Price Range (TH เช่น 800 - 1,200 บาท) *',
    procPriceEnLabel: 'Estimated Price Range (EN เช่น 800 - 1,200 THB)',
    procDurationLabel: 'Estimated Duration (Minutes) *',
    procDescThLabel: 'Description (Thai)',
    procDescEnLabel: 'Description (English)',
    calendarViewTab: '📅 Clinic Roster Calendar',
    listViewTab: '📋 Duty Roster List',
    dutyTimelineTitle: 'Daily Duty Timeline & 30-min Slot Breakdown',
    noShiftsOnDate: 'No scheduled shifts for this selected date.',
    scheduleForThisDateBtn: 'Create Shift for This Date',
  },
};

// Local timezone helper to prevent UTC midnight date shift (DEF-04)
export const toLocalDateStr = (d?: string | Date | null): string => {
  if (!d) return '';
  const dateObj = typeof d === 'string' ? new Date(d) : d;
  if (isNaN(dateObj.getTime())) return '';
  return dateObj.toLocaleDateString('en-CA', { timeZone: 'Asia/Bangkok' });
};

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [lang, setLang] = useState<Language>(() => {
    return (localStorage.getItem('smilesync_lang') as Language) || 'th';
  });

  const t = I18N[lang];

  const handleLanguageChange = (newLang: Language) => {
    setLang(newLang);
    localStorage.setItem('smilesync_lang', newLang);
  };

  const renderLanguageSwitcher = () => (
    <div style={{ display: 'inline-flex', background: '#eef4f0', borderRadius: '10px', padding: '3px', border: '1px solid var(--border)' }}>
      <button
        type="button"
        onClick={() => handleLanguageChange('th')}
        style={{
          padding: '5px 12px',
          fontSize: '12px',
          fontWeight: lang === 'th' ? 700 : 500,
          background: lang === 'th' ? '#fff' : 'transparent',
          color: lang === 'th' ? 'var(--primary)' : 'var(--text-muted)',
          border: 'none',
          borderRadius: '7px',
          cursor: 'pointer',
          boxShadow: lang === 'th' ? '0 1px 4px rgba(31,78,61,0.12)' : 'none',
          transition: 'all 0.15s ease',
        }}
      >
        ไทย
      </button>
      <button
        type="button"
        onClick={() => handleLanguageChange('en')}
        style={{
          padding: '5px 12px',
          fontSize: '12px',
          fontWeight: lang === 'en' ? 700 : 500,
          background: lang === 'en' ? '#fff' : 'transparent',
          color: lang === 'en' ? 'var(--primary)' : 'var(--text-muted)',
          border: 'none',
          borderRadius: '7px',
          cursor: 'pointer',
          boxShadow: lang === 'en' ? '0 1px 4px rgba(31,78,61,0.12)' : 'none',
          transition: 'all 0.15s ease',
        }}
      >
        EN
      </button>
    </div>
  );

  const [currentView, setCurrentView] = useState<'services' | 'booking' | 'my-appointments' | 'staff-appointments' | 'staff-schedules' | 'staff-analytics'>('services');
  const selectedClinic = CLINIC_OPTIONS[0];

  // Auto switch default view on login based on role (Customer lands on Services catalog first)
  useEffect(() => {
    if (currentUser?.role === 'STAFF') {
      setCurrentView('staff-appointments');
    } else if (currentUser?.role === 'CUSTOMER') {
      setCurrentView('services');
    }
  }, [currentUser?.role]);

  // Catalog filters
  const [catalogCategory, setCatalogCategory] = useState<string>('ทั้งหมด');
  const [catalogSearch, setCatalogSearch] = useState<string>('');
  const [selectedServiceNotice, setSelectedServiceNotice] = useState<string | null>(null);

  // Dynamic Service Catalog management for Staff (Sprint 1 Scope: Read-Only per DEF-09a)
  const [services] = useState<DentalProcedure[]>(DENTAL_SERVICES_CATALOG);

  // Planner View Mode (Calendar vs List)
  const [plannerViewMode, setPlannerViewMode] = useState<'calendar' | 'list'>('calendar');
  const tomorrowStr = toLocalDateStr(new Date(Date.now() + 86400000));
  const [calendarSelectedDate, setCalendarSelectedDate] = useState<string>(tomorrowStr);

  // Check auth session on mount with loading gate (DEF-09)
  const [authChecking, setAuthChecking] = useState<boolean>(() => !!authStorage.getToken());
  const [scheduleError, setScheduleError] = useState<string | null>(null);

  // Sync category on language switch
  useEffect(() => {
    setCatalogCategory(lang === 'th' ? 'ทั้งหมด' : 'All');
  }, [lang]);

  // Login form state (DEF-01: clear empty email and password)
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  // Booking state
  const [dentists, setDentists] = useState<DentistInfo[]>(DEFAULT_DENTISTS);
  const [selectedDentist, setSelectedDentist] = useState(DEFAULT_DENTISTS[0].id);
  const [selectedDate, setSelectedDate] = useState(tomorrowStr);
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);

  // Helper to generate discrete 30-min slots for a given shift
  const generateSlotsForShift = (dentistId: string, dateStr: string, startT: string, endT: string, schedId: string): TimeSlot[] => {
    const slotsList: TimeSlot[] = [];
    const [sH, sM] = startT.split(':').map(Number);
    const [eH, eM] = endT.split(':').map(Number);
    let cur = new Date(`${dateStr}T${String(sH).padStart(2, '0')}:${String(sM).padStart(2, '0')}:00`);
    const end = new Date(`${dateStr}T${String(eH).padStart(2, '0')}:${String(eM).padStart(2, '0')}:00`);

    while (cur.getTime() + 1800000 <= end.getTime()) {
      const slotEnd = new Date(cur.getTime() + 1800000);
      const hStr = String(cur.getHours()).padStart(2, '0');
      const mStr = String(cur.getMinutes()).padStart(2, '0');
      slotsList.push({
        id: `slot-${dentistId}-${dateStr}-${hStr}-${mStr}`,
        scheduleId: schedId,
        slotStart: cur.toISOString(),
        slotEnd: slotEnd.toISOString(),
        status: 'AVAILABLE',
      });
      cur = slotEnd;
    }
    return slotsList;
  };

  // Staff Schedule Planner State (F-03)
  const [adminSchedules, setAdminSchedules] = useState<any[]>([]);
  const [loadingAdminSchedules, setLoadingAdminSchedules] = useState(false);
  const [scheduleDentist, setScheduleDentist] = useState('dentist-somchai');
  const [scheduleDate, setScheduleDate] = useState(tomorrowStr);
  const [scheduleStartTime, setScheduleStartTime] = useState('09:00');
  const [scheduleEndTime, setScheduleEndTime] = useState('12:00');
  const [submittingSchedule, setSubmittingSchedule] = useState(false);
  const [scheduleMessage, setScheduleMessage] = useState<string | null>(null);

  // Booking Modal
  const [activeSlot, setActiveSlot] = useState<TimeSlot | null>(null);
  const [serviceType, setServiceType] = useState(DENTAL_SERVICES_CATALOG[0].name);
  const [reasonForVisit, setReasonForVisit] = useState('');
  const [submittingBooking, setSubmittingBooking] = useState(false);
  const [conflictError, setConflictError] = useState<string | null>(null);
  const [successCode, setSuccessCode] = useState<string | null>(null);

  // Staff Master Dashboard State (F-03) (DEF-03: initialize empty to prevent cross-user leak)
  const [adminAppointments, setAdminAppointments] = useState<(Appointment & { customer?: { fullName: string; email: string; phoneNumber?: string } })[]>([]);
  const [loadingAdminAppointments, setLoadingAdminAppointments] = useState(false);
  const [adminStatusFilter, setAdminStatusFilter] = useState<string>('ALL');
  const [rejectModalApt, setRejectModalApt] = useState<Appointment | null>(null);
  const [staffRejectNotes, setStaffRejectNotes] = useState<string>('');
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);

  // My Appointments state (DEF-03: initialize empty to prevent cross-user leak)
  const [myAppointments, setMyAppointments] = useState<Appointment[]>([]);
  const [loadingAppointments, setLoadingAppointments] = useState(false);

  // Sprint 2 F-06: Reschedule Modal state
  const [rescheduleModalApt, setRescheduleModalApt] = useState<Appointment | null>(null);
  const [rescheduleDentist, setRescheduleDentist] = useState<string>('');
  const [rescheduleDate, setRescheduleDate] = useState<string>(tomorrowStr);
  const [rescheduleSlots, setRescheduleSlots] = useState<TimeSlot[]>([]);
  const [loadingRescheduleSlots, setLoadingRescheduleSlots] = useState<boolean>(false);
  const [selectedRescheduleSlotId, setSelectedRescheduleSlotId] = useState<string>('');
  const [submittingReschedule, setSubmittingReschedule] = useState<boolean>(false);
  const [rescheduleError, setRescheduleError] = useState<string | null>(null);

  // Sprint 2 F-07: Dentist specialty filter, search & live slot counts
  const [dentistSpecialtyFilter, setDentistSpecialtyFilter] = useState<string>('ALL');
  const [dentistSearchQuery, setDentistSearchQuery] = useState<string>('');
  const [dentistSlotCounts, setDentistSlotCounts] = useState<Record<string, number>>({});

  // Sprint 3 F-09: Automated In-App Reminders & Notices (Customer-only)
  const [calendarWeekOffset, setCalendarWeekOffset] = useState<number>(0);
  const [myReminders, setMyReminders] = useState<{
    appointmentId: string;
    appointmentCode: string;
    type: 'UPCOMING_48H' | 'CANCELLED_CONFLICT' | 'CONFIRMED_NOTICE';
    hoursUntilStart?: number;
    slotStart?: string;
    dentistName?: string;
    serviceType?: string;
    staffNotes?: string | null;
    message: string;
  }[]>([]);
  const [dismissedReminderIds, setDismissedReminderIds] = useState<string[]>([]);

  // Sprint 3 F-08: Staff Clinic Analytics state
  const [clinicAnalytics, setClinicAnalytics] = useState<{
    totalAppointments: number;
    statusBreakdown: Record<string, number>;
    cancellationRatePercent: number;
    slotUtilization: { totalSlots: number; bookedSlots: number; availableSlots: number; utilizationRatePercent: number };
    topServices: { serviceType: string; count: number }[];
  } | null>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState<boolean>(false);
  const [analyticsError, setAnalyticsError] = useState<string | null>(null);

  const loadClinicAnalytics = async () => {
    setLoadingAnalytics(true);
    setAnalyticsError(null);
    try {
      const res = await api.getAdminAnalytics();
      setClinicAnalytics(res.data);
    } catch (err: any) {
      setAnalyticsError(err?.message || (lang === 'th' ? 'ไม่สามารถโหลดข้อมูลสถิติคลินิกได้' : 'Failed to load clinic analytics'));
    } finally {
      setLoadingAnalytics(false);
    }
  };

  // Load dentists dynamically from API on mount
  useEffect(() => {
    api.getDentists()
      .then((res) => {
        if (res.data && res.data.length > 0) {
          const slotMap: Record<string, number> = {};
          const mapped: DentistInfo[] = res.data.map(d => {
            if (typeof d.availableSlotCount === 'number') {
              slotMap[d.id] = d.availableSlotCount;
            }
            return {
              id: d.id,
              name: d.name,
              nameEn: d.id === 'dentist-suda' ? 'Dr. Suda Rakfun, D.D.S.' : 'Dr. Somchai Jaidee, D.D.S.',
              specialty: d.specialty,
              specialtyEn: d.id === 'dentist-suda' ? 'Orthodontics & Aesthetic Dentistry' : 'General Dentistry & Oral Surgery',
            };
          });
          setDentistSlotCounts(slotMap);
          setDentists(mapped);
          if (!mapped.some((d) => d.id === selectedDentist)) {
            setSelectedDentist(mapped[0].id);
          }
        }
      })
      .catch(() => {
        setDentists(DEFAULT_DENTISTS);
      });
  }, []);

  // Check auth session on mount
  useEffect(() => {
    const token = authStorage.getToken();
    if (token) {
      setAuthChecking(true);
      api.getMe()
        .then(res => setCurrentUser(res.data))
        .catch(() => authStorage.clearToken())
        .finally(() => setAuthChecking(false));
    } else {
      setAuthChecking(false);
    }
  }, []);

  // Fetch slots when dentist or date changes or schedules change
  useEffect(() => {
    if (currentUser) {
      loadSlots();
    }
  }, [currentUser, selectedDentist, selectedDate, adminSchedules]);

  // Fetch appointments when switching to my-appointments (CUSTOMER only — prevents Staff 403 console noise)
  useEffect(() => {
    if (currentUser && currentUser.role === 'CUSTOMER' && currentView === 'my-appointments') {
      loadMyAppointments();
    }
  }, [currentUser, currentView]);

  const loadSlots = async () => {
    setSlotsLoading(true);
    try {
      const res = await api.getAvailableSlots(selectedDentist, selectedDate);
      if (res.data && res.data.length > 0) {
        setSlots(res.data);
        setSlotsLoading(false);
        return;
      }
    } catch {
      // Offline fallback below
    }

    // Check if adminSchedules has a schedule for selectedDentist and selectedDate
    const matchingSched = adminSchedules.find((s) => {
      const schedDateStr = toLocalDateStr(s.workDate);
      return s.dentistId === selectedDentist && schedDateStr === selectedDate;
    });

    if (matchingSched && matchingSched.slots && matchingSched.slots.length > 0) {
      setSlots(matchingSched.slots);
    } else {
      setSlots([]);
    }
    setSlotsLoading(false);
  };

  const loadMyAppointments = async () => {
    setLoadingAppointments(true);
    try {
      const res = await api.getMyAppointments();
      // DEF-03: Always update state even if empty array returned
      setMyAppointments(res.data || []);
      try {
        const remRes = await api.getMyReminders();
        setMyReminders(remRes.data?.reminders || []);
      } catch {
        // Non-blocking if reminders endpoint unavailable
      }
    } catch {
      // Keep existing client state if server is offline
    } finally {
      setLoadingAppointments(false);
    }
  };

  const loadAdminAppointments = async (_status?: string) => {
    setLoadingAdminAppointments(true);
    try {
      // DEF-07: Fetch master unfiltered list so counters never drop to 0
      const res = await api.getAdminAppointments();
      setAdminAppointments(res.data || []);
    } catch {
      // Keep existing client state
    } finally {
      setLoadingAdminAppointments(false);
    }
  };

  const loadAdminSchedules = async () => {
    setLoadingAdminSchedules(true);
    try {
      const res = await api.getAdminSchedules();
      if (res.data && res.data.length > 0) {
        setAdminSchedules(res.data);
      }
    } catch {
      // Keep existing client state
    } finally {
      setLoadingAdminSchedules(false);
    }
  };

  // Fetch admin data when switching to staff views
  useEffect(() => {
    if (currentUser?.role === 'STAFF') {
      if (currentView === 'staff-appointments') {
        loadAdminAppointments(adminStatusFilter);
      } else if (currentView === 'staff-schedules') {
        loadAdminSchedules();
      }
    }
  }, [currentUser, currentView, adminStatusFilter]);

  const handleConfirmAppointment = async (id: string) => {
    setUpdatingStatusId(id);
    try {
      await api.updateAppointmentStatus(id, { status: 'CONFIRMED' });
      setAdminAppointments(prev => prev.map(a => a.id === id ? { ...a, status: 'CONFIRMED' } : a));
      setMyAppointments(prev => prev.map(a => a.id === id ? { ...a, status: 'CONFIRMED' } : a));
      await loadAdminAppointments();
    } catch (err: any) {
      const errMsg = err?.response?.data?.error || err?.message || (lang === 'th' ? 'ไม่สามารถยืนยันนัดหมายได้ กรุณาลองใหม่อีกครั้ง' : 'Failed to confirm appointment. Please try again.');
      alert(errMsg);
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const handleCompleteAppointment = async (id: string) => {
    setUpdatingStatusId(id);
    try {
      await api.updateAppointmentStatus(id, { status: 'COMPLETED' });
      setAdminAppointments(prev => prev.map(a => a.id === id ? { ...a, status: 'COMPLETED' } : a));
      setMyAppointments(prev => prev.map(a => a.id === id ? { ...a, status: 'COMPLETED' } : a));
      await loadAdminAppointments();
    } catch (err: any) {
      const errMsg = err?.response?.data?.error || err?.message || (lang === 'th' ? 'ไม่สามารถบันทึกสถานะเสร็จสิ้นได้ กรุณาลองใหม่อีกครั้ง' : 'Failed to mark appointment completed. Please try again.');
      alert(errMsg);
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const handleRejectAppointment = async () => {
    if (!rejectModalApt) return;
    if (!staffRejectNotes.trim()) {
      alert(lang === 'th' ? 'กรุณาระบุหมายเหตุหรือเหตุผลการปฏิเสธเพื่อแจ้งคนไข้' : 'Please provide staff notes for the rejection');
      return;
    }
    const targetId = rejectModalApt.id;
    const notes = staffRejectNotes.trim();
    const timeSlotId = rejectModalApt.timeSlotId;
    setUpdatingStatusId(targetId);
    try {
      await api.updateAppointmentStatus(targetId, {
        status: 'CANCELLED_CONFLICT',
        staffNotes: notes,
      });
      setAdminAppointments(prev => prev.map(a => a.id === targetId ? { ...a, status: 'CANCELLED_CONFLICT', staffNotes: notes } : a));
      setMyAppointments(prev => prev.map(a => a.id === targetId ? { ...a, status: 'CANCELLED_CONFLICT', staffNotes: notes } : a));
      setSlots(prev => prev.map(s => s.id === timeSlotId ? { ...s, status: 'AVAILABLE' } : s));
      setRejectModalApt(null);
      setStaffRejectNotes('');
      await loadAdminAppointments();
    } catch (err: any) {
      const errMsg = err?.response?.data?.error || err?.message || (lang === 'th' ? 'ไม่สามารถปฏิเสธนัดหมายได้ กรุณาลองใหม่อีกครั้ง' : 'Failed to reject appointment. Please try again.');
      alert(errMsg);
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const handleCreateSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingSchedule(true);
    setScheduleMessage(null);
    setScheduleError(null);

    const schedId = `sched-${Date.now()}`;
    const generatedSlots = generateSlotsForShift(scheduleDentist, scheduleDate, scheduleStartTime, scheduleEndTime, schedId);
    const dentistObj = dentists.find(d => d.id === scheduleDentist) || DEFAULT_DENTISTS[0];
    const newSched = {
      id: schedId,
      dentistId: scheduleDentist,
      workDate: scheduleDate,
      startTime: `${scheduleDate}T${scheduleStartTime}:00.000Z`,
      endTime: `${scheduleDate}T${scheduleEndTime}:00.000Z`,
      dentist: dentistObj,
      slots: generatedSlots,
    };

    try {
      await api.createSchedule({
        dentistId: scheduleDentist,
        workDate: scheduleDate,
        startTime: scheduleStartTime,
        endTime: scheduleEndTime,
      });
      // DEF-05: Only update state & display success on successful API response
      setAdminSchedules(prev => [newSched, ...prev.filter(s => !(s.dentistId === scheduleDentist && (toLocalDateStr(s.workDate) === scheduleDate)))]);
      if (selectedDentist === scheduleDentist && selectedDate === scheduleDate) {
        setSlots(generatedSlots);
      }
      setScheduleMessage(
        lang === 'th'
          ? `สร้างตารางเวรสำเร็จ! ระบบแตกสร้างช่วงเวลาตรวจ 30 นาทีจำนวน ${generatedSlots.length} รอบเรียบร้อยแล้ว และเชื่อมต่อสู่หน้าคนไข้ทันที`
          : `Schedule registered! Created ${generatedSlots.length} discrete 30-min slots, instantly visible in Customer Booking view.`
      );
      await loadAdminSchedules();
    } catch (err: any) {
      // DEF-05: Catch 400/409 errors and display explicit error banner
      const errMsg = err?.response?.data?.error || err?.message || (lang === 'th' ? 'ไม่สามารถสร้างตารางเวรได้ กรุณาตรวจสอบข้อมูล' : 'Failed to create schedule. Please check input parameters.');
      setScheduleError(errMsg);
    } finally {
      setSubmittingSchedule(false);
    }
  };

  const handleLogin = async (e?: React.FormEvent, customEmail?: string) => {
    if (e) e.preventDefault();
    setAuthLoading(true);
    setAuthError(null);
    const targetEmail = customEmail || email;
    const targetPassword = customEmail ? (targetEmail.includes('staff') ? 'password123' : 'password123') : password;
    try {
      // DEF-01: Pass actual user password state
      const res = await api.login(targetEmail, targetPassword);
      setCurrentUser(res.user);
    } catch (err: any) {
      // DEF-01 & v1.0.1: Distinguish 5xx server/DB errors from 401 invalid credentials
      authStorage.clearToken();
      const status = err?.status;
      if (typeof status === 'number' && status >= 500) {
        setAuthError(
          lang === 'th'
            ? 'ระบบหรือฐานข้อมูลขัดข้องชั่วคราว กรุณาลองใหม่อีกครั้ง'
            : 'Server or database temporarily unavailable. Please try again.'
        );
      } else {
        setAuthError(
          err?.response?.data?.error ||
            (lang === 'th' ? 'อีเมลหรือรหัสผ่านไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง' : 'Invalid email or password. Please try again.')
        );
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch (err) {
      console.warn('Logout API error:', err);
    } finally {
      authStorage.clearToken();
      setCurrentUser(null);
      setCurrentView('services');
      setEmail('');
      setPassword('');
      // DEF-03: Clear all appointment & schedule state on logout to prevent cross-user leak
      setMyAppointments([]);
      setMyReminders([]);
      setDismissedReminderIds([]);
      setAdminAppointments([]);
      setAdminSchedules([]);
      setSlots([]);
      setClinicAnalytics(null);
      setSuccessCode(null);
      setAuthError(null);
    }
  };

  const handleBookSlot = async () => {
    if (!activeSlot) return;

    if (serviceType.includes('อื่นๆ') && !reasonForVisit.trim()) {
      setConflictError(
        lang === 'th'
          ? 'กรณีเลือกบริการ "อื่นๆ" กรุณากรอกรายละเอียดอาการหรือสิ่งที่ต้องการทำในช่องข้อมูลเพิ่มเติม'
          : 'Please describe your symptoms or request details in the note field for custom services.'
      );
      return;
    }

    setSubmittingBooking(true);
    setConflictError(null);

    try {
      const res = await api.bookAppointment({
        dentistId: selectedDentist,
        timeSlotId: activeSlot.id,
        serviceType,
        reasonForVisit,
      });

      setSuccessCode(res.data.appointmentCode);
      setActiveSlot(null);
      loadSlots();
    } catch (err: any) {
      if (err.status === 409 || err.message?.includes('409') || err.message?.includes('longer available') || err.message?.includes('already booked')) {
        setConflictError(
          lang === 'th'
            ? 'ข้อขัดแย้ง (HTTP 409 Conflict): รอบเวลานี้เพิ่งมีผู้ป่วยท่านอื่นจองไป กรุณาเลือกรอบเวลาใหม่'
            : 'Conflict (HTTP 409): This time slot was just booked by another patient. Please select another slot.'
        );
        loadSlots();
      } else if (err.status === 403 || err.message?.includes('Quota') || err.message?.includes('โควตา')) {
        setConflictError(
          lang === 'th'
            ? 'ไม่สามารถจองได้: คุณมีนัดหมายที่รอดำเนินการครบ 2 นัดหมายแล้วตามโควตาคลินิก'
            : 'Booking limit reached: Maximum 2 active appointments allowed.'
        );
      } else {
        const errMsg = err?.response?.data?.error || err?.message || (lang === 'th' ? 'เกิดข้อผิดพลาดในการจองนัดหมาย กรุณาลองใหม่อีกครั้ง' : 'Failed to book appointment. Please try again.');
        setConflictError(errMsg);
      }
    } finally {
      setSubmittingBooking(false);
    }
  };

  const handleCancel = async (id: string) => {
    const confirmMsg = lang === 'th'
      ? 'คุณต้องการยกเลิกนัดหมายนี้ใช่หรือไม่? รอบเวลาจะถูกเปิดว่างให้ผู้อื่นจองต่อ'
      : 'Are you sure you want to cancel this appointment? The slot will be released back to available.';
    if (!window.confirm(confirmMsg)) return;

    try {
      await api.cancelAppointment(id);
      setMyAppointments(prev => prev.map(a => a.id === id ? { ...a, status: 'CANCELLED_BY_CUSTOMER' } : a));
      setAdminAppointments(prev => prev.map(a => a.id === id ? { ...a, status: 'CANCELLED_BY_CUSTOMER' } : a));
      setSlots(prev => prev.map(s => {
        const matching = myAppointments.find(a => a.id === id);
        if (matching && s.id === matching.timeSlotId) {
          return { ...s, status: 'AVAILABLE' };
        }
        return s;
      }));
      await loadMyAppointments();
    } catch (err: any) {
      const errMsg = err?.response?.data?.error || err?.message || (lang === 'th' ? 'ไม่สามารถยกเลิกนัดหมายได้ กรุณาลองใหม่อีกครั้ง' : 'Failed to cancel appointment. Please try again.');
      alert(errMsg);
    }
  };

  // Sprint 2 F-06: Load available slots for Reschedule Modal
  const loadRescheduleSlots = async (dentistId: string, dateStr: string) => {
    if (!dentistId || !dateStr) return;
    setLoadingRescheduleSlots(true);
    setRescheduleError(null);
    try {
      const res = await api.getAvailableSlots(dentistId, dateStr);
      const available = (res.data || []).filter((s) => s.status === 'AVAILABLE');
      setRescheduleSlots(available);
      setSelectedRescheduleSlotId('');
    } catch (err: any) {
      setRescheduleSlots([]);
      setRescheduleError(err?.message || (lang === 'th' ? 'ไม่สามารถโหลดรอบเวลาว่างได้' : 'Failed to load available slots'));
    } finally {
      setLoadingRescheduleSlots(false);
    }
  };

  const openRescheduleModal = (apt: Appointment) => {
    const initialDentist = apt.dentistId || dentists[0]?.id || 'dentist-somchai';
    const initialDate = tomorrowStr;
    setRescheduleModalApt(apt);
    setRescheduleDentist(initialDentist);
    setRescheduleDate(initialDate);
    setSelectedRescheduleSlotId('');
    setRescheduleError(null);
    loadRescheduleSlots(initialDentist, initialDate);
  };

  const handleRescheduleSubmit = async () => {
    if (!rescheduleModalApt || !selectedRescheduleSlotId) return;
    setSubmittingReschedule(true);
    setRescheduleError(null);
    try {
      await api.rescheduleAppointment(rescheduleModalApt.id, selectedRescheduleSlotId);
      setRescheduleModalApt(null);
      await loadMyAppointments();
      await loadSlots();
    } catch (err: any) {
      const errMsg =
        err?.response?.data?.error ||
        err?.message ||
        (lang === 'th' ? 'ไม่สามารถเลื่อนนัดหมายได้ กรุณาลองใหม่อีกครั้ง' : 'Failed to reschedule appointment.');
      if (err?.status === 409 || /409|conflict|no longer available/i.test(String(errMsg))) {
        await loadRescheduleSlots(rescheduleDentist, rescheduleDate);
      }
      setRescheduleError(errMsg);
    } finally {
      setSubmittingReschedule(false);
    }
  };

  const categories = lang === 'th'
    ? ['ทั้งหมด', 'ทันตกรรมทั่วไป', 'ทันตกรรมเฉพาะทาง', 'ทันตกรรมเพื่อความงาม', 'ตรวจรักษาเฉพาะบุคคล']
    : ['All', 'General Dentistry', 'Specialized Care', 'Cosmetic Dentistry', 'Custom Consultation'];

  const filteredProcedures = services.filter((p) => {
    const pCat = lang === 'th' ? p.category : p.categoryEn;
    const pName = lang === 'th' ? p.name : p.nameEn;
    const pDesc = lang === 'th' ? p.description : p.descriptionEn;

    const matchesCategory = catalogCategory === (lang === 'th' ? 'ทั้งหมด' : 'All') || pCat === catalogCategory;
    const matchesSearch =
      catalogSearch.trim() === '' ||
      pName.toLowerCase().includes(catalogSearch.toLowerCase()) ||
      pDesc.toLowerCase().includes(catalogSearch.toLowerCase()) ||
      p.code.toLowerCase().includes(catalogSearch.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleSelectProcedure = (procedure: DentalProcedure) => {
    setServiceType(lang === 'th' ? procedure.name : procedure.nameEn);
    setSelectedDentist(procedure.recommendedDentistId);
    setSelectedServiceNotice(lang === 'th' ? procedure.name : procedure.nameEn);
    setCurrentView('booking');
  };

  const displayedAdminAppointments = adminAppointments.filter((apt) => {
    if (adminStatusFilter === 'ALL') return true;
    return apt.status === adminStatusFilter;
  });

  // Loading gate to prevent login flash on refresh (DEF-09)
  if (authChecking) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
          <p>{lang === 'th' ? 'กำลังโหลดระบบ...' : 'Loading SmileSync...'}</p>
        </div>
      </div>
    );
  }

  // Cute Smiling Cartoon Tooth-with-Braces Mascot (SVG Sticker)
  const renderToothBracesMascot = (size = 78) => (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ filter: 'drop-shadow(0 6px 12px rgba(20, 184, 166, 0.22))' }}
      aria-label="SmileSync Cute Tooth Mascot"
    >
      {/* Sparkles */}
      <path d="M18 28L21 20L24 28L32 31L24 34L21 42L18 34L10 31L18 28Z" fill="#FDE047" />
      <path d="M98 20L100 14L102 20L108 22L102 24L100 30L98 24L92 22L98 20Z" fill="#F472B6" />
      <circle cx="102" cy="78" r="4" fill="#5EEAD4" />
      <circle cx="16" cy="72" r="3.5" fill="#F9A8D4" />
      {/* Cute Rounded Tooth Body */}
      <path
        d="M34 26C43 20 53 26 60 28C67 26 77 20 86 26C97 33 98 52 93 67C89 79 86 98 76 100C68 102 65 86 60 86C55 86 52 102 44 100C34 98 31 79 27 67C22 52 23 33 34 26Z"
        fill="#FFFFFF"
        stroke="#0D9488"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      {/* Soft highlight */}
      <path d="M36 37C39 33 44 31 48 32" stroke="#CCFBF1" strokeWidth="4" strokeLinecap="round" />
      {/* Kawaii Eyes */}
      <circle cx="46" cy="50" r="4.5" fill="#134E4A" />
      <circle cx="44.5" cy="48.5" r="1.5" fill="#FFFFFF" />
      <circle cx="74" cy="50" r="4.5" fill="#134E4A" />
      <circle cx="72.5" cy="48.5" r="1.5" fill="#FFFFFF" />
      {/* Rosy Pastel Pink Cheeks */}
      <ellipse cx="36" cy="57" rx="5.5" ry="3.2" fill="#FBCFE8" />
      <ellipse cx="84" cy="57" rx="5.5" ry="3.2" fill="#FBCFE8" />
      {/* Happy Smile with Cute Braces! */}
      <path d="M47 64C52 72 68 72 73 64" stroke="#0D9488" strokeWidth="3.2" strokeLinecap="round" />
      {/* Braces Archwire */}
      <path d="M31 63C47 68 73 68 89 63" stroke="#94A3B8" strokeWidth="2.4" strokeLinecap="round" />
      {/* Pastel Turquoise & Pink Brackets */}
      <rect x="40" y="61" width="8" height="7" rx="2.2" fill="#2DD4BF" stroke="#0F766E" strokeWidth="1.5" />
      <rect x="56" y="63" width="8" height="7" rx="2.2" fill="#F472B6" stroke="#BE185D" strokeWidth="1.5" />
      <rect x="72" y="61" width="8" height="7" rx="2.2" fill="#2DD4BF" stroke="#0F766E" strokeWidth="1.5" />
    </svg>
  );

  // If not logged in, show Login Screen
  if (!currentUser) {
    return (
      <div className="login-cartoon-bg">
        <div style={{ maxWidth: '450px', width: '100%' }}>
          {/* Language pill above login */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '12px' }}>
            {renderLanguageSwitcher()}
          </div>

          <div className="sticker-login-card">
            <div style={{ textAlign: 'center', marginBottom: '22px' }}>
              <div className="ribbon-sign">
                <span>✨</span>
                <span>SmileSync</span>
                <span>✨</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'center', margin: '4px 0 8px' }}>
                {renderToothBracesMascot(86)}
              </div>
              <h1 style={{ fontSize: '21px', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.3px' }}>
                {lang === 'th' ? selectedClinic.name : selectedClinic.nameEn}
              </h1>
              <p style={{ color: 'var(--text-muted)', fontSize: '12.5px', marginTop: '4px', lineHeight: '1.45' }}>
                {lang === 'th' ? selectedClinic.tagline : selectedClinic.taglineEn}
              </p>
            </div>

            <form onSubmit={handleLogin}>
              <div className="form-group">
                <label className="form-label">{t.emailLabel}</label>
                <input
                  className="form-control"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">{t.passwordLabel}</label>
                <input
                  className="form-control"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                />
              </div>

              {authError && (
                <div style={{ color: 'var(--danger)', fontSize: '13.5px', marginBottom: '16px' }}>{authError}</div>
              )}

              <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '12px' }} disabled={authLoading}>
                {authLoading ? t.signingIn : t.signInBtn}
              </button>
            </form>

            {/* Hide quick test credentials in production unless explicitly dev (DEF-01) */}
            {((import.meta as any).env?.DEV ?? false) && (
              <div style={{ marginTop: '24px', paddingTop: '20px', borderTop: '1px solid var(--border)' }}>
                <p style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '10px' }}>
                  {t.quickLoginTitle}
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ fontSize: '13px', justifyContent: 'flex-start', padding: '9px 14px' }}
                    onClick={() => handleLogin(undefined, 'customer1@test.com')}
                  >
                    <span style={{ width: 22, height: 22, borderRadius: '50%', background: 'var(--primary-light)', color: 'var(--primary)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', fontWeight: 700, marginRight: 6 }}>1</span>
                    {t.quickCust1}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ fontSize: '13px', justifyContent: 'flex-start', padding: '9px 14px' }}
                    onClick={() => handleLogin(undefined, 'customer2@test.com')}
                  >
                    <span style={{ width: 22, height: 22, borderRadius: '50%', background: 'var(--primary-light)', color: 'var(--primary)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', fontWeight: 700, marginRight: 6 }}>2</span>
                    {t.quickCust2}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ fontSize: '13px', justifyContent: 'flex-start', padding: '9px 14px' }}
                    onClick={() => handleLogin(undefined, 'staff@clinic.com')}
                  >
                    <span style={{ width: 22, height: 22, borderRadius: '50%', background: 'var(--pink-light)', color: 'var(--accent-pink)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', fontWeight: 700, marginRight: 6 }}>S</span>
                    {t.quickStaff}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Top Navbar */}
      <header style={{
        background: 'rgba(255, 255, 255, 0.90)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        borderBottom: '2px solid #d5f5f2',
        padding: '12px 24px',
        position: 'sticky',
        top: 0,
        zIndex: 100,
        boxShadow: '0 6px 22px rgba(20, 184, 166, 0.08)'
      }}>
        <div style={{ maxWidth: '1140px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: '48px',
              height: '48px',
              borderRadius: '18px',
              background: 'linear-gradient(135deg, #e6fffa 0%, #fff0f6 100%)',
              border: '2px solid #99f6e4',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 14px rgba(20, 184, 166, 0.18)'
            }}>
              {renderToothBracesMascot(40)}
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: '17.5px', color: 'var(--text-main)', letterSpacing: '-0.3px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                {lang === 'th' ? selectedClinic.name : selectedClinic.nameEn}
                <span style={{ fontSize: '11px', background: 'linear-gradient(90deg, #e6fffa, #fff0f6)', color: 'var(--pink-text)', padding: '2px 9px', borderRadius: '999px', fontWeight: 700, border: '1.5px solid var(--pink-border)' }}>🦷 v1.0</span>
              </div>
              <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                {lang === 'th' ? selectedClinic.tagline : selectedClinic.taglineEn}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            {renderLanguageSwitcher()}
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontWeight: 700, fontSize: '13.5px', color: 'var(--text-main)' }}>{currentUser.fullName}</div>
              <span className={`badge ${currentUser.role === 'STAFF' ? 'badge-confirmed' : 'badge-available'}`}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'currentColor' }}></span>
                {currentUser.role === 'STAFF' ? t.staffBadge : t.customerBadge}
              </span>
            </div>
            <button className="btn btn-secondary" onClick={handleLogout} style={{ fontSize: '13px', padding: '7px 14px' }}>
              {t.logoutBtn}
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="container">
        {/* Navigation Tabs - Cute Turquoise-Pink Pill Control */}
        <div style={{
          display: 'inline-flex',
          background: 'linear-gradient(90deg, #e6fffa 0%, #fff0f6 100%)',
          padding: '6px',
          borderRadius: '20px',
          gap: '6px',
          marginBottom: '26px',
          border: '2px solid #99f6e4',
          boxShadow: '0 6px 18px rgba(20, 184, 166, 0.10)',
          flexWrap: 'wrap'
        }}>
          {currentUser.role === 'STAFF' ? (
            <>
              <button
                className="btn"
                style={{
                  background: currentView === 'staff-appointments' ? '#fff' : 'transparent',
                  color: currentView === 'staff-appointments' ? 'var(--primary)' : 'var(--text-muted)',
                  boxShadow: currentView === 'staff-appointments' ? '0 2px 8px rgba(23,77,57,0.12)' : 'none',
                  border: currentView === 'staff-appointments' ? '1px solid rgba(23,77,57,0.15)' : '1px solid transparent',
                  fontWeight: currentView === 'staff-appointments' ? 700 : 500,
                  padding: '8px 16px',
                  borderRadius: '10px'
                }}
                onClick={() => setCurrentView('staff-appointments')}
              >
                📊 {t.tabStaffDashboard}
              </button>
              <button
                className="btn"
                style={{
                  background: currentView === 'staff-schedules' ? '#fff' : 'transparent',
                  color: currentView === 'staff-schedules' ? 'var(--primary)' : 'var(--text-muted)',
                  boxShadow: currentView === 'staff-schedules' ? '0 2px 8px rgba(23,77,57,0.12)' : 'none',
                  border: currentView === 'staff-schedules' ? '1px solid rgba(23,77,57,0.15)' : '1px solid transparent',
                  fontWeight: currentView === 'staff-schedules' ? 700 : 500,
                  padding: '8px 16px',
                  borderRadius: '10px'
                }}
                onClick={() => setCurrentView('staff-schedules')}
              >
                📅 {t.tabStaffPlanner}
              </button>
              <button
                className="btn"
                style={{
                  background: currentView === 'booking' ? '#fff' : 'transparent',
                  color: currentView === 'booking' ? 'var(--primary)' : 'var(--text-muted)',
                  boxShadow: currentView === 'booking' ? '0 2px 8px rgba(23,77,57,0.12)' : 'none',
                  border: currentView === 'booking' ? '1px solid rgba(23,77,57,0.15)' : '1px solid transparent',
                  fontWeight: currentView === 'booking' ? 700 : 500,
                  padding: '8px 16px',
                  borderRadius: '10px'
                }}
                onClick={() => setCurrentView('booking')}
              >
                👀 {t.tabCustomerView}
              </button>
              <button
                className="btn"
                style={{
                  background: currentView === 'services' ? '#fff' : 'transparent',
                  color: currentView === 'services' ? 'var(--primary)' : 'var(--text-muted)',
                  boxShadow: currentView === 'services' ? '0 2px 8px rgba(23,77,57,0.12)' : 'none',
                  border: currentView === 'services' ? '1px solid rgba(23,77,57,0.15)' : '1px solid transparent',
                  fontWeight: currentView === 'services' ? 700 : 500,
                  padding: '8px 16px',
                  borderRadius: '10px'
                }}
                onClick={() => setCurrentView('services')}
              >
                🦷 {t.tabCatalog}
              </button>
              <button
                className="btn"
                style={{
                  background: currentView === 'staff-analytics' ? '#fff' : 'transparent',
                  color: currentView === 'staff-analytics' ? 'var(--primary)' : 'var(--text-muted)',
                  boxShadow: currentView === 'staff-analytics' ? '0 2px 8px rgba(23,77,57,0.12)' : 'none',
                  border: currentView === 'staff-analytics' ? '1px solid rgba(23,77,57,0.15)' : '1px solid transparent',
                  fontWeight: currentView === 'staff-analytics' ? 700 : 500,
                  padding: '8px 16px',
                  borderRadius: '10px'
                }}
                onClick={() => {
                  setCurrentView('staff-analytics');
                  loadClinicAnalytics();
                }}
              >
                📊 {lang === 'th' ? 'สถิติคลินิก' : 'Analytics'}
              </button>
            </>
          ) : (
            <>
              <button
                className="btn"
                style={{
                  background: currentView === 'services' ? '#fff' : 'transparent',
                  color: currentView === 'services' ? 'var(--primary)' : 'var(--text-muted)',
                  boxShadow: currentView === 'services' ? '0 2px 8px rgba(23,77,57,0.12)' : 'none',
                  border: currentView === 'services' ? '1px solid rgba(23,77,57,0.15)' : '1px solid transparent',
                  fontWeight: currentView === 'services' ? 700 : 500,
                  padding: '8px 16px',
                  borderRadius: '10px'
                }}
                onClick={() => setCurrentView('services')}
              >
                🦷 {t.tabCatalog}
              </button>
              <button
                className="btn"
                style={{
                  background: currentView === 'booking' ? '#fff' : 'transparent',
                  color: currentView === 'booking' ? 'var(--primary)' : 'var(--text-muted)',
                  boxShadow: currentView === 'booking' ? '0 2px 8px rgba(23,77,57,0.12)' : 'none',
                  border: currentView === 'booking' ? '1px solid rgba(23,77,57,0.15)' : '1px solid transparent',
                  fontWeight: currentView === 'booking' ? 700 : 500,
                  padding: '8px 16px',
                  borderRadius: '10px'
                }}
                onClick={() => setCurrentView('booking')}
              >
                ✨ {t.tabBooking}
              </button>
              <button
                className="btn"
                style={{
                  background: currentView === 'my-appointments' ? '#fff' : 'transparent',
                  color: currentView === 'my-appointments' ? 'var(--primary)' : 'var(--text-muted)',
                  boxShadow: currentView === 'my-appointments' ? '0 2px 8px rgba(23,77,57,0.12)' : 'none',
                  border: currentView === 'my-appointments' ? '1px solid rgba(23,77,57,0.15)' : '1px solid transparent',
                  fontWeight: currentView === 'my-appointments' ? 700 : 500,
                  padding: '8px 16px',
                  borderRadius: '10px'
                }}
                onClick={() => setCurrentView('my-appointments')}
              >
                📋 {t.tabMyAppointments}
              </button>
            </>
          )}
        </div>

        {/* Sprint 3 F-09: Automated In-App Reminders & Notices (Customer-Only) */}
        {currentUser.role === 'CUSTOMER' && myReminders.filter(r => !dismissedReminderIds.includes(r.appointmentId)).length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '20px' }} data-testid="f09-reminders-banner">
            {myReminders
              .filter(r => !dismissedReminderIds.includes(r.appointmentId))
              .map(rem => {
                const isConflict = rem.type === 'CANCELLED_CONFLICT';
                return (
                  <div
                    key={rem.appointmentId}
                    style={{
                      background: isConflict ? '#fef2f2' : '#fffbeb',
                      border: `1px solid ${isConflict ? '#fecaca' : '#fde68a'}`,
                      color: isConflict ? '#991b1b' : '#92400e',
                      padding: '14px 18px',
                      borderRadius: '14px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '12px',
                      boxShadow: '0 2px 10px rgba(0,0,0,0.04)',
                    }}
                  >
                    <div style={{ flex: 1, minWidth: '240px' }}>
                      <div style={{ fontWeight: 700, fontSize: '14px', marginBottom: '3px' }}>
                        {isConflict
                          ? (lang === 'th' ? `⚠️ แจ้งเตือนจากคลินิก (${rem.appointmentCode})` : `⚠️ Clinic Notice (${rem.appointmentCode})`)
                          : (lang === 'th'
                              ? `🔔 แจ้งเตือนนัดหมายใกล้ถึงในอีก ${rem.hoursUntilStart ?? ''} ชม. (${rem.appointmentCode})`
                              : `🔔 Upcoming Visit in ${rem.hoursUntilStart ?? ''}h (${rem.appointmentCode})`)}
                      </div>
                      <div style={{ fontSize: '13.5px', opacity: 0.95 }}>
                        {isConflict
                          ? (rem.staffNotes
                              ? (lang === 'th' ? `นัดหมายถูกยกเลิกเนื่องจากตารางเวลา: ${rem.staffNotes}` : `Cancelled by clinic: ${rem.staffNotes}`)
                              : (lang === 'th' ? 'นัดหมายถูกยกเลิกเนื่องจากตารางเวลาคลินิก กรุณาจองรอบใหม่' : rem.message))
                          : (lang === 'th'
                              ? `${rem.dentistName || ''} • ${rem.serviceType || ''}${rem.slotStart ? ` (${new Date(rem.slotStart).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' })})` : ''}`
                              : rem.message)}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      {isConflict && (
                        <button
                          className="btn btn-primary"
                          style={{ padding: '6px 12px', fontSize: '12.5px' }}
                          onClick={() => setCurrentView('booking')}
                        >
                          {lang === 'th' ? 'จองคิวใหม่' : 'Book New Slot'}
                        </button>
                      )}
                      <button
                        className="btn btn-secondary"
                        style={{ padding: '5px 10px', fontSize: '12px' }}
                        onClick={() => setDismissedReminderIds(prev => [...prev, rem.appointmentId])}
                        aria-label="Dismiss reminder"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        )}

        {/* Success Alert */}
        {successCode && (
          <div style={{
            background: 'var(--success-bg)',
            color: 'var(--success)',
            padding: '16px 20px',
            borderRadius: '14px',
            marginBottom: '24px',
            border: '1px solid var(--success-border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            boxShadow: '0 4px 14px rgba(18, 115, 74, 0.08)'
          }}>
            <div>
              <strong>{t.successTitle}</strong> {t.successPrefix} <code style={{ fontWeight: 700, padding: '3px 8px', background: '#fff', borderRadius: '6px', border: '1px solid var(--success-border)', fontSize: '14px', marginLeft: 4 }}>{successCode}</code> <span style={{ color: 'var(--text-muted)', fontSize: '13px', marginLeft: 6 }}>{t.successStatusNote}</span>
            </div>
            <button className="btn btn-secondary" style={{ padding: '5px 12px', fontSize: '12.5px' }} onClick={() => setSuccessCode(null)}>
              {t.closeAlert}
            </button>
          </div>
        )}

        {/* CUSTOMER HERO BANNER (Shown on booking and services view) */}
        {currentUser.role === 'CUSTOMER' && (currentView === 'booking' || currentView === 'services') && (
          <div style={{
            background: 'linear-gradient(135deg, #eef7f2 0%, #fef3f7 100%)',
            border: '1px solid rgba(23, 77, 57, 0.1)',
            borderRadius: '20px',
            padding: '28px 32px',
            marginBottom: '26px',
            boxShadow: '0 8px 30px -4px rgba(23, 77, 57, 0.05)',
            position: 'relative',
            overflow: 'hidden'
          }}>
            <div style={{ position: 'relative', zIndex: 2 }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#fff', padding: '3px 10px', borderRadius: '9999px', fontSize: '12px', fontWeight: 700, color: 'var(--primary)', border: '1px solid #cce4d6', marginBottom: '10px' }}>
                ✨ {lang === 'th' ? 'คลินิกทันตกรรมระดับพรีเมียม' : 'Boutique Clinical Dental Care'}
              </div>
              <h2 style={{ fontSize: '22px', fontWeight: 800, color: 'var(--primary)', letterSpacing: '-0.4px', marginBottom: '8px' }}>
                {t.heroTitle}
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '18px', maxWidth: '820px', lineHeight: '1.6' }}>
                {t.heroSub}
              </p>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                <span className="badge" style={{ background: '#fff', color: 'var(--primary)', border: '1px solid #c2ded0', fontSize: '12.5px', padding: '6px 14px', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
                  {t.heroBadge1}
                </span>
                <span className="badge" style={{ background: '#fff', color: 'var(--accent-pink)', border: '1px solid #f2cbd7', fontSize: '12.5px', padding: '6px 14px', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
                  {t.heroBadge2}
                </span>
                <span className="badge" style={{ background: '#fff', color: 'var(--text-main)', border: '1px solid #dce8e1', fontSize: '12.5px', padding: '6px 14px', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
                  {t.heroBadge3}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* VIEW 0: SERVICE CATALOG */}
        {currentView === 'services' && (
          <div>
            <div className="card" style={{ background: '#fff', border: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
                <div>
                  <h2 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-main)', letterSpacing: '-0.3px' }}>
                    {t.catalogTitle}
                  </h2>
                  <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginTop: '4px' }}>
                    {t.catalogSub}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                  <button
                    className="btn btn-secondary"
                    onClick={() => setCurrentView('booking')}
                  >
                    {t.tabBooking}
                  </button>
                </div>
              </div>

              {/* Filter Categories & Search Bar */}
              <div style={{ marginTop: '20px', display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      className={`btn ${catalogCategory === cat ? 'btn-primary' : 'btn-secondary'}`}
                      style={{ fontSize: '12.5px', padding: '6px 14px' }}
                      onClick={() => setCatalogCategory(cat)}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
                <div style={{ flex: 1, minWidth: '220px' }}>
                  <input
                    type="text"
                    className="form-control"
                    placeholder={t.searchPlaceholder}
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    style={{ background: '#fff' }}
                  />
                </div>
              </div>
            </div>

            {/* Catalog Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '20px' }}>
              {filteredProcedures.map((proc) => {
                const dentist = dentists.find(d => d.id === proc.recommendedDentistId);
                const procName = lang === 'th' ? proc.name : proc.nameEn;
                const procCat = lang === 'th' ? proc.category : proc.categoryEn;
                const procDesc = lang === 'th' ? proc.description : proc.descriptionEn;
                const procPrice = lang === 'th' ? proc.priceRange : proc.priceRangeEn;
                const dentistName = lang === 'th' ? dentist?.name : dentist?.nameEn;

                return (
                  <div
                    key={proc.id}
                    className="card"
                    style={{
                      marginBottom: 0,
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      transition: 'all 0.2s ease',
                      border: '1px solid var(--border)'
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                        <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.5px' }}>
                          {proc.code}
                        </span>
                        <span className="badge" style={{ background: 'var(--pink-light)', color: 'var(--pink-text)', border: '1px solid var(--pink-border)', fontSize: '11.5px' }}>
                          {procCat}
                        </span>
                      </div>
                      <h3 style={{ fontSize: '15.5px', fontWeight: 700, color: 'var(--text-main)', marginBottom: '8px' }}>
                        {procName}
                      </h3>
                      <p style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: '1.5', marginBottom: '16px' }}>
                        {procDesc}
                      </p>
                    </div>

                    <div>
                      <div style={{ background: '#f8faf9', padding: '12px 14px', borderRadius: '10px', fontSize: '12.5px', marginBottom: '14px', border: '1px solid #e7eee9' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                          <span style={{ color: 'var(--text-muted)' }}>{t.durationLabel}</span>
                          <strong style={{ color: 'var(--text-main)' }}>~{proc.durationMinutes} {lang === 'th' ? 'นาที' : 'mins'}</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                          <span style={{ color: 'var(--text-muted)' }}>{t.priceLabel}</span>
                          <strong style={{ color: 'var(--primary)' }}>{procPrice}</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ color: 'var(--text-muted)' }}>{t.doctorLabel}</span>
                          <span style={{ color: 'var(--text-main)', fontWeight: 500 }}>{dentistName}</span>
                        </div>
                      </div>

                      <div style={{ marginTop: 'auto', paddingTop: '16px' }}>
                        <button
                          className="btn btn-primary"
                          style={{ width: '100%', fontSize: '13.5px', padding: '9px 14px' }}
                          onClick={() => handleSelectProcedure(proc)}
                        >
                          {t.bookThisService}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* VIEW 1: BOOKING */}
        {currentView === 'booking' && (
          <div>
            {/* Banner: Selected from catalog notice */}
            {selectedServiceNotice ? (
              <div style={{
                background: 'var(--pink-light)',
                border: '1px solid var(--pink-border)',
                padding: '14px 20px',
                borderRadius: '12px',
                marginBottom: '20px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '10px'
              }}>
                <div style={{ fontSize: '13.5px', color: 'var(--pink-text)' }}>
                  <strong>{t.selectedNoticePrefix}</strong> {selectedServiceNotice} ({t.dentistLabel} <strong>{lang === 'th' ? dentists.find(d => d.id === selectedDentist)?.name : dentists.find(d => d.id === selectedDentist)?.nameEn}</strong>)
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    className="btn btn-secondary"
                    style={{ fontSize: '12px', padding: '4px 10px' }}
                    onClick={() => setCurrentView('services')}
                  >
                    {t.changeService}
                  </button>
                  <button
                    className="btn btn-secondary"
                    style={{ fontSize: '12px', padding: '4px 8px' }}
                    onClick={() => setSelectedServiceNotice(null)}
                  >
                    {t.clearSelection}
                  </button>
                </div>
              </div>
            ) : (
              <div style={{
                background: '#f8faf9',
                border: '1px dashed #cbdad1',
                padding: '12px 18px',
                borderRadius: '12px',
                marginBottom: '20px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '10px'
              }}>
                <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                  {t.catalogShortcutText}
                </span>
                <button
                  className="btn btn-secondary"
                  style={{ fontSize: '12px', padding: '6px 14px', color: 'var(--primary)', fontWeight: 600 }}
                  onClick={() => setCurrentView('services')}
                >
                  {t.catalogShortcutBtn}
                </button>
              </div>
            )}

            {currentUser?.role === 'STAFF' && (
              <div style={{
                background: '#f0fdf4',
                border: '1px solid #bbf7d0',
                color: '#166534',
                padding: '12px 18px',
                borderRadius: '12px',
                marginBottom: '20px',
                fontSize: '13px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}>
                <span style={{ fontSize: '16px' }}>👀</span>
                <span>{t.staffPreviewNotice}</span>
              </div>
            )}

            <div className="card">
              <h2 style={{ fontSize: '17px', fontWeight: 600, marginBottom: '12px', letterSpacing: '-0.2px' }}>
                {t.bookingTitle}
              </h2>

              {/* Sprint 2 F-07: Dentist Specialty Filter Pills & Search */}
              {(() => {
                const uniqueSpecialties = Array.from(new Set(dentists.map((d) => d.specialty)));
                const filteredDentists = dentists.filter((d) => {
                  const matchSpec = dentistSpecialtyFilter === 'ALL' || d.specialty === dentistSpecialtyFilter;
                  const q = dentistSearchQuery.trim().toLowerCase();
                  const matchSearch = !q || d.name.toLowerCase().includes(q) || d.nameEn.toLowerCase().includes(q) || d.specialty.toLowerCase().includes(q) || d.specialtyEn.toLowerCase().includes(q);
                  return matchSpec && matchSearch;
                });
                return (
                  <div style={{ marginBottom: '16px', padding: '14px', background: '#f8fafc', borderRadius: '12px', border: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          style={{
                            fontSize: '12px', padding: '5px 12px',
                            background: dentistSpecialtyFilter === 'ALL' ? 'var(--primary)' : '#fff',
                            color: dentistSpecialtyFilter === 'ALL' ? '#fff' : 'var(--text-main)',
                            borderColor: dentistSpecialtyFilter === 'ALL' ? 'var(--primary)' : 'var(--border)',
                          }}
                          onClick={() => setDentistSpecialtyFilter('ALL')}
                        >
                          {lang === 'th' ? 'ทันตแพทย์ทั้งหมด' : 'All Specialties'}
                        </button>
                        {uniqueSpecialties.map((spec) => (
                          <button
                            key={spec}
                            type="button"
                            className="btn btn-secondary"
                            style={{
                              fontSize: '12px', padding: '5px 12px',
                              background: dentistSpecialtyFilter === spec ? 'var(--primary)' : '#fff',
                              color: dentistSpecialtyFilter === spec ? '#fff' : 'var(--text-main)',
                              borderColor: dentistSpecialtyFilter === spec ? 'var(--primary)' : 'var(--border)',
                            }}
                            onClick={() => setDentistSpecialtyFilter(spec)}
                          >
                            {spec}
                          </button>
                        ))}
                      </div>
                      <input
                        className="form-control"
                        type="text"
                        style={{ maxWidth: '220px', fontSize: '12.5px', padding: '6px 10px' }}
                        placeholder={lang === 'th' ? 'ค้นหาชื่อแพทย์หรือสาขา...' : 'Search dentist or specialty...'}
                        value={dentistSearchQuery}
                        onChange={(e) => setDentistSearchQuery(e.target.value)}
                      />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
                      {filteredDentists.length === 0 ? (
                        <div style={{ fontSize: '13px', color: 'var(--text-muted)', padding: '6px 0' }}>
                          {lang === 'th' ? 'ไม่พบทันตแพทย์ที่ตรงกับเงื่อนไข' : 'No matching dentists found'}
                        </div>
                      ) : filteredDentists.map((d) => {
                        const isPicked = selectedDentist === d.id;
                        const availCount = dentistSlotCounts[d.id];
                        return (
                          <div
                            key={d.id}
                            onClick={() => setSelectedDentist(d.id)}
                            style={{
                              padding: '10px 12px',
                              borderRadius: '10px',
                              cursor: 'pointer',
                              background: isPicked ? '#ebf7f2' : '#fff',
                              border: isPicked ? '1.5px solid var(--primary)' : '1px solid var(--border)',
                              transition: 'all 0.15s',
                            }}
                          >
                            <div style={{ fontWeight: 600, fontSize: '13.5px', color: 'var(--text-main)' }}>
                              {lang === 'th' ? d.name : d.nameEn}
                            </div>
                            <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                              {lang === 'th' ? d.specialty : d.specialtyEn}
                            </div>
                            {typeof availCount === 'number' && (
                              <div style={{ fontSize: '11.5px', color: 'var(--primary)', fontWeight: 600, marginTop: '4px' }}>
                                {lang === 'th' ? `รอบว่างล่วงหน้า: ${availCount} รอบ` : `Upcoming available slots: ${availCount}`}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
                <div className="form-group">
                  <label className="form-label">{t.selectDentist}</label>
                  <select
                    className="form-control"
                    value={selectedDentist}
                    onChange={(e) => setSelectedDentist(e.target.value)}
                  >
                    {dentists.map((d) => (
                      <option key={d.id} value={d.id}>
                        {lang === 'th' ? d.name : d.nameEn} ({lang === 'th' ? d.specialty : d.specialtyEn})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">{t.selectDate}</label>
                  <input
                    className="form-control"
                    type="date"
                    min={toLocalDateStr(new Date())}
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* Slots Grid */}
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
                <h3 style={{ fontSize: '15.5px', fontWeight: 600 }}>
                  {t.slotsHeaderPrefix} {selectedDate}
                </h3>
                <div style={{ display: 'flex', gap: '14px', fontSize: '12.5px' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ width: 8, height: 8, background: 'var(--success)', borderRadius: '50%' }}></span> {t.availableLegend}
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ width: 8, height: 8, background: '#cbd5e1', borderRadius: '50%' }}></span> {t.bookedLegend}
                  </span>
                </div>
              </div>

              {slotsLoading ? (
                <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>{t.loadingSlots}</div>
              ) : slots.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                  {t.noSlots}
                </div>
              ) : (
                <div className="slot-grid">
                  {slots.map((s) => {
                    const timeStart = new Date(s.slotStart).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                    const timeEnd = new Date(s.slotEnd).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                    const isAvail = s.status === 'AVAILABLE';

                    return (
                      <div key={s.id} className={`slot-card ${isAvail ? 'available' : 'booked'}`}>
                        <div style={{ fontWeight: 600, fontSize: '15.5px', color: isAvail ? 'var(--text-main)' : 'var(--text-muted)' }}>
                          {timeStart} - {timeEnd}
                        </div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '6px 0 10px' }}>
                          {lang === 'th' ? 'ระยะเวลาตรวจ 30 นาที' : '30-minute interval'}
                        </div>
                        {isAvail ? (
                          currentUser?.role === 'STAFF' ? (
                            <div style={{
                              width: '100%',
                              padding: '7px 10px',
                              background: '#f1f5f9',
                              color: '#64748b',
                              borderRadius: '8px',
                              fontSize: '11.5px',
                              fontWeight: 600,
                              textAlign: 'center',
                              border: '1px solid #cbd5e1'
                            }}>
                              {t.staffPreviewBadge}
                            </div>
                          ) : (
                            <button
                              className="btn btn-primary"
                              style={{ width: '100%', fontSize: '13px', padding: '7px 12px' }}
                              onClick={() => {
                                setActiveSlot(s);
                                setConflictError(null);
                              }}
                            >
                              {t.slotBookBtn}
                            </button>
                          )
                        ) : (
                          <button
                            className="btn btn-secondary"
                            style={{ width: '100%', fontSize: '13px', padding: '7px 12px', opacity: 0.7 }}
                            disabled
                          >
                            {t.slotBookedBtn}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* VIEW 2: MY APPOINTMENTS */}
        {currentView === 'my-appointments' && (
          <div>
            <div className="card">
              <h2 style={{ fontSize: '17px', fontWeight: 600, marginBottom: '6px', letterSpacing: '-0.2px' }}>
                {t.myApptTitle}
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginBottom: '20px' }}>
                {t.myApptSub}
              </p>

              {loadingAppointments ? (
                <div style={{ textAlign: 'center', padding: '40px' }}>{t.loadingAppts}</div>
              ) : myAppointments.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '48px', color: 'var(--text-muted)' }}>
                  <p style={{ marginTop: '10px' }}>{t.noAppts}</p>
                  <button
                    className="btn btn-primary"
                    style={{ marginTop: '16px', fontSize: '13.5px' }}
                    onClick={() => setCurrentView('booking')}
                  >
                    {t.startBookingBtn}
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  {myAppointments.map((apt) => {
                    const statusBadgeClass =
                      apt.status === 'CONFIRMED' || apt.status === 'COMPLETED' ? 'badge-confirmed' :
                      apt.status === 'PENDING_REVIEW' ? 'badge-pending' : 'badge-cancelled';

                    const statusText =
                      apt.status === 'CONFIRMED' ? t.statusConfirmed :
                      apt.status === 'COMPLETED' ? (lang === 'th' ? 'เข้ารับบริการเสร็จสิ้น' : 'Completed') :
                      apt.status === 'PENDING_REVIEW' ? t.statusPending :
                      apt.status === 'CANCELLED_CONFLICT' ? t.statusConflict : t.statusCancelledCust;

                    const canCancel = apt.status === 'PENDING_REVIEW' || apt.status === 'CONFIRMED';
                    const dentistName = lang === 'th' ? apt.dentist?.name : (dentists.find(d => d.id === apt.dentistId)?.nameEn || apt.dentist?.name);

                    return (
                      <div
                        key={apt.id}
                        style={{
                          border: '1px solid var(--border)',
                          borderRadius: '12px',
                          padding: '18px 20px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: '14px',
                          background: '#fff'
                        }}
                      >
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                            <span style={{ fontWeight: 700, fontSize: '14.5px', color: 'var(--primary)' }}>{apt.appointmentCode}</span>
                            <span className={`badge ${statusBadgeClass}`}>{statusText}</span>
                          </div>
                          <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-main)', marginTop: '2px' }}>
                            {t.serviceLabel} <strong style={{ color: 'var(--pink-text)' }}>{apt.serviceType}</strong>
                          </div>
                          <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '2px' }}>
                            {t.dentistLabel} {dentistName}
                          </div>
                          <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '2px' }}>
                            {t.slotTimeLabel} {apt.timeSlot?.slotStart ? new Date(apt.timeSlot.slotStart).toLocaleDateString(lang === 'th' ? 'th-TH' : 'en-US', { dateStyle: 'medium' }) : ''} {apt.timeSlot?.slotStart ? new Date(apt.timeSlot.slotStart).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''} - {apt.timeSlot?.slotEnd ? new Date(apt.timeSlot.slotEnd).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                          </div>
                          {apt.reasonForVisit && (
                            <div style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginTop: '6px' }}>
                              <strong>{t.reasonPrefix}</strong> {apt.reasonForVisit}
                            </div>
                          )}
                          {apt.staffNotes && (
                            <div style={{ fontSize: '12.5px', background: 'var(--danger-bg)', border: '1px solid var(--danger-border)', padding: '6px 12px', borderRadius: '6px', marginTop: '6px', color: 'var(--danger)' }}>
                              <strong>{t.staffNotesPrefix}</strong> {apt.staffNotes}
                            </div>
                          )}
                        </div>

                        {canCancel && (() => {
                          const startMs = apt.timeSlot?.slotStart ? new Date(apt.timeSlot.slotStart).getTime() : NaN;
                          const diffMs = isNaN(startMs) ? Number.POSITIVE_INFINITY : startMs - Date.now();
                          const isPast = diffMs <= 0;
                          const withinCutoff = !isPast && diffMs < 24 * 60 * 60 * 1000;

                          if (isPast) {
                            return (
                              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                                <span
                                  style={{
                                    fontSize: '12px',
                                    color: 'var(--text-muted)',
                                    background: '#f1f5f9',
                                    border: '1px solid var(--border)',
                                    padding: '5px 10px',
                                    borderRadius: '8px',
                                    fontWeight: 500,
                                  }}
                                >
                                  {lang === 'th' ? 'ผ่านเวลานัดหมายแล้ว' : 'Appointment time has passed'}
                                </span>
                              </div>
                            );
                          }

                          return withinCutoff ? (
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '6px' }}>
                              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                                <button
                                  className="btn btn-secondary"
                                  disabled
                                  style={{ fontSize: '12.5px', opacity: 0.55, cursor: 'not-allowed' }}
                                  title={lang === 'th' ? 'ต้องเลื่อนนัดล่วงหน้าอย่างน้อย 24 ชั่วโมง' : 'Requires >= 24h advance notice'}
                                >
                                  {lang === 'th' ? 'เลื่อนนัดหมาย' : 'Reschedule'}
                                </button>
                                <button
                                  className="btn btn-secondary"
                                  disabled
                                  style={{ fontSize: '12.5px', opacity: 0.55, cursor: 'not-allowed' }}
                                  title={lang === 'th' ? 'ต้องยกเลิกล่วงหน้าอย่างน้อย 24 ชั่วโมง' : 'Requires >= 24h advance notice'}
                                >
                                  {t.cancelApptBtn}
                                </button>
                              </div>
                              <span style={{ fontSize: '11.5px', color: 'var(--danger)', maxWidth: '260px', textAlign: 'right' }}>
                                {lang === 'th'
                                  ? 'ไม่สามารถเลื่อนนัดหรือยกเลิกเองได้ภายใน 24 ชม. กรุณาติดต่อคลินิก'
                                  : 'Cannot reschedule or cancel within 24h — please contact clinic staff'}
                              </span>
                            </div>
                          ) : (
                            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                              <button
                                className="btn btn-secondary"
                                style={{ fontSize: '13px', color: 'var(--primary)', borderColor: 'var(--primary)' }}
                                onClick={() => openRescheduleModal(apt)}
                              >
                                {lang === 'th' ? 'เลื่อนนัดหมาย' : 'Reschedule'}
                              </button>
                              <button
                                className="btn btn-secondary"
                                style={{ fontSize: '13px', color: 'var(--danger)', borderColor: 'var(--danger-border)' }}
                                onClick={() => handleCancel(apt.id)}
                              >
                                {t.cancelApptBtn}
                              </button>
                            </div>
                          );
                        })()}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* VIEW 3: STAFF APPOINTMENTS MASTER DASHBOARD */}
        {currentView === 'staff-appointments' && currentUser.role === 'STAFF' && (
          <div>
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
                <div>
                  <h2 style={{ fontSize: '17px', fontWeight: 600, letterSpacing: '-0.2px' }}>
                    {t.staffDashboardTitle}
                  </h2>
                  <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginTop: '2px' }}>
                    {t.staffDashboardSub}
                  </p>
                </div>
                <button
                  className="btn btn-secondary"
                  style={{ fontSize: '12.5px', padding: '6px 14px' }}
                  onClick={() => loadAdminAppointments()}
                >
                  {t.refreshBtn}
                </button>
              </div>

              {/* Doctor Duty Overview for Staff */}
              <div style={{
                background: 'linear-gradient(135deg, #f0fdf4 0%, #fdf4f7 100%)',
                border: '1px solid var(--border)',
                borderRadius: '12px',
                padding: '16px 20px',
                marginBottom: '20px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
                  <div>
                    <h3 style={{ fontSize: '14.5px', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
                      🗓️ {t.doctorRosterTitle}
                    </h3>
                    <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '2px 0 0' }}>
                      {t.doctorRosterSub}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ fontSize: '12px', padding: '5px 12px', color: 'var(--primary)', fontWeight: 600 }}
                    onClick={() => setCurrentView('staff-schedules')}
                  >
                    {t.goToPlanner}
                  </button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '10px' }}>
                  {adminSchedules.slice(0, 4).map((s) => {
                    const dName = lang === 'th' ? s.dentist?.name : (dentists.find(d => d.id === s.dentistId)?.nameEn || s.dentist?.name);
                    const dSpec = lang === 'th' ? s.dentist?.specialty : (dentists.find(d => d.id === s.dentistId)?.specialtyEn || s.dentist?.specialty);
                    const sDate = toLocalDateStr(s.workDate);
                    const availCount = s.slots ? s.slots.filter((sl: any) => sl.status === 'AVAILABLE').length : 0;
                    const totalCount = s.slots ? s.slots.length : 0;
                    const startTimeStr = s.startTime ? new Date(s.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '09:00';
                    const endTimeStr = s.endTime ? new Date(s.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '12:00';

                    return (
                      <div key={s.id} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px 14px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                          <strong style={{ fontSize: '13.5px', color: 'var(--primary)' }}>{dName}</strong>
                          <span className="badge badge-available" style={{ fontSize: '11px' }}>
                            {availCount}/{totalCount} {lang === 'th' ? 'รอบว่าง' : 'available'}
                          </span>
                        </div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>{dSpec}</div>
                        <div style={{ fontSize: '12.5px', color: 'var(--text-main)', marginTop: '6px', fontWeight: 500 }}>
                          {lang === 'th' ? 'วันที่' : 'Date'}: {sDate} | {lang === 'th' ? 'เวรตรวจ' : 'Shift'}: {startTimeStr} - {endTimeStr}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Status Filter Tabs */}
              <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', flexWrap: 'wrap' }}>
                {[
                  { id: 'ALL', label: t.filterAll, count: adminAppointments.length },
                  { id: 'PENDING_REVIEW', label: t.filterPending, count: adminAppointments.filter(a => a.status === 'PENDING_REVIEW').length },
                  { id: 'CONFIRMED', label: t.filterConfirmed, count: adminAppointments.filter(a => a.status === 'CONFIRMED').length },
                  { id: 'CANCELLED_CONFLICT', label: t.filterConflict, count: adminAppointments.filter(a => a.status === 'CANCELLED_CONFLICT').length },
                  { id: 'CANCELLED_BY_CUSTOMER', label: t.filterCancelledCust, count: adminAppointments.filter(a => a.status === 'CANCELLED_BY_CUSTOMER').length },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className={`btn ${adminStatusFilter === f.id ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ fontSize: '12.5px', padding: '6px 14px', display: 'flex', alignItems: 'center', gap: '6px' }}
                    onClick={() => setAdminStatusFilter(f.id)}
                  >
                    <span>{f.label}</span>
                    <span style={{
                      padding: '1px 6px',
                      borderRadius: '10px',
                      fontSize: '11px',
                      fontWeight: 700,
                      background: adminStatusFilter === f.id ? 'rgba(255,255,255,0.25)' : '#e2e8f0',
                      color: adminStatusFilter === f.id ? '#fff' : 'var(--text-muted)'
                    }}>
                      {f.count}
                    </span>
                  </button>
                ))}
              </div>

              {loadingAdminAppointments ? (
                <div style={{ textAlign: 'center', padding: '40px' }}>{t.loadingAppts}</div>
              ) : displayedAdminAppointments.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '48px', color: 'var(--text-muted)' }}>
                  <p style={{ marginTop: '10px' }}>{t.noAdminAppts}</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  {displayedAdminAppointments.map((apt) => {
                    const statusBadgeClass =
                      apt.status === 'CONFIRMED' || apt.status === 'COMPLETED' ? 'badge-confirmed' :
                      apt.status === 'PENDING_REVIEW' ? 'badge-pending' : 'badge-cancelled';

                    const statusText =
                      apt.status === 'CONFIRMED' ? t.statusConfirmed :
                      apt.status === 'COMPLETED' ? (lang === 'th' ? 'เข้ารับบริการเสร็จสิ้น' : 'Completed') :
                      apt.status === 'PENDING_REVIEW' ? t.statusPending :
                      apt.status === 'CANCELLED_CONFLICT' ? t.statusConflict : t.statusCancelledCust;

                    const isActionable = apt.status === 'PENDING_REVIEW' || apt.status === 'CONFIRMED';
                    const dentistName = lang === 'th' ? apt.dentist?.name : (dentists.find(d => d.id === apt.dentistId)?.nameEn || apt.dentist?.name);

                    return (
                      <div
                        key={apt.id}
                        style={{
                          border: '1px solid var(--border)',
                          borderRadius: '12px',
                          padding: '18px 20px',
                          background: '#fff',
                          boxShadow: '0 2px 8px rgba(0,0,0,0.02)'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                              <span style={{ fontWeight: 700, fontSize: '14.5px', color: 'var(--primary)' }}>{apt.appointmentCode}</span>
                              <span className={`badge ${statusBadgeClass}`}>{statusText}</span>
                            </div>
                            <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-main)', marginTop: '4px' }}>
                              {t.patientLabel} {apt.customer?.fullName || (lang === 'th' ? 'คนไข้' : 'Patient')} {apt.customer?.phoneNumber ? `(${t.phoneLabel} ${apt.customer.phoneNumber})` : ''}
                            </div>
                            <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '3px' }}>
                              {t.dentistLabel} <strong>{dentistName}</strong>
                            </div>
                            <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '2px' }}>
                              {t.serviceLabel} <strong style={{ color: 'var(--pink-text)' }}>{apt.serviceType}</strong> | {t.slotTimeLabel} {apt.timeSlot?.slotStart ? new Date(apt.timeSlot.slotStart).toLocaleDateString(lang === 'th' ? 'th-TH' : 'en-US', { dateStyle: 'medium' }) : ''} {apt.timeSlot?.slotStart ? new Date(apt.timeSlot.slotStart).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''} - {apt.timeSlot?.slotEnd ? new Date(apt.timeSlot.slotEnd).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                            </div>
                            {apt.reasonForVisit && (
                              <div style={{ fontSize: '12.5px', background: '#f8faf9', padding: '6px 12px', borderRadius: '6px', marginTop: '8px', color: 'var(--text-main)' }}>
                                <strong>{t.reasonPrefix}</strong> {apt.reasonForVisit}
                              </div>
                            )}
                            {apt.staffNotes && (
                              <div style={{ fontSize: '12.5px', background: 'var(--danger-bg)', border: '1px solid var(--danger-border)', padding: '6px 12px', borderRadius: '6px', marginTop: '8px', color: 'var(--danger)' }}>
                                <strong>{t.staffNotesPrefix}</strong> {apt.staffNotes}
                              </div>
                            )}
                          </div>

                          {/* Action Buttons for Staff */}
                          {isActionable && (
                            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                              {apt.status === 'PENDING_REVIEW' && (
                                <button
                                  className="btn btn-primary"
                                  style={{ fontSize: '12.5px', padding: '6px 14px' }}
                                  onClick={() => handleConfirmAppointment(apt.id)}
                                  disabled={updatingStatusId === apt.id}
                                >
                                  {updatingStatusId === apt.id ? t.savingReject : t.confirmBtn}
                                </button>
                              )}
                              {apt.status === 'CONFIRMED' && (
                                <button
                                  className="btn btn-secondary"
                                  style={{ fontSize: '12.5px', padding: '6px 14px', color: '#15803d', borderColor: '#86efac', background: '#f0fdf4' }}
                                  onClick={() => handleCompleteAppointment(apt.id)}
                                  disabled={updatingStatusId === apt.id}
                                >
                                  {updatingStatusId === apt.id
                                    ? t.savingReject
                                    : (lang === 'th' ? 'เสร็จสิ้นการตรวจ' : 'Mark Completed')}
                                </button>
                              )}
                              <button
                                className="btn btn-danger"
                                style={{ fontSize: '12.5px', padding: '6px 14px' }}
                                onClick={() => {
                                  setRejectModalApt(apt);
                                  setStaffRejectNotes('');
                                }}
                                disabled={updatingStatusId === apt.id}
                              >
                                {t.rejectConflictBtn}
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* VIEW 4: STAFF SCHEDULE PLANNER */}
        {currentView === 'staff-schedules' && currentUser.role === 'STAFF' && (
          <div>
            <div className="card">
              <h2 style={{ fontSize: '17px', fontWeight: 700, color: 'var(--text-main)', letterSpacing: '-0.3px', marginBottom: '6px' }}>
                {t.plannerTitle}
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginBottom: '20px' }}>
                {t.plannerSub}
              </p>

              {scheduleMessage && (
                <div style={{ background: 'var(--success-bg)', color: 'var(--success)', padding: '12px 16px', borderRadius: '10px', fontSize: '13.5px', marginBottom: '18px', border: '1px solid var(--success-border)' }}>
                  <strong>{scheduleMessage}</strong>
                </div>
              )}

              {scheduleError && (
                <div style={{ background: 'var(--danger-bg)', color: 'var(--danger)', padding: '12px 16px', borderRadius: '10px', fontSize: '13.5px', marginBottom: '18px', border: '1px solid var(--danger-border)' }}>
                  <strong>{scheduleError}</strong>
                </div>
              )}

              <form onSubmit={handleCreateSchedule} style={{ background: '#f8faf9', padding: '20px', borderRadius: '12px', border: '1px solid #e7eee9', marginBottom: '24px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">{t.selectDentist}</label>
                    <select
                      className="form-control"
                      value={scheduleDentist}
                      onChange={(e) => setScheduleDentist(e.target.value)}
                    >
                      {dentists.map((d) => (
                        <option key={d.id} value={d.id}>
                          {lang === 'th' ? d.name : d.nameEn} ({lang === 'th' ? d.specialty : d.specialtyEn})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">{t.workDateLabel}</label>
                    <input
                      className="form-control"
                      type="date"
                      value={scheduleDate}
                      min={toLocalDateStr(new Date())}
                      onChange={(e) => setScheduleDate(e.target.value)}
                      required
                    />
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">{t.startTimeLabel}</label>
                    <input
                      className="form-control"
                      type="time"
                      value={scheduleStartTime}
                      onChange={(e) => setScheduleStartTime(e.target.value)}
                      required
                    />
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">{t.endTimeLabel}</label>
                    <input
                      className="form-control"
                      type="time"
                      value={scheduleEndTime}
                      onChange={(e) => setScheduleEndTime(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ marginTop: '16px' }}
                  disabled={submittingSchedule}
                >
                  {submittingSchedule ? t.creatingSchedule : t.createScheduleBtn}
                </button>
              </form>

              {/* Roster View Switcher: Calendar View vs List View */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
                <h3 style={{ fontSize: '16px', fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
                  {plannerViewMode === 'calendar' ? t.calendarViewTab : t.listViewTab}
                </h3>
                <div style={{ display: 'flex', gap: '8px', background: '#f1f5f9', padding: '4px', borderRadius: '10px' }}>
                  <button
                    type="button"
                    className={`btn ${plannerViewMode === 'calendar' ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ fontSize: '12px', padding: '6px 14px', borderRadius: '7px' }}
                    onClick={() => setPlannerViewMode('calendar')}
                  >
                    {t.calendarViewTab}
                  </button>
                  <button
                    type="button"
                    className={`btn ${plannerViewMode === 'list' ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ fontSize: '12px', padding: '6px 14px', borderRadius: '7px' }}
                    onClick={() => setPlannerViewMode('list')}
                  >
                    {t.listViewTab}
                  </button>
                </div>
              </div>

              {loadingAdminSchedules ? (
                <div style={{ textAlign: 'center', padding: '30px' }}>{t.loadingRosters}</div>
              ) : plannerViewMode === 'calendar' ? (
                /* CALENDAR STRIP & DAILY TIMELINE MATRIX (1-Month Browsable) */
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
                    <span style={{ fontSize: '12.5px', fontWeight: 600, color: 'var(--text-muted)' }}>
                      {lang === 'th'
                        ? `ช่วงสัปดาห์ที่ ${calendarWeekOffset + 1} / 5 (ดูคิวล่วงหน้าได้ 1 เดือน)`
                        : `Week ${calendarWeekOffset + 1} of 5 (Browse up to 1 month ahead)`}
                    </span>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ padding: '5px 12px', fontSize: '12px' }}
                        disabled={calendarWeekOffset === 0}
                        onClick={() => setCalendarWeekOffset(w => Math.max(0, w - 1))}
                      >
                        ◀ {lang === 'th' ? 'สัปดาห์ก่อน' : 'Prev Week'}
                      </button>
                      {calendarWeekOffset > 0 && (
                        <button
                          type="button"
                          className="btn btn-secondary"
                          style={{ padding: '5px 12px', fontSize: '12px' }}
                          onClick={() => setCalendarWeekOffset(0)}
                        >
                          {lang === 'th' ? 'สัปดาห์นี้' : 'This Week'}
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ padding: '5px 12px', fontSize: '12px' }}
                        disabled={calendarWeekOffset >= 4}
                        onClick={() => setCalendarWeekOffset(w => Math.min(4, w + 1))}
                      >
                        {lang === 'th' ? 'สัปดาห์ถัดไป' : 'Next Week'} ▶
                      </button>
                    </div>
                  </div>
                  {/* 7-Day Calendar Strip */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '10px', marginBottom: '20px' }}>
                    {Array.from({ length: 7 }, (_, i) => {
                      const d = new Date(Date.now() + (calendarWeekOffset * 7 + i) * 86400000);
                      const dStr = toLocalDateStr(d);
                      const dayName = d.toLocaleDateString(lang === 'th' ? 'th-TH' : 'en-US', { weekday: 'short', timeZone: 'Asia/Bangkok' });
                      const dayNum = d.toLocaleDateString(lang === 'th' ? 'th-TH' : 'en-US', { day: 'numeric', month: 'short', timeZone: 'Asia/Bangkok' });
                      const daySchedules = adminSchedules.filter(s => {
                        const sDate = toLocalDateStr(s.workDate);
                        return sDate === dStr;
                      });
                      const dayAppointments = adminAppointments.filter(a => {
                        const isCancelled = a.status === 'CANCELLED_CONFLICT' || a.status === 'CANCELLED_BY_CUSTOMER';
                        if (isCancelled) return false;
                        const aDate = a.timeSlot?.slotStart ? toLocalDateStr(a.timeSlot.slotStart) : (a.createdAt ? toLocalDateStr(a.createdAt) : '');
                        const matchesSchedule = daySchedules.some(s => s.dentistId === a.dentistId && s.slots?.some((sl: TimeSlot) => sl.id === a.timeSlotId));
                        return aDate === dStr || matchesSchedule;
                      });
                      const isSelected = calendarSelectedDate === dStr;

                      return (
                        <div
                          key={dStr}
                          onClick={() => {
                            setCalendarSelectedDate(dStr);
                            setScheduleDate(dStr);
                          }}
                          style={{
                            padding: '14px 10px',
                            borderRadius: '12px',
                            cursor: 'pointer',
                            textAlign: 'center',
                            border: isSelected ? '2px solid var(--primary)' : '1px solid var(--border)',
                            background: isSelected ? '#f0fdf4' : '#fff',
                            boxShadow: isSelected ? '0 4px 12px rgba(31,78,61,0.1)' : 'none',
                            transition: 'all 0.15s ease'
                          }}
                        >
                          <div style={{ fontSize: '12px', fontWeight: 600, color: isSelected ? 'var(--primary)' : 'var(--text-muted)', textTransform: 'uppercase' }}>
                            {dayName}
                          </div>
                          <div style={{ fontSize: '16px', fontWeight: 700, margin: '4px 0', color: isSelected ? 'var(--primary)' : 'var(--text-main)' }}>
                            {dayNum}
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', alignItems: 'center' }}>
                            <span
                              className="badge"
                              style={{
                                fontSize: '10.5px',
                                padding: '2px 7px',
                                background: daySchedules.length > 0 ? (isSelected ? 'var(--primary)' : 'var(--success-bg)') : '#f1f5f9',
                                color: daySchedules.length > 0 ? (isSelected ? '#fff' : 'var(--success)') : 'var(--text-muted)',
                              }}
                            >
                              {daySchedules.length > 0
                                ? `${daySchedules.length} ${lang === 'th' ? 'เวรตรวจ' : 'shifts'}`
                                : (lang === 'th' ? 'ไม่มีเวร' : 'Off')}
                            </span>
                            {dayAppointments.length > 0 && (
                              <span
                                className="badge"
                                style={{
                                  fontSize: '10px',
                                  padding: '1px 6px',
                                  background: 'var(--pink-light)',
                                  color: 'var(--pink-text)',
                                  border: '1px solid var(--pink-border)',
                                  fontWeight: 700
                                }}
                              >
                                📌 {dayAppointments.length} {lang === 'th' ? 'มีนัดหมาย' : 'booked'}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Daily Duty Timeline for Selected Date */}
                  <div style={{ background: '#f8faf9', border: '1px solid #e7eee9', borderRadius: '12px', padding: '18px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
                      <div>
                        <h4 style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
                          {t.dutyTimelineTitle} ({new Date(calendarSelectedDate).toLocaleDateString(lang === 'th' ? 'th-TH' : 'en-US', { dateStyle: 'full' })})
                        </h4>
                      </div>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ fontSize: '12px', padding: '5px 12px', color: 'var(--primary)', borderColor: 'var(--primary)' }}
                        onClick={() => {
                          setScheduleDate(calendarSelectedDate);
                          window.scrollTo({ top: 400, behavior: 'smooth' });
                        }}
                      >
                        + {t.scheduleForThisDateBtn}
                      </button>
                    </div>

                    {adminSchedules.filter(s => toLocalDateStr(s.workDate) === calendarSelectedDate).length === 0 ? (
                      <div style={{ textAlign: 'center', padding: '36px 20px', color: 'var(--text-muted)' }}>
                        <div style={{ fontSize: '24px', marginBottom: '8px' }}>🗓️</div>
                        <p style={{ margin: 0, fontSize: '13.5px' }}>{t.noShiftsOnDate}</p>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                        {adminSchedules
                          .filter(s => toLocalDateStr(s.workDate) === calendarSelectedDate)
                          .map((s) => {
                            const dentistObj = dentists.find(d => d.id === s.dentistId) || s.dentist;
                            const dName = lang === 'th' ? dentistObj?.name : dentistObj?.nameEn;
                            const dSpec = lang === 'th' ? dentistObj?.specialty : dentistObj?.specialtyEn;

                            // Find all appointments for this doctor and this day/shift
                            const shiftAppointments = adminAppointments.filter(a => {
                              const isCancelled = a.status === 'CANCELLED_CONFLICT' || a.status === 'CANCELLED_BY_CUSTOMER';
                              if (isCancelled) return false;
                              const aDate = a.timeSlot?.slotStart ? toLocalDateStr(a.timeSlot.slotStart) : (a.createdAt ? toLocalDateStr(a.createdAt) : '');
                              const matchesDentist = a.dentistId === s.dentistId;
                              const matchesDate = aDate === calendarSelectedDate;
                              const matchesSlot = s.slots?.some((sl: TimeSlot) => sl.id === a.timeSlotId);
                              return matchesSlot || (matchesDentist && matchesDate);
                            });

                            const bookedSlotsCount = shiftAppointments.length;
                            const totalSlotsCount = s.slots ? s.slots.length : 0;
                            const availSlotsCount = Math.max(0, totalSlotsCount - bookedSlotsCount);

                            return (
                              <div
                                key={s.id}
                                style={{
                                  background: '#fff',
                                  border: '1px solid var(--border)',
                                  borderRadius: '12px',
                                  padding: '18px',
                                  boxShadow: '0 2px 8px rgba(0,0,0,0.03)'
                                }}
                              >
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                    <div style={{ width: 38, height: 38, borderRadius: '10px', background: 'var(--primary-light)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '15px' }}>
                                      🩺
                                    </div>
                                    <div>
                                      <strong style={{ fontSize: '15px', color: 'var(--text-main)' }}>{dName}</strong>
                                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{dSpec}</div>
                                    </div>
                                  </div>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                    <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                                      ⏰ {new Date(s.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {new Date(s.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                    <span className="badge badge-available">
                                      {availSlotsCount}/{totalSlotsCount} {lang === 'th' ? 'รอบว่าง' : 'open'}
                                    </span>
                                    {bookedSlotsCount > 0 && (
                                      <span className="badge badge-pending" style={{ fontWeight: 700 }}>
                                        📌 {bookedSlotsCount} {lang === 'th' ? 'มีนัดหมาย' : 'booked'}
                                      </span>
                                    )}
                                  </div>
                                </div>

                                {/* Slot Chips Matrix */}
                                {s.slots && s.slots.length > 0 && (
                                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', paddingTop: '10px', borderTop: '1px dashed #e2e8f0' }}>
                                    {s.slots.map((slot: TimeSlot) => {
                                      const bookedApt = shiftAppointments.find(a => a.timeSlotId === slot.id || (
                                        a.timeSlot?.slotStart && new Date(a.timeSlot.slotStart).getTime() === new Date(slot.slotStart).getTime()
                                      ));
                                      const isBooked = !!bookedApt || slot.status === 'BOOKED';
                                      const isAvail = !isBooked;
                                      const tS = new Date(slot.slotStart).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                                      const tE = new Date(slot.slotEnd).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

                                      return (
                                        <div
                                          key={slot.id}
                                          style={{
                                            fontSize: '11.5px',
                                            padding: '5px 10px',
                                            borderRadius: '8px',
                                            background: isAvail ? '#f0fdf4' : '#fdf2f5',
                                            color: isAvail ? '#166534' : '#9d2b52',
                                            border: isAvail ? '1px solid #bbf7d0' : '1px solid #f8ccd9',
                                            fontWeight: 600,
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '6px'
                                          }}
                                        >
                                          <span>{tS} - {tE}</span>
                                          {isAvail ? (
                                            <span style={{ fontSize: '10px', background: '#dcfce7', padding: '1px 5px', borderRadius: '4px' }}>
                                              {lang === 'th' ? 'ว่าง' : 'Open'}
                                            </span>
                                          ) : (
                                            <span style={{ fontSize: '10px', background: '#fce7f3', padding: '1px 6px', borderRadius: '4px', fontWeight: 700 }}>
                                              ● {bookedApt?.serviceType || (lang === 'th' ? 'จองแล้ว' : 'Booked')}
                                              {bookedApt?.customer?.fullName ? ` (${bookedApt.customer.fullName.split(' ')[0]})` : ''}
                                            </span>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}

                                {/* Dedicated Appointments List on This Shift */}
                                {shiftAppointments.length > 0 && (
                                  <div style={{ marginTop: '14px', background: '#fdf4f7', border: '1px solid #f8ccd9', borderRadius: '10px', padding: '12px 14px' }}>
                                    <div style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--pink-text)', marginBottom: '8px' }}>
                                      📌 {lang === 'th' ? `รายการนัดหมายของคนไข้ในเวรนี้ (${shiftAppointments.length} คิว):` : `Patient Appointments for this shift (${shiftAppointments.length}):`}
                                    </div>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                      {shiftAppointments.map((apt) => {
                                        const timeStr = apt.timeSlot?.slotStart
                                          ? `${new Date(apt.timeSlot.slotStart).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - ${new Date(apt.timeSlot.slotEnd).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                                          : '09:00 - 09:30';
                                        const isPending = apt.status === 'PENDING_REVIEW';

                                        return (
                                          <div
                                            key={apt.id}
                                            style={{
                                              background: '#fff',
                                              border: '1px solid #f2cfdb',
                                              borderRadius: '8px',
                                              padding: '10px 14px',
                                              display: 'flex',
                                              justifyContent: 'space-between',
                                              alignItems: 'center',
                                              flexWrap: 'wrap',
                                              gap: '8px'
                                            }}
                                          >
                                            <div>
                                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                <span style={{ fontWeight: 700, fontSize: '13px', color: 'var(--primary)' }}>{timeStr}</span>
                                                <span className={`badge ${isPending ? 'badge-pending' : 'badge-confirmed'}`} style={{ fontSize: '11px', padding: '2px 8px' }}>
                                                  {isPending ? t.statusPending : t.statusConfirmed}
                                                </span>
                                                <span style={{ fontWeight: 700, fontSize: '13px', color: 'var(--pink-text)' }}>
                                                  🦷 {apt.serviceType}
                                                </span>
                                              </div>
                                              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '3px' }}>
                                                {t.patientLabel} <strong>{apt.customer?.fullName || (lang === 'th' ? 'คนไข้' : 'Patient')}</strong> {apt.customer?.phoneNumber ? `(${t.phoneLabel} ${apt.customer.phoneNumber})` : ''} | {t.apptCodeLabel} <code>{apt.appointmentCode}</code>
                                              </div>
                                            </div>
                                            {isPending && (
                                              <button
                                                type="button"
                                                className="btn btn-primary"
                                                style={{ fontSize: '12px', padding: '5px 12px' }}
                                                onClick={() => handleConfirmAppointment(apt.id)}
                                              >
                                                {t.confirmBtn}
                                              </button>
                                            )}
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                /* LIST VIEW OF ROSTERS */
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {adminSchedules.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>{t.noRosters}</div>
                  ) : (
                    adminSchedules.map((s) => (
                      <div
                        key={s.id}
                        style={{
                          border: '1px solid var(--border)',
                          borderRadius: '10px',
                          padding: '14px 18px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: '10px',
                          background: '#fff'
                        }}
                      >
                        <div>
                          <strong>{s.dentist?.name}</strong> ({s.dentist?.specialty})
                          <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '2px' }}>
                            {t.workDateLabel}: {new Date(s.workDate).toLocaleDateString(lang === 'th' ? 'th-TH' : 'en-US', { dateStyle: 'medium', timeZone: 'Asia/Bangkok' })} | {t.slotTimeLabel} {new Date(s.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Bangkok' })} - {new Date(s.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Bangkok' })}
                          </div>
                        </div>
                        <span className="badge badge-available">
                          {s.slots ? s.slots.length : 0} {t.slotCountSuffix}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* STAFF VIEW: CLINIC ANALYTICS DASHBOARD (Sprint 3 F-08) */}
        {currentView === 'staff-analytics' && currentUser.role === 'STAFF' && (
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <h2 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--primary)' }}>
                  📊 {lang === 'th' ? 'สถิติและภาพรวมการใช้บริการคลินิก (Analytics)' : 'Clinic Appointment Analytics Dashboard'}
                </h2>
                <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '2px' }}>
                  {lang === 'th' ? 'ข้อมูลสรุปจำนวนนัดหมาย อัตราการใช้งานรอบตรวจ และบริการยอดนิยมแบบเรียลไทม์' : 'Real-time appointment volume, slot utilization rate, cancellation breakdown, and top dental services'}
                </p>
              </div>
              <button className="btn btn-secondary" style={{ fontSize: '12.5px' }} onClick={loadClinicAnalytics} disabled={loadingAnalytics}>
                {loadingAnalytics ? (lang === 'th' ? 'กำลังโหลด...' : 'Loading...') : (lang === 'th' ? 'รีเฟรชข้อมูล' : 'Refresh Metrics')}
              </button>
            </div>

            {analyticsError && (
              <div style={{ background: 'var(--danger-bg)', color: 'var(--danger)', padding: '12px 14px', borderRadius: '10px', marginBottom: '14px', fontSize: '13px' }}>
                {analyticsError}
              </div>
            )}

            {loadingAnalytics && !clinicAnalytics ? (
              <div style={{ textAlign: 'center', padding: '36px', color: 'var(--text-muted)' }}>
                {lang === 'th' ? 'กำลังคำนวณสถิติคลินิก...' : 'Loading clinic analytics...'}
              </div>
            ) : clinicAnalytics ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                {/* KPI Cards */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '12px' }}>
                  <div style={{ padding: '16px', borderRadius: '12px', background: '#f0fdf4', border: '1px solid #bbf7d0' }}>
                    <div style={{ fontSize: '12px', color: '#166534', fontWeight: 600 }}>{lang === 'th' ? 'นัดหมายทั้งหมด' : 'Total Appointments'}</div>
                    <div style={{ fontSize: '26px', fontWeight: 700, color: 'var(--primary)', marginTop: '4px' }}>{clinicAnalytics.totalAppointments}</div>
                  </div>
                  <div style={{ padding: '16px', borderRadius: '12px', background: '#eff6ff', border: '1px solid #bfdbfe' }}>
                    <div style={{ fontSize: '12px', color: '#1d4ed8', fontWeight: 600 }}>{lang === 'th' ? 'อัตราการใช้รอบตรวจ' : 'Slot Utilization Rate'}</div>
                    <div style={{ fontSize: '26px', fontWeight: 700, color: '#1e40af', marginTop: '4px' }}>{clinicAnalytics.slotUtilization.utilizationRatePercent}%</div>
                    <div style={{ fontSize: '11.5px', color: '#475569' }}>
                      {clinicAnalytics.slotUtilization.bookedSlots} / {clinicAnalytics.slotUtilization.totalSlots} {lang === 'th' ? 'รอบที่จองแล้ว' : 'slots booked'}
                    </div>
                  </div>
                  <div style={{ padding: '16px', borderRadius: '12px', background: '#fef2f2', border: '1px solid #fecaca' }}>
                    <div style={{ fontSize: '12px', color: '#991b1b', fontWeight: 600 }}>{lang === 'th' ? 'อัตราการยกเลิก' : 'Cancellation Rate'}</div>
                    <div style={{ fontSize: '26px', fontWeight: 700, color: '#b91c1c', marginTop: '4px' }}>{clinicAnalytics.cancellationRatePercent}%</div>
                  </div>
                </div>

                {/* Status Breakdown & Top Services */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '14px' }}>
                  <div style={{ padding: '14px 16px', borderRadius: '12px', border: '1px solid var(--border)', background: '#fff' }}>
                    <h3 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '10px' }}>
                      {lang === 'th' ? 'แยกตามสถานะนัดหมาย' : 'Status Breakdown'}
                    </h3>
                    {Object.entries(clinicAnalytics.statusBreakdown).map(([st, cnt]) => {
                      const pct = clinicAnalytics.totalAppointments > 0
                        ? Math.round((cnt / clinicAnalytics.totalAppointments) * 100)
                        : 0;
                      const barColor =
                        st === 'CONFIRMED' || st === 'COMPLETED' ? '#16a34a' :
                        st === 'PENDING_REVIEW' ? '#d97706' :
                        '#dc2626';
                      return (
                        <div key={st} style={{ padding: '7px 0', borderBottom: '1px solid #f1f5f9', fontSize: '13px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                            <span><code>{st}</code></span>
                            <strong>{cnt} ({pct}%)</strong>
                          </div>
                          <div style={{ height: '7px', borderRadius: '999px', background: '#f1f5f9', overflow: 'hidden' }}>
                            <div style={{ width: `${pct}%`, height: '100%', background: barColor, borderRadius: '999px', transition: 'width 0.3s ease' }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div style={{ padding: '14px 16px', borderRadius: '12px', border: '1px solid var(--border)', background: '#fff' }}>
                    <h3 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '10px' }}>
                      {lang === 'th' ? 'บริการทันตกรรมยอดนิยม (Top 5)' : 'Top Dental Services'}
                    </h3>
                    {clinicAnalytics.topServices.length === 0 ? (
                      <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>{lang === 'th' ? 'ยังไม่มีข้อมูลบริการ' : 'No service data yet'}</div>
                    ) : (() => {
                      const maxCount = Math.max(1, ...clinicAnalytics.topServices.map((s) => s.count));
                      return clinicAnalytics.topServices.map((srv) => {
                        const pct = Math.round((srv.count / maxCount) * 100);
                        return (
                          <div key={srv.serviceType} style={{ padding: '7px 0', borderBottom: '1px solid #f1f5f9', fontSize: '13px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                              <span>🦷 {srv.serviceType}</span>
                              <strong>{srv.count} {lang === 'th' ? 'ครั้ง' : 'bookings'}</strong>
                            </div>
                            <div style={{ height: '7px', borderRadius: '999px', background: '#f1f5f9', overflow: 'hidden' }}>
                              <div style={{ width: `${pct}%`, height: '100%', background: 'var(--primary)', borderRadius: '999px', transition: 'width 0.3s ease' }} />
                            </div>
                          </div>
                        );
                      });
                    })()}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        )}

        {/* BOOKING MODAL */}
        {activeSlot && (
          <div className="modal-overlay">
            <div className="modal-content">
              <h3 style={{ fontSize: '17px', fontWeight: 600, marginBottom: '12px', color: 'var(--primary)' }}>
                {t.modalTitle}
              </h3>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '16px' }}>
                {t.bookingSub}
              </p>

              <div style={{ background: '#f8faf9', padding: '12px 14px', borderRadius: '10px', marginBottom: '16px', fontSize: '13px', border: '1px solid #e7eee9' }}>
                <div><strong>{t.dentistLabel}</strong> {lang === 'th' ? dentists.find(d => d.id === selectedDentist)?.name : dentists.find(d => d.id === selectedDentist)?.nameEn}</div>
                <div><strong>{t.modalCode}</strong> {new Date(activeSlot.slotStart).toLocaleDateString(lang === 'th' ? 'th-TH' : 'en-US', { dateStyle: 'medium' })} {new Date(activeSlot.slotStart).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {new Date(activeSlot.slotEnd).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
              </div>

              <div className="form-group">
                <label className="form-label">{t.modalServiceLabel}</label>
                <select
                  className="form-control"
                  value={serviceType}
                  onChange={(e) => setServiceType(e.target.value)}
                >
                  {services.map((srv) => (
                    <option key={srv.id} value={lang === 'th' ? srv.name : srv.nameEn}>
                      {lang === 'th' ? srv.name : srv.nameEn} ({lang === 'th' ? srv.priceRange : srv.priceRangeEn})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">{t.modalReasonLabel}</label>
                <textarea
                  className="form-control"
                  rows={3}
                  value={reasonForVisit}
                  onChange={(e) => setReasonForVisit(e.target.value)}
                  placeholder={t.modalReasonPlaceholder}
                />
              </div>

              {conflictError && (
                <div style={{
                  background: 'var(--danger-bg)',
                  color: 'var(--danger)',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  fontSize: '13px',
                  marginBottom: '16px',
                  border: '1px solid var(--danger-border)'
                }}>
                  {conflictError}
                </div>
              )}

              <div style={{ display: 'flex', gap: '10px', marginTop: '16px' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ flex: 1 }}
                  onClick={() => setActiveSlot(null)}
                  disabled={submittingBooking}
                >
                  {t.modalCancelBtn}
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ flex: 1 }}
                  onClick={handleBookSlot}
                  disabled={submittingBooking}
                >
                  {submittingBooking ? t.modalSaving : t.modalConfirmBtn}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* SPRINT 2 F-06: RESCHEDULE APPOINTMENT MODAL */}
        {rescheduleModalApt && (
          <div className="modal-overlay">
            <div className="modal-content" style={{ maxWidth: '520px' }}>
              <h3 style={{ fontSize: '17px', fontWeight: 600, marginBottom: '8px', color: 'var(--primary)' }}>
                {lang === 'th' ? 'เลื่อนนัดหมาย (Reschedule Appointment)' : 'Reschedule Appointment'}
              </h3>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '14px' }}>
                {lang === 'th'
                  ? `รหัสนัดหมาย ${rescheduleModalApt.appointmentCode} จะยังคงเดิม และรอบเวลาเดิมจะถูกเปิดว่างอัตโนมัติ`
                  : `Appointment code ${rescheduleModalApt.appointmentCode} is preserved and your previous slot will be released automatically.`}
              </p>

              {rescheduleError && (
                <div style={{
                  background: 'var(--danger-bg)',
                  color: 'var(--danger)',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  fontSize: '13px',
                  marginBottom: '12px',
                  border: '1px solid var(--danger-border)'
                }}>
                  {rescheduleError}
                </div>
              )}

              <div className="form-group">
                <label className="form-label">{lang === 'th' ? 'เลือกทันตแพทย์' : 'Select Dentist'}</label>
                <select
                  className="form-control"
                  value={rescheduleDentist}
                  onChange={(e) => {
                    const nextDentist = e.target.value;
                    setRescheduleDentist(nextDentist);
                    loadRescheduleSlots(nextDentist, rescheduleDate);
                  }}
                >
                  {dentists.map((d) => (
                    <option key={d.id} value={d.id}>
                      {lang === 'th' ? `${d.name} (${d.specialty})` : `${d.nameEn} (${d.specialtyEn})`}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">{lang === 'th' ? 'เลือกวันที่ใหม่' : 'Select New Date'}</label>
                <input
                  type="date"
                  className="form-control"
                  min={toLocalDateStr(new Date())}
                  value={rescheduleDate}
                  onChange={(e) => {
                    const nextDate = e.target.value;
                    setRescheduleDate(nextDate);
                    loadRescheduleSlots(rescheduleDentist, nextDate);
                  }}
                />
              </div>

              <div className="form-group">
                <label className="form-label">{lang === 'th' ? 'เลือกรอบเวลาว่างใหม่ (30 นาที)' : 'Select Available 30-Min Slot'}</label>
                {loadingRescheduleSlots ? (
                  <div style={{ fontSize: '13px', color: 'var(--text-muted)', padding: '8px 0' }}>
                    {lang === 'th' ? 'กำลังโหลดรอบเวลาว่าง...' : 'Loading available slots...'}
                  </div>
                ) : rescheduleSlots.length === 0 ? (
                  <div style={{ fontSize: '13px', color: 'var(--text-muted)', padding: '8px 0' }}>
                    {lang === 'th' ? 'ไม่มีรอบเวลาว่างในวันที่เลือก กรุณาเลือกวันอื่น' : 'No available slots on this date. Please select another date.'}
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(135px, 1fr))', gap: '8px', maxHeight: '180px', overflowY: 'auto' }}>
                    {rescheduleSlots.map((slot) => {
                      const isSelected = selectedRescheduleSlotId === slot.id;
                      const isCurrentSlot = slot.id === rescheduleModalApt.timeSlotId;
                      return (
                        <button
                          key={slot.id}
                          type="button"
                          disabled={isCurrentSlot}
                          onClick={() => setSelectedRescheduleSlotId(slot.id)}
                          className="btn btn-secondary"
                          style={{
                            fontSize: '12.5px',
                            padding: '8px 10px',
                            borderColor: isSelected ? 'var(--primary)' : undefined,
                            background: isSelected ? 'var(--primary)' : undefined,
                            color: isSelected ? '#fff' : undefined,
                            opacity: isCurrentSlot ? 0.45 : 1,
                          }}
                        >
                          {new Date(slot.slotStart).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          {' - '}
                          {new Date(slot.slotEnd).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '16px' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ flex: 1 }}
                  onClick={() => setRescheduleModalApt(null)}
                  disabled={submittingReschedule}
                >
                  {t.modalCancelBtn}
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ flex: 1 }}
                  onClick={handleRescheduleSubmit}
                  disabled={submittingReschedule || !selectedRescheduleSlotId}
                >
                  {submittingReschedule
                    ? (lang === 'th' ? 'กำลังบันทึก...' : 'Saving...')
                    : (lang === 'th' ? 'ยืนยันการเลื่อนนัด' : 'Confirm Reschedule')}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* REJECT CONFLICT MODAL (BR-06) */}
        {rejectModalApt && (
          <div className="modal-overlay">
            <div className="modal-content">
              <h3 style={{ fontSize: '17px', fontWeight: 600, marginBottom: '12px', color: 'var(--danger)' }}>
                {t.rejectModalTitle}
              </h3>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '14px', lineHeight: '1.4' }}>
                {t.rejectModalDesc}
              </p>

              <div style={{ background: '#f8faf9', padding: '12px 14px', borderRadius: '10px', marginBottom: '14px', fontSize: '13px', border: '1px solid #e7eee9' }}>
                <div><strong>{t.apptCodeLabel}</strong> {rejectModalApt.appointmentCode}</div>
                <div><strong>{t.patientLabel}</strong> {rejectModalApt.customer?.fullName || (lang === 'th' ? 'คนไข้' : 'Patient')}</div>
              </div>

              <div className="form-group">
                <label className="form-label">{t.staffNotesFormLabel}</label>
                <textarea
                  className="form-control"
                  rows={3}
                  value={staffRejectNotes}
                  onChange={(e) => setStaffRejectNotes(e.target.value)}
                  placeholder={t.staffNotesPlaceholder}
                  required
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '16px' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ flex: 1 }}
                  onClick={() => setRejectModalApt(null)}
                  disabled={updatingStatusId === rejectModalApt.id}
                >
                  {t.modalCancelBtn}
                </button>
                <button
                  type="button"
                  className="btn btn-danger"
                  style={{ flex: 1 }}
                  onClick={handleRejectAppointment}
                  disabled={updatingStatusId === rejectModalApt.id}
                >
                  {updatingStatusId === rejectModalApt.id ? t.savingReject : t.confirmRejectAction}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
