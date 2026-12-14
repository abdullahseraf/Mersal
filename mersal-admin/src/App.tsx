import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Package,
  Truck,
  Users,
  RefreshCw,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import {
  adminApi,
  ApiError,
  AdminComplaint,
  AdminCourier,
  AdminOrder,
  AdminStats,
  AdminUser,
  getStoredToken,
  setStoredToken,
} from './api';

type Section = 'overview' | 'orders' | 'couriers' | 'users';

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

const PAGE_SIZE = 20;
const TERMINAL = ['delivered', 'cancelled', 'failed'];

function formatDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString('ar-SY');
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
  const [email, setEmail] = useState('admin@mersal.sy');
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
  const [notice, setNotice] = useState<Notice | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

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

  // Only an expired/invalid session logs the admin out; other failures show a message.
  const handleApiError = (err: unknown) => {
    if (err instanceof ApiError && err.status === 401) {
      setStoredToken(null);
      setAuthenticated(false);
      setLoginError('انتهت الجلسة، يرجى تسجيل الدخول مجدداً');
      return;
    }
    setNotice({ type: 'error', text: err instanceof Error ? err.message : 'حدث خطأ غير متوقع' });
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

  const loadAll = async () => {
    setLoading(true);
    try {
      const [s, o, c, u, cmp] = await Promise.all([
        adminApi.stats(),
        adminApi.orders(),
        adminApi.couriers(),
        adminApi.users(),
        adminApi.complaints(),
      ]);
      setStats(s);
      setOrders(o.orders);
      setCouriers(c.couriers);
      setUsers(u.users);
      setComplaints(cmp.complaints);
    } catch (err) {
      handleApiError(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authenticated) {
      loadAll();
    }
  }, [authenticated]);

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
            <div className="brand-badge">م</div>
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

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand-row">
          <div className="brand-badge">م</div>
          <div>
            <h3>مرسال Admin</h3>
            <span style={{ fontSize: 12, color: 'var(--lime)' }}>تحكم كامل بالتطبيق</span>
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
            المندوبون ({couriers.length})
          </button>
          <button
            className={`nav-item ${section === 'users' ? 'active' : ''}`}
            onClick={() => changeSection('users')}
          >
            <Users size={18} />
            المستخدمون والشكاوى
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
                ? 'إدارة الطلبات'
                : section === 'couriers'
                  ? 'إدارة المندوبين والاشتراكات'
                  : 'المستخدمون والشكاوى'}
          </h2>
          <button className="btn-outline" onClick={loadAll} disabled={loading}>
            <RefreshCw size={15} />
            {loading ? 'جاري التحديث...' : 'تحديث البيانات'}
          </button>
        </div>

        {notice && (
          <div className={notice.type === 'error' ? 'error-box' : 'success-box'} role="alert">
            {notice.text}
          </div>
        )}

        {section !== 'overview' && (
          <input
            className="input"
            style={{ marginBottom: 12, maxWidth: 360 }}
            placeholder="بحث..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
          />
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
                <span className="stat-label">طلبات مندوبين بانتظار المراجعة</span>
                <span className="stat-value" style={{ color: 'var(--warning, #f5a524)' }}>
                  {stats.pendingCouriers}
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

            <div className="panel">
              <h3>آخر الطلبات</h3>
              <table>
                <thead>
                  <tr>
                    <th>رقم الطلب</th>
                    <th>المسار</th>
                    <th>المستلم</th>
                    <th>السعر</th>
                    <th>الحالة</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.slice(0, 6).map((o) => {
                    const st = STATUS_LABELS[o.status] ?? { label: o.status, cls: 'badge-info' };
                    return (
                      <tr key={o.id}>
                        <td>#{o.id}</td>
                        <td>
                          {o.pickupAddress} ← {o.dropoffAddress}
                        </td>
                        <td>{o.recipientName}</td>
                        <td>{o.totalPriceSyp.toLocaleString('en-US')} ل.س</td>
                        <td>
                          <span className={`badge ${st.cls}`}>{st.label}</span>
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
          const list = orders.filter((o) =>
            matches(query, o.id, o.pickupAddress, o.dropoffAddress, o.recipientName, o.itemType)
          );
          const rows = list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
          return (
            <div className="panel">
              <table>
                <thead>
                  <tr>
                    <th>الرقم</th>
                    <th>المسار</th>
                    <th>الغرض</th>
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
                        <td>#{o.id}</td>
                        <td>
                          {o.pickupAddress} ← {o.dropoffAddress}
                        </td>
                        <td>{o.itemType}</td>
                        <td style={{ color: 'var(--lime)', fontWeight: 700 }}>{o.deliveryCode}</td>
                        <td>{o.totalPriceSyp.toLocaleString('en-US')} ل.س</td>
                        <td>
                          <span className={`badge ${st.cls}`}>{st.label}</span>
                        </td>
                        <td>
                          {open ? (
                            <div className="actions-row">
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
                              {o.status !== 'searching' && (
                                <button
                                  className="btn-outline"
                                  disabled={busy !== null}
                                  onClick={() => {
                                    if (!window.confirm(`تسجيل تعذّر التسليم للطلب #${o.id}؟`)) return;
                                    runAction(
                                      `o-${o.id}`,
                                      () => adminApi.updateOrderStatus(o.id, 'failed'),
                                      'تم تسجيل تعذّر التسليم'
                                    );
                                  }}
                                >
                                  تعذّر التسليم
                                </button>
                              )}
                            </div>
                          ) : (
                            <span style={{ color: 'var(--text-secondary)' }}>—</span>
                          )}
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
          const list = couriers.filter((c) => matches(query, c.name, c.plateNumber, c.vehicleType));
          const rows = list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
          return (
            <div className="panel">
              <table>
                <thead>
                  <tr>
                    <th>المندوب</th>
                    <th>اللوحة</th>
                    <th>التقييم</th>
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
                    return (
                      <tr key={c.id}>
                        <td>{c.name}</td>
                        <td>{c.plateNumber}</td>
                        <td>★ {c.rating}</td>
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
                        </td>
                        <td>
                          <span className={`badge ${sub.cls}`}>{sub.label}</span>
                          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                            حتى {formatDate(c.subscriptionExpiresAt)}
                          </div>
                        </td>
                        <td>
                          <div className="actions-row">
                            {!approved && (
                              <button
                                className="btn-outline btn-success"
                                disabled={busy !== null}
                                onClick={() => {
                                  if (!window.confirm(`اعتماد المندوب ${c.name}؟`)) return;
                                  runAction(
                                    `c-${c.id}`,
                                    () => adminApi.updateCourier(c.id, { registrationStatus: 'approved' }),
                                    'تم اعتماد المندوب'
                                  );
                                }}
                              >
                                اعتماد
                              </button>
                            )}
                            {c.registrationStatus !== 'rejected' && (
                              <button
                                className="btn-outline btn-danger"
                                disabled={busy !== null}
                                onClick={() => {
                                  if (!window.confirm(`رفض المندوب ${c.name}؟ سيتحول حسابه إلى عميل.`)) return;
                                  runAction(
                                    `c-${c.id}`,
                                    () => adminApi.updateCourier(c.id, { registrationStatus: 'rejected' }),
                                    'تم رفض المندوب'
                                  );
                                }}
                              >
                                رفض
                              </button>
                            )}
                            {approved && (
                              <>
                                <button
                                  className="btn-outline"
                                  disabled={busy !== null}
                                  onClick={() =>
                                    runAction(
                                      `c-${c.id}`,
                                      () => adminApi.updateCourier(c.id, { isOnline: !c.isOnline }),
                                      c.isOnline ? 'تم إيقاف المندوب' : 'تم تفعيل المندوب'
                                    )
                                  }
                                >
                                  {c.isOnline ? 'إيقاف' : 'تفعيل'}
                                </button>
                                <button
                                  className="btn-outline"
                                  disabled={busy !== null}
                                  onClick={() => {
                                    if (!window.confirm(`تمديد اشتراك ${c.name} 30 يوماً؟`)) return;
                                    runAction(
                                      `c-${c.id}`,
                                      () => adminApi.updateCourier(c.id, { extendDays: 30 }),
                                      'تم تمديد الاشتراك 30 يوماً'
                                    );
                                  }}
                                >
                                  تمديد 30 يوماً
                                </button>
                              </>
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

        {section === 'users' && (
          <>
            <div className="panel">
              <h3>المستخدمون المسجلون ({users.length})</h3>
              <table>
                <thead>
                  <tr>
                    <th>الاسم</th>
                    <th>رقم الجوال</th>
                    <th>الدور</th>
                  </tr>
                </thead>
                <tbody>
                  {users
                    .filter((u) => matches(query, u.name, u.phone))
                    .slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
                    .map((u) => (
                    <tr key={u.id}>
                      <td>{u.name}</td>
                      <td dir="ltr">{u.phone}</td>
                      <td>
                        <span className="badge badge-info">
                          {u.role === 'courier' ? 'مندوب' : 'عميل'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <Pager
                page={page}
                total={users.filter((u) => matches(query, u.name, u.phone)).length}
                onPage={setPage}
              />
            </div>

            <div className="panel">
              <h3>الشكاوى الواردة ({complaints.length})</h3>
              {complaints.length === 0 ? (
                <p style={{ color: 'var(--text-secondary)' }}>لا توجد شكاوى حالياً.</p>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>التصنيف</th>
                      <th>الرسالة</th>
                    </tr>
                  </thead>
                  <tbody>
                    {complaints
                      .filter((cmp) => matches(query, cmp.category, cmp.message))
                      .map((cmp) => (
                      <tr key={cmp.id}>
                        <td>{cmp.category}</td>
                        <td>{cmp.message}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
};
