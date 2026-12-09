/**
 * Arabic-first Internationalization (i18n) for Tiny Office.
 * All UI strings are in Arabic by default with English technical terms preserved.
 */

export type Language = "ar" | "en";

export interface Translations {
  common: {
    save: string;
    cancel: string;
    delete: string;
    edit: string;
    create: string;
    search: string;
    loading: string;
    error: string;
    success: string;
    warning: string;
    info: string;
    confirm: string;
    close: string;
    back: string;
    next: string;
    previous: string;
    submit: string;
    reset: string;
    language: string;
    theme: string;
    settings: string;
    logout: string;
    login: string;
    username: string;
    password: string;
    email: string;
    role: string;
    status: string;
    date: string;
    time: string;
    actions: string;
    no_data: string;
    not_found: string;
    unauthorized: string;
    forbidden: string;
    server_error: string;
    network_error: string;
    try_again: string;
  };

  nav: {
    dashboard: string;
    chat: string;
    tasks: string;
    projects: string;
    files: string;
    team: string;
    calendar: string;
    whiteboard: string;
    settings: string;
    office: string;
  };

  auth: {
    title: string;
    subtitle: string;
    headquarters: string;
    username: string;
    password: string;
    enter: string;
    demo_accounts: string;
    setup_password: string;
    password_setup: string;
    password_min_length: string;
    password_set: string;
    password_changed: string;
    logout_success: string;
    not_configured: string;
  };

  agents: {
    title: string;
    add_agent: string;
    edit_agent: string;
    delete_agent: string;
    pause_agent: string;
    resume_agent: string;
    agent_name: string;
    agent_role: string;
    agent_team: string;
    agent_personality: string;
    agent_provider: string;
    agent_model: string;
    agent_can_write_files: string;
    agent_skills: string;
    agent_status: string;
    agent_idle: string;
    agent_working: string;
    agent_coffee: string;
    agent_paused: string;
    agent_created: string;
    agent_updated: string;
    agent_deleted: string;
    agent_not_found: string;
    no_agents: string;
    total_tasks: string;
    completed_tasks: string;
    failed_tasks: string;
    pending_tasks: string;
  };

  tasks: {
    title: string;
    new_task: string;
    task_title: string;
    task_description: string;
    task_agent: string;
    task_project: string;
    task_status: string;
    task_priority: string;
    task_due_date: string;
    task_output: string;
    task_created: string;
    task_updated: string;
    task_completed: string;
    task_failed: string;
    task_cancelled: string;
    task_queued: string;
    task_running: string;
    task_review: string;
    task_approved: string;
    task_rejected: string;
    task_needs_revision: string;
    task_error: string;
    approve: string;
    reject: string;
    revision: string;
    feedback: string;
    no_tasks: string;
    task_created_success: string;
    task_updated_success: string;
    task_deleted_success: string;
  };

  projects: {
    title: string;
    new_project: string;
    project_name: string;
    project_description: string;
    project_url: string;
    project_files: string;
    project_tasks: string;
    project_created: string;
    project_updated: string;
    project_deleted: string;
    project_not_found: string;
    no_projects: string;
    upload_file: string;
    download_file: string;
    delete_file: string;
    file_uploaded: string;
    file_downloaded: string;
    file_deleted: string;
    path_traversal_blocked: string;
    file_too_large: string;
  };

  settings: {
    title: string;
    profile: string;
    appearance: string;
    notifications: string;
    security: string;
    integrations: string;
    providers: string;
    provider_name: string;
    provider_api_key: string;
    provider_base_url: string;
    provider_model: string;
    provider_enabled: string;
    provider_default: string;
    provider_added: string;
    provider_updated: string;
    provider_deleted: string;
    provider_tested: string;
    provider_test_failed: string;
    theme_light: string;
    theme_dark: string;
    theme_system: string;
    language_arabic: string;
    language_english: string;
    rtl: string;
    ltr: string;
  };

  office: {
    title: string;
    welcome: string;
    employees: string;
    tasks_board: string;
    projects_board: string;
    files_board: string;
    agent_status: string;
    no_status: string;
  };

  edith: {
    title: string;
    placeholder: string;
    sending: string;
    error: string;
    received: string;
  };

  files: {
    upload: string;
    download: string;
    delete: string;
    size: string;
    uploaded_by: string;
    uploaded_at: string;
    no_files: string;
  };

  notifications: {
    title: string;
    mark_all_read: string;
    no_notifications: string;
  };
}

const ar: Translations = {
  common: {
    save: "حفظ",
    cancel: "إلغاء",
    delete: "حذف",
    edit: "تعديل",
    create: "إنشاء",
    search: "بحث",
    loading: "جاري التحميل...",
    error: "خطأ",
    success: "نجح",
    warning: "تحذير",
    info: "معلومات",
    confirm: "تأكيد",
    close: "إغلاق",
    back: "رجوع",
    next: "التالي",
    previous: "السابق",
    submit: "إرسال",
    reset: "إعادة تعيين",
    language: "اللغة",
    theme: "المظهر",
    settings: "الإعدادات",
    logout: "تسجيل الخروج",
    login: "تسجيل الدخول",
    username: "اسم المستخدم",
    password: "كلمة المرور",
    email: "البريد الإلكتروني",
    role: "الدور",
    status: "الحالة",
    date: "التاريخ",
    time: "الوقت",
    actions: "إجراءات",
    no_data: "لا توجد بيانات",
    not_found: "غير موجود",
    unauthorized: "غير مصرح به",
    forbidden: "ممنوع",
    server_error: "خطأ في الخادم",
    network_error: "خطأ في الشبكة",
    try_again: "محاولة مرة أخرى",
  },

  nav: {
    dashboard: "لوحة التحكم",
    chat: "الدردشة",
    tasks: "المهام",
    projects: "المشاريع",
    files: "الملفات",
    team: "الفريق",
    calendar: "التقويم",
    whiteboard: "اللוח الأبيض",
    settings: "الإعدادات",
    office: "المكتب",
  },

  auth: {
    title: "المكتب الافتراضي",
    subtitle: "أدخل عنوان المقر الرئيسي",
    headquarters: "عنوان المقر الرئيسي",
    username: "اسم المستخدم",
    password: "كلمة المرور",
    enter: "دخول المقر الرئيسي",
    demo_accounts: "حسابات تجريبية: Arjun / Aviral / Pradhuman (كلمة المرور: password123)",
    setup_password: "إعداد كلمة المرور",
    password_setup: "إعداد كلمة مرور المسؤول",
    password_min_length: "يجب أن تكون كلمة المرور 8 أحرف على الأقل",
    password_set: "تم تعيين كلمة المرور بنجاح",
    password_changed: "تم تغيير كلمة المرور بنجاح",
    logout_success: "تم تسجيل الخروج بنجاح",
    not_configured: "كلمة مرور المسؤول غير محددة. استخدم الإعداد أولاً.",
  },

  agents: {
    title: "الموظفون الذكيون",
    add_agent: "إضافة موظف",
    edit_agent: "تعديل الموظف",
    delete_agent: "حذف الموظف",
    pause_agent: "إيقاف مؤقت",
    resume_agent: "استئناف",
    agent_name: "اسم الموظف",
    agent_role: "الدور",
    agent_team: "الفريق",
    agent_personality: "الشخصية",
    agent_provider: "مزود الذكاء الاصطناعي",
    agent_model: "النموذج",
    agent_can_write_files: "يمكنه إنشاء ملفات",
    agent_skills: "المهارات",
    agent_status: "الحالة",
    agent_idle: "غير نشط",
    agent_working: "يعمل",
    agent_coffee: "استراحة قهوة",
    agent_paused: "متوقف مؤقتاً",
    agent_created: "تم إنشاء الموظف",
    agent_updated: "تم تحديث الموظف",
    agent_deleted: "تم حذف الموظف",
    agent_not_found: "الموظف غير موجود",
    no_agents: "لا يوجد موظفون",
    total_tasks: "إجمالي المهام",
    completed_tasks: "المهام المكتملة",
    failed_tasks: "المهام الفاشلة",
    pending_tasks: "المهام المعلقة",
  },

  tasks: {
    title: "المهام",
    new_task: "مهمة جديدة",
    task_title: "عنوان المهمة",
    task_description: "وصف المهمة",
    task_agent: "الموظف المسؤول",
    task_project: "المشروع",
    task_status: "الحالة",
    task_priority: "الأولوية",
    task_due_date: "تاريخ الاستحقاق",
    task_output: "الناتج",
    task_created: "تم إنشاء المهمة",
    task_updated: "تم تحديث المهمة",
    task_completed: "مكتملة",
    task_failed: "فاشلة",
    task_cancelled: "ملغاة",
    task_queued: "في الانتظار",
    task_running: "جارٍ التنفيذ",
    task_review: "تحت المراجعة",
    task_approved: "مقبولة",
    task_rejected: "مرفوضة",
    task_needs_revision: "تحتاج تعديل",
    task_error: "خطأ",
    approve: "موافقة",
    reject: "رفض",
    revision: "مراجعة",
    feedback: "ملاحظات",
    no_tasks: "لا توجد مهام",
    task_created_success: "تم إنشاء المهمة بنجاح",
    task_updated_success: "تم تحديث المهمة بنجاح",
    task_deleted_success: "تم حذف المهمة بنجاح",
  },

  projects: {
    title: "المشاريع",
    new_project: "مشروع جديد",
    project_name: "اسم المشروع",
    project_description: "وصف المشروع",
    project_url: "رابط المشروع",
    project_files: "ملفات المشروع",
    project_tasks: "مهام المشروع",
    project_created: "تم إنشاء المشروع",
    project_updated: "تم تحديث المشروع",
    project_deleted: "تم حذف المشروع",
    project_not_found: "المشروع غير موجود",
    no_projects: "لا توجد مشاريع",
    upload_file: "رفع ملف",
    download_file: "تحميل ملف",
    delete_file: "حذف ملف",
    file_uploaded: "تم رفع الملف",
    file_downloaded: "تم تحميل الملف",
    file_deleted: "تم حذف الملف",
    path_traversal_blocked: "تم حظر محاولة الوصول غير المصرح به للملفات",
    file_too_large: "الملف كبير جداً (الحد الأقصى 25 ميجابايت)",
  },

  settings: {
    title: "الإعدادات",
    profile: "الملف الشخصي",
    appearance: "المظهر",
    notifications: "الإشعارات",
    security: "الأمان",
    integrations: "التكاملات",
    providers: "مزودي الذكاء الاصطناعي",
    provider_name: "اسم المزود",
    provider_api_key: "مفتاح API",
    provider_base_url: "الرابط الأساسي",
    provider_model: "النموذج",
    provider_enabled: "مفعل",
    provider_default: "افتراضي",
    provider_added: "تم إضافة المزود",
    provider_updated: "تم تحديث المزود",
    provider_deleted: "تم حذف المزود",
    provider_tested: "تم اختبار الاتصال بنجاح",
    provider_test_failed: "فشل اختبار الاتصال",
    theme_light: "فاتح",
    theme_dark: "داكن",
    theme_system: "نظام",
    language_arabic: "العربية",
    language_english: "الإنجليزية",
    rtl: "من اليمين لليسار",
    ltr: "من اليسار لليمين",
  },

  office: {
    title: "المكتب ثلاثي الأبعاد",
    welcome: "مرحباً بك في مكتبك",
    employees: "الموظفون",
    tasks_board: "لوحة المهام",
    projects_board: "لوحة المشاريع",
    files_board: "لوحة الملفات",
    agent_status: "حالة الموظف",
    no_status: "لا توجد حالة",
  },

  edith: {
    title: "إديث - المساعد الذكي",
    placeholder: "اكتب رسالتك هنا...",
    sending: "جارٍ الإرسال...",
    error: "خطأ في الإرسال",
    received: "تم الاستلام",
  },

  files: {
    upload: "رفع",
    download: "تحميل",
    delete: "حذف",
    size: "الحجم",
    uploaded_by: "رفع بواسطة",
    uploaded_at: "تم الرفع في",
    no_files: "لا توجد ملفات",
  },

  notifications: {
    title: "الإشعارات",
    mark_all_read: "تحديد الكل كمقروء",
    no_notifications: "لا توجد إشعارات",
  },
};

const en: Translations = {
  common: {
    save: "Save",
    cancel: "Cancel",
    delete: "Delete",
    edit: "Edit",
    create: "Create",
    search: "Search",
    loading: "Loading...",
    error: "Error",
    success: "Success",
    warning: "Warning",
    info: "Info",
    confirm: "Confirm",
    close: "Close",
    back: "Back",
    next: "Next",
    previous: "Previous",
    submit: "Submit",
    reset: "Reset",
    language: "Language",
    theme: "Theme",
    settings: "Settings",
    logout: "Logout",
    login: "Login",
    username: "Username",
    password: "Password",
    email: "Email",
    role: "Role",
    status: "Status",
    date: "Date",
    time: "Time",
    actions: "Actions",
    no_data: "No data",
    not_found: "Not found",
    unauthorized: "Unauthorized",
    forbidden: "Forbidden",
    server_error: "Server error",
    network_error: "Network error",
    try_again: "Try again",
  },

  nav: {
    dashboard: "Dashboard",
    chat: "Chat",
    tasks: "Tasks",
    projects: "Projects",
    files: "Files",
    team: "Team",
    calendar: "Calendar",
    whiteboard: "Whiteboard",
    settings: "Settings",
    office: "Office",
  },

  auth: {
    title: "Virtual Office",
    subtitle: "Enter your headquarters address",
    headquarters: "Headquarters Address",
    username: "Username",
    password: "Password",
    enter: "Enter Headquarters",
    demo_accounts: "Demo accounts: Arjun / Aviral / Pradhuman (password: password123)",
    setup_password: "Setup Password",
    password_setup: "Set Admin Password",
    password_min_length: "Password must be at least 8 characters",
    password_set: "Admin password set successfully",
    password_changed: "Password changed successfully",
    logout_success: "Logged out successfully",
    not_configured: "Admin password not configured. Use setup first.",
  },

  agents: {
    title: "AI Employees",
    add_agent: "Add Employee",
    edit_agent: "Edit Employee",
    delete_agent: "Delete Employee",
    pause_agent: "Pause",
    resume_agent: "Resume",
    agent_name: "Employee Name",
    agent_role: "Role",
    agent_team: "Team",
    agent_personality: "Personality",
    agent_provider: "AI Provider",
    agent_model: "Model",
    agent_can_write_files: "Can Write Files",
    agent_skills: "Skills",
    agent_status: "Status",
    agent_idle: "Idle",
    agent_working: "Working",
    agent_coffee: "Coffee Break",
    agent_paused: "Paused",
    agent_created: "Employee created",
    agent_updated: "Employee updated",
    agent_deleted: "Employee deleted",
    agent_not_found: "Employee not found",
    no_agents: "No employees",
    total_tasks: "Total Tasks",
    completed_tasks: "Completed Tasks",
    failed_tasks: "Failed Tasks",
    pending_tasks: "Pending Tasks",
  },

  tasks: {
    title: "Tasks",
    new_task: "New Task",
    task_title: "Task Title",
    task_description: "Task Description",
    task_agent: "Assigned Agent",
    task_project: "Project",
    task_status: "Status",
    task_priority: "Priority",
    task_due_date: "Due Date",
    task_output: "Output",
    task_created: "Task created",
    task_updated: "Task updated",
    task_completed: "Completed",
    task_failed: "Failed",
    task_cancelled: "Cancelled",
    task_queued: "Queued",
    task_running: "Running",
    task_review: "Under Review",
    task_approved: "Approved",
    task_rejected: "Rejected",
    task_needs_revision: "Needs Revision",
    task_error: "Error",
    approve: "Approve",
    reject: "Reject",
    revision: "Revision",
    feedback: "Feedback",
    no_tasks: "No tasks",
    task_created_success: "Task created successfully",
    task_updated_success: "Task updated successfully",
    task_deleted_success: "Task deleted successfully",
  },

  projects: {
    title: "Projects",
    new_project: "New Project",
    project_name: "Project Name",
    project_description: "Project Description",
    project_url: "Project URL",
    project_files: "Project Files",
    project_tasks: "Project Tasks",
    project_created: "Project created",
    project_updated: "Project updated",
    project_deleted: "Project deleted",
    project_not_found: "Project not found",
    no_projects: "No projects",
    upload_file: "Upload File",
    download_file: "Download File",
    delete_file: "Delete File",
    file_uploaded: "File uploaded",
    file_downloaded: "File downloaded",
    file_deleted: "File deleted",
    path_traversal_blocked: "Unauthorized file access attempt blocked",
    file_too_large: "File too large (max 25 MB)",
  },

  settings: {
    title: "Settings",
    profile: "Profile",
    appearance: "Appearance",
    notifications: "Notifications",
    security: "Security",
    integrations: "Integrations",
    providers: "AI Providers",
    provider_name: "Provider Name",
    provider_api_key: "API Key",
    provider_base_url: "Base URL",
    provider_model: "Model",
    provider_enabled: "Enabled",
    provider_default: "Default",
    provider_added: "Provider added",
    provider_updated: "Provider updated",
    provider_deleted: "Provider deleted",
    provider_tested: "Connection test successful",
    provider_test_failed: "Connection test failed",
    theme_light: "Light",
    theme_dark: "Dark",
    theme_system: "System",
    language_arabic: "Arabic",
    language_english: "English",
    rtl: "Right-to-Left",
    ltr: "Left-to-Right",
  },

  office: {
    title: "3D Office",
    welcome: "Welcome to your office",
    employees: "Employees",
    tasks_board: "Tasks Board",
    projects_board: "Projects Board",
    files_board: "Files Board",
    agent_status: "Agent Status",
    no_status: "No status",
  },

  edith: {
    title: "Edith - AI Assistant",
    placeholder: "Type your message here...",
    sending: "Sending...",
    error: "Send error",
    received: "Received",
  },

  files: {
    upload: "Upload",
    download: "Download",
    delete: "Delete",
    size: "Size",
    uploaded_by: "Uploaded by",
    uploaded_at: "Uploaded at",
    no_files: "No files",
  },

  notifications: {
    title: "Notifications",
    mark_all_read: "Mark all as read",
    no_notifications: "No notifications",
  },
};

export const translations: Record<Language, Translations> = { ar, en };

export function t(key: keyof Translations, lang: Language = "ar"): string {
  const keys = key.split(".");
  let value: any = translations[lang];
  for (const k of keys) {
    value = value?.[k];
    if (value === undefined) return key as string;
  }
  return value;
}

export function getDirection(lang: Language): "rtl" | "ltr" {
  return lang === "ar" ? "rtl" : "ltr";
}

export function getLangAttribute(lang: Language): string {
  return lang;
}