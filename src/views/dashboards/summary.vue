<template>
  <VerticalLayout>
    <!-- Heading -->
    <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3">
      <div>
        <h3 class="mb-1">Dashboard {{ transactionTypeLabel }}</h3>
        <p class="text-muted mb-0">{{ periodLabel }}</p>
      </div>
    </div>

    <b-card no-body class="dashboard-card date-filter-card mb-3">
      <form class="date-filter" @submit.prevent="loadSummary">
        <div class="date-field">
          <label for="dashboard-transaction-type" class="form-label">Tipe transaksi</label>
          <select
            id="dashboard-transaction-type"
            v-model="transactionType"
            class="form-select"
            :disabled="isLoading"
          >
            <option v-for="type in transactionTypes" :key="type.value" :value="type.value">
              {{ type.label }}
            </option>
          </select>
        </div>
        <div class="date-field">
          <label for="dashboard-date-preset" class="form-label">Rentang cepat</label>
          <select
            id="dashboard-date-preset"
            v-model="activePreset"
            class="form-select"
            :disabled="isLoading"
            @change="applySelectedPreset"
          >
            <option value="">Pilih rentang</option>
            <option v-for="preset in datePresets" :key="preset.key" :value="preset.key">
              {{ preset.label }}
            </option>
          </select>
        </div>
        <div class="date-field">
          <label for="dashboard-start-date" class="form-label">Dari tanggal</label>
          <b-form-input
            id="dashboard-start-date"
            v-model="startDate"
            @update:model-value="activePreset = ''"
            type="date"
            :max="endDate || undefined"
            required
          />
        </div>
        <div class="date-field">
          <label for="dashboard-end-date" class="form-label">Sampai tanggal</label>
          <b-form-input
            id="dashboard-end-date"
            v-model="endDate"
            @update:model-value="activePreset = ''"
            type="date"
            :min="startDate || undefined"
            required
          />
        </div>
        <b-button type="submit" variant="primary" :disabled="isLoading || !isDateRangeValid">
          <span v-if="isLoading" class="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true" />
          <Icon v-else icon="solar:filter-bold" class="me-1" />
          {{ isLoading ? "Memuat..." : "Terapkan filter" }}
        </b-button>
      </form>
      <div v-if="hasInvalidDateRange" class="date-filter-error">
        Tanggal mulai harus sebelum atau sama dengan tanggal akhir.
      </div>
    </b-card>

    <b-alert v-if="errorMessage" variant="danger" show class="mb-4 rounded-3">
      {{ errorMessage }}
    </b-alert>

    <!-- Loading -->
    <b-card v-if="isLoading && !data" class="dashboard-card text-center text-muted py-4">
      <span class="spinner-border text-primary mb-3" role="status" />
      <p class="mb-0">Memuat ringkasan dashboard...</p>
    </b-card>

    <template v-else-if="data">
      <!-- Stat cards -->
      <div class="stat-grid mb-3">
        <b-card v-for="c in statCards" :key="c.label" no-body class="dashboard-card stat-card">
          <div class="d-flex justify-content-between align-items-start p-3">
            <div class="stat-icon" :class="c.tone"><Icon :icon="c.icon" /></div>
            <div class="text-end">
              <div class="text-muted">{{ c.label }}</div>
              <div class="stat-value">{{ c.value }}</div>
            </div>
          </div>
          <div class="stat-footer d-flex justify-content-between">
            <span v-html="c.caption" />
            <strong>{{ c.hint }}</strong>
          </div>
        </b-card>
      </div>

      <!-- Gauge + chart + status -->
      <b-card no-body class="dashboard-card mb-3">
        <div class="panel-row">
          <div class="panel text-center">
            <h5 class="section-title text-start mb-3">Keberhasilan</h5>
            <svg viewBox="0 0 190 130" class="gauge-svg">
              <line
                v-for="t in gaugeTicks"
                :key="t.i"
                :x1="t.x1" :y1="t.y1" :x2="t.x2" :y2="t.y2"
                :stroke="t.lit ? '#10b08b' : 'var(--bs-border-color)'"
                :stroke-width="t.lit ? 4.5 : 4"
                :opacity="t.opacity"
                stroke-linecap="round"
              />
            </svg>
            <div class="gauge-value">{{ successRate.toFixed(1).replace(".", ",") }}%</div>
            <div class="fw-semibold mb-3">Transaksi Berhasil</div>
            <div class="d-flex justify-content-around text-muted mb-3">
              <div>Terbayar<strong class="d-block fs-5 text-body">{{ num(m.paid_transactions) }}</strong></div>
              <div>Dibatalkan<strong class="d-block fs-5 text-body">{{ num(m.canceled_transactions) }}</strong></div>
            </div>
          </div>

          <div class="panel">
            <h5 class="section-title mb-3">{{ transactionTypeLabel }} per Hari</h5>
            <div v-if="inactiveWarning" class="warn-banner mb-3">{{ inactiveWarning }}</div>
            <ApexChart :chart="dailyChart" id="dashboard-daily-chart" class="apex-charts" />
          </div>

          <div class="panel">
            <h5 class="section-title mb-3">Status Transaksi</h5>
            <div v-for="s in statusRows" :key="s.key" class="status-row">
              <div class="flex-grow-1">
                <div>{{ s.label }}</div>
                <div class="progress-thin"><i :style="{ width: s.pct + '%', background: s.color }" /></div>
              </div>
              <span>{{ s.pct.toFixed(1).replace(".", ",") }}%</span>
              <small class="text-muted">{{ num(s.count) }}</small>
            </div>
          </div>
        </div>
      </b-card>

      <b-card v-if="typeMetricRows.length" no-body class="dashboard-card mb-3">
        <div class="p-3 pb-2">
          <h5 class="section-title mb-0">Rincian {{ transactionTypeLabel }}</h5>
        </div>
        <div class="type-metric-grid px-3 pb-3">
          <div v-for="metric in typeMetricRows" :key="metric.key" class="type-metric">
            <span class="text-muted">{{ metric.label }}</span>
            <strong>{{ metric.value }}</strong>
          </div>
        </div>
      </b-card>

      <!-- Programs + transactions -->
      <div class="split-grid">
        <b-card no-body class="dashboard-card">
          <div class="p-3 pb-2"><h5 class="section-title mb-0">Item Teratas</h5></div>
          <div class="px-3 pb-2">
            <div v-for="p in programs" :key="p.id" class="program-item">
              <div class="d-flex justify-content-between gap-3 fw-medium">
                <span>{{ p.name }}</span>
                <span class="text-nowrap">{{ rp(p.donation) }}</span>
              </div>
              <small class="text-muted">{{ num(p.count) }} transaksi</small>
              <div class="progress-thin"><i :style="{ width: p.pct + '%', background: '#10b08b' }" /></div>
            </div>
            <p v-if="!programs.length" class="text-muted text-center py-3 mb-0">Belum ada item.</p>
          </div>
        </b-card>

        <b-card no-body class="dashboard-card">
          <div class="p-3 pb-2"><h5 class="section-title mb-0">Transaksi Terbaru</h5></div>
          <div class="table-responsive">
            <table class="table tx-table align-middle mb-0">
              <thead>
                <tr><th>Invoice</th><th>Donatur</th><th>Tanggal</th><th>Total</th><th>Status</th></tr>
              </thead>
              <tbody>
                <tr v-for="t in transactions" :key="t.id">
                  <td class="text-nowrap">{{ t.invoice }}</td>
                  <td class="text-nowrap">{{ t.donor_name }}</td>
                  <td class="text-nowrap">{{ shortDate(t.date) }}</td>
                  <td class="text-nowrap">{{ rp(t.total) }}</td>
                  <td><span class="status-tag" :class="`st-${t.status}`">{{ statusLabel[t.status] ?? t.status }}</span></td>
                </tr>
              </tbody>
            </table>
          </div>
        </b-card>
      </div>
    </template>

    <b-card v-else-if="!isLoading" class="dashboard-card text-center text-muted py-5">
      <Icon icon="solar:clipboard-list-bold-duotone" class="empty-icon mb-2" />
      <h5 class="text-dark">Belum ada ringkasan</h5>
      <p class="mb-0">Data dashboard belum tersedia untuk ditampilkan.</p>
    </b-card>
  </VerticalLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { Icon } from "@iconify/vue";
import type { ApexChartType } from "@/types";
import ApexChart from "@/components/ApexChart.vue";
import VerticalLayout from "@/layouts/VerticalLayout.vue";
import { getDashboardSummary } from "@/services/dashboardService";

type Daily = { date: string; count: number; total: number; pendingTotal: number; canceledTotal: number };
type Tx = { id: number; invoice: string; date: string; status: string; total: number; donor_name: string };
type Program = { id: number; name: string; donation: number; count: number };
type TransactionType = "all" | "donation" | "event" | "qurban" | "zakat" | "dompet_kebaikan" | "dompet_bersama";
type DatePresetKey =
  | "today"
  | "yesterday"
  | "this_week"
  | "last_week"
  | "this_month"
  | "last_month"
  | "last_7_days"
  | "last_30_days";

const transactionTypes: { value: TransactionType; label: string }[] = [
  { value: "all", label: "Semua tipe" },
  { value: "donation", label: "Donasi" },
  { value: "event", label: "Event" },
  { value: "qurban", label: "Qurban" },
  { value: "zakat", label: "Zakat" },
  { value: "dompet_kebaikan", label: "Dompet Kebaikan" },
  { value: "dompet_bersama", label: "Dompet Bersama" },
];

const datePresets: { key: DatePresetKey; label: string }[] = [
  { key: "today", label: "Hari ini" },
  { key: "yesterday", label: "Kemarin" },
  { key: "this_week", label: "Minggu ini" },
  { key: "last_week", label: "Minggu lalu" },
  { key: "this_month", label: "Bulan ini" },
  { key: "last_month", label: "Bulan lalu" },
  { key: "last_7_days", label: "7 hari terakhir" },
  { key: "last_30_days", label: "30 hari terakhir" },
];

const summary = ref<any>(null);
const isLoading = ref(false);
const errorMessage = ref("");
const transactionType = ref<TransactionType>("donation");

const toLocalDateString = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const today = new Date();
const startDate = ref(toLocalDateString(new Date(today.getFullYear(), today.getMonth(), 1)));
const endDate = ref(toLocalDateString(today));
const activePreset = ref<DatePresetKey | "">("this_month");
const isDateRangeValid = computed(
  () => Boolean(startDate.value && endDate.value && startDate.value <= endDate.value),
);
const hasInvalidDateRange = computed(
  () => Boolean(startDate.value && endDate.value && startDate.value > endDate.value),
);

const applySelectedPreset = () => {
  if (activePreset.value) void applyDatePreset(activePreset.value);
};

const applyDatePreset = async (preset: DatePresetKey) => {
  const now = new Date();
  const todayDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const offsetDays = (date: Date, amount: number) =>
    new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount);
  const weekStart = offsetDays(todayDate, -((todayDate.getDay() + 6) % 7));
  let start: Date;
  let end = todayDate;

  switch (preset) {
    case "today":
      start = todayDate;
      break;
    case "yesterday":
      start = end = offsetDays(todayDate, -1);
      break;
    case "this_week":
      start = weekStart;
      break;
    case "last_week":
      start = offsetDays(weekStart, -7);
      end = offsetDays(weekStart, -1);
      break;
    case "this_month":
      start = new Date(todayDate.getFullYear(), todayDate.getMonth(), 1);
      break;
    case "last_month":
      start = new Date(todayDate.getFullYear(), todayDate.getMonth() - 1, 1);
      end = new Date(todayDate.getFullYear(), todayDate.getMonth(), 0);
      break;
    case "last_7_days":
      start = offsetDays(todayDate, -6);
      break;
    case "last_30_days":
      start = offsetDays(todayDate, -29);
      break;
  }

  startDate.value = toLocalDateString(start);
  endDate.value = toLocalDateString(end);
  activePreset.value = preset;
  await loadSummary();
};

// Unwrap { data: { data: ... } } sampai ketemu payload yang berisi "metrics"
const data = computed<any>(() => {
  let p = summary.value;
  for (let i = 0; i < 3 && p && typeof p === "object" && !("metrics" in p) && "data" in p; i++) p = p.data;
  return p && typeof p === "object" && "metrics" in p ? p : null;
});

const m = computed(() => data.value?.metrics ?? {});
const transactionTypeLabel = computed(
  () => transactionTypes.find((type) => type.value === transactionType.value)?.label ?? "Transaksi",
);
const daily = computed<Daily[]>(() =>
  (data.value?.daily_transactions ?? data.value?.daily_donations ?? []).map((item: any) => ({
    date: item.date ?? item.transaction_date,
    count: item.count ?? item.transaction_count ?? item.total_transactions ?? item.transactions ?? 0,
    total: item.total ?? item.total_amount ?? item.amount ?? item.paid_amount ?? 0,
    pendingTotal: item.pending_total ?? item.pending_amount ?? 0,
    canceledTotal: item.canceled_total ?? item.canceled_amount ?? 0,
  })),
);
const transactions = computed<Tx[]>(() =>
  (data.value?.recent_transactions ?? []).map((item: any, index: number) => ({
    id: item.id ?? index,
    invoice: item.invoice ?? item.invoice_number ?? "-",
    date: item.date ?? item.transaction_date ?? "",
    status: item.status ?? "Pending",
    total: item.total ?? item.amount ?? item.total_amount ?? 0,
    donor_name: item.donor_name ?? item.donor?.name ?? "-",
  })),
);
const programs = computed(() => {
  const list = (data.value?.top_items ?? data.value?.top_programs ?? []).map((item: any, index: number) => ({
    id: item.id ?? index,
    name: item.name ?? item.title ?? item.item_name ?? "Item",
    donation: item.donation ?? item.total_amount ?? item.amount ?? item.paid_amount ?? 0,
    count: item.count ?? item.transactions ?? item.transaction_count ?? 0,
  })) as Program[];
  const max = Math.max(...list.map((p) => p.donation), 1);
  return list.map((p) => ({ ...p, pct: (p.donation / max) * 100 }));
});
const typeMetricRows = computed(() => {
  const typeMetrics = data.value?.type_metrics?.[transactionType.value];
  if (!typeMetrics || typeof typeMetrics !== "object") return [];

  const labels: Record<string, string> = {
    recurring_transactions: "Donasi Rutin",
    one_time_transactions: "Donasi Biasa",
    paid_recurring_transactions: "Donasi Rutin Terbayar",
    paid_one_time_transactions: "Donasi Biasa Terbayar",
    paid_recurring_amount: "Nominal Donasi Rutin Terbayar",
    paid_one_time_amount: "Nominal Donasi Biasa Terbayar",
    paid_transactions: "Transaksi Terbayar",
    paid_amount: "Nominal Terbayar",
    paid_ticket_quantity: "Tiket Terjual",
    paid_ticket_amount: "Nominal Tiket Terjual",
    paid_quantity: "Jumlah Qurban Terbayar",
    top_up_transactions: "Transaksi Isi Saldo",
    debit_transactions: "Transaksi Debit",
    top_up_amount: "Nominal Isi Saldo",
    debit_amount: "Nominal Debit",
    wallet_count: "Jumlah Dompet",
    current_balance: "Saldo Saat Ini",
    distributed_amount: "Nominal Tersalurkan",
    unique_donors: "Donatur Unik",
    donation_groups: "Kelompok Donasi",
  };

  return Object.entries(typeMetrics).map(([key, value]) => ({
    key,
    label: labels[key] ?? key.replace(/_/g, " "),
    value:
      typeof value === "number" && /(amount|balance)/i.test(key)
        ? rp(value)
        : typeof value === "number"
          ? num(value)
          : String(value),
  }));
});

/* ---------- Formatter ---------- */
const num = (n = 0) => new Intl.NumberFormat("id-ID").format(n);
const rp = (n = 0) => "Rp " + num(n);
const fmtDate = (iso: string, opt: Intl.DateTimeFormatOptions) =>
  new Date(iso + "T00:00:00").toLocaleDateString("id-ID", opt);
const shortDate = (iso: string) => fmtDate(iso, { day: "numeric", month: "short" });

const statusLabel: Record<string, string> = { Paid: "Terbayar", Canceled: "Dibatalkan", Pending: "Menunggu" };
const totalAmount = computed(() => m.value.total_amount ?? m.value.total_donation ?? 0);
const paidAmount = computed(() => m.value.paid_amount ?? m.value.paid_donation ?? 0);

const periodLabel = computed(() => {
  const d = data.value;
  if (!d) return "Pantau performa dan aktivitas donasi Anda.";
  return `${fmtDate(d.start_date, { day: "numeric", month: "long" })} – ${fmtDate(d.end_date, {
    day: "numeric",
    month: "long",
    year: "numeric",
  })}`;
});

/* ---------- Stat cards ---------- */
const successRate = computed(() => (m.value.total_transactions ? (m.value.paid_transactions / m.value.total_transactions) * 100 : 0));
const paidShare = computed(() => (totalAmount.value ? (paidAmount.value / totalAmount.value) * 100 : 0));

const statCards = computed(() => {
  const v = m.value;
  const avg = v.unique_donors ? Math.round(paidAmount.value / v.unique_donors) : 0;
  return [
    { label: "Total Nominal", value: rp(totalAmount.value), icon: "solar:wallet-money-bold-duotone", tone: "tone-0",
      caption: `<span class="text-danger fw-semibold">${num(v.canceled_transactions)}</span> dibatalkan`, hint: "Semua status" },
    { label: "Nominal Terbayar", value: rp(paidAmount.value), icon: "solar:check-circle-bold-duotone", tone: "tone-1",
      caption: `<span class="text-success fw-semibold">${paidShare.value.toFixed(1)}%</span> dari total`, hint: "Nilai" },
    { label: "Transaksi", value: num(v.total_transactions), icon: "solar:clipboard-list-bold-duotone", tone: "tone-2",
      caption: `<span class="text-success fw-semibold">${num(v.paid_transactions)}</span> berhasil`, hint: "Detail" },
    { label: "Donatur Unik", value: num(v.unique_donors), icon: "solar:users-group-two-rounded-bold-duotone", tone: "tone-3",
      caption: `Rata-rata ${rp(avg)}`, hint: "Per donatur" },
    { label: "Program Aktif", value: num(v.active_programs ?? 0), icon: "solar:heart-bold-duotone", tone: "tone-1",
      caption: `${num(programs.value[0]?.count ?? 0)} transaksi di teratas`, hint: "Detail" },
  ];
});

/* ---------- Gauge segmen ---------- */
const gaugeTicks = computed(() => {
  const n = 32, cx = 95, cy = 100;
  return Array.from({ length: n }, (_, i) => {
    const f = i / (n - 1);
    const a = Math.PI * 0.875 + f * Math.PI * 1.25;
    const lit = f <= successRate.value / 100;
    return {
      i, lit,
      x1: cx + Math.cos(a) * 52, y1: cy + Math.sin(a) * 52,
      x2: cx + Math.cos(a) * 84, y2: cy + Math.sin(a) * 84,
      opacity: lit ? 0.35 + 0.65 * f : 1,
    };
  });
});

/* ---------- Status ---------- */
const statusRows = computed(() => {
  const total = m.value.total_transactions || 1;
  const by = data.value?.transactions_by_status ?? {};
  return [
    { key: "Paid", label: "Terbayar", color: "#10b08b" },
    { key: "Canceled", label: "Dibatalkan", color: "#f0455a" },
    { key: "Pending", label: "Menunggu", color: "#f2a30f" },
  ].map((s) => ({ ...s, count: by[s.key] ?? 0, pct: ((by[s.key] ?? 0) / total) * 100 }));
});

/* ---------- Peringatan data berhenti ---------- */
const inactiveWarning = computed(() => {
  const active = daily.value.filter((d) => d.count > 0);
  const last = active[active.length - 1];
  const end = daily.value[daily.value.length - 1];
  if (!last || !end || last.date === end.date) return "";
  return `Tidak ada transaksi tercatat setelah ${fmtDate(last.date, { day: "numeric", month: "long", year: "numeric" })} – periksa apakah data masih tersinkron.`;
});

/* ---------- Grafik harian (kolom + garis) ---------- */
const dailyChart = computed<ApexChartType>(() => ({
  height: 300,
  type: "line",
  series: [
    { name: "Donasi Sukses", type: "column", data: daily.value.map((d) => d.total) },
    { name: "Donasi Pending", type: "column", data: daily.value.map((d) => d.pendingTotal) },
    { name: "Donasi Canceled", type: "column", data: daily.value.map((d) => d.canceledTotal) },
    { name: "Jumlah transaksi", type: "line", data: daily.value.map((d) => d.count) },
  ],
  options: {
    chart: { type: "line", toolbar: { show: false } },
    colors: ["#10b08b", "#f2a30f", "#f0455a", "#0d6ebd"],
    stroke: { width: [0, 0, 0, 2.5], curve: "smooth" },
    plotOptions: { bar: { borderRadius: 3, columnWidth: "60%" } },
    dataLabels: { enabled: false },
    legend: { position: "bottom" },
    xaxis: {
      categories: daily.value.map((d) => new Date(d.date + "T00:00:00").getDate().toString()),
      axisTicks: { show: false },
      axisBorder: { show: false },
    },
    yaxis: [
      { min: 0, labels: { formatter: (v: number) => num(Math.round(v)) } },
      { min: 0, opposite: true, labels: { formatter: (v: number) => num(Math.round(v)) } },
    ],
    grid: { strokeDashArray: 3, padding: { left: 10, right: 0 } },
    tooltip: {
      shared: true,
      intersect: false,
      y: {
        formatter: (v: number, o: any) => (o?.seriesIndex === 3 ? num(v) + " transaksi" : rp(v)),
      },
    },
  },
}));

/* ---------- Load ---------- */
const loadSummary = async () => {
  if (!isDateRangeValid.value) return;

  isLoading.value = true;
  errorMessage.value = "";
  try {
    summary.value = await getDashboardSummary({
      transaction_type: transactionType.value,
      start_date: startDate.value,
      end_date: endDate.value,
    });
  } catch (error) {
    console.error("Error fetching dashboard summary:", error);
    errorMessage.value =
      error instanceof Error ? `Gagal memuat ringkasan dashboard: ${error.message}` : "Gagal memuat ringkasan dashboard.";
  } finally {
    isLoading.value = false;
  }
};

onMounted(loadSummary);
</script>

<style scoped>
.dashboard-card {
  border-color: var(--bs-border-color);
  border-radius: 0.4rem;
  box-shadow: none;
  overflow: hidden;
}

.section-title { color: var(--bs-heading-color, #1f2a44); font-size: 1rem; font-weight: 700; }

/* Stat cards */
.stat-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 1rem; }
.stat-icon {
  width: 56px; height: 56px; display: grid; place-items: center;
  border-radius: 0.5rem; font-size: 1.7rem; background: var(--bs-tertiary-bg);
}
.tone-0 { color: #0d6ebd; }
.tone-1 { color: #10b08b; }
.tone-2 { color: #e49a24; }
.tone-3 { color: #7956c8; }
.stat-value { font-size: clamp(1.1rem, 1.5vw, 1.4rem); font-weight: 700; margin-top: 0.25rem; word-break: break-word; }
.stat-footer {
  background: var(--bs-tertiary-bg); padding: 0.6rem 1rem;
  font-size: 0.75rem; color: var(--bs-secondary-color);
}

/* Panel 3 kolom */
.panel-row { display: grid; grid-template-columns: 260px minmax(0, 1fr) 270px; }
.panel { padding: 1.25rem; }
.panel + .panel { border-left: 1px solid var(--bs-border-color); }
@media (max-width: 1100px) {
  .panel-row { grid-template-columns: 1fr; }
  .panel + .panel { border-left: 0; border-top: 1px solid var(--bs-border-color); }
}

/* Gauge */
.gauge-svg { width: 190px; height: 130px; }
.gauge-value { font-size: 1.4rem; font-weight: 600; margin-top: -0.4rem; }

/* Banner */
.warn-banner {
  background: var(--bs-warning-bg-subtle); color: var(--bs-warning-text-emphasis);
  padding: 0.75rem 0.9rem; border-radius: 0.3rem; font-size: 0.875rem;
}

/* Status + progress */
.status-row { display: flex; align-items: center; gap: 0.9rem; padding: 0.7rem 0; font-weight: 500; }
.progress-thin { height: 5px; border-radius: 3px; background: var(--bs-tertiary-bg); margin-top: 0.4rem; overflow: hidden; }
.progress-thin i { display: block; height: 100%; }

/* Programs */
.program-item { padding: 0.8rem 0; border-top: 1px solid var(--bs-border-color); }
.program-item:first-child { border-top: 0; }

.split-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
@media (max-width: 1100px) { .split-grid { grid-template-columns: 1fr; } }

/* Table */
.tx-table th { background: var(--bs-tertiary-bg); font-size: 0.8rem; font-weight: 600; padding: 0.65rem 1rem; }
.tx-table td { padding: 0.75rem 1rem; }
.status-tag { padding: 0.2rem 0.55rem; border-radius: 0.25rem; font-size: 0.75rem; font-weight: 600; }
.st-Paid { background: rgb(16 176 139 / 14%); color: #0b8a6c; }
.st-Canceled { background: rgb(240 69 90 / 13%); color: #d0283d; }
.st-Pending { background: rgb(242 163 15 / 16%); color: #a8700a; }

.empty-icon { color: var(--bs-primary); font-size: 2rem; }

.date-filter {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 1rem;
  padding: 1rem;
}

.date-field {
  width: min(100%, 220px);
}

.type-metric-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
  gap: 0.75rem;
}

.type-metric {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  padding: 0.75rem;
  border-radius: 0.35rem;
  background: var(--bs-tertiary-bg);
}

.type-metric strong {
  color: var(--bs-emphasis-color);
}

.date-field .form-label {
  margin-bottom: 0.4rem;
  color: var(--bs-secondary-color);
  font-size: 0.8rem;
  font-weight: 600;
}

.date-filter-error {
  padding: 0 1rem 1rem;
  color: var(--bs-danger);
  font-size: 0.85rem;
}

@media (max-width: 575.98px) {
  .date-field,
  .date-filter > :deep(.btn) {
    width: 100%;
  }
}
</style>