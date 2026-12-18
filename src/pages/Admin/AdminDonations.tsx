import { useState, useEffect, useCallback } from 'react';
import { Heart, TrendingUp, Clock } from 'lucide-react';
import { adminApi } from '../../api/adminApi';
import type { DonationResponseDto } from '../../types';
import toast from 'react-hot-toast';
import { formatDate as lagosFormatDate } from '../../utils/dates';
import { getErrorMessage } from '../../utils/apiError';
import { Check } from 'lucide-react';
import {
  AdminEmpty, AdminHeader, AdminList, AdminListItem, AdminListSkeleton, AdminNote, AdminPage, AdminPager, AdminToolbar,
  FilterSelect, StatCard, StatGrid, StatusTag,
} from '../../components/admin/AdminUI';

const STATUS_OPTIONS   = ['', 'Completed', 'Pending', 'Failed'];
const METHOD_OPTIONS   = ['', 'Paystack', 'Flutterwave'];
const CURRENCY_OPTIONS = ['', 'NGN', 'USD', 'GBP', 'EUR', 'GHS', 'KES'];

const DONATION_TYPES = [
  '', 'Tithe & Offering', 'Building Projects',
  'Children Ministry', 'Global & Community Outreach', 'Event', 'General'
];

const AdminDonations = () => {


  const [donations, setDonations]     = useState<DonationResponseDto[]>([]);
  const [totalCount, setTotalCount]   = useState(0);
  const [isLoading, setIsLoading]     = useState(true);
  const [search, setSearch]           = useState('');
  const [filterStatus, setFilterStatus]     = useState('');
  const [filterMethod, setFilterMethod]     = useState('');
  const [filterCurrency, setFilterCurrency] = useState('');
  const [filterType, setFilterType]         = useState('');
  const [pageNumber, setPageNumber]   = useState(1);
  const pageSize = 10;

  const [summary, setSummary] = useState({
    totalAmountReceived: 0,
    completedDonations: 0,
    pendingDonations: 0,
  });

  const fetchDonations = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await adminApi.getDonations({
        donorName:     search || undefined,
        status:        filterStatus   || undefined,
        paymentMethod: filterMethod   || undefined,
        currency:      filterCurrency || undefined,
        donationType:  filterType     || undefined,
        pageNumber,
        pageSize,
      });
      if (res.data.isSuccess && res.data.data) {
        const payload = res.data.data as unknown as {
          items: DonationResponseDto[];
          totalCount: number;
          pageNumber: number;
          pageSize: number;
          summary?: typeof summary;
        };
        setDonations(payload.items ?? []);
        setTotalCount(payload.totalCount ?? 0);
      }
    } catch (err) { toast.error(getErrorMessage(err, 'Failed to load donations')); }
    finally { setIsLoading(false); }
  }, [search, filterStatus, filterMethod, filterCurrency, filterType, pageNumber]);

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        // The donations' own stats (the dashboard no longer reports donations, ADM-002).
        const res = await adminApi.getDonationStats();
        if (res.data.isSuccess && res.data.data) {
          setSummary({
            totalAmountReceived: res.data.data.grandTotal,
            completedDonations:  res.data.data.completedCount,
            pendingDonations:    res.data.data.pendingCount,
          });
        }
      } catch { /* silent */ }
    };
    fetchSummary();
  }, []);

  useEffect(() => { fetchDonations(); }, [fetchDonations]);
  useEffect(() => { setPageNumber(1); }, [search, filterStatus, filterMethod, filterCurrency, filterType]);

  const formatDate = (d: string) =>
    lagosFormatDate(d, 'en-US', {
      month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });


  const totalPages = Math.ceil(totalCount / pageSize);

  const TONE: Record<string, 'success' | 'warning' | 'danger'> = { Completed: 'success', Pending: 'warning', Failed: 'danger' };

  return (
    <AdminPage>
      <AdminHeader
        title="Donations"
        count={`${totalCount} ${totalCount === 1 ? 'record' : 'records'}`}
        onRefresh={fetchDonations}
        refreshing={isLoading}
      />

      <AdminNote tone="warning">
        Past records only. Online giving through the website (Paystack and Flutterwave) has been retired. New online giving
        will come through Squad once it is set up.
      </AdminNote>

      <StatGrid className="lg:grid-cols-3">
        <StatCard label="Total received" value={`₦${(summary.totalAmountReceived ?? 0).toLocaleString()}`} icon={TrendingUp} tone="success" />
        <StatCard label="Completed" value={summary.completedDonations ?? 0} icon={Check} />
        <StatCard label="Pending" value={summary.pendingDonations ?? 0} icon={Clock} tone="warning" />
      </StatGrid>

      <AdminToolbar search={{ value: search, onChange: setSearch, placeholder: 'Search by donor name' }}>
        <FilterSelect label="Status" value={filterStatus} onChange={setFilterStatus} options={STATUS_OPTIONS.map((x) => ({ value: x, label: x || 'All statuses' }))} />
        <FilterSelect label="Payment method" value={filterMethod} onChange={setFilterMethod} options={METHOD_OPTIONS.map((m) => ({ value: m, label: m || 'All methods' }))} />
        <FilterSelect label="Type" value={filterType} onChange={setFilterType} options={DONATION_TYPES.map((d) => ({ value: d, label: d || 'All types' }))} />
        <FilterSelect label="Currency" value={filterCurrency} onChange={setFilterCurrency} options={CURRENCY_OPTIONS.map((c) => ({ value: c, label: c || 'All currencies' }))} />
      </AdminToolbar>

      {isLoading ? (
        <AdminListSkeleton />
      ) : donations.length === 0 ? (
        <AdminEmpty icon={Heart} title="No donation records" hint={search || filterStatus || filterMethod || filterType || filterCurrency ? 'Try a different search or filter.' : undefined} />
      ) : (
        <AdminList>
          {donations.map((d) => (
            <AdminListItem
              key={d.id}
              media={<span className="flex size-12 items-center justify-center rounded-full bg-plum-tint text-base font-semibold text-plum">{d.donorName.charAt(0).toUpperCase()}</span>}
              title={
                <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <span>{d.donorName}</span>
                  <span className="text-lg font-bold text-ink tnum">{d.currency} {(d.amount ?? 0).toLocaleString()}</span>
                </span>
              }
              tags={
                <>
                  <StatusTag tone={TONE[d.status] ?? 'neutral'}>{d.status}</StatusTag>
                  <StatusTag>{d.paymentMethod}</StatusTag>
                  {!!d.donationType && <StatusTag tone="accent">{d.donationType}</StatusTag>}
                </>
              }
              meta={[
                <span className="break-all">{d.donorEmail}</span>,
                formatDate(d.createdAt),
                d.transactionReference ? <span className="break-all font-mono text-[0.8125rem]">Ref {d.transactionReference}</span> : null,
              ]}
            />
          ))}
        </AdminList>
      )}

      <AdminPager page={pageNumber} totalPages={totalPages} onChange={setPageNumber} />
    </AdminPage>
  );
};

export default AdminDonations;
