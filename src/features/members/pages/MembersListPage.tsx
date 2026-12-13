import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Spinner } from '@/components';
import { useMembers } from '../hooks/useMembers';
import styles from '../members.module.css';

export function MembersListPage() {
  const navigate = useNavigate();
  const { members, roles, loading, error, refresh } = useMembers();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [membership, setMembership] = useState('all');

  const roleLabel = (key: string) => roles.find((r) => r.key === key)?.label ?? key;

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return members.filter(
      (m) =>
        (status === 'all' || m.status === status) &&
        (membership === 'all' || m.membership_status === membership) &&
        (!q || m.full_name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q)),
    );
  }, [members, query, status, membership]);

  const unpaid = members.filter((m) => m.membership_status === 'unpaid').length;

  return (
    <section className={styles.page}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Members</h1>
          <p className={styles.subtitle}>
            {members.length} total · {unpaid} unpaid
          </p>
        </div>
        <div className={styles.headerActions}>
          <button type="button" className={styles.secondary} onClick={refresh}>
            Refresh
          </button>
          <Link to="/admin/members/new" className={styles.primary}>
            + Add member
          </Link>
        </div>
      </div>

      <div className={styles.filters}>
        <input
          className={styles.input}
          type="search"
          placeholder="Search name or email…"
          aria-label="Search members"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select className={styles.input} aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="all">All statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
        <select
          className={styles.input}
          aria-label="Membership"
          value={membership}
          onChange={(e) => setMembership(e.target.value)}
        >
          <option value="all">Paid &amp; unpaid</option>
          <option value="paid">Paid</option>
          <option value="unpaid">Unpaid</option>
        </select>
      </div>

      {loading ? (
        <div className={styles.center}>
          <Spinner size="lg" label="Loading members…" />
        </div>
      ) : error ? (
        <div className={styles.alertError} role="alert">
          Couldn&apos;t load members: {error}
        </div>
      ) : visible.length === 0 ? (
        <div className={styles.empty}>
          {members.length === 0 ? 'No members yet — add the first one.' : 'No members match your filters.'}
        </div>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Membership</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((m) => (
                <tr key={m.id} className={styles.row} onClick={() => navigate(`/admin/members/${m.id}`)}>
                  <td>
                    <Link to={`/admin/members/${m.id}`} onClick={(e) => e.stopPropagation()}>
                      {m.full_name}
                    </Link>
                  </td>
                  <td>{m.email}</td>
                  <td>
                    <span className={styles.badge}>{roleLabel(m.role)}</span>
                  </td>
                  <td>
                    <span className={m.status === 'active' ? styles.badgeGood : styles.badgeMuted}>
                      {m.status === 'active' ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <span className={m.membership_status === 'paid' ? styles.badgeGood : styles.badgeWarn}>
                      {m.membership_status === 'paid' ? 'Paid' : 'Unpaid'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
