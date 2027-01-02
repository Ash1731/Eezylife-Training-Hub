import { Fragment, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import api from '../api.js';
import { useToast } from '../components/Toast.jsx';
import CustomSelect from '../components/CustomSelect.jsx';
import { DarkWave } from '../components/WaveGrid.jsx';
import { IconDownload, IconSearch, IconX, IconEdit } from '../components/Icons.jsx';

const DESIGNATION_OPTIONS = [
  'Director',
  'Manager',
  'Team Lead (TL)',
  'ATL',
  'Senior E-Commerce Executive',
  'E-Commerce Executive',
  'Trainee',
];
import { exportStyledTableWorkbook } from '../utils/excelExport.js';

const ECOM_PRESETS = ['Amazon', 'Flipkart', 'Meesho', 'Myntra', 'Ajio', 'Nykaa'];
const QCOM_PRESETS = ['Blinkit', 'Zepto', 'Swiggy Instamart', 'BigBasket'];
const SOCIAL_PRESETS = ['Instagram', 'Facebook', 'LinkedIn'];

function getDesignationRank(designation = '', role = '') {
  const d = String(designation || '').trim().toLowerCase();
  if (!d) return role === 'admin' ? 0 : 99;
  if (d.includes('director')) return 1;
  if (d.includes('manager')) return 2;
  if (d === 'tl' || d.includes('team lead') || /\btl\b/.test(d)) return 3;
  if (d.includes('atl') || d.includes('assistant team lead')) return 4;
  if (d.includes('senior') || d.includes('sr')) return 5;
  if (d.includes('executive') || d.includes('excutive') || d.includes('commerce')) return 6;
  if (d.includes('trainee') || d.includes('intern')) return 7;
  return role === 'admin' ? 0 : 8;
}

const CATEGORY_META = {
  ecommerce: { label: 'Ecommerce', cls: 'acct-ecom' },
  quickcommerce: { label: 'Quick Commerce', cls: 'acct-qcom' },
  other: { label: 'Social / Other', cls: 'acct-other' },
};

function getRoleTheme(designation = '', role = '') {
  const d = String(designation || '').trim().toLowerCase();
  if (d.includes('director') || (!d && role === 'admin')) {
    return { badge: 'role-badge-director', avatar: 'role-avatar-director', card: 'role-card-director', text: 'role-text-director', tierLabel: 'Director / Leadership' };
  }
  if (d.includes('manager')) {
    return { badge: 'role-badge-manager', avatar: 'role-avatar-manager', card: 'role-card-manager', text: 'role-text-manager', tierLabel: 'Manager' };
  }
  if (d === 'tl' || d.includes('team lead') || /\btl\b/.test(d)) {
    return { badge: 'role-badge-tl', avatar: 'role-avatar-tl', card: 'role-card-tl', text: 'role-text-tl', tierLabel: 'Team Lead' };
  }
  if (d.includes('atl') || d.includes('assistant team lead')) {
    return { badge: 'role-badge-atl', avatar: 'role-avatar-atl', card: 'role-card-atl', text: 'role-text-atl', tierLabel: 'Asst. Team Lead' };
  }
  if (d.includes('trainee') || d.includes('intern')) {
    return { badge: 'role-badge-trainee', avatar: 'role-avatar-trainee', card: 'role-card-trainee', text: 'role-text-trainee', tierLabel: 'Trainee' };
  }
  if (d.includes('senior') || d.includes('sr.') || d.includes('sr ')) {
    return { badge: 'role-badge-senior', avatar: 'role-avatar-senior', card: 'role-card-senior', text: 'role-text-senior', tierLabel: 'Senior Executive' };
  }
  if (d.includes('executive') || d.includes('excutive') || d.includes('exicutive') || d.includes('commerce')) {
    return { badge: 'role-badge-exec', avatar: 'role-avatar-exec', card: 'role-card-exec', text: 'role-text-exec', tierLabel: 'Executive' };
  }
  return { badge: 'role-badge-default', avatar: '', card: '', text: 'role-text-default', tierLabel: 'Member' };
}

function initials(name = '') {
  return (name || 'U')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(p => p[0]?.toUpperCase() || '')
    .join('');
}

function groupByBrand(list = []) {
  const map = new Map();
  list.forEach((a, idx) => {
    const label = (a?.accountName || '').trim() || 'Untagged';
    const key = (a?.accountName || '').trim().toLowerCase();
    if (!map.has(key)) map.set(key, { key, label, items: [] });
    map.get(key).items.push({ ...a, _idx: idx });
  });
  return Array.from(map.values());
}

export default function AccountManagers({ employees = [], onReload, readOnly = false }) {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all'); // all | ecommerce | quickcommerce | unassigned
  const [viewMode, setViewMode] = useState('hierarchy'); // table | hierarchy
  const [isLive, setIsLive] = useState(false);
  const [liveBusy, setLiveBusy] = useState(false);

  const [editing, setEditing] = useState(null);
  const [draftAccounts, setDraftAccounts] = useState([]);
  const [draftDesignation, setDraftDesignation] = useState('');
  const [acctCustomDesig, setAcctCustomDesig] = useState(false);
  const [draftManagerName, setDraftManagerName] = useState('');
  const [customManagerInput, setCustomManagerInput] = useState(false);
  const [brandInput, setBrandInput] = useState('');
  const [pickedEcom, setPickedEcom] = useState([]);
  const [pickedQcom, setPickedQcom] = useState([]);
  const [pickedSocial, setPickedSocial] = useState([]);
  const [otherInput, setOtherInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [collapsedIds, setCollapsedIds] = useState({});

  useEffect(() => {
    if (readOnly) return;
    api.get('/admin/account-managers/live')
      .then(({ data }) => setIsLive(!!data.isLive))
      .catch(() => {});
  }, [readOnly]);

  useEffect(() => {
    if (!editing) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = e => {
      if (e.key === 'Escape' && !saving) setEditing(null);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [editing, saving]);

  async function toggleLive() {
    setLiveBusy(true);
    try {
      const next = !isLive;
      const { data } = await api.patch('/admin/account-managers/live', { isLive: next });
      setIsLive(!!data.isLive);
      toast?.success(
        data.isLive
          ? 'Account Managers table is now LIVE for all employees (read-only).'
          : 'Account Managers table is now hidden from employees.'
      );
    } catch (err) {
      toast?.error(err.response?.data?.message || 'Could not update visibility.');
    } finally {
      setLiveBusy(false);
    }
  }

  const stats = useMemo(() => {
    let brandCount = 0;
    let ecomCount = 0;
    let qcomCount = 0;
    let unassigned = 0;
    for (const emp of employees) {
      const list = emp.managedAccounts || [];
      if (list.length === 0) unassigned += 1;
      brandCount += groupByBrand(list).length;
      ecomCount += list.filter(a => a.category === 'ecommerce').length;
      qcomCount += list.filter(a => a.category === 'quickcommerce').length;
    }
    return { managers: employees.length, brandCount, ecomCount, qcomCount, unassigned };
  }, [employees]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees
      .filter(emp => {
        const list = emp.managedAccounts || [];
        if (catFilter === 'ecommerce' && !list.some(a => a.category === 'ecommerce')) return false;
        if (catFilter === 'quickcommerce' && !list.some(a => a.category === 'quickcommerce')) return false;
        if (catFilter === 'unassigned' && list.length > 0) return false;
        if (!q) return true;
        return (
          emp.name?.toLowerCase().includes(q) ||
          emp.designation?.toLowerCase().includes(q) ||
          emp.department?.toLowerCase().includes(q) ||
          list.some(a =>
            a.name?.toLowerCase().includes(q) ||
            a.accountName?.toLowerCase().includes(q)
          )
        );
      })
      .sort((a, b) =>
        (a.role === 'admin' ? 0 : 1) - (b.role === 'admin' ? 0 : 1) ||
        getDesignationRank(a.designation, a.role) - getDesignationRank(b.designation, b.role) ||
        (a.name || '').localeCompare(b.name || '')
      );
  }, [employees, search, catFilter]);

  const empMap = useMemo(() => {
    const m = new Map();
    for (const e of employees) m.set(String(e._id), e);
    return m;
  }, [employees]);

  const empNameMap = useMemo(() => {
    const m = new Map();
    for (const e of employees) {
      if (e.name) m.set(e.name.trim().toLowerCase(), e);
    }
    return m;
  }, [employees]);

  function getManagerLabel(emp) {
    if (emp.manager && empMap.has(String(emp.manager))) {
      return empMap.get(String(emp.manager)).name;
    }
    return (emp.managerName || '').trim();
  }

  function resolveParentId(emp) {
    const selfId = String(emp._id);
    if (emp.manager) {
      const mId = String(emp.manager);
      if (mId !== selfId && empMap.has(mId)) return mId;
    }
    const nm = (emp.managerName || '').trim().toLowerCase();
    if (nm && empNameMap.has(nm)) {
      const foundId = String(empNameMap.get(nm)._id);
      if (foundId !== selfId) return foundId;
    }
    return '';
  }

  const hierarchyTree = useMemo(() => {
    const allowedIds = new Set(filtered.map(e => String(e._id)));
    const childrenMap = new Map();
    for (const emp of employees) {
      const pId = resolveParentId(emp);
      if (!pId) continue;
      if (!childrenMap.has(pId)) childrenMap.set(pId, []);
      childrenMap.get(pId).push(emp);
    }

    const sortMembers = list =>
      list.slice().sort((a, b) =>
        (a.role === 'admin' ? 0 : 1) - (b.role === 'admin' ? 0 : 1) ||
        getDesignationRank(a.designation, a.role) - getDesignationRank(b.designation, b.role) ||
        (a.name || '').localeCompare(b.name || '')
      );

    for (const [k, arr] of childrenMap.entries()) {
      childrenMap.set(k, sortMembers(arr));
    }

    function countDescendants(empId, visited = new Set()) {
      const key = String(empId);
      if (visited.has(key)) return 0;
      const nextVisited = new Set(visited);
      nextVisited.add(key);
      const kids = childrenMap.get(key) || [];
      let total = kids.length;
      for (const k of kids) total += countDescendants(k._id, nextVisited);
      return total;
    }

    function hasVisibleSubtree(empId, visited = new Set()) {
      const key = String(empId);
      if (allowedIds.has(key)) return true;
      if (visited.has(key)) return false;
      const nextVisited = new Set(visited);
      nextVisited.add(key);
      return (childrenMap.get(key) || []).some(ch => hasVisibleSubtree(ch._id, nextVisited));
    }

    const roots = sortMembers(
      employees.filter(emp => !resolveParentId(emp) && hasVisibleSubtree(emp._id))
    );

    return { roots, childrenMap, allowedIds, countDescendants, hasVisibleSubtree };
  }, [employees, empMap, empNameMap, filtered]);

  function toggleNodeCollapse(empId) {
    const key = String(empId);
    setCollapsedIds(prev => ({ ...prev, [key]: !prev[key] }));
  }

  function collapseAllHierarchy(collapse) {
    if (!collapse) {
      setCollapsedIds({});
      return;
    }
    const next = {};
    for (const [k, arr] of hierarchyTree.childrenMap.entries()) {
      if (arr.length > 0) next[k] = true;
    }
    setCollapsedIds(next);
  }

  const groupedDraft = useMemo(() => groupByBrand(draftAccounts), [draftAccounts]);

  function openManage(emp) {
    if (readOnly) return;
    const existing = (emp.managedAccounts || []).map(a => ({
      accountName: a.accountName || '',
      name: a.name,
      category: a.category || 'ecommerce',
    }));
    const desigVal = emp.designation || '';
    const mgrLabel = getManagerLabel(emp);
    const knownLeaderNames = employees.map(e => (e.name || '').trim().toLowerCase());
    setEditing(emp);
    setDraftAccounts(existing);
    setDraftDesignation(desigVal);
    setAcctCustomDesig(Boolean(desigVal && !DESIGNATION_OPTIONS.includes(desigVal)));
    setDraftManagerName(mgrLabel);
    setCustomManagerInput(Boolean(mgrLabel && !knownLeaderNames.includes(mgrLabel.toLowerCase())));
    setBrandInput('');
    setPickedEcom([]);
    setPickedQcom([]);
    setPickedSocial([]);
    setOtherInput('');
  }

  function togglePick(list, setList, value) {
    setList(prev => (prev.includes(value) ? prev.filter(x => x !== value) : [...prev, value]));
  }

  function handleAddBrandAccount(e) {
    e.preventDefault();
    const brand = brandInput.trim();
    if (!brand) {
      toast?.warning('Please type an account / brand name first.');
      return;
    }

    const toAdd = [
      ...pickedEcom.map(name => ({ accountName: brand, name, category: 'ecommerce' })),
      ...pickedQcom.map(name => ({ accountName: brand, name, category: 'quickcommerce' })),
      ...pickedSocial.map(name => ({ accountName: brand, name, category: 'other' })),
    ];
    const otherClean = otherInput.trim();
    if (otherClean) {
      toAdd.push({ accountName: brand, name: otherClean, category: 'other' });
    }

    if (toAdd.length === 0) {
      toast?.warning('Select at least one channel (Amazon, Flipkart, Blinkit, Zepto, etc.).');
      return;
    }

    setDraftAccounts(prev => {
      const next = [...prev];
      for (const item of toAdd) {
        const exists = next.some(
          a =>
            (a.accountName || '').toLowerCase() === item.accountName.toLowerCase() &&
            a.category === item.category &&
            a.name.toLowerCase() === item.name.toLowerCase()
        );
        if (!exists) next.push(item);
      }
      return next;
    });

    toast?.success(`Added "${brand}" (${toAdd.length} channel${toAdd.length === 1 ? '' : 's'}).`);
    setBrandInput('');
    setPickedEcom([]);
    setPickedQcom([]);
    setPickedSocial([]);
    setOtherInput('');
  }

  function removeDraftAccount(index) {
    setDraftAccounts(list => list.filter((_, i) => i !== index));
  }

  function removeBrandGroup(brandKey) {
    setDraftAccounts(list => list.filter(a => (a.accountName || '').trim().toLowerCase() !== brandKey));
  }

  function editBrandGroup(group) {
    setBrandInput(group.label === 'Untagged' ? '' : group.label);
    setPickedEcom(group.items.filter(a => a.category === 'ecommerce').map(a => a.name));
    setPickedQcom(group.items.filter(a => a.category === 'quickcommerce').map(a => a.name));
    const socialNames = group.items.filter(a => a.category === 'other').map(a => a.name);
    setPickedSocial(socialNames.filter(n => SOCIAL_PRESETS.some(sp => sp.toLowerCase() === n.toLowerCase())));
    const customOther = socialNames.find(n => !SOCIAL_PRESETS.some(sp => sp.toLowerCase() === n.toLowerCase()));
    setOtherInput(customOther || '');
    toast?.info(`Loaded "${group.label}" — toggle channels and click Add.`);
  }

  async function saveAccounts() {
    if (!editing || readOnly) return;
    setSaving(true);
    try {
      await api.patch(`/admin/employees/${editing._id}/accounts`, {
        accounts: draftAccounts,
        designation: draftDesignation,
        managerName: draftManagerName,
      });
      toast?.success(`Saved accounts & team role for ${editing.name}.`);
      setEditing(null);
      await onReload?.();
    } catch (err) {
      toast?.error(err.response?.data?.message || 'Could not save accounts.');
    } finally {
      setSaving(false);
    }
  }

  function exportCsv() {
    if (!filtered.length) {
      toast?.warning('No account manager rows to export.');
      return;
    }
    const columns = [
      { header: 'Employee', width: 24, bold: true },
      { header: 'Account / Brand Name', width: 26, bold: true },
      { header: 'E-Commerce Channels', width: 32 },
      { header: 'Quick Commerce Channels', width: 32 },
      { header: 'Other Channels', width: 24 },
    ];
    const rows = [];
    for (const emp of filtered) {
      const groups = groupByBrand(emp.managedAccounts || []);
      if (groups.length === 0) {
        rows.push([emp.name || '', '', '', '', '']);
      } else {
        for (const g of groups) {
          rows.push([
            emp.name || '',
            g.label === 'Untagged' ? '' : g.label,
            g.items.filter(a => a.category === 'ecommerce').map(a => a.name).join(' | '),
            g.items.filter(a => a.category === 'quickcommerce').map(a => a.name).join(' | '),
            g.items.filter(a => a.category === 'other').map(a => a.name).join(' | '),
          ]);
        }
      }
    }
    exportStyledTableWorkbook({
      filename: 'account-managers.xlsx',
      sheetName: 'Account Managers',
      title: 'EEZYLIFE SYSTEMS · ACCOUNT MANAGERS DIRECTORY',
      subtitle: `Exported: ${new Date().toLocaleString('en-IN')}  |  Rows: ${rows.length}`,
      columns,
      rows,
    });
    toast?.success('Downloaded account-managers.xlsx');
  }

  const pendingPickCount = pickedEcom.length + pickedQcom.length + pickedSocial.length + (otherInput.trim() ? 1 : 0);

  function renderHierarchyNode(node, depth = 0, parentName = '', visited = new Set()) {
    const nodeId = String(node._id);
    if (visited.has(nodeId)) return null;
    const nextVisited = new Set(visited);
    nextVisited.add(nodeId);

    const isLeader = depth === 0;
    const isAdminUser = node.role === 'admin';
    const theme = getRoleTheme(node.designation, node.role);
    const groups = groupByBrand(node.managedAccounts || []);
    const allDirect = hierarchyTree.childrenMap.get(nodeId) || [];
    const directVisible = allDirect.filter(ch => hierarchyTree.hasVisibleSubtree(ch._id, nextVisited));
    const totalTeam = hierarchyTree.countDescendants(nodeId);
    const isCollapsed = !!collapsedIds[nodeId];

    return (
      <div
        key={nodeId}
        className={isLeader ? `panel team-tree-card ${theme.card}${isAdminUser ? ' is-admin-node' : ''}` : `team-member-card ${theme.card}${isAdminUser ? ' is-admin-node' : ''}`}
      >
        <div className={isLeader ? 'team-leader-row' : 'team-member-head'}>
          <div className="emp-cell-user" style={{ flex: 1, minWidth: 180 }}>
            <span
              className={`emp-avatar ${theme.avatar}`}
              style={isLeader ? undefined : { width: 34, height: 34, fontSize: 12 }}
            >
              {initials(node.name)}
            </span>
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                <strong className={isAdminUser ? 'emp-name-admin' : ''} style={{ fontSize: isLeader ? 15.5 : 14, color: '#2e1a2e' }}>
                  {node.name}
                </strong>
                {isAdminUser && <span className="badge role-admin-pill">ADMIN</span>}
                {node.designation && <span className={`badge ${theme.badge}`}>{node.designation}</span>}
                {directVisible.length > 0 && (
                  <span className="badge info" title={`${directVisible.length} direct reports · ${totalTeam} total under`}>
                    {directVisible.length} direct{totalTeam > directVisible.length ? ` · ${totalTeam} team` : ''}
                  </span>
                )}
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 3 }}>
                Tier {depth + 1} · {theme.tierLabel}
                {parentName ? ` · Reports to ${parentName}` : (getManagerLabel(node) ? ` · Reports to ${getManagerLabel(node)}` : ' · Top Level')}
                {` · ${groups.length} brand${groups.length === 1 ? '' : 's'}`}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
            {directVisible.length > 0 && (
              <button
                type="button"
                className="btn btn-sm team-collapse-btn"
                onClick={() => toggleNodeCollapse(nodeId)}
                aria-expanded={!isCollapsed}
                title={isCollapsed ? `Expand ${node.name}'s team` : `Collapse ${node.name}'s team`}
              >
                {isCollapsed ? `▸ Show ${directVisible.length}` : '▾ Collapse'}
              </button>
            )}
            {!readOnly && (
              <button type="button" className={`btn btn-sm ${isLeader ? 'btn-brand' : ''}`} onClick={() => openManage(node)}>
                <IconEdit size={isLeader ? 13 : 12} />
                Manage
              </button>
            )}
          </div>
        </div>

        {groups.length > 0 ? (
          <div className="team-brand-strip" style={!isLeader ? { paddingLeft: 0, borderTop: '1px dashed #e2cde3', paddingTop: 10 } : undefined}>
            {groups.map(g => (
              <div key={g.key || 'untagged'} className="team-brand-chip-row acct-brand-card">
                <span className={`badge ${g.label === 'Untagged' ? 'acct-other' : 'acct-name-pill'}`}>{g.label}</span>
                <div className="acct-pill-list">
                  {g.items.map((a, i) => (
                    <span key={`${a.name}-${i}`} className={`badge ${CATEGORY_META[a.category]?.cls || 'acct-other'}`}>
                      {a.name}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <span className="acct-none" style={{ fontSize: 12, paddingLeft: isLeader ? 48 : 0 }}>
            No brand accounts assigned yet
          </span>
        )}

        {directVisible.length > 0 && !isCollapsed && (
          <div className="team-children">
            {directVisible.map(child => renderHierarchyNode(child, depth + 1, node.name, nextVisited))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="acct-page-wrap">
      {/* Branded Berry Plum Hero matching Seller Hub & Account Audit */}
      <div className="amz-hub-hero">
        <DarkWave />
        <div className="amz-hub-hero-left">
          <div className="amz-hub-badges">
            <span className="amz-hub-badge-main">Eezylife Systems · Team Portfolio</span>
            {!readOnly && (
              <span className={`badge ${isLive ? 'completed' : 'pending'}`} style={{ fontSize: 11 }}>
                {isLive ? '● Live for Employees' : 'Hidden from Employees'}
              </span>
            )}
            {readOnly && <span className="badge info">Read Only</span>}
          </div>
          <h1>Account Managers</h1>
          <p>
            {readOnly
              ? 'View assigned brand portfolios across Ecommerce, Quick Commerce & Social channels.'
              : 'Assign brand accounts & marketplace channels under each leader and click Go Live to publish team visibility.'}
          </p>
        </div>

        <div className="amz-hub-hero-actions">
          {!readOnly && (
            <button
              type="button"
              className={`btn btn-sm ${isLive ? 'btn-danger' : 'btn-live'}`}
              onClick={toggleLive}
              disabled={liveBusy}
            >
              <span className={`live-dot${isLive ? ' on' : ''}`} />
              {liveBusy ? 'Updating…' : isLive ? 'Hide from employees' : 'Go Live for employees'}
            </button>
          )}
          <button type="button" className="btn btn-sm aa-hero-btn" onClick={exportCsv} disabled={filtered.length === 0}>
            <IconDownload size={14} />
            Export Excel
          </button>
        </div>
      </div>

      <div className="stat-grid acct-stat-grid" style={{ marginBottom: 0 }}>
        <button type="button" className={`stat-card stat-card-btn${catFilter === 'all' ? ' is-active-stat' : ''}`} onClick={() => setCatFilter('all')}>
          <div className="stat-label">Registered Members</div>
          <div className="stat-value">{stats.managers}</div>
        </button>
        <div className="stat-card">
          <div className="stat-label">Brand Accounts</div>
          <div className="stat-value" style={{ color: '#563054' }}>{stats.brandCount}</div>
        </div>
        <button type="button" className={`stat-card stat-card-btn${catFilter === 'ecommerce' ? ' is-active-stat' : ''}`} onClick={() => setCatFilter(c => (c === 'ecommerce' ? 'all' : 'ecommerce'))}>
          <div className="stat-label">Ecommerce Channels</div>
          <div className="stat-value" style={{ color: '#1d4ed8' }}>{stats.ecomCount}</div>
        </button>
        <button type="button" className={`stat-card stat-card-btn${catFilter === 'quickcommerce' ? ' is-active-stat' : ''}`} onClick={() => setCatFilter(c => (c === 'quickcommerce' ? 'all' : 'quickcommerce'))}>
          <div className="stat-label">Quick Commerce</div>
          <div className="stat-value" style={{ color: '#047857' }}>{stats.qcomCount}</div>
        </button>
      </div>

      <div className="emp-table-toolbar">
        <div className="emp-search-box">
          <IconSearch size={15} />
          <input
            type="search"
            placeholder="Search employee, account name (e.g. Sujata), Amazon, Blinkit…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <div className="view-toggle-group" role="tablist" aria-label="View mode">
            <button
              type="button"
              className={`view-toggle-btn${viewMode === 'hierarchy' ? ' active' : ''}`}
              onClick={() => setViewMode('hierarchy')}
            >
              Team Hierarchy
            </button>
            <button
              type="button"
              className={`view-toggle-btn${viewMode === 'table' ? ' active' : ''}`}
              onClick={() => setViewMode('table')}
            >
              Table View
            </button>
          </div>
          <div className="chip-row" style={{ marginBottom: 0 }}>
            {[
              { key: 'all', label: 'All' },
              { key: 'ecommerce', label: 'Ecommerce' },
              { key: 'quickcommerce', label: 'Quick Commerce' },
              { key: 'unassigned', label: 'Unassigned' },
            ].map(f => (
              <button
                key={f.key}
                type="button"
                className={`chip${catFilter === f.key ? ' active' : ''}`}
                onClick={() => setCatFilter(f.key)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {viewMode === 'hierarchy' ? (
        <div className="team-tree-list">
          {hierarchyTree.roots.length > 0 && (
            <div className="team-hierarchy-bar">
              <div className="team-hierarchy-summary">
                <span><strong>{hierarchyTree.roots.length}</strong> Top Leader{hierarchyTree.roots.length === 1 ? '' : 's'}</span>
                <span>·</span>
                <span><strong>{filtered.length}</strong> Shown Members</span>
                <span>·</span>
                <span className="team-hierarchy-hint">Sorted Admin / Director → Manager → TL → ATL → Senior → Exec → Trainee</span>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button type="button" className="btn btn-sm" onClick={() => collapseAllHierarchy(false)}>
                  Expand All
                </button>
                <button type="button" className="btn btn-sm" onClick={() => collapseAllHierarchy(true)}>
                  Collapse All
                </button>
              </div>
            </div>
          )}
          {hierarchyTree.roots.length === 0 ? (
            <div className="empty-state">
              <h3>No matching team members</h3>
              <p>Try resetting your search or category filter.</p>
            </div>
          ) : (
            hierarchyTree.roots.map(leader => renderHierarchyNode(leader, 0, '', new Set()))
          )}
        </div>
      ) : (
      <div className="table-wrap emp-table-enhanced acct-table-wrap">
        <table className="acct-grouped-table">
          <thead>
            <tr>
              <th>Employee</th>
              <th>Account Name</th>
              <th>Ecommerce</th>
              <th>Quick Commerce</th>
              <th>Other</th>
              {!readOnly && <th>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={readOnly ? 5 : 6} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 32 }}>
                  No matching account managers found.
                </td>
              </tr>
            ) : (
              filtered.map(emp => {
                const groups = groupByBrand(emp.managedAccounts || []);
                const rowCount = Math.max(1, groups.length);
                return (
                  <Fragment key={emp._id}>
                    {groups.length === 0 ? (
                      <tr className="acct-group-start">
                        <td className="acct-emp-cell" data-label="Employee">
                          <div className="emp-cell-user">
                            <div>
                              <strong style={{ color: '#2e1a2e' }}>{emp.name}</strong>
                              {emp.designation && (
                                <div className={`role-text ${getRoleTheme(emp.designation).text}`} style={{ fontSize: 11.5, fontWeight: 700, marginTop: 2 }}>
                                  {emp.designation}
                                </div>
                              )}
                              {getManagerLabel(emp) && (
                                <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                                  ↳ Under {getManagerLabel(emp)}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td data-label="Account Name"><span className="acct-none">—</span></td>
                        <td data-label="Ecommerce"><span className="acct-none">—</span></td>
                        <td data-label="Quick Commerce"><span className="acct-none">—</span></td>
                        <td data-label="Other"><span className="acct-none">—</span></td>
                        {!readOnly && (
                          <td className="acct-action-cell" data-label="Actions">
                            <button type="button" className="btn btn-sm btn-brand" onClick={() => openManage(emp)}>
                              <IconEdit size={13} />
                              Manage
                            </button>
                          </td>
                        )}
                      </tr>
                    ) : (
                      groups.map((g, gi) => {
                        const ecom = g.items.filter(a => a.category === 'ecommerce');
                        const qcom = g.items.filter(a => a.category === 'quickcommerce');
                        const other = g.items.filter(a => a.category === 'other');
                        return (
                          <tr
                            key={`${emp._id}-${g.key || 'untagged'}-${gi}`}
                            className={gi === 0 ? 'acct-group-start' : 'acct-group-cont'}
                          >
                            {gi === 0 && (
                              <td rowSpan={rowCount} className="acct-emp-cell" data-label="Employee">
                                <div className="emp-cell-user">
                                  <div>
                                    <strong style={{ color: '#2e1a2e' }}>{emp.name}</strong>
                                    {emp.designation && (
                                      <div className={getRoleTheme(emp.designation).text} style={{ fontSize: 11.5, fontWeight: 700, marginTop: 2 }}>
                                        {emp.designation}
                                      </div>
                                    )}
                                    {getManagerLabel(emp) && (
                                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                                        ↳ Under {getManagerLabel(emp)}
                                      </div>
                                    )}
                                    <div style={{ fontSize: 11.5, color: '#6b4c69', fontWeight: 600, marginTop: 2 }}>
                                      {groups.length} account{groups.length === 1 ? '' : 's'}
                                    </div>
                                  </div>
                                </div>
                              </td>
                            )}
                            <td data-label="Account Name">
                              <span className={`badge ${g.label === 'Untagged' ? 'acct-other' : 'acct-name-pill'}`}>
                                {g.label}
                              </span>
                            </td>
                            <td data-label="Ecommerce">
                              {ecom.length === 0 ? (
                                <span className="acct-none">—</span>
                              ) : (
                                <div className="acct-pill-list">
                                  {ecom.map((a, i) => (
                                    <span key={`${a.name}-${i}`} className="badge acct-ecom">{a.name}</span>
                                  ))}
                                </div>
                              )}
                            </td>
                            <td data-label="Quick Commerce">
                              {qcom.length === 0 ? (
                                <span className="acct-none">—</span>
                              ) : (
                                <div className="acct-pill-list">
                                  {qcom.map((a, i) => (
                                    <span key={`${a.name}-${i}`} className="badge acct-qcom">{a.name}</span>
                                  ))}
                                </div>
                              )}
                            </td>
                            <td data-label="Other">
                              {other.length === 0 ? (
                                <span className="acct-none">—</span>
                              ) : (
                                <div className="acct-pill-list">
                                  {other.map((a, i) => (
                                    <span key={`${a.name}-${i}`} className="badge acct-other">{a.name}</span>
                                  ))}
                                </div>
                              )}
                            </td>
                            {!readOnly && gi === 0 && (
                              <td rowSpan={rowCount} className="acct-action-cell" data-label="Actions">
                                <button type="button" className="btn btn-sm btn-brand" onClick={() => openManage(emp)}>
                                  <IconEdit size={13} />
                                  Manage
                                </button>
                              </td>
                            )}
                          </tr>
                        );
                      })
                    )}
                  </Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      )}

      {!readOnly && editing && createPortal(
        <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget && !saving) setEditing(null); }}>
          <div
            className="modal-card modal-structured"
            style={{ maxWidth: 590 }}
            role="dialog"
            aria-modal="true"
            onClick={e => e.stopPropagation()}
          >
            <div className="modal-head">
              <div>
                <h2>Manage Accounts · {editing.name}</h2>
                <p className="page-subtitle">Each brand appears as its own row under {editing.name}.</p>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setEditing(null)}
                disabled={saving}
                aria-label="Close modal"
              >
                <IconX size={16} />
              </button>
            </div>

            <div className="modal-body" style={{ display: 'grid', gap: 16 }}>
              <div className="form-row-2">
                <div className="field">
                  <label>Designation / Role Title</label>
                  <CustomSelect
                    value={acctCustomDesig ? '__custom__' : (draftDesignation || '')}
                    placeholder="Select role…"
                    ariaLabel="Designation role title"
                    onChange={val => {
                      if (val === '__custom__') {
                        setAcctCustomDesig(true);
                      } else {
                        setAcctCustomDesig(false);
                        setDraftDesignation(val);
                      }
                    }}
                    options={[
                      ...DESIGNATION_OPTIONS.map(d => ({ value: d, label: d })),
                      { value: '__custom__', label: 'Custom role…' },
                    ]}
                  />
                  {acctCustomDesig && (
                    <input
                      id="acct-designation"
                      type="text"
                      style={{ marginTop: 6 }}
                      placeholder="Type role title…"
                      value={draftDesignation}
                      onChange={e => setDraftDesignation(e.target.value)}
                    />
                  )}
                </div>

                <div className="field">
                  <label>Reports to (TL / Manager)</label>
                  <CustomSelect
                    value={customManagerInput ? '__custom__' : (draftManagerName || '')}
                    placeholder="Top Level (No Manager)"
                    ariaLabel="Reports to manager"
                    onChange={val => {
                      if (val === '__custom__') {
                        setCustomManagerInput(true);
                      } else {
                        setCustomManagerInput(false);
                        setDraftManagerName(val);
                      }
                    }}
                    options={[
                      { value: '', label: 'Top Level (No Manager)' },
                      ...employees
                        .filter(e => String(e._id) !== String(editing._id))
                        .slice()
                        .sort((a, b) =>
                          (a.role === 'admin' ? 0 : 1) - (b.role === 'admin' ? 0 : 1) ||
                          getDesignationRank(a.designation, a.role) - getDesignationRank(b.designation, b.role) ||
                          (a.name || '').localeCompare(b.name || '')
                        )
                        .map(e => ({
                          value: e.name,
                          label: `${e.name}${e.designation ? ` (${e.designation})` : ''}`,
                        })),
                      { value: '__custom__', label: 'Custom manager name…' },
                    ]}
                  />
                  {customManagerInput && (
                    <input
                      id="acct-manager"
                      type="text"
                      style={{ marginTop: 6 }}
                      placeholder="Type manager name…"
                      value={draftManagerName}
                      onChange={e => setDraftManagerName(e.target.value)}
                    />
                  )}
                </div>
              </div>

              <form className="acct-builder-box" onSubmit={handleAddBrandAccount}>
                <div className="field">
                  <label htmlFor="acct-brand-name">1. Account / Brand Name</label>
                  <input
                    id="acct-brand-name"
                    placeholder="Enter brand or account name"
                    value={brandInput}
                    onChange={e => setBrandInput(e.target.value)}
                  />
                </div>

                <div>
                  <div className="acct-preset-label" style={{ marginBottom: 6 }}>
                    2. Select Ecommerce channels
                  </div>
                  <div className="acct-toggle-row">
                    {ECOM_PRESETS.map(p => {
                      const on = pickedEcom.includes(p);
                      return (
                        <button
                          key={p}
                          type="button"
                          className={`acct-toggle-chip ecom${on ? ' selected' : ''}`}
                          onClick={() => togglePick(pickedEcom, setPickedEcom, p)}
                        >
                          {on ? '✓ ' : '+ '}{p}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="acct-preset-label" style={{ marginBottom: 6 }}>
                    Select Quick Commerce channels
                  </div>
                  <div className="acct-toggle-row">
                    {QCOM_PRESETS.map(p => {
                      const on = pickedQcom.includes(p);
                      return (
                        <button
                          key={p}
                          type="button"
                          className={`acct-toggle-chip qcom${on ? ' selected' : ''}`}
                          onClick={() => togglePick(pickedQcom, setPickedQcom, p)}
                        >
                          {on ? '✓ ' : '+ '}{p}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="acct-preset-label" style={{ marginBottom: 6 }}>
                    Select Social Media channels (multi-select)
                  </div>
                  <div className="acct-toggle-row">
                    {SOCIAL_PRESETS.map(p => {
                      const on = pickedSocial.includes(p);
                      return (
                        <button
                          key={p}
                          type="button"
                          className={`acct-toggle-chip${on ? ' selected' : ''}`}
                          onClick={() => togglePick(pickedSocial, setPickedSocial, p)}
                        >
                          {on ? '✓ ' : '+ '}{p}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="acct-add-bottom">
                  <input
                    placeholder="Other channel (optional)"
                    value={otherInput}
                    onChange={e => setOtherInput(e.target.value)}
                  />
                  <button type="submit" className="btn btn-primary btn-sm">
                    + Add account{pendingPickCount > 0 ? ` (${pendingPickCount})` : ''}
                  </button>
                </div>
              </form>

              <div className="acct-assigned-box">
                <div className="acct-preset-label" style={{ marginBottom: 8 }}>
                  Accounts under {editing.name} ({groupedDraft.length} row{groupedDraft.length === 1 ? '' : 's'})
                </div>
                {draftAccounts.length === 0 ? (
                  <p className="page-subtitle">No accounts added yet. Use steps 1 & 2 above to add your first account.</p>
                ) : (
                  <div className="acct-group-list">
                    {groupedDraft.map(group => (
                      <div key={group.key || 'untagged'} className="acct-group-card">
                        <div className="acct-group-head">
                          <span className="badge acct-name-pill">{group.label}</span>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              style={{ padding: '2px 7px', fontSize: 11.5, color: 'var(--brand)' }}
                              onClick={() => editBrandGroup(group)}
                            >
                              + Edit / add more
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm audit-del-btn"
                              style={{ padding: '2px 6px', fontSize: 11.5 }}
                              onClick={() => removeBrandGroup(group.key)}
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                        <div className="acct-pill-list">
                          {group.items.map(a => (
                            <span
                              key={`${a.accountName}-${a.category}-${a.name}-${a._idx}`}
                              className={`badge acct-pill-edit ${CATEGORY_META[a.category]?.cls || 'acct-other'}`}
                            >
                              {a.name}
                              <span style={{ opacity: 0.65, fontSize: 10 }}>· {CATEGORY_META[a.category]?.label}</span>
                              <button
                                type="button"
                                className="acct-pill-rm"
                                onClick={() => removeDraftAccount(a._idx)}
                                aria-label={`Remove ${a.name}`}
                              >
                                ×
                              </button>
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="modal-foot confirm-actions">
              <button type="button" className="btn" onClick={() => setEditing(null)} disabled={saving}>
                Cancel
              </button>
              <button type="button" className="btn btn-brand" onClick={saveAccounts} disabled={saving}>
                {saving ? 'Saving…' : 'Save changes'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
