import { useEffect, useState, useCallback, useMemo } from "react";
import { api, getAuthToken, setAuthToken } from "../services/api";
import { BusinessContext } from "./useBusiness";
import { daysUntil, formatMoney } from "../utils/format";

const KEYS = {
  settings: "biz_settings",
  customers: "customers",
  customerNotes: "biz_customer_notes",
  projects: "projects",
  tasks: "tasks",
  transactions: "transactions",
  recurringExpenses: "biz_recurring_expenses",
  invoices: "biz_invoices",
  creators: "biz_creators",
  campaigns: "biz_campaigns",
  auditLogs: "biz_audit_logs",
  users: "biz_users",
  currentUser: "biz_current_user"
};

function getRelDate(offset) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
}

function getMonthDate(monthOffset, day) {
  const d = new Date();
  d.setMonth(d.getMonth() + monthOffset);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const safeDay = String(Math.min(day, 28)).padStart(2, "0");
  return `${year}-${month}-${safeDay}`;
}

const DEFAULT_SETTINGS = {
  companyName: "BizManager Studio",
  companyAddress: "Levent, Büyükdere Cad. No:128, İstanbul",
  taxNumber: "TR 123 456 7890",
  currency: "TRY",
  theme: "dark"
};

const DEFAULT_USERS = [
  {
    id: 1,
    name: "Ahmet Yönetici",
    email: "admin@bizmanager.com",
    role: "admin",
    approvalStatus: "Approved",
    createdAt: new Date().toISOString()
  },
  {
    id: 2,
    name: "Zeynep Ekip",
    email: "ekip@bizmanager.com",
    role: "member",
    approvalStatus: "Approved",
    createdAt: new Date().toISOString()
  }
];

const DEFAULT_CUSTOMERS = [
  {
    id: 1,
    name: "Ahmet Yılmaz",
    company: "ABC Teknoloji",
    email: "ahmet@abcteknoloji.com",
    phone: "0532 111 22 33",
    status: "Aktif"
  },
  {
    id: 2,
    name: "Mehmet Demir",
    company: "XYZ Yazılım",
    email: "mehmet@xyzyazilim.com",
    phone: "0533 222 33 44",
    status: "Aktif"
  },
  {
    id: 3,
    name: "Ayşe Kaya",
    company: "Kaya Danışmanlık",
    email: "ayse@kayadanismanlik.com",
    phone: "0535 333 44 55",
    status: "Aktif"
  },
  {
    id: 4,
    name: "Selin Arslan",
    company: "Nova Kozmetik",
    email: "selin@novakozmetik.com",
    phone: "0536 444 55 66",
    status: "Potansiyel"
  }
];

const DEFAULT_CUSTOMER_NOTES = [
  {
    id: 1,
    customerId: 1,
    author: "Ahmet Yönetici",
    content: "Web sitesi yenileme kapsamı onaylandı, ikinci faz planlanıyor.",
    createdAt: new Date().toISOString()
  },
  {
    id: 2,
    customerId: 2,
    author: "Zeynep Ekip",
    content: "Mobil uygulama tasarım sunumu paylaşıldı, geri bildirim bekleniyor.",
    createdAt: new Date().toISOString()
  }
];

const DEFAULT_PROJECTS = [
  {
    id: 1,
    name: "Web Sitesi Geliştirme",
    customerId: 1,
    customer: "Ahmet Yılmaz - ABC Teknoloji",
    budget: 45000,
    status: "Devam Ediyor",
    deadline: getRelDate(12)
  },
  {
    id: 2,
    name: "Mobil Uygulama",
    customerId: 2,
    customer: "Mehmet Demir - XYZ Yazılım",
    budget: 75000,
    status: "Planlama",
    deadline: getRelDate(28)
  },
  {
    id: 3,
    name: "Veri Analizi",
    customerId: 3,
    customer: "Ayşe Kaya - Kaya Danışmanlık",
    budget: 28000,
    status: "Tamamlandı",
    deadline: getRelDate(-5)
  }
];

const DEFAULT_TASKS = [
  {
    id: 1,
    title: "Müşteriyle kapsam toplantısı yap",
    completed: false,
    status: "in_progress",
    priority: "Yüksek",
    projectId: 1,
    dueDate: getRelDate(2)
  },
  {
    id: 2,
    title: "Aylık performans raporunu hazırla",
    completed: true,
    status: "done",
    priority: "Orta",
    projectId: 3,
    dueDate: getRelDate(-2)
  },
  {
    id: 3,
    title: "Mobil UI prototipini onaya sun",
    completed: false,
    status: "todo",
    priority: "Yüksek",
    projectId: 2,
    dueDate: getRelDate(1)
  },
  {
    id: 4,
    title: "Sunucu yedekleme politikasını güncelle",
    completed: false,
    status: "todo",
    priority: "Düşük",
    projectId: 1,
    dueDate: getRelDate(6)
  }
];

const DEFAULT_TRANSACTIONS = [
  {
    id: 1,
    title: "Kurumsal Danışmanlık Geliri",
    type: "income",
    category: "Danışmanlık",
    amount: 22000,
    date: getMonthDate(-3, 10),
    projectId: 3
  },
  {
    id: 2,
    title: "Ofis & Yazılım Giderleri",
    type: "expense",
    category: "Ofis",
    amount: 11500,
    date: getMonthDate(-3, 15),
    projectId: null
  },
  {
    id: 3,
    title: "Web Sitesi Faz-1 Ödeme",
    type: "income",
    category: "Proje Ödemesi",
    amount: 28000,
    date: getMonthDate(-2, 12),
    projectId: 1
  },
  {
    id: 4,
    title: "Bulut ve Reklam Giderleri",
    type: "expense",
    category: "Pazarlama",
    amount: 13200,
    date: getMonthDate(-2, 18),
    projectId: 1
  },
  {
    id: 5,
    title: "Veri Analizi Teslimat Ödemesi",
    type: "income",
    category: "Proje Ödemesi",
    amount: 28000,
    date: getMonthDate(-1, 8),
    projectId: 3
  },
  {
    id: 6,
    title: "Tasarım Alt Yüklenici Gideri",
    type: "expense",
    category: "Personel",
    amount: 9800,
    date: getMonthDate(-1, 20),
    projectId: 3
  },
  {
    id: 7,
    title: "Web Sitesi Faz-2 Ön Ödeme",
    type: "income",
    category: "Proje Ödemesi",
    amount: 32000,
    date: getMonthDate(0, 5),
    projectId: 1
  },
  {
    id: 8,
    title: "Sunucu ve Bulut Lisansları",
    type: "expense",
    category: "Yazılım & Altyapı",
    amount: 4200,
    date: getMonthDate(0, 9),
    projectId: 1
  },
  {
    id: 9,
    title: "Ofis Kira ve Giderler",
    type: "expense",
    category: "Ofis",
    amount: 9500,
    date: getMonthDate(0, 2),
    projectId: null
  }
];

const DEFAULT_RECURRING = [
  {
    id: 1,
    title: "Ofis Kirası",
    category: "Ofis",
    amount: 9500,
    dayOfMonth: 1,
    active: true,
    lastAppliedMonth: new Date().toISOString().slice(0, 7)
  },
  {
    id: 2,
    title: "Bulut Sunucu & Altyapı",
    category: "Yazılım & Altyapı",
    amount: 4200,
    dayOfMonth: 10,
    active: true,
    lastAppliedMonth: ""
  },
  {
    id: 3,
    title: "Muhasebe & Mali Müşavirlik",
    category: "Vergi & Muhasebe",
    amount: 3500,
    dayOfMonth: 15,
    active: true,
    lastAppliedMonth: ""
  }
];

const DEFAULT_INVOICES = [
  {
    id: 1,
    invoiceNumber: "INV-2026-001",
    type: "invoice",
    customerId: 1,
    customerName: "Ahmet Yılmaz - ABC Teknoloji",
    projectId: 1,
    projectName: "Web Sitesi Geliştirme",
    issueDate: getRelDate(-10),
    dueDate: getRelDate(2),
    taxRate: 20,
    status: "Gönderildi",
    items: [
      { description: "UI/UX Tasarım ve Frontend Geliştirme", qty: 1, unitPrice: 25000 },
      { description: "SEO & Performans Optimizasyonu", qty: 1, unitPrice: 7000 }
    ],
    subtotal: 32000,
    taxAmount: 6400,
    total: 38400,
    notes: "Ödeme vadesi fatura tarihinden itibaren 15 gündür."
  },
  {
    id: 2,
    invoiceNumber: "TKL-2026-002",
    type: "quote",
    customerId: 2,
    customerName: "Mehmet Demir - XYZ Yazılım",
    projectId: 2,
    projectName: "Mobil Uygulama",
    issueDate: getRelDate(-3),
    dueDate: getRelDate(14),
    taxRate: 20,
    status: "Taslak",
    items: [
      { description: "iOS & Android Mobil Uygulama MVP", qty: 1, unitPrice: 65000 },
      { description: "API Entegrasyonu ve Yayınlama", qty: 1, unitPrice: 10000 }
    ],
    subtotal: 75000,
    taxAmount: 15000,
    total: 90000,
    notes: "Teklif 30 gün geçerlidir."
  }
];

const DEFAULT_CREATORS = [
  {
    id: 1,
    name: "Ece Karahan",
    handle: "@ecetech",
    platform: "YouTube",
    category: "Teknoloji",
    followers: 185000,
    engagementRate: 6.4,
    ratePerPost: 24000,
    email: "ece@ecetech.io",
    status: "Aktif"
  },
  {
    id: 2,
    name: "Burak Aydın",
    handle: "@burakvlogs",
    platform: "Instagram",
    category: "Yaşam & Seyahat",
    followers: 320000,
    engagementRate: 4.8,
    ratePerPost: 18500,
    email: "burak@creatorhub.co",
    status: "Aktif"
  },
  {
    id: 3,
    name: "Deniz Aksoy",
    handle: "@denizbeauty",
    platform: "TikTok",
    category: "Güzellik & Moda",
    followers: 540000,
    engagementRate: 7.2,
    ratePerPost: 21000,
    email: "deniz@aksoy.me",
    status: "Aktif"
  }
];

const DEFAULT_CAMPAIGNS = [
  {
    id: 1,
    name: "ABC Teknoloji Yeni Ürün Lansmanı",
    brandCustomerId: 1,
    brandName: "ABC Teknoloji",
    creatorId: 1,
    creatorName: "Ece Karahan (@ecetech)",
    budget: 40000,
    commissionRate: 20,
    status: "Yayında",
    deliverable: "1x YouTube İnceleme + 2x Shorts",
    deliverableDate: getRelDate(3),
    views: 142000,
    clicks: 4850,
    conversions: 310,
    notes: "İlk 48 saatte hedef erişimin %85'ine ulaşıldı."
  },
  {
    id: 2,
    name: "Nova Kozmetik Yaz Koleksiyonu",
    brandCustomerId: 4,
    brandName: "Nova Kozmetik",
    creatorId: 3,
    creatorName: "Deniz Aksoy (@denizbeauty)",
    budget: 35000,
    commissionRate: 25,
    status: "Planlama",
    deliverable: "3x TikTok Reels + Hikaye Serisi",
    deliverableDate: getRelDate(9),
    views: 0,
    clicks: 0,
    conversions: 0,
    notes: "Ürün kiti kargolandı, çekim senaryosu onaylandı."
  }
];

function readLocal(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function normalizeTask(t) {
  const status = t.status || (t.completed ? "done" : "todo");
  const completed = status === "done" || Boolean(t.completed);
  return {
    id: t.id,
    title: t.title || "",
    completed,
    status: completed ? "done" : status,
    priority: t.priority || "Orta",
    projectId: t.projectId ?? null,
    dueDate: t.dueDate || ""
  };
}

export function BusinessProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(() =>
    readLocal(KEYS.currentUser, null)
  );
  const [users, setUsers] = useState(() => readLocal(KEYS.users, DEFAULT_USERS));
  const [settings, setSettings] = useState(() => ({
    ...DEFAULT_SETTINGS,
    ...readLocal(KEYS.settings, DEFAULT_SETTINGS)
  }));
  const [customers, setCustomers] = useState(() =>
    readLocal(KEYS.customers, DEFAULT_CUSTOMERS)
  );
  const [customerNotes, setCustomerNotes] = useState(() =>
    readLocal(KEYS.customerNotes, DEFAULT_CUSTOMER_NOTES)
  );
  const [projects, setProjects] = useState(() =>
    readLocal(KEYS.projects, DEFAULT_PROJECTS)
  );
  const [tasks, setTasks] = useState(() =>
    readLocal(KEYS.tasks, DEFAULT_TASKS).map(normalizeTask)
  );
  const [transactions, setTransactions] = useState(() =>
    readLocal(KEYS.transactions, DEFAULT_TRANSACTIONS)
  );
  const [recurringExpenses, setRecurringExpenses] = useState(() =>
    readLocal(KEYS.recurringExpenses, DEFAULT_RECURRING)
  );
  const [invoices, setInvoices] = useState(() =>
    readLocal(KEYS.invoices, DEFAULT_INVOICES)
  );
  const [creators, setCreators] = useState(() =>
    readLocal(KEYS.creators, DEFAULT_CREATORS)
  );
  const [campaigns, setCampaigns] = useState(() =>
    readLocal(KEYS.campaigns, DEFAULT_CAMPAIGNS)
  );
  const [auditLogs, setAuditLogs] = useState(() =>
    readLocal(KEYS.auditLogs, [
      {
        id: 1,
        userName: "Sistem",
        userRole: "admin",
        action: "INIT",
        entity: "app",
        entityId: "1",
        summary: "BizManager çalışma alanı başlatıldı.",
        createdAt: new Date().toISOString()
      }
    ])
  );
  const [backendConnected, setBackendConnected] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [confirmState, setConfirmState] = useState(null);

  const notify = useCallback((message, tone = "success") => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev, { id, message, tone }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3400);
  }, []);

  const dismissToast = useCallback(id => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const requestConfirm = useCallback((title, message, onConfirm) => {
    setConfirmState({ title, message, onConfirm });
  }, []);

  const closeConfirm = useCallback(() => {
    setConfirmState(null);
  }, []);

  // Apply theme attribute to root HTML element
  useEffect(() => {
    document.documentElement.setAttribute(
      "data-theme",
      settings.theme === "light" ? "light" : "dark"
    );
  }, [settings.theme]);

  // Persist to localStorage
  useEffect(() => {
    if (currentUser) {
      localStorage.setItem(KEYS.currentUser, JSON.stringify(currentUser));
    } else {
      localStorage.removeItem(KEYS.currentUser);
    }
  }, [currentUser]);

  useEffect(() => localStorage.setItem(KEYS.users, JSON.stringify(users)), [users]);
  useEffect(() => localStorage.setItem(KEYS.settings, JSON.stringify(settings)), [settings]);
  useEffect(() => localStorage.setItem(KEYS.customers, JSON.stringify(customers)), [customers]);
  useEffect(() => localStorage.setItem(KEYS.customerNotes, JSON.stringify(customerNotes)), [customerNotes]);
  useEffect(() => localStorage.setItem(KEYS.projects, JSON.stringify(projects)), [projects]);
  useEffect(() => localStorage.setItem(KEYS.tasks, JSON.stringify(tasks)), [tasks]);
  useEffect(() => localStorage.setItem(KEYS.transactions, JSON.stringify(transactions)), [transactions]);
  useEffect(() => localStorage.setItem(KEYS.recurringExpenses, JSON.stringify(recurringExpenses)), [recurringExpenses]);
  useEffect(() => localStorage.setItem(KEYS.invoices, JSON.stringify(invoices)), [invoices]);
  useEffect(() => localStorage.setItem(KEYS.creators, JSON.stringify(creators)), [creators]);
  useEffect(() => localStorage.setItem(KEYS.campaigns, JSON.stringify(campaigns)), [campaigns]);
  useEffect(() => localStorage.setItem(KEYS.auditLogs, JSON.stringify(auditLogs.slice(0, 120))), [auditLogs]);

  const hydrateFromBackend = useCallback(async () => {
    try {
      const data = await api.getBootstrap();
      if (!data) return false;
      if (data.settings) setSettings(prev => ({ ...prev, ...data.settings }));
      if (Array.isArray(data.customers)) setCustomers(data.customers);
      if (Array.isArray(data.customerNotes)) setCustomerNotes(data.customerNotes);
      if (Array.isArray(data.projects)) setProjects(data.projects);
      if (Array.isArray(data.tasks)) setTasks(data.tasks.map(normalizeTask));
      if (Array.isArray(data.transactions)) setTransactions(data.transactions);
      if (Array.isArray(data.recurringExpenses)) setRecurringExpenses(data.recurringExpenses);
      if (Array.isArray(data.invoices)) setInvoices(data.invoices);
      if (Array.isArray(data.creators)) setCreators(data.creators);
      if (Array.isArray(data.campaigns)) setCampaigns(data.campaigns);
      if (Array.isArray(data.auditLogs)) setAuditLogs(data.auditLogs);
      if (Array.isArray(data.users)) setUsers(data.users);
      setBackendConnected(true);
      return true;
    } catch {
      setBackendConnected(false);
      return false;
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      const ok = await hydrateFromBackend();
      if (!active) return;
      if (ok && getAuthToken()) {
        try {
          const me = await api.getMe();
          if (active && me?.user) setCurrentUser(me.user);
        } catch {
          // keep local session or clear expired token
        }
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [hydrateFromBackend]);

  const recordAudit = useCallback(
    (action, entity, entityId, summary) => {
      const entry = {
        id: Date.now() + Math.floor(Math.random() * 1000),
        userName: currentUser?.name || "Yönetici",
        userRole: currentUser?.role || "admin",
        action,
        entity,
        entityId: String(entityId ?? ""),
        summary,
        createdAt: new Date().toISOString()
      };
      setAuditLogs(prev => [entry, ...prev].slice(0, 120));
    },
    [currentUser]
  );

  const syncRemote = useCallback(
    async action => {
      if (!backendConnected) return null;
      try {
        return await action();
      } catch (err) {
        if (err?.status === 403) throw err;
        setBackendConnected(false);
        return null;
      }
    },
    [backendConnected]
  );

  const isAdmin = (currentUser?.role || "admin") === "admin";

  // --- Auth ---
  const login = useCallback(
    async (email, password) => {
      const normalized = email.trim().toLowerCase();
      if (backendConnected) {
        const res = await api.login(normalized, password);
        setAuthToken(res.token);
        setCurrentUser(res.user);
        await hydrateFromBackend();
        return res.user;
      }
      // Offline / local mode auth
      const demoPasswords = {
        "admin@bizmanager.com": "admin123",
        "ekip@bizmanager.com": "ekip123"
      };
      const matched = users.find(u => u.email.toLowerCase() === normalized);
      if (!matched) {
        throw new Error("Kullanıcı bulunamadı. Demo hesapları kullanabilirsiniz.");
      }
      if (matched.approvalStatus === "Pending") {
        throw new Error(
          "Hesabınız henüz yönetici tarafından onaylanmadı. Yönetici onayından sonra giriş yapabilirsiniz."
        );
      }
      if (matched.approvalStatus === "Rejected") {
        throw new Error("Hesap başvurunuz yönetici tarafından reddedildi.");
      }
      if (demoPasswords[normalized] && password !== demoPasswords[normalized]) {
        throw new Error("Şifre hatalı.");
      }
      if (matched.localPassword && password !== matched.localPassword) {
        throw new Error("Şifre hatalı.");
      }
      setCurrentUser(matched);
      recordAudit("LOGIN", "auth", matched.id, `${matched.name} (Yerel Mod) oturum açtı.`);
      return matched;
    },
    [backendConnected, hydrateFromBackend, users, recordAudit]
  );

  const register = useCallback(
    async (name, email, password) => {
      const normalized = email.trim().toLowerCase();
      if (backendConnected) {
        const res = await api.register(name, normalized, password, "member");
        if (res.pendingApproval) {
          await hydrateFromBackend();
          return {
            pendingApproval: true,
            message:
              res.message ||
              "Hesap başvurunuz alındı. Yönetici onayladıktan sonra giriş yapabilirsiniz."
          };
        }
        setAuthToken(res.token);
        setCurrentUser(res.user);
        await hydrateFromBackend();
        return { pendingApproval: false, user: res.user };
      }
      if (users.some(u => u.email.toLowerCase() === normalized)) {
        throw new Error("Bu e-posta zaten kayıtlı.");
      }
      const created = {
        id: Date.now(),
        name: name.trim(),
        email: normalized,
        localPassword: password,
        role: "member",
        approvalStatus: "Pending",
        createdAt: new Date().toISOString()
      };
      setUsers(prev => [...prev, created]);
      recordAudit(
        "REGISTER",
        "users",
        created.id,
        `Yeni hesap başvurusu alındı (Onay bekliyor): ${created.name}`
      );
      return {
        pendingApproval: true,
        message:
          "Hesap başvurunuz alındı. Yönetici onayladıktan sonra giriş yapabilirsiniz."
      };
    },
    [backendConnected, hydrateFromBackend, users, recordAudit]
  );

  const logout = useCallback(() => {
    setAuthToken("");
    setCurrentUser(null);
  }, []);

  const updateUserRole = useCallback(
    async (id, role) => {
      await syncRemote(() => api.updateUserRole(id, role));
      setUsers(prev => prev.map(u => (u.id === id ? { ...u, role } : u)));
      if (currentUser?.id === id) {
        setCurrentUser(prev => (prev ? { ...prev, role } : prev));
      }
      recordAudit("UPDATE", "users", id, `Kullanıcı #${id} rolü '${role}' yapıldı.`);
      notify("Kullanıcı rolü güncellendi.");
    },
    [syncRemote, currentUser, recordAudit, notify]
  );

  const createUser = useCallback(
    async payload => {
      const normalizedEmail = payload.email.trim().toLowerCase();
      if (backendConnected) {
        const created = await api.createUser({
          name: payload.name.trim(),
          email: normalizedEmail,
          password: payload.password,
          role: payload.role === "admin" ? "admin" : "member"
        });
        setUsers(prev => [...prev, created]);
        recordAudit("CREATE", "users", created.id, `Yönetici yeni üye ekledi: ${created.name} (${created.role})`);
        notify(`${created.name} ekibe eklendi.`);
        return created;
      }

      if (users.some(u => u.email.toLowerCase() === normalizedEmail)) {
        throw new Error("Bu e-posta adresi zaten kayıtlı.");
      }
      const created = {
        id: Date.now(),
        name: payload.name.trim(),
        email: normalizedEmail,
        localPassword: payload.password,
        role: payload.role === "admin" ? "admin" : "member",
        approvalStatus: "Approved",
        createdAt: new Date().toISOString()
      };
      setUsers(prev => [...prev, created]);
      recordAudit("CREATE", "users", created.id, `Yönetici yeni üye ekledi: ${created.name} (${created.role})`);
      notify(`${created.name} ekibe eklendi.`);
      return created;
    },
    [backendConnected, users, recordAudit, notify]
  );

  const deleteUser = useCallback(
    async id => {
      if (currentUser?.id === id) {
        throw new Error("Kendi hesabınızı silemezsiniz.");
      }
      if (backendConnected) {
        await api.deleteUser(id);
      }
      setUsers(prev => prev.filter(u => u.id !== id));
      recordAudit("DELETE", "users", id, `Kullanıcı #${id} silindi.`);
      notify("Üye hesabı kaldırıldı.", "info");
    },
    [backendConnected, currentUser, recordAudit, notify]
  );

  const approveUser = useCallback(
    async id => {
      if (backendConnected) {
        const updated = await api.approveUser(id);
        setUsers(prev => prev.map(u => (u.id === id ? updated : u)));
      } else {
        setUsers(prev =>
          prev.map(u => (u.id === id ? { ...u, approvalStatus: "Approved" } : u))
        );
      }
      recordAudit("APPROVE", "users", id, `Yönetici kullanıcı #${id} başvurusunu onayladı.`);
      notify("Hesap başvurusu onaylandı.");
    },
    [backendConnected, recordAudit, notify]
  );

  const rejectUser = useCallback(
    async id => {
      if (backendConnected) {
        const updated = await api.rejectUser(id);
        setUsers(prev => prev.map(u => (u.id === id ? updated : u)));
      } else {
        setUsers(prev =>
          prev.map(u => (u.id === id ? { ...u, approvalStatus: "Rejected" } : u))
        );
      }
      recordAudit("REJECT", "users", id, `Yönetici kullanıcı #${id} başvurusunu reddetti.`);
      notify("Hesap başvurusu reddedildi.", "info");
    },
    [backendConnected, recordAudit, notify]
  );

  const changePassword = useCallback(
    async (currentPassword, newPassword) => {
      if (backendConnected) {
        const res = await api.changePassword(currentPassword, newPassword);
        notify(res?.message || "Şifreniz güncellendi.");
        return res;
      }
      if (!newPassword || newPassword.length < 4) {
        throw new Error("Yeni şifre en az 4 karakter olmalıdır.");
      }
      notify("Şifre yerel oturumda güncellendi.");
      return { message: "Şifre güncellendi." };
    },
    [backendConnected, notify]
  );

  // --- Settings ---
  const updateSettings = useCallback(
    async partial => {
      const next = { ...settings, ...partial };
      setSettings(next);
      if (isAdmin) {
        await syncRemote(() => api.updateSettings(partial));
      }
      recordAudit("UPDATE", "settings", "app", "Uygulama ayarları güncellendi.");
    },
    [settings, isAdmin, syncRemote, recordAudit]
  );

  const toggleTheme = useCallback(() => {
    const nextTheme = settings.theme === "dark" ? "light" : "dark";
    setSettings(prev => ({ ...prev, theme: nextTheme }));
    if (isAdmin && backendConnected) {
      api.updateSettings({ theme: nextTheme }).catch(() => {});
    }
  }, [settings.theme, isAdmin, backendConnected]);

  const formatCurrency = useCallback(
    amount => formatMoney(amount, settings.currency),
    [settings.currency]
  );

  // --- Customers & Notes ---
  const addCustomer = useCallback(
    async payload => {
      const created = {
        id: Date.now(),
        name: payload.name.trim(),
        company: payload.company.trim(),
        email: (payload.email || "").trim(),
        phone: (payload.phone || "").trim(),
        status: payload.status || "Aktif",
        createdAt: new Date().toISOString()
      };
      const remote = await syncRemote(() => api.createItem("customers", created));
      const finalItem = remote || created;
      setCustomers(prev => [finalItem, ...prev]);
      recordAudit("CREATE", "customers", finalItem.id, `Müşteri eklendi: ${finalItem.name}`);
      return finalItem;
    },
    [syncRemote, recordAudit]
  );

  const updateCustomer = useCallback(
    async (id, payload) => {
      const updated = {
        id,
        name: payload.name.trim(),
        company: payload.company.trim(),
        email: (payload.email || "").trim(),
        phone: (payload.phone || "").trim(),
        status: payload.status || "Aktif"
      };
      const remote = await syncRemote(() => api.updateItem("customers", id, updated));
      const finalItem = remote || updated;
      setCustomers(prev => prev.map(c => (c.id === id ? { ...c, ...finalItem } : c)));
      const nextLabel = `${finalItem.name} - ${finalItem.company}`;
      setProjects(prev =>
        prev.map(p => (p.customerId === id ? { ...p, customer: nextLabel } : p))
      );
      recordAudit("UPDATE", "customers", id, `Müşteri güncellendi: ${finalItem.name}`);
      return finalItem;
    },
    [syncRemote, recordAudit]
  );

  const deleteCustomer = useCallback(
    async id => {
      await syncRemote(() => api.deleteItem("customers", id));
      setCustomers(prev => prev.filter(c => c.id !== id));
      setCustomerNotes(prev => prev.filter(n => n.customerId !== id));
      recordAudit("DELETE", "customers", id, `Müşteri #${id} silindi.`);
    },
    [syncRemote, recordAudit]
  );

  const addCustomerNote = useCallback(
    async (customerId, content) => {
      const created = {
        id: Date.now(),
        customerId: Number(customerId),
        author: currentUser?.name || "Yönetici",
        content: content.trim(),
        createdAt: new Date().toISOString()
      };
      const remote = await syncRemote(() =>
        api.createItem("customer-notes", created)
      );
      const finalItem = remote || created;
      setCustomerNotes(prev => [finalItem, ...prev]);
      recordAudit("CREATE", "customer_notes", finalItem.id, `Müşteri #${customerId} için not eklendi.`);
      return finalItem;
    },
    [syncRemote, currentUser, recordAudit]
  );

  const deleteCustomerNote = useCallback(
    async id => {
      await syncRemote(() => api.deleteItem("customer-notes", id));
      setCustomerNotes(prev => prev.filter(n => n.id !== id));
    },
    [syncRemote]
  );

  // --- Projects ---
  const addProject = useCallback(
    async payload => {
      const created = {
        id: Date.now(),
        name: payload.name.trim(),
        customerId: payload.customerId ? Number(payload.customerId) : null,
        customer: payload.customer.trim(),
        budget: Number(payload.budget),
        status: payload.status || "Planlama",
        deadline: payload.deadline || ""
      };
      const remote = await syncRemote(() => api.createItem("projects", created));
      const finalItem = remote || created;
      setProjects(prev => [finalItem, ...prev]);
      recordAudit("CREATE", "projects", finalItem.id, `Proje oluşturuldu: ${finalItem.name}`);
      return finalItem;
    },
    [syncRemote, recordAudit]
  );

  const updateProject = useCallback(
    async (id, payload) => {
      const updated = {
        id,
        name: payload.name.trim(),
        customerId: payload.customerId ? Number(payload.customerId) : null,
        customer: payload.customer.trim(),
        budget: Number(payload.budget),
        status: payload.status || "Planlama",
        deadline: payload.deadline || ""
      };
      const remote = await syncRemote(() => api.updateItem("projects", id, updated));
      const finalItem = remote || updated;
      setProjects(prev => prev.map(p => (p.id === id ? finalItem : p)));
      recordAudit("UPDATE", "projects", id, `Proje güncellendi: ${finalItem.name} (${finalItem.status})`);
      return finalItem;
    },
    [syncRemote, recordAudit]
  );

  const deleteProject = useCallback(
    async id => {
      await syncRemote(() => api.deleteItem("projects", id));
      setProjects(prev => prev.filter(p => p.id !== id));
      recordAudit("DELETE", "projects", id, `Proje #${id} silindi.`);
    },
    [syncRemote, recordAudit]
  );

  // --- Tasks (List + Kanban) ---
  const addTask = useCallback(
    async payload => {
      const status = payload.status || "todo";
      const created = {
        id: Date.now(),
        title: payload.title.trim(),
        completed: status === "done",
        status,
        priority: payload.priority || "Orta",
        projectId: payload.projectId ? Number(payload.projectId) : null,
        dueDate: payload.dueDate || ""
      };
      const remote = await syncRemote(() => api.createItem("tasks", created));
      const finalItem = normalizeTask(remote || created);
      setTasks(prev => [finalItem, ...prev]);
      recordAudit("CREATE", "tasks", finalItem.id, `Görev eklendi: ${finalItem.title}`);
      return finalItem;
    },
    [syncRemote, recordAudit]
  );

  const updateTask = useCallback(
    async (id, payload) => {
      const current = tasks.find(t => t.id === id);
      if (!current) return null;
      let status = payload.status ?? current.status;
      let completed =
        payload.completed !== undefined ? Boolean(payload.completed) : current.completed;
      if (payload.status !== undefined) {
        completed = payload.status === "done";
      } else if (payload.completed !== undefined) {
        status = completed ? "done" : current.status === "done" ? "todo" : current.status;
      }
      const next = {
        ...current,
        ...payload,
        id,
        title: payload.title !== undefined ? payload.title.trim() : current.title,
        status,
        completed,
        projectId:
          payload.projectId !== undefined
            ? payload.projectId
              ? Number(payload.projectId)
              : null
            : current.projectId
      };
      setTasks(prev => prev.map(t => (t.id === id ? next : t)));
      await syncRemote(() => api.updateItem("tasks", id, next));
      recordAudit("UPDATE", "tasks", id, `Görev güncellendi: ${next.title} (${next.status})`);
      return next;
    },
    [tasks, syncRemote, recordAudit]
  );

  const toggleTask = useCallback(
    async id => {
      const current = tasks.find(t => t.id === id);
      if (!current) return;
      await updateTask(id, { completed: !current.completed });
    },
    [tasks, updateTask]
  );

  const moveTaskStatus = useCallback(
    async (id, status) => {
      await updateTask(id, { status, completed: status === "done" });
    },
    [updateTask]
  );

  const deleteTask = useCallback(
    async id => {
      await syncRemote(() => api.deleteItem("tasks", id));
      setTasks(prev => prev.filter(t => t.id !== id));
      recordAudit("DELETE", "tasks", id, `Görev #${id} silindi.`);
    },
    [syncRemote, recordAudit]
  );

  // --- Transactions & Recurring Expenses ---
  const addTransaction = useCallback(
    async payload => {
      const created = {
        id: Date.now() + Math.floor(Math.random() * 100),
        title: payload.title.trim(),
        type: payload.type === "expense" ? "expense" : "income",
        category: (payload.category || "Genel").trim(),
        amount: Number(payload.amount),
        date: payload.date || new Date().toISOString().slice(0, 10),
        projectId: payload.projectId ? Number(payload.projectId) : null
      };
      const remote = await syncRemote(() => api.createItem("transactions", created));
      const finalItem = remote || created;
      setTransactions(prev => [finalItem, ...prev]);
      recordAudit(
        "CREATE",
        "transactions",
        finalItem.id,
        `${finalItem.type === "income" ? "Gelir" : "Gider"}: ${finalItem.title}`
      );
      return finalItem;
    },
    [syncRemote, recordAudit]
  );

  const updateTransaction = useCallback(
    async (id, payload) => {
      const updated = {
        id,
        title: payload.title.trim(),
        type: payload.type === "expense" ? "expense" : "income",
        category: (payload.category || "Genel").trim(),
        amount: Number(payload.amount),
        date: payload.date || new Date().toISOString().slice(0, 10),
        projectId: payload.projectId ? Number(payload.projectId) : null
      };
      const remote = await syncRemote(() => api.updateItem("transactions", id, updated));
      const finalItem = remote || updated;
      setTransactions(prev => prev.map(tr => (tr.id === id ? finalItem : tr)));
      recordAudit("UPDATE", "transactions", id, `Finansal kayıt güncellendi: ${finalItem.title}`);
      return finalItem;
    },
    [syncRemote, recordAudit]
  );

  const deleteTransaction = useCallback(
    async id => {
      await syncRemote(() => api.deleteItem("transactions", id));
      setTransactions(prev => prev.filter(tr => tr.id !== id));
      recordAudit("DELETE", "transactions", id, `Finansal kayıt #${id} silindi.`);
    },
    [syncRemote, recordAudit]
  );

  const addRecurringExpense = useCallback(
    async payload => {
      const created = {
        id: Date.now(),
        title: payload.title.trim(),
        category: payload.category || "Ofis",
        amount: Number(payload.amount),
        dayOfMonth: Math.min(28, Math.max(1, Number(payload.dayOfMonth || 1))),
        active: true,
        lastAppliedMonth: ""
      };
      const remote = await syncRemote(() =>
        api.createItem("recurring-expenses", created)
      );
      const finalItem = remote || created;
      setRecurringExpenses(prev => [...prev, finalItem]);
      recordAudit("CREATE", "recurring_expenses", finalItem.id, `Sabit gider eklendi: ${finalItem.title}`);
      return finalItem;
    },
    [syncRemote, recordAudit]
  );

  const toggleRecurringExpense = useCallback(
    async id => {
      const current = recurringExpenses.find(r => r.id === id);
      if (!current) return;
      const updated = { ...current, active: !current.active };
      setRecurringExpenses(prev => prev.map(r => (r.id === id ? updated : r)));
      await syncRemote(() => api.updateItem("recurring-expenses", id, updated));
    },
    [recurringExpenses, syncRemote]
  );

  const deleteRecurringExpense = useCallback(
    async id => {
      await syncRemote(() => api.deleteItem("recurring-expenses", id));
      setRecurringExpenses(prev => prev.filter(r => r.id !== id));
    },
    [syncRemote]
  );

  const applyRecurringExpense = useCallback(
    async item => {
      const currentMonth = new Date().toISOString().slice(0, 7);
      if (item.lastAppliedMonth === currentMonth) return false;
      const day = String(Math.min(28, Math.max(1, item.dayOfMonth || 1))).padStart(2, "0");
      await addTransaction({
        title: `${item.title} (${currentMonth})`,
        type: "expense",
        category: item.category,
        amount: item.amount,
        date: `${currentMonth}-${day}`,
        projectId: null
      });
      const updated = { ...item, lastAppliedMonth: currentMonth };
      setRecurringExpenses(prev => prev.map(r => (r.id === item.id ? updated : r)));
      await syncRemote(() => api.updateItem("recurring-expenses", item.id, updated));
      return true;
    },
    [addTransaction, syncRemote]
  );

  // --- Invoices & Quotes ---
  const addInvoice = useCallback(
    async payload => {
      const items = payload.items || [];
      const subtotal = items.reduce(
        (sum, it) => sum + Number(it.qty || 1) * Number(it.unitPrice || 0),
        0
      );
      const taxRate = Number(payload.taxRate ?? 20);
      const taxAmount = Math.round((subtotal * taxRate) / 100);
      const total = subtotal + taxAmount;
      const created = {
        id: Date.now(),
        invoiceNumber:
          payload.invoiceNumber?.trim() ||
          `${payload.type === "quote" ? "TKL" : "INV"}-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`,
        type: payload.type === "quote" ? "quote" : "invoice",
        customerId: payload.customerId ? Number(payload.customerId) : null,
        customerName: payload.customerName.trim(),
        projectId: payload.projectId ? Number(payload.projectId) : null,
        projectName: (payload.projectName || "").trim(),
        issueDate: payload.issueDate || new Date().toISOString().slice(0, 10),
        dueDate: payload.dueDate || "",
        taxRate,
        status: payload.status || "Taslak",
        items,
        subtotal,
        taxAmount,
        total,
        notes: (payload.notes || "").trim()
      };
      const remote = await syncRemote(() => api.createItem("invoices", created));
      const finalItem = remote || created;
      setInvoices(prev => [finalItem, ...prev]);
      recordAudit("CREATE", "invoices", finalItem.id, `Belge oluşturuldu: ${finalItem.invoiceNumber}`);
      return finalItem;
    },
    [syncRemote, recordAudit]
  );

  const updateInvoiceStatus = useCallback(
    async (invoice, nextStatus) => {
      const wasPaid = invoice.status === "Ödendi";
      const updated = { ...invoice, status: nextStatus };
      setInvoices(prev => prev.map(inv => (inv.id === invoice.id ? updated : inv)));
      await syncRemote(() => api.updateItem("invoices", invoice.id, updated));
      recordAudit("UPDATE", "invoices", invoice.id, `${invoice.invoiceNumber} durumu '${nextStatus}' oldu.`);

      // Automatically record income when marked Paid
      if (!wasPaid && nextStatus === "Ödendi") {
        await addTransaction({
          title: `Fatura Tahsilatı: ${invoice.invoiceNumber} (${invoice.customerName})`,
          type: "income",
          category: "Proje Ödemesi",
          amount: invoice.total,
          date: new Date().toISOString().slice(0, 10),
          projectId: invoice.projectId || null
        });
      }
    },
    [syncRemote, recordAudit, addTransaction]
  );

  const deleteInvoice = useCallback(
    async id => {
      await syncRemote(() => api.deleteItem("invoices", id));
      setInvoices(prev => prev.filter(inv => inv.id !== id));
      recordAudit("DELETE", "invoices", id, `Fatura/Teklif #${id} silindi.`);
    },
    [syncRemote, recordAudit]
  );

  const convertQuoteToInvoice = useCallback(
    async quote => {
      const created = await addInvoice({
        type: "invoice",
        customerId: quote.customerId,
        customerName: quote.customerName,
        projectId: quote.projectId,
        projectName: quote.projectName,
        issueDate: new Date().toISOString().slice(0, 10),
        dueDate: quote.dueDate || "",
        taxRate: quote.taxRate,
        status: "Taslak",
        items: quote.items || [],
        notes: `${quote.invoiceNumber} numaralı tekliften oluşturuldu. ${quote.notes || ""}`.trim()
      });
      notify(`${quote.invoiceNumber} faturaya dönüştürüldü: ${created.invoiceNumber}`);
      return created;
    },
    [addInvoice, notify]
  );

  // --- Creators & Campaigns ---
  const addCreator = useCallback(
    async payload => {
      const handleRaw = payload.handle.trim();
      const created = {
        id: Date.now(),
        name: payload.name.trim(),
        handle: handleRaw.startsWith("@") ? handleRaw : `@${handleRaw}`,
        platform: payload.platform || "Instagram",
        category: (payload.category || "Genel").trim(),
        followers: Number(payload.followers || 0),
        engagementRate: Number(payload.engagementRate || 0),
        ratePerPost: Number(payload.ratePerPost || 0),
        email: (payload.email || "").trim(),
        status: payload.status || "Aktif"
      };
      const remote = await syncRemote(() => api.createItem("creators", created));
      const finalItem = remote || created;
      setCreators(prev => [finalItem, ...prev]);
      recordAudit("CREATE", "creators", finalItem.id, `Creator eklendi: ${finalItem.name}`);
      return finalItem;
    },
    [syncRemote, recordAudit]
  );

  const updateCreator = useCallback(
    async (id, payload) => {
      const handleRaw = payload.handle.trim();
      const updated = {
        id,
        name: payload.name.trim(),
        handle: handleRaw.startsWith("@") ? handleRaw : `@${handleRaw}`,
        platform: payload.platform || "Instagram",
        category: (payload.category || "Genel").trim(),
        followers: Number(payload.followers || 0),
        engagementRate: Number(payload.engagementRate || 0),
        ratePerPost: Number(payload.ratePerPost || 0),
        email: (payload.email || "").trim(),
        status: payload.status || "Aktif"
      };
      const remote = await syncRemote(() => api.updateItem("creators", id, updated));
      const finalItem = remote || updated;
      setCreators(prev => prev.map(c => (c.id === id ? finalItem : c)));
      recordAudit("UPDATE", "creators", id, `Creator güncellendi: ${finalItem.name}`);
      return finalItem;
    },
    [syncRemote, recordAudit]
  );

  const deleteCreator = useCallback(
    async id => {
      await syncRemote(() => api.deleteItem("creators", id));
      setCreators(prev => prev.filter(c => c.id !== id));
      recordAudit("DELETE", "creators", id, `Creator #${id} silindi.`);
    },
    [syncRemote, recordAudit]
  );

  const addCampaign = useCallback(
    async payload => {
      const created = {
        id: Date.now(),
        name: payload.name.trim(),
        brandCustomerId: payload.brandCustomerId ? Number(payload.brandCustomerId) : null,
        brandName: payload.brandName.trim(),
        creatorId: payload.creatorId ? Number(payload.creatorId) : null,
        creatorName: payload.creatorName.trim(),
        budget: Number(payload.budget || 0),
        commissionRate: Number(payload.commissionRate ?? 20),
        status: payload.status || "Planlama",
        deliverable: (payload.deliverable || "").trim(),
        deliverableDate: payload.deliverableDate || "",
        views: Number(payload.views || 0),
        clicks: Number(payload.clicks || 0),
        conversions: Number(payload.conversions || 0),
        notes: (payload.notes || "").trim()
      };
      const remote = await syncRemote(() => api.createItem("campaigns", created));
      const finalItem = remote || created;
      setCampaigns(prev => [finalItem, ...prev]);
      recordAudit("CREATE", "campaigns", finalItem.id, `Kampanya oluşturuldu: ${finalItem.name}`);
      return finalItem;
    },
    [syncRemote, recordAudit]
  );

  const updateCampaign = useCallback(
    async (id, payload) => {
      const updated = {
        id,
        name: payload.name.trim(),
        brandCustomerId: payload.brandCustomerId ? Number(payload.brandCustomerId) : null,
        brandName: payload.brandName.trim(),
        creatorId: payload.creatorId ? Number(payload.creatorId) : null,
        creatorName: payload.creatorName.trim(),
        budget: Number(payload.budget || 0),
        commissionRate: Number(payload.commissionRate ?? 20),
        status: payload.status || "Planlama",
        deliverable: (payload.deliverable || "").trim(),
        deliverableDate: payload.deliverableDate || "",
        views: Number(payload.views || 0),
        clicks: Number(payload.clicks || 0),
        conversions: Number(payload.conversions || 0),
        notes: (payload.notes || "").trim()
      };
      const remote = await syncRemote(() => api.updateItem("campaigns", id, updated));
      const finalItem = remote || updated;
      setCampaigns(prev => prev.map(c => (c.id === id ? finalItem : c)));
      recordAudit("UPDATE", "campaigns", id, `Kampanya güncellendi: ${finalItem.name}`);
      return finalItem;
    },
    [syncRemote, recordAudit]
  );

  const deleteCampaign = useCallback(
    async id => {
      await syncRemote(() => api.deleteItem("campaigns", id));
      setCampaigns(prev => prev.filter(c => c.id !== id));
      recordAudit("DELETE", "campaigns", id, `Kampanya #${id} silindi.`);
    },
    [syncRemote, recordAudit]
  );

  // --- Backup Import ---
  const importAllData = useCallback(
    async data => {
      if (data.settings) setSettings(prev => ({ ...prev, ...data.settings }));
      if (Array.isArray(data.customers)) setCustomers(data.customers);
      if (Array.isArray(data.customerNotes)) setCustomerNotes(data.customerNotes);
      if (Array.isArray(data.projects)) setProjects(data.projects);
      if (Array.isArray(data.tasks)) setTasks(data.tasks.map(normalizeTask));
      if (Array.isArray(data.transactions)) setTransactions(data.transactions);
      if (Array.isArray(data.recurringExpenses)) setRecurringExpenses(data.recurringExpenses);
      if (Array.isArray(data.invoices)) setInvoices(data.invoices);
      if (Array.isArray(data.creators)) setCreators(data.creators);
      if (Array.isArray(data.campaigns)) setCampaigns(data.campaigns);

      await syncRemote(() => api.replaceBootstrap(data));
      recordAudit("IMPORT", "bootstrap", "", "JSON yedek verileri içe aktarıldı.");
    },
    [syncRemote, recordAudit]
  );

  // --- Derived Stats & Notifications ---
  const stats = useMemo(() => {
    const totalCustomers = customers.length;
    const activeCustomers = customers.filter(c => c.status === "Aktif").length;
    const totalProjects = projects.length;
    const activeProjects = projects.filter(p => p.status === "Devam Ediyor").length;
    const completedProjects = projects.filter(p => p.status === "Tamamlandı").length;
    const totalProjectBudget = projects.reduce((sum, p) => sum + Number(p.budget || 0), 0);
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(t => t.completed).length;
    const totalIncome = transactions
      .filter(t => t.type === "income")
      .reduce((sum, t) => sum + Number(t.amount || 0), 0);
    const totalExpense = transactions
      .filter(t => t.type === "expense")
      .reduce((sum, t) => sum + Number(t.amount || 0), 0);
    const netBalance = totalIncome - totalExpense;
    const pendingInvoicesTotal = invoices
      .filter(i => i.type === "invoice" && i.status !== "Ödendi")
      .reduce((sum, i) => sum + Number(i.total || 0), 0);
    const totalCampaignCommission = campaigns.reduce(
      (sum, c) => sum + Math.round((Number(c.budget || 0) * Number(c.commissionRate || 0)) / 100),
      0
    );

    return {
      totalCustomers,
      activeCustomers,
      totalProjects,
      activeProjects,
      completedProjects,
      totalProjectBudget,
      totalTasks,
      completedTasks,
      totalIncome,
      totalExpense,
      netBalance,
      totalInvoices: invoices.length,
      pendingInvoicesTotal,
      totalCreators: creators.length,
      totalCampaigns: campaigns.length,
      activeCampaigns: campaigns.filter(c => c.status === "Yayında").length,
      totalCampaignCommission
    };
  }, [customers, projects, tasks, transactions, invoices, creators, campaigns]);

  const notifications = useMemo(() => {
    const alerts = [];

    if (isAdmin) {
      users
        .filter(u => u.approvalStatus === "Pending")
        .forEach(u => {
          alerts.push({
            id: `pending-user-${u.id}`,
            severity: "warning",
            page: "settings",
            title: `Onay Bekleyen Hesap: ${u.name}`,
            detail: `${u.email} · Yönetici onayı bekliyor`
          });
        });
    }

    tasks.forEach(t => {
      if (t.completed || !t.dueDate) return;
      const diff = daysUntil(t.dueDate);
      if (diff !== null && diff <= 3) {
        alerts.push({
          id: `task-${t.id}`,
          severity: diff < 0 ? "danger" : "warning",
          page: "tasks",
          title: `Görev: ${t.title}`,
          detail:
            diff < 0
              ? `${Math.abs(diff)} gün gecikti (${t.dueDate})`
              : diff === 0
                ? "Bugün son gün!"
                : `${diff} gün kaldı (${t.dueDate})`
        });
      }
    });

    projects.forEach(p => {
      if (p.status === "Tamamlandı" || !p.deadline) return;
      const diff = daysUntil(p.deadline);
      if (diff !== null && diff <= 5) {
        alerts.push({
          id: `project-${p.id}`,
          severity: diff < 0 ? "danger" : "warning",
          page: "projects",
          title: `Proje Teslimi: ${p.name}`,
          detail:
            diff < 0
              ? `${Math.abs(diff)} gün gecikti (${p.deadline})`
              : `${diff} gün kaldı (${p.deadline})`
        });
      }
    });

    invoices.forEach(inv => {
      if (inv.status === "Ödendi" || inv.type !== "invoice" || !inv.dueDate) return;
      const diff = daysUntil(inv.dueDate);
      if (diff !== null && diff <= 3) {
        alerts.push({
          id: `invoice-${inv.id}`,
          severity: diff < 0 ? "danger" : "warning",
          page: "invoices",
          title: `Fatura Vadesi: ${inv.invoiceNumber}`,
          detail:
            diff < 0
              ? `Vadesi ${Math.abs(diff)} gün geçti (${inv.dueDate})`
              : `Vadeye ${diff} gün kaldı (${inv.dueDate})`
        });
      }
    });

    campaigns.forEach(cp => {
      if (cp.status === "Tamamlandı" || !cp.deliverableDate) return;
      const diff = daysUntil(cp.deliverableDate);
      if (diff !== null && diff <= 3) {
        alerts.push({
          id: `campaign-${cp.id}`,
          severity: diff < 0 ? "danger" : "info",
          page: "campaigns",
          title: `Kampanya İçerik Teslimi: ${cp.name}`,
          detail:
            diff < 0
              ? `${Math.abs(diff)} gün gecikti (${cp.deliverableDate})`
              : `${diff} gün kaldı (${cp.deliverableDate})`
        });
      }
    });

    return alerts;
  }, [isAdmin, users, tasks, projects, invoices, campaigns]);

  const value = {
    currentUser,
    isAdmin,
    users,
    settings,
    customers,
    customerNotes,
    projects,
    tasks,
    transactions,
    recurringExpenses,
    invoices,
    creators,
    campaigns,
    auditLogs,
    backendConnected,
    stats,
    notifications,
    toasts,
    confirmState,
    notify,
    dismissToast,
    requestConfirm,
    closeConfirm,
    formatCurrency,
    login,
    register,
    logout,
    createUser,
    updateUserRole,
    deleteUser,
    approveUser,
    rejectUser,
    changePassword,
    updateSettings,
    toggleTheme,
    addCustomer,
    updateCustomer,
    deleteCustomer,
    addCustomerNote,
    deleteCustomerNote,
    addProject,
    updateProject,
    deleteProject,
    addTask,
    updateTask,
    toggleTask,
    moveTaskStatus,
    deleteTask,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    addRecurringExpense,
    toggleRecurringExpense,
    deleteRecurringExpense,
    applyRecurringExpense,
    addInvoice,
    updateInvoiceStatus,
    convertQuoteToInvoice,
    deleteInvoice,
    addCreator,
    updateCreator,
    deleteCreator,
    addCampaign,
    updateCampaign,
    deleteCampaign,
    importAllData
  };

  return (
    <BusinessContext.Provider value={value}>
      {children}
    </BusinessContext.Provider>
  );
}
