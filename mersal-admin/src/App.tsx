import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Package,
  Truck,
  Users,
  MessageSquareWarning,
  RefreshCw,
  LogOut,
  ShieldCheck,
  Eye,
  X,
  FileCheck2,
  CalendarClock,
  BadgeDollarSign,
} from 'lucide-react';
import {
  adminApi,
  ApiError,
  AdminComplaint,
  AdminCourier,
  AdminOrder,
  AdminPricing,
  AdminStats,
  AdminUser,
  getStoredToken,
  setStoredToken,
} from './api';

type Section = 'overview' | 'orders' | 'couriers' | 'subscriptions' | 'pricing' | 'complaints' | 'users';

const STATUS_LABELS: Record<string, { label: string; cls: string }> = {
  searching: { label: 'قيد البحث', cls: 'badge-info' },
  accepted: { label: 'مقبول', cls: 'badge-info' },
  picked_up: { label: 'تم الاستلام', cls: 'badge-warning' },
  in_transit: { label: 'في الطريق', cls: 'badge-info' },
  delivered: { label: 'تم التسليم', cls: 'badge-success' },
  cancelled: { label: 'ملغي', cls: 'badge-error' },
  failed: { label: 'تعذّر التسليم', cls: 'badge-error' },
};

const SUBSCRIPTION_LABELS: Record<string, { label: string; cls: string }> = {
  trial: { label: 'تجريبي', cls: 'badge-info' },
  active: { label: 'فعّال', cls: 'badge-success' },
  expired: { label: 'منتهٍ', cls: 'badge-error' },
};

const VEHICLE_LABELS: Record<string, string> = {
  motorcycle: 'دراجة نارية',
  car: 'سيارة',
  bicycle: 'دراجة هوائية',
};

const SIZE_LABELS: Record<string, string> = {
  small: 'صغير',
  medium: 'متوسط',
  large: 'كبير',
};

const PAGE_SIZE = 20;
const TERMINAL = ['delivered', 'cancelled', 'failed'];

function formatDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleString('ar-SY', { dateStyle: 'short', timeStyle: 'short' });
}

interface Notice {
  type: 'error' | 'success';
  text: string;
}

const Pager: React.FC<{ page: number; total: number; onPage: (p: number) => void }> = ({
  page,
  total,
  onPage,
}) => {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (pages <= 1) return null;
  return (
    <div className="actions-row" style={{ marginTop: 12, justifyContent: 'center' }}>
      <button className="btn-outline" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        السابق
      </button>
      <span style={{ color: 'var(--text-secondary)' }}>
        {page} / {pages}
      </span>
      <button className="btn-outline" disabled={page >= pages} onClick={() => onPage(page + 1)}>
        التالي
      </button>
    </div>
  );
};

export const App: React.FC = () => {
  const [authenticated, setAuthenticated] = useState(Boolean(getStoredToken()));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [section, setSection] = useState<Section>('overview');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [couriers, setCouriers] = useState<AdminCourier[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [complaints, setComplaints] = useState<AdminComplaint[]>([]);
  const [loading, setLoading] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const [orderFilter, setOrderFilter] = useState<string>('all');
  const [courierFilter, setCourierFilter] = useState<string>('all');
  const [complaintFilter, setComplaintFilter] = useState<'all' | 'open' | 'resolved'>('all');

  const [selectedCourier, setSelectedCourier] = useState<AdminCourier | null>(null);
  const [courierDocs, setCourierDocs] = useState<{
    idFrontUrl?: string;
    idBackUrl?: string;
    vehiclePhotoUrl?: string;
  } | null>(null);
  const [courierDocsLoading, setCourierDocsLoading] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);
  const [assignCourierId, setAssignCourierId] = useState('');
  const [complaintNotes, setComplaintNotes] = useState<Record<string, string>>({});
  const [pricing, setPricing] = useState<AdminPricing | null>(null);
  const [pricingForm, setPricingForm] = useState({
    smallFareSyp: '25000',
    mediumFareSyp: '35000',
    largeFareSyp: '50000',
    fragileFeeSyp: '5000',
    perKmFeeSyp: '0',
  });
  const [subStartDates, setSubStartDates] = useState<Record<string, string>>({});
  const [subDates, setSubDates] = useState<Record<string, string>>({});
  const [pricingDirty, setPricingDirty] = useState(false);

  const selectedCourierRef = React.useRef<AdminCourier | null>(null);
  const selectedOrderRef = React.useRef<AdminOrder | null>(null);
  const pricingDirtyRef = React.useRef(false);
  selectedCourierRef.current = selectedCourier;
  selectedOrderRef.current = selectedOrder;
  pricingDirtyRef.current = pricingDirty;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedCourier(null);
        setSelectedOrder(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 6000);
    return () => clearTimeout(t);
  }, [notice]);

  const changeSection = (next: Section) => {
    setSection(next);
    setQuery('');
    setPage(1);
  };

  const handleApiError = (err: unknown) => {
    if (err instanceof ApiError && err.status === 401) {
      setStoredToken(null);
      setAuthenticated(false);
      setLoginError('انتهت الجلسة، يرجى تسجيل الدخول مجدداً');
      return;
    }
    setNotice({ type: 'error', text: err instanceof Error ? err.message : 'حدث خطأ غير متوقع' });
  };

  const loadAll = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [s, o, c, u, cmp, pr] = await Promise.all([
        adminApi.stats(),
        adminApi.orders(),
        adminApi.couriers(),
        adminApi.users(),
        adminApi.complaints(),
        adminApi.pricing(),
      ]);
      setStats(s);
      setOrders(o.orders);
      setCouriers(c.couriers);
      setUsers(u.users);
      setComplaints(cmp.complaints);
      setPricing(pr.pricing);
      if (!silent || !pricingDirtyRef.current) {
        setPricingForm({
          smallFareSyp: String(pr.pricing.smallFareSyp),
          mediumFareSyp: String(pr.pricing.mediumFareSyp),
          largeFareSyp: String(pr.pricing.largeFareSyp),
          fragileFeeSyp: String(pr.pricing.fragileFeeSyp),
          perKmFeeSyp: String(pr.pricing.perKmFeeSyp),
        });
        setPricingDirty(false);
      }
      if (selectedCourierRef.current) {
        const curId = selectedCourierRef.current.id;
        setSelectedCourier(c.couriers.find((x) => x.id === curId) ?? null);
      }
      if (selectedOrderRef.current) {
        const ordId = selectedOrderRef.current.id;
        setSelectedOrder(o.orders.find((x) => x.id === ordId) ?? null);
      }
    } catch (err) {
      handleApiError(err);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const runAction = async (key: string, action: () => Promise<unknown>, success: string) => {
    if (busy) return;
    setBusy(key);
    try {
      await action();
      setNotice({ type: 'success', text: success });
      await loadAll();
    } catch (err) {
      handleApiError(err);
    } finally {
      setBusy(null);
    }
  };

  const matches = (q: string, ...fields: (string | number | undefined)[]) =>
    !q.trim() || fields.some((f) => String(f ?? '').toLowerCase().includes(q.trim().toLowerCase()));

  useEffect(() => {
    if (authenticated) {
      loadAll();
    }
  }, [authenticated]);

  useEffect(() => {
    if (!selectedCourier) {
      setCourierDocs(null);
      return;
    }
    let cancelled = false;
    setCourierDocsLoading(true);
    adminApi
      .courierDocuments(selectedCourier.id)
      .then((res) => {
        if (!cancelled) setCourierDocs(res.documents);
      })
      .catch(() => {
        if (!cancelled) setCourierDocs(null);
      })
      .finally(() => {
        if (!cancelled) setCourierDocsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedCourier?.id]);

  useEffect(() => {
    if (!authenticated || !autoRefresh) return;
    const id = setInterval(() => {
      loadAll(true);
    }, 30000);
    return () => clearInterval(id);
  }, [authenticated, autoRefresh]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoggingIn(true);
    try {
      await adminApi.login(email, password);
      setPassword('');
      setAuthenticated(true);
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'فشل تسجيل الدخول');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = () => {
    setStoredToken(null);
    setAuthenticated(false);
  };

  if (!authenticated) {
    return (
      <div className="login-page">
        <form className="login-card" onSubmit={handleLogin}>
          <div className="brand-row">
            <img
              src="/mersal-logo.png"
              alt="شعار مرسال"
              style={{ width: 44, height: 44, borderRadius: 12, objectFit: 'cover' }}
            />
            <div>
              <h2>لوحة تحكم مرسال</h2>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                دخول خاص بالمشرف فقط
              </p>
            </div>
          </div>

          {loginError && <div className="error-box">{loginError}</div>}

          <div className="field">
            <label>البريد الإلكتروني للمشرف</label>
            <input
              type="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label>كلمة المرور</label>
            <input
              type="password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="أدخل كلمة مرور المشرف"
              required
            />
          </div>

          <button type="submit" className="btn-primary" disabled={loggingIn}>
            <ShieldCheck size={18} />
            {loggingIn ? 'جاري التحقق...' : 'دخول آمن للوحة التحكم'}
          </button>
        </form>
      </div>
    );
  }

  const approvedCouriers = couriers.filter((c) => c.registrationStatus === 'approved');
  const pendingCouriersList = couriers.filter((c) => c.registrationStatus === 'underReview');
  const reportedOrders = orders.filter((o) => Boolean(o.issueReport));

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand-row">
          <img
            src="/mersal-logo.png"
            alt="شعار مرسال"
            style={{ width: 42, height: 42, borderRadius: 12, objectFit: 'cover' }}
          />
          <div>
            <h3>مرسال Admin</h3>
            <span style={{ fontSize: 12, color: 'var(--lime)' }}>مركز التحكم والمراجعة</span>
          </div>
        </div>

        <nav className="nav-list">
          <button
            className={`nav-item ${section === 'overview' ? 'active' : ''}`}
            onClick={() => changeSection('overview')}
          >
            <LayoutDashboard size={18} />
            نظرة عامة
          </button>
          <button
            className={`nav-item ${section === 'orders' ? 'active' : ''}`}
            onClick={() => changeSection('orders')}
          >
            <Package size={18} />
            الطلبات ({orders.length})
          </button>
          <button
            className={`nav-item ${section === 'couriers' ? 'active' : ''}`}
            onClick={() => changeSection('couriers')}
          >
            <Truck size={18} />
            المندوبون والوثائق ({couriers.length})
          </button>
          <button
            className={`nav-item ${section === 'subscriptions' ? 'active' : ''}`}
            onClick={() => changeSection('subscriptions')}
          >
            <CalendarClock size={18} />
            الاشتراكات الشهرية
          </button>
          <button
            className={`nav-item ${section === 'pricing' ? 'active' : ''}`}
            onClick={() => changeSection('pricing')}
          >
            <BadgeDollarSign size={18} />
            إعدادات التسعير
          </button>
          <button
            className={`nav-item ${section === 'complaints' ? 'active' : ''}`}
            onClick={() => changeSection('complaints')}
          >
            <MessageSquareWarning size={18} />
            الشكاوى والبلاغات ({(stats?.openComplaints ?? 0) + reportedOrders.length})
          </button>
          <button
            className={`nav-item ${section === 'users' ? 'active' : ''}`}
            onClick={() => changeSection('users')}
          >
            <Users size={18} />
            المستخدمون ({users.length})
          </button>
        </nav>

        <button className="btn-outline btn-danger" onClick={handleLogout}>
          <LogOut size={16} />
          تسجيل الخروج
        </button>
      </aside>

      <main className="main">
        <div className="topbar">
          <h2>
            {section === 'overview'
              ? 'نظرة عامة على النظام'
              : section === 'orders'
                ? 'إدارة الطلبات والتعيين'
                : section === 'couriers'
                  ? 'مراجعة الوثائق والمندوبون'
                  : section === 'subscriptions'
                    ? 'إدارة الاشتراكات الشهرية'
                    : section === 'pricing'
                      ? 'إعدادات أجور التوصيل'
                      : section === 'complaints'
                        ? 'مركز الشكاوى وبلاغات الطلبات'
                        : 'المستخدمون المسجلون'}
          </h2>
          <div className="actions-row">
            <button
              className={`filter-chip ${autoRefresh ? 'active' : ''}`}
              onClick={() => setAutoRefresh((v) => !v)}
            >
              {autoRefresh ? 'تحديث تلقائي: مفعّل (30ث)' : 'تحديث تلقائي: متوقف'}
            </button>
            <button className="btn-outline" onClick={() => loadAll()} disabled={loading}>
              <RefreshCw size={15} />
              {loading ? 'جاري التحديث...' : 'تحديث الآن'}
            </button>
          </div>
        </div>

        {notice && (
          <div className={notice.type === 'error' ? 'error-box' : 'success-box'} role="alert">
            {notice.text}
          </div>
        )}

        {section !== 'overview' && (
          <div className="toolbar-row">
            <input
              className="input"
              style={{ maxWidth: 340, flex: 1 }}
              placeholder="بحث بالاسم، الرقم، الهاتف، العنوان..."
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
            />
          </div>
        )}

        {section === 'overview' && stats && (
          <>
            <div className="stats-grid">
              <div className="stat-card">
                <span className="stat-label">الطلبات النشطة الآن</span>
                <span className="stat-value" style={{ color: 'var(--lime)' }}>
                  {stats.activeOrders}
                </span>
              </div>
              <div className="stat-card">
                <span className="stat-label">وثائق بانتظار المراجعة</span>
                <span className="stat-value" style={{ color: 'var(--warning)' }}>
                  {stats.pendingCouriers}
                </span>
              </div>
              <div className="stat-card">
                <span className="stat-label">شكاوى مفتوحة</span>
                <span className="stat-value" style={{ color: 'var(--error)' }}>
                  {stats.openComplaints}
                </span>
              </div>
              <div className="stat-card">
                <span className="stat-label">إجمالي الطلبات</span>
                <span className="stat-value">{stats.totalOrders}</span>
              </div>
              <div className="stat-card">
                <span className="stat-label">المندوبون المتصلون</span>
                <span className="stat-value" style={{ color: 'var(--success)' }}>
                  {stats.onlineCouriers} / {stats.totalCouriers}
                </span>
              </div>
              <div className="stat-card">
                <span className="stat-label">الإيرادات المكتملة</span>
                <span className="stat-value">
                  {stats.totalRevenueSyp.toLocaleString('en-US')} ل.س
                </span>
              </div>
            </div>

            {pendingCouriersList.length > 0 && (
              <div className="panel">
                <h3>مندوبون بانتظار مراجعة الوثائق ({pendingCouriersList.length})</h3>
                <table>
                  <thead>
                    <tr>
                      <th>الاسم</th>
                      <th>الرقم الوطني</th>
                      <th>المركبة واللوحة</th>
                      <th>الهاتف</th>
                      <th>مراجعة</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendingCouriersList.map((c) => (
                      <tr key={c.id}>
                        <td>{c.name}</td>
                        <td>{c.nationalId ?? 'غير مرفق'}</td>
                        <td>
                          {VEHICLE_LABELS[c.vehicleType] ?? c.vehicleType} · {c.plateNumber}
                        </td>
                        <td dir="ltr">{c.userPhone ?? '—'}</td>
                        <td>
                          <button
                            className="btn-outline"
                            onClick={() => {
                              setRejectionReason(c.rejectionReason ?? '');
                              setSelectedCourier(c);
                            }}
                          >
                            <FileCheck2 size={15} />
                            مراجعة الوثائق
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="panel">
              <h3>آخر الطلبات</h3>
              <table>
                <thead>
                  <tr>
                    <th>رقم الطلب</th>
                    <th>المسار</th>
                    <th>العميل / المستلم</th>
                    <th>السعر</th>
                    <th>الحالة</th>
                    <th>تفاصيل</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.slice(0, 6).map((o) => {
                    const st = STATUS_LABELS[o.status] ?? { label: o.status, cls: 'badge-info' };
                    return (
                      <tr key={o.id}>
                        <td>#{o.id.slice(0, 12)}</td>
                        <td>
                          {o.pickupAddress} ← {o.dropoffAddress}
                        </td>
                        <td>{o.customerName ?? o.recipientName}</td>
                        <td>{o.totalPriceSyp.toLocaleString('en-US')} ل.س</td>
                        <td>
                          <span className={`badge ${st.cls}`}>{st.label}</span>
                        </td>
                        <td>
                          <button
                            className="btn-outline"
                            onClick={() => {
                              setAssignCourierId(approvedCouriers[0]?.id ?? '');
                              setSelectedOrder(o);
                            }}
                          >
                            <Eye size={14} />
                            عرض
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}

        {section === 'orders' && (() => {
          const list = orders.filter(
            (o) =>
              (orderFilter === 'all' || o.status === orderFilter) &&
              matches(
                query,
                o.id,
                o.pickupAddress,
                o.dropoffAddress,
                o.recipientName,
                o.recipientPhone,
                o.customerName,
                o.customerPhone,
                o.courierName,
                o.itemType
              )
          );
          const rows = list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
          return (
            <div className="panel">
              <div className="filter-row" style={{ marginBottom: 14 }}>
                {[
                  { key: 'all', label: 'الكل' },
                  { key: 'searching', label: 'قيد البحث' },
                  { key: 'accepted', label: 'مقبول' },
                  { key: 'picked_up', label: 'تم الاستلام' },
                  { key: 'in_transit', label: 'في الطريق' },
                  { key: 'delivered', label: 'تم التسليم' },
                  { key: 'cancelled', label: 'ملغي' },
                  { key: 'failed', label: 'تعذّر' },
                ].map((f) => (
                  <button
                    key={f.key}
                    className={`filter-chip ${orderFilter === f.key ? 'active' : ''}`}
                    onClick={() => {
                      setOrderFilter(f.key);
                      setPage(1);
                    }}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <table>
                <thead>
                  <tr>
                    <th>الرقم</th>
                    <th>المسار</th>
                    <th>العميل / المستلم</th>
                    <th>المندوب</th>
                    <th>رمز التسليم</th>
                    <th>السعر</th>
                    <th>الحالة</th>
                    <th>إجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((o) => {
                    const st = STATUS_LABELS[o.status] ?? { label: o.status, cls: 'badge-info' };
                    const open = !TERMINAL.includes(o.status);
                    return (
                      <tr key={o.id}>
                        <td>#{o.id.slice(0, 12)}</td>
                        <td>
                          {o.pickupAddress} ← {o.dropoffAddress}
                        </td>
                        <td>
                          <div>{o.customerName ?? '—'}</div>
                          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                            المستلم: {o.recipientName}
                          </div>
                        </td>
                        <td>{o.courierName ?? 'لم يُعيّن'}</td>
                        <td style={{ color: 'var(--lime)', fontWeight: 700 }} dir="ltr">{o.deliveryCode}</td>
                        <td>{o.totalPriceSyp.toLocaleString('en-US')} ل.س</td>
                        <td>
                          <span className={`badge ${st.cls}`}>{st.label}</span>
                        </td>
                        <td>
                          <div className="actions-row">
                            <button
                              className="btn-outline"
                              onClick={() => {
                                setAssignCourierId(approvedCouriers[0]?.id ?? '');
                                setSelectedOrder(o);
                              }}
                            >
                              <Eye size={14} />
                              تفاصيل
                            </button>
                            {open && (
                              <button
                                className="btn-outline btn-danger"
                                disabled={busy !== null}
                                onClick={() => {
                                  if (!window.confirm(`إلغاء الطلب #${o.id}؟`)) return;
                                  runAction(
                                    `o-${o.id}`,
                                    () => adminApi.updateOrderStatus(o.id, 'cancelled'),
                                    'تم إلغاء الطلب'
                                  );
                                }}
                              >
                                إلغاء
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {list.length === 0 && (
                <p style={{ color: 'var(--text-secondary)' }}>لا توجد طلبات مطابقة.</p>
              )}
              <Pager page={page} total={list.length} onPage={setPage} />
            </div>
          );
        })()}

        {section === 'couriers' && (() => {
          const list = couriers.filter((c) => {
            const filterOk =
              courierFilter === 'all' ||
              (courierFilter === 'expired'
                ? c.subscriptionState === 'expired'
                : c.registrationStatus === courierFilter);
            return (
              filterOk &&
              matches(query, c.name, c.plateNumber, c.vehicleType, c.nationalId, c.userPhone)
            );
          });
          const rows = list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
          return (
            <div className="panel">
              <div className="filter-row" style={{ marginBottom: 14 }}>
                {[
                  { key: 'all', label: 'الكل' },
                  { key: 'underReview', label: `بانتظار المراجعة (${pendingCouriersList.length})` },
                  { key: 'approved', label: 'معتمد' },
                  { key: 'rejected', label: 'مرفوض' },
                  { key: 'expired', label: 'اشتراك منتهٍ' },
                ].map((f) => (
                  <button
                    key={f.key}
                    className={`filter-chip ${courierFilter === f.key ? 'active' : ''}`}
                    onClick={() => {
                      setCourierFilter(f.key);
                      setPage(1);
                    }}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <table>
                <thead>
                  <tr>
                    <th>المندوب</th>
                    <th>الرقم الوطني</th>
                    <th>المركبة واللوحة</th>
                    <th>التقييم / التوصيلات</th>
                    <th>الحالة</th>
                    <th>الاعتماد</th>
                    <th>الاشتراك</th>
                    <th>إجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((c) => {
                    const sub = SUBSCRIPTION_LABELS[c.subscriptionState] ?? {
                      label: c.subscriptionState,
                      cls: 'badge-info',
                    };
                    const approved = c.registrationStatus === 'approved';
                    const hasDocs = Boolean(
                      c.hasDocuments ?? (c.idFrontUrl || c.idBackUrl || c.vehiclePhotoUrl)
                    );
                    return (
                      <tr key={c.id}>
                        <td>
                          <div>{c.name}</div>
                          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }} dir="ltr">
                            {c.userPhone ?? '—'}
                          </div>
                        </td>
                        <td>{c.nationalId ?? '—'}</td>
                        <td>
                          <div>{VEHICLE_LABELS[c.vehicleType] ?? c.vehicleType}</div>
                          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                            {c.plateNumber}
                          </div>
                        </td>
                        <td>
                          ★ {c.rating} ({c.completedDeliveries})
                        </td>
                        <td>
                          <span className={`badge ${c.isOnline ? 'badge-success' : 'badge-warning'}`}>
                            {c.isOnline ? 'متصل' : 'غير متصل'}
                          </span>
                        </td>
                        <td>
                          <span
                            className={`badge ${
                              approved
                                ? 'badge-success'
                                : c.registrationStatus === 'rejected'
                                  ? 'badge-error'
                                  : 'badge-warning'
                            }`}
                          >
                            {approved
                              ? 'معتمد'
                              : c.registrationStatus === 'rejected'
                                ? 'مرفوض'
                                : 'قيد المراجعة'}
                          </span>
                          <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                            {hasDocs ? 'وثائق مرفقة' : 'بدون صور وثائق'}
                          </div>
                        </td>
                        <td>
                          <span className={`badge ${sub.cls}`}>{sub.label}</span>
                          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                            حتى {formatDate(c.subscriptionExpiresAt)}
                          </div>
                        </td>
                        <td>
                          <div className="actions-row">
                            <button
                              className="btn-outline"
                              onClick={() => {
                                setRejectionReason(c.rejectionReason ?? '');
                                setSelectedCourier(c);
                              }}
                            >
                              <FileCheck2 size={14} />
                              مراجعة الوثائق
                            </button>
                            {!approved && (
                              <button
                                className="btn-outline btn-success"
                                disabled={busy !== null}
                                onClick={() =>
                                  runAction(
                                    `c-${c.id}`,
                                    () => adminApi.updateCourier(c.id, { registrationStatus: 'approved' }),
                                    'تم اعتماد المندوب'
                                  )
                                }
                              >
                                اعتماد
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {list.length === 0 && (
                <p style={{ color: 'var(--text-secondary)' }}>لا يوجد مندوبون مطابقون.</p>
              )}
              <Pager page={page} total={list.length} onPage={setPage} />
            </div>
          );
        })()}

        {section === 'subscriptions' && (() => {
          const list = couriers.filter((c) =>
            matches(query, c.name, c.userPhone, c.plateNumber, c.subscriptionState)
          );
          const rows = list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
          return (
            <div className="panel">
              <div className="toolbar-row">
                <h3>الاشتراكات الشهرية للمندوبين ({list.length})</h3>
                <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                  نظام الباقة الشهرية فقط · يتم إيقاف استقبال الطلبات تلقائياً عند انتهاء الاشتراك
                </span>
              </div>
              <table>
                <thead>
                  <tr>
                    <th>المندوب</th>
                    <th>الحالة</th>
                    <th>بداية الاشتراك</th>
                    <th>انتهاء الاشتراك</th>
                    <th>تعديل التاريخ / الحالة</th>
                    <th>تجديد سريع</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((c) => {
                    const sub = SUBSCRIPTION_LABELS[c.subscriptionState] ?? {
                      label: c.subscriptionState,
                      cls: 'badge-info',
                    };
                    const currentStartVal =
                      subStartDates[c.id] ?? c.subscriptionStartsAt.slice(0, 10);
                    const currentDateVal =
                      subDates[c.id] ?? c.subscriptionExpiresAt.slice(0, 10);
                    return (
                      <tr key={c.id}>
                        <td>
                          <div>{c.name}</div>
                          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }} dir="ltr">
                            {c.userPhone ?? '—'}
                          </div>
                        </td>
                        <td>
                          <span className={`badge ${sub.cls}`}>{sub.label}</span>
                        </td>
                        <td>{formatDate(c.subscriptionStartsAt)}</td>
                        <td>{formatDate(c.subscriptionExpiresAt)}</td>
                        <td>
                          <div className="actions-row" style={{ alignItems: 'center' }}>
                            <input
                              type="date"
                              aria-label="تاريخ بداية الاشتراك"
                              title="تاريخ بداية الاشتراك"
                              className="input"
                              style={{ height: 34, fontSize: 12 }}
                              value={currentStartVal}
                              onChange={(e) =>
                                setSubStartDates((prev) => ({ ...prev, [c.id]: e.target.value }))
                              }
                            />
                            <input
                              type="date"
                              aria-label="تاريخ انتهاء الاشتراك"
                              title="تاريخ انتهاء الاشتراك"
                              className="input"
                              style={{ height: 34, fontSize: 12 }}
                              value={currentDateVal}
                              onChange={(e) =>
                                setSubDates((prev) => ({ ...prev, [c.id]: e.target.value }))
                              }
                            />
                            <button
                              className="btn-outline"
                              disabled={busy !== null}
                              onClick={() => {
                                if (!currentStartVal || !currentDateVal) {
                                  setNotice({ type: 'error', text: 'يرجى تحديد تاريخ البداية والانتهاء' });
                                  return;
                                }
                                const startIso = new Date(`${currentStartVal}T00:00:00.000Z`).toISOString();
                                const endDate = new Date(`${currentDateVal}T23:59:59.000Z`);
                                if (Number.isNaN(endDate.getTime()) || new Date(startIso).getTime() > endDate.getTime()) {
                                  setNotice({ type: 'error', text: 'تاريخ البداية يجب أن يكون قبل تاريخ الانتهاء' });
                                  return;
                                }
                                const nextState =
                                  endDate.getTime() <= Date.now()
                                    ? 'expired'
                                    : c.subscriptionState === 'trial'
                                      ? 'trial'
                                      : 'active';
                                runAction(
                                  `sub-date-${c.id}`,
                                  () =>
                                    adminApi.updateCourier(c.id, {
                                      subscriptionStartsAt: startIso,
                                      subscriptionExpiresAt: endDate.toISOString(),
                                      subscriptionState: nextState,
                                    }),
                                  'تم تحديث تواريخ الاشتراك'
                                );
                              }}
                            >
                              حفظ التواريخ
                            </button>
                            <select
                              className="select"
                              value={c.subscriptionState}
                              disabled={busy !== null}
                              onChange={(e) =>
                                runAction(
                                  `sub-st-${c.id}`,
                                  () =>
                                    adminApi.updateCourier(c.id, {
                                      subscriptionState: e.target.value as
                                        | 'trial'
                                        | 'active'
                                        | 'expired',
                                    }),
                                  'تم تحديث حالة الاشتراك'
                                )
                              }
                            >
                              <option value="trial">تجريبي</option>
                              <option value="active">فعّال</option>
                              <option value="expired">منتهٍ</option>
                            </select>
                          </div>
                        </td>
                        <td>
                          <div className="actions-row">
                            <button
                              className="btn-outline btn-success"
                              disabled={busy !== null}
                              onClick={() =>
                                runAction(
                                  `sub-30-${c.id}`,
                                  () => adminApi.updateCourier(c.id, { extendDays: 30 }),
                                  `تم تفعيل/تجديد اشتراك ${c.name} شهرياً (30 يوماً)`
                                )
                              }
                            >
                              تفعيل شهر (+30 يوم)
                            </button>
                            <button
                              className="btn-outline btn-danger"
                              disabled={busy !== null || c.subscriptionState === 'expired'}
                              onClick={() => {
                                if (!window.confirm(`هل أنت متأكد من إنهاء اشتراك المندوب "${c.name}" وإيقافه عن استقبال الطلبات؟`)) {
                                  return;
                                }
                                runAction(
                                  `sub-exp-${c.id}`,
                                  () =>
                                    adminApi.updateCourier(c.id, {
                                      subscriptionState: 'expired',
                                    }),
                                  'تم إنهاء الاشتراك وإيقاف المندوب'
                                );
                              }}
                            >
                              إنهاء
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <Pager page={page} total={list.length} onPage={setPage} />
            </div>
          );
        })()}

        {section === 'pricing' && (
          <div className="panel" style={{ maxWidth: 640 }}>
            <h3>إعدادات أجور التوصيل (بالليرة السورية)</h3>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 16 }}>
              أي تعديل يتم حفظه هنا ينعكس فوراً على جميع الطلبات الجديدة في التطبيق دون الحاجة لإعادة نشره.
            </p>
            <div className="detail-grid">
              <div className="field">
                <label>أجرة الطرد الصغير (ل.س)</label>
                <input
                  type="number"
                  min={0}
                  className="input"
                  value={pricingForm.smallFareSyp}
                  onChange={(e) => {
                    setPricingDirty(true);
                    setPricingForm((p) => ({ ...p, smallFareSyp: e.target.value }));
                  }}
                />
              </div>
              <div className="field">
                <label>أجرة الطرد المتوسط (ل.س)</label>
                <input
                  type="number"
                  min={0}
                  className="input"
                  value={pricingForm.mediumFareSyp}
                  onChange={(e) => {
                    setPricingDirty(true);
                    setPricingForm((p) => ({ ...p, mediumFareSyp: e.target.value }));
                  }}
                />
              </div>
              <div className="field">
                <label>أجرة الطرد الكبير (ل.س)</label>
                <input
                  type="number"
                  min={0}
                  className="input"
                  value={pricingForm.largeFareSyp}
                  onChange={(e) => {
                    setPricingDirty(true);
                    setPricingForm((p) => ({ ...p, largeFareSyp: e.target.value }));
                  }}
                />
              </div>
              <div className="field">
                <label>رسوم الغرض القابل للكسر (ل.س)</label>
                <input
                  type="number"
                  min={0}
                  className="input"
                  value={pricingForm.fragileFeeSyp}
                  onChange={(e) => {
                    setPricingDirty(true);
                    setPricingForm((p) => ({ ...p, fragileFeeSyp: e.target.value }));
                  }}
                />
              </div>
              <div className="field">
                <label>أجرة إضافية لكل كيلومتر (ل.س — 0 للتسعير الثابت)</label>
                <input
                  type="number"
                  min={0}
                  className="input"
                  value={pricingForm.perKmFeeSyp}
                  onChange={(e) => {
                    setPricingDirty(true);
                    setPricingForm((p) => ({ ...p, perKmFeeSyp: e.target.value }));
                  }}
                />
              </div>
            </div>
            {pricing && (
              <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 12 }}>
                آخر تحديث: {formatDate(pricing.updatedAt)}
              </p>
            )}
            <div className="actions-row" style={{ marginTop: 16 }}>
              <button
                className="btn-primary"
                disabled={busy !== null}
                onClick={() => {
                  const vals = {
                    smallFareSyp: Number(pricingForm.smallFareSyp),
                    mediumFareSyp: Number(pricingForm.mediumFareSyp),
                    largeFareSyp: Number(pricingForm.largeFareSyp),
                    fragileFeeSyp: Number(pricingForm.fragileFeeSyp),
                    perKmFeeSyp: Number(pricingForm.perKmFeeSyp),
                  };
                  if (Object.values(vals).some((v) => !Number.isFinite(v) || v < 0)) {
                    setNotice({ type: 'error', text: 'يرجى إدخال أرقام صحيحة غير سالبة لجميع الحقول' });
                    return;
                  }
                  runAction(
                    'save-pricing',
                    async () => {
                      await adminApi.updatePricing(vals);
                      setPricingDirty(false);
                    },
                    'تم حفظ إعدادات التسعير وتطبيقها على الطلبات الجديدة'
                  );
                }}
              >
                حفظ إعدادات التسعير
              </button>
            </div>
          </div>
        )}

        {section === 'complaints' && (() => {
          const list = complaints.filter(
            (cmp) =>
              (complaintFilter === 'all' || cmp.status === complaintFilter) &&
              matches(query, cmp.category, cmp.message, cmp.userName, cmp.userPhone)
          );
          return (
            <>
              <div className="panel">
                <div className="toolbar-row">
                  <h3>شكاوى المستخدمين ({list.length})</h3>
                  <div className="filter-row">
                    {[
                      { key: 'all', label: 'الكل' },
                      { key: 'open', label: 'مفتوحة' },
                      { key: 'resolved', label: 'تمت المعالجة' },
                    ].map((f) => (
                      <button
                        key={f.key}
                        className={`filter-chip ${complaintFilter === f.key ? 'active' : ''}`}
                        onClick={() => setComplaintFilter(f.key as 'all' | 'open' | 'resolved')}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {list.length === 0 ? (
                  <p style={{ color: 'var(--text-secondary)' }}>لا توجد شكاوى مطابقة.</p>
                ) : (
                  <table>
                    <thead>
                      <tr>
                        <th>المستخدم</th>
                        <th>التصنيف</th>
                        <th>الرسالة</th>
                        <th>الحالة</th>
                        <th>ملاحظة المشرف / إجراء</th>
                      </tr>
                    </thead>
                    <tbody>
                      {list.map((cmp) => (
                        <tr key={cmp.id}>
                          <td>
                            <div>{cmp.userName ?? '—'}</div>
                            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }} dir="ltr">
                              {cmp.userPhone ?? '—'}
                            </div>
                          </td>
                          <td>{cmp.category}</td>
                          <td>
                            <div>{cmp.message}</div>
                            <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                              {formatDate(cmp.createdAt)}
                            </div>
                          </td>
                          <td>
                            <span
                              className={`badge ${
                                cmp.status === 'resolved' ? 'badge-success' : 'badge-warning'
                              }`}
                            >
                              {cmp.status === 'resolved' ? 'تمت المعالجة' : 'مفتوحة'}
                            </span>
                          </td>
                          <td>
                            <div className="actions-row">
                              <input
                                className="input"
                                style={{ height: 34, fontSize: 12, minWidth: 160 }}
                                placeholder="ملاحظة المعالجة..."
                                value={complaintNotes[cmp.id] ?? cmp.adminNote ?? ''}
                                onChange={(e) =>
                                  setComplaintNotes((prev) => ({
                                    ...prev,
                                    [cmp.id]: e.target.value,
                                  }))
                                }
                              />
                              <button
                                className="btn-outline btn-success"
                                disabled={busy !== null}
                                onClick={() => {
                                  if (
                                    cmp.status !== 'resolved' &&
                                    !window.confirm('هل أنت متأكد من إغلاق هذه الشكوى ووضعها كمُعالَجة؟')
                                  ) {
                                    return;
                                  }
                                  runAction(
                                    `cmp-${cmp.id}`,
                                    () =>
                                      adminApi.updateComplaint(
                                        cmp.id,
                                        cmp.status === 'resolved' ? 'open' : 'resolved',
                                        complaintNotes[cmp.id] ?? cmp.adminNote
                                      ),
                                    cmp.status === 'resolved'
                                      ? 'تمت إعادة فتح الشكوى'
                                      : 'تم إغلاق الشكوى'
                                  );
                                }}
                              >
                                {cmp.status === 'resolved' ? 'إعادة فتح' : 'تمت المعالجة'}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              <div className="panel">
                <h3>بلاغات الطلبات ({reportedOrders.length})</h3>
                {reportedOrders.length === 0 ? (
                  <p style={{ color: 'var(--text-secondary)' }}>لا توجد بلاغات على الطلبات.</p>
                ) : (
                  <table>
                    <thead>
                      <tr>
                        <th>رقم الطلب</th>
                        <th>العميل</th>
                        <th>المندوب</th>
                        <th>تفاصيل البلاغ</th>
                        <th>عرض</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reportedOrders.map((o) => (
                        <tr key={o.id}>
                          <td>#{o.id.slice(0, 12)}</td>
                          <td>{o.customerName ?? '—'}</td>
                          <td>{o.courierName ?? '—'}</td>
                          <td>{o.issueReport}</td>
                          <td>
                            <button
                              className="btn-outline"
                              onClick={() => {
                                setAssignCourierId(approvedCouriers[0]?.id ?? '');
                                setSelectedOrder(o);
                              }}
                            >
                              تفاصيل الطلب
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </>
          );
        })()}

        {section === 'users' && (() => {
          const list = users.filter((u) => matches(query, u.name, u.phone, u.role));
          const rows = list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
          return (
            <div className="panel">
              <h3>المستخدمون المسجلون ({list.length})</h3>
              <table>
                <thead>
                  <tr>
                    <th>الاسم</th>
                    <th>رقم الجوال</th>
                    <th>الدور</th>
                    <th>عدد الطلبات</th>
                    <th>تاريخ التسجيل</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((u) => (
                    <tr key={u.id}>
                      <td>{u.name}</td>
                      <td dir="ltr">{u.phone}</td>
                      <td>
                        <span className="badge badge-info">
                          {u.role === 'courier' ? 'مندوب' : 'عميل'}
                        </span>
                      </td>
                      <td>{u.ordersCount ?? 0}</td>
                      <td>{formatDate(u.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <Pager page={page} total={list.length} onPage={setPage} />
            </div>
          );
        })()}
      </main>

      {/* Modal: Courier Document Review & Management */}
      {selectedCourier && (
        <div className="modal-backdrop" onClick={() => setSelectedCourier(null)}>
          <div
            className="modal-card"
            role="dialog"
            aria-modal="true"
            aria-label={`مراجعة ملف المندوب: ${selectedCourier.name}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <h3>مراجعة ملف المندوب: {selectedCourier.name}</h3>
                <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  {selectedCourier.id}
                </span>
              </div>
              <button className="btn-outline" aria-label="إغلاق" onClick={() => setSelectedCourier(null)}>
                <X size={16} />
              </button>
            </div>

            <div className="detail-grid">
              <div className="detail-item">
                <span className="detail-label">رقم الهاتف</span>
                <strong dir="ltr">{selectedCourier.userPhone ?? '—'}</strong>
              </div>
              <div className="detail-item">
                <span className="detail-label">الرقم الوطني</span>
                <strong>{selectedCourier.nationalId ?? 'غير مرفق'}</strong>
              </div>
              <div className="detail-item">
                <span className="detail-label">المركبة والطراز</span>
                <strong>
                  {VEHICLE_LABELS[selectedCourier.vehicleType]} · {selectedCourier.vehicleModel}
                </strong>
              </div>
              <div className="detail-item">
                <span className="detail-label">رقم اللوحة</span>
                <strong>{selectedCourier.plateNumber}</strong>
              </div>
              <div className="detail-item">
                <span className="detail-label">نطاق التغطية</span>
                <strong>{selectedCourier.coverageRadiusKm} كم</strong>
              </div>
              <div className="detail-item">
                <span className="detail-label">آخر مراجعة</span>
                <strong>{formatDate(selectedCourier.reviewedAt)}</strong>
              </div>
            </div>

            <div>
              <h4 style={{ marginBottom: 8 }}>الوثائق المرفقة</h4>
              {courierDocsLoading ? (
                <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>جاري تحميل الوثائق...</p>
              ) : (
                <div className="doc-grid">
                  {[
                    { title: 'الهوية (الوجه الأمامي)', url: courierDocs?.idFrontUrl },
                    { title: 'الهوية (الوجه الخلفي)', url: courierDocs?.idBackUrl },
                    { title: 'صورة المركبة', url: courierDocs?.vehiclePhotoUrl },
                  ].map((doc) => (
                    <div className="doc-card" key={doc.title}>
                      <span className="detail-label">{doc.title}</span>
                      {doc.url ? (
                        <a href={doc.url} target="_blank" rel="noreferrer">
                          <img src={doc.url} alt={doc.title} className="doc-preview" />
                        </a>
                      ) : (
                        <div className="doc-empty">لم تُرفع صورة بعد</div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="field">
              <label>سبب الرفض (عند رفض الطلب)</label>
              <input
                className="input"
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="مثال: صورة الهوية غير واضحة، يرجى إعادة الرفع"
              />
            </div>

            <div className="actions-row">
              <button
                className="btn-outline btn-success"
                disabled={busy !== null}
                onClick={() =>
                  runAction(
                    `modal-c-${selectedCourier.id}`,
                    () =>
                      adminApi.updateCourier(selectedCourier.id, {
                        registrationStatus: 'approved',
                      }),
                    'تم اعتماد المندوب وإرسال إشعار له'
                  )
                }
              >
                اعتماد المندوب
              </button>
              <button
                className="btn-outline btn-danger"
                disabled={busy !== null}
                onClick={() => {
                  if (!window.confirm(`هل أنت متأكد من رفض طلب المندوب "${selectedCourier.name}"؟`)) {
                    return;
                  }
                  runAction(
                    `modal-c-${selectedCourier.id}`,
                    () =>
                      adminApi.updateCourier(selectedCourier.id, {
                        registrationStatus: 'rejected',
                        ...(rejectionReason.trim()
                          ? { rejectionReason: rejectionReason.trim() }
                          : {}),
                      }),
                    'تم رفض الطلب وإشعار المندوب'
                  );
                }}
              >
                رفض الطلب
              </button>
              <button
                className="btn-outline"
                disabled={busy !== null}
                onClick={() =>
                  runAction(
                    `modal-sub-${selectedCourier.id}`,
                    () => adminApi.updateCourier(selectedCourier.id, { extendDays: 30 }),
                    'تم تمديد الاشتراك 30 يوماً'
                  )
                }
              >
                تمديد الاشتراك 30 يوماً
              </button>
              <button
                className="btn-outline"
                disabled={busy !== null}
                onClick={() =>
                  runAction(
                    `modal-sub-${selectedCourier.id}`,
                    () => adminApi.updateCourier(selectedCourier.id, { extendDays: 90 }),
                    'تم تمديد الاشتراك 90 يوماً'
                  )
                }
              >
                تمديد 90 يوماً
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Order Full Details & Manual Courier Assignment */}
      {selectedOrder && (
        <div className="modal-backdrop" onClick={() => setSelectedOrder(null)}>
          <div
            className="modal-card"
            role="dialog"
            aria-modal="true"
            aria-label={`تفاصيل الطلب #${selectedOrder.id}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <h3>تفاصيل الطلب #{selectedOrder.id}</h3>
                <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  {formatDate(selectedOrder.createdAt)}
                </span>
              </div>
              <button className="btn-outline" aria-label="إغلاق" onClick={() => setSelectedOrder(null)}>
                <X size={16} />
              </button>
            </div>

            <div className="detail-grid">
              <div className="detail-item">
                <span className="detail-label">العميل</span>
                <strong>{selectedOrder.customerName ?? '—'}</strong>
                <span style={{ fontSize: 12 }} dir="ltr">
                  {selectedOrder.customerPhone ?? ''}
                </span>
              </div>
              <div className="detail-item">
                <span className="detail-label">المستلم</span>
                <strong>{selectedOrder.recipientName}</strong>
                <span style={{ fontSize: 12 }} dir="ltr">
                  {selectedOrder.recipientPhone}
                </span>
              </div>
              <div className="detail-item">
                <span className="detail-label">المندوب المعيّن</span>
                <strong>{selectedOrder.courierName ?? 'غير معيّن بعد'}</strong>
                <span style={{ fontSize: 12 }}>{selectedOrder.courierPlate ?? ''}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">الغرض والحجم</span>
                <strong>
                  {selectedOrder.itemType} ({SIZE_LABELS[selectedOrder.itemSize]})
                  {selectedOrder.fragile ? ' · قابل للكسر' : ''}
                </strong>
              </div>
              <div className="detail-item">
                <span className="detail-label">الدفع والسعر</span>
                <strong>
                  {selectedOrder.totalPriceSyp.toLocaleString('en-US')} ل.س (
                  {selectedOrder.payer === 'sender' ? 'على المرسل' : 'على المستلم'})
                </strong>
              </div>
              <div className="detail-item">
                <span className="detail-label">رمز التسليم</span>
                <strong style={{ color: 'var(--lime)' }}>{selectedOrder.deliveryCode}</strong>
              </div>
            </div>

            <div className="detail-item">
              <span className="detail-label">المسار الكامل</span>
              <strong>من: {selectedOrder.pickupAddress}</strong>
              <strong>إلى: {selectedOrder.dropoffAddress}</strong>
              {selectedOrder.notes && (
                <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                  ملاحظات: {selectedOrder.notes}
                </span>
              )}
              {selectedOrder.cancelReason && (
                <span style={{ fontSize: 13, color: 'var(--error)' }}>
                  سبب الإلغاء: {selectedOrder.cancelReason}
                </span>
              )}
              {selectedOrder.issueReport && (
                <span style={{ fontSize: 13, color: 'var(--warning)' }}>
                  بلاغ مشكلة: {selectedOrder.issueReport}
                </span>
              )}
              {selectedOrder.rating && (
                <span style={{ fontSize: 13, color: 'var(--lime)' }}>
                  التقييم: ★ {selectedOrder.rating}{' '}
                  {selectedOrder.ratingReasons?.length
                    ? `(${selectedOrder.ratingReasons.join('، ')})`
                    : ''}
                </span>
              )}
            </div>

            {selectedOrder.status === 'searching' && approvedCouriers.length > 0 && (
              <div className="actions-row" style={{ alignItems: 'center' }}>
                <select
                  className="select"
                  value={assignCourierId}
                  onChange={(e) => setAssignCourierId(e.target.value)}
                >
                  {approvedCouriers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.plateNumber}) {c.isOnline ? '· متصل' : ''}
                    </option>
                  ))}
                </select>
                <button
                  className="btn-outline btn-success"
                  disabled={busy !== null || !assignCourierId}
                  onClick={() =>
                    runAction(
                      `assign-${selectedOrder.id}`,
                      () => adminApi.assignOrder(selectedOrder.id, assignCourierId),
                      'تم تعيين المندوب للطلب'
                    )
                  }
                >
                  تعيين مندوب يدوياً
                </button>
              </div>
            )}

            {!TERMINAL.includes(selectedOrder.status) && (
              <div className="actions-row">
                <button
                  className="btn-outline btn-danger"
                  disabled={busy !== null}
                  onClick={() =>
                    runAction(
                      `modal-cancel-${selectedOrder.id}`,
                      () => adminApi.updateOrderStatus(selectedOrder.id, 'cancelled'),
                      'تم إلغاء الطلب'
                    )
                  }
                >
                  إلغاء الطلب
                </button>
                {selectedOrder.status !== 'searching' && (
                  <button
                    className="btn-outline"
                    disabled={busy !== null}
                    onClick={() =>
                      runAction(
                        `modal-fail-${selectedOrder.id}`,
                        () => adminApi.updateOrderStatus(selectedOrder.id, 'failed'),
                        'تم تسجيل تعذّر التسليم'
                      )
                    }
                  >
                    تسجيل تعذّر التسليم
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
