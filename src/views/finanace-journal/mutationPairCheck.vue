<template>
  <VerticalLayout>
    <b-offcanvas
      v-model="showDetail"
      placement="end"
      :body-scrolling="true"
      :backdrop="true"
      style="--bs-offcanvas-width: 760px"
    >
      <template #header>
        <h5 class="mb-0">
          <i class="bx bx-detail me-1 text-primary"></i>
          Detail Transaction dan Penjurnalan
        </h5>
      </template>
      <div v-if="isDetailLoading" class="text-center py-5">
        <b-spinner variant="primary" />
        <div class="mt-2 text-muted">Memuat detail transaction...</div>
      </div>
      <div v-else-if="detail">
        <div class="d-flex flex-wrap align-items-center gap-2 mb-3">
          <span class="fw-bold font-monospace">TX #{{ detail.transaction_id }}</span>
          <b-badge variant="success">{{ detail.status }}</b-badge>
          <span class="fw-semibold">{{ detail.invoice || "-" }}</span>
        </div>

        <div
          v-for="finding in detail.jurnal_findings || [detail.jurnal_finding]"
          :key="finding?.case_type"
          class="alert mb-2"
          :class="finding?.status === 'CORRECT' ? 'alert-success' : 'alert-danger'"
        >
          <div class="d-flex align-items-center gap-2">
            <strong>{{ caseTypeLabel(finding?.case_type) }}</strong>
            <b-badge :variant="finding?.status === 'CORRECT' ? 'success' : 'danger'">
              {{ finding?.status === "CORRECT" ? "BENAR" : "BELUM BENAR" }}
            </b-badge>
          </div>
          <div class="mt-1">{{ finding?.problem }}</div>
          <div class="mt-1"><strong>Saran:</strong> {{ finding?.suggestion }}</div>
        </div>
        <div v-if="detail.status === 'Paid' && canRepairDetail" class="mb-3">
          <b-button
            variant="danger"
            :disabled="isRepairing"
            @click="repairDetail(detail.transaction_id)"
          >
            <b-spinner v-if="isRepairing" small class="me-1" />
            <i v-else class="bx bx-wrench me-1"></i>
            Auto Repair Pairing
          </b-button>
          <small class="text-muted d-block mt-1">
            Hanya memperbaiki pair_id; pembagian nominal dan kesalahan penerimaan perlu ditinjau terpisah.
          </small>
        </div>

        <h6 class="fw-semibold text-muted text-uppercase mt-4 mb-2">Ringkasan Transaction</h6>
        <b-row class="g-2 mb-3">
          <b-col cols="6">
            <div class="bg-light rounded p-2">
              <small class="text-muted d-block">Tanggal</small>
              <span class="fw-semibold">{{ formatDate(detail.date) }}</span>
            </div>
          </b-col>
          <b-col cols="6">
            <div class="bg-light rounded p-2">
              <small class="text-muted d-block">Total</small>
              <span class="fw-bold text-primary">{{ formatCurrency(detail.total) }}</span>
            </div>
          </b-col>
          <b-col cols="6">
            <div class="bg-light rounded p-2">
              <small class="text-muted d-block">Jurnal ID</small>
              <span class="fw-semibold font-monospace">{{ detail.jurnal_id || "-" }}</span>
            </div>
          </b-col>
          <b-col cols="6">
            <div class="bg-light rounded p-2">
              <small class="text-muted d-block">Payment Method ID</small>
              <span class="fw-semibold font-monospace">{{ detail.payment_method_id || "-" }}</span>
            </div>
          </b-col>
        </b-row>

        <h6 class="fw-semibold text-muted text-uppercase mt-4 mb-2">Donatur dan User</h6>
        <b-row class="g-2 mb-3">
          <b-col cols="12" md="6">
            <div class="border rounded p-3 h-100">
              <div class="fw-semibold mb-2">Profil Donatur</div>
              <template v-if="detail.donatur">
                <div><small class="text-muted">ID Donatur:</small> {{ detail.donatur.id }}</div>
                <div><small class="text-muted">Panggilan:</small> {{ detail.donatur.panggilan || "-" }}</div>
                <div><small class="text-muted">Nama resmi:</small> {{ detail.donatur.real_name || "-" }}</div>
                <div><small class="text-muted">Nama tagihan:</small> {{ detail.donatur.is_bill_official ? "Nama resmi" : "Nama user" }}</div>
              </template>
              <div v-else class="text-muted">Profil donatur tidak ditemukan.</div>
            </div>
          </b-col>
          <b-col cols="12" md="6">
            <div class="border rounded p-3 h-100">
              <div class="fw-semibold mb-2">Akun User</div>
              <template v-if="detail.user">
                <div><small class="text-muted">ID User:</small> {{ detail.user.id }}</div>
                <div><small class="text-muted">Nama:</small> {{ detail.user.name || "-" }}</div>
                <div><small class="text-muted">Telepon:</small> {{ detail.user.phone || "-" }}</div>
                <div><small class="text-muted">Email:</small> {{ detail.user.email || "-" }}</div>
              </template>
              <div v-else class="text-muted">User transaksi tidak ditemukan.</div>
            </div>
          </b-col>
        </b-row>

        <h6 class="fw-semibold text-muted text-uppercase mt-4 mb-2">Detail Pembayaran</h6>
        <b-row class="g-2 mb-3">
          <b-col cols="12" md="6">
            <div class="border rounded p-3 h-100">
              <div class="fw-semibold mb-2">Metode Pembayaran</div>
              <template v-if="detail.payment?.payment_method">
                <div><small class="text-muted">Bank / provider:</small> {{ detail.payment.payment_method.bank_name || detail.payment.payment_method.bank_provider || "-" }}</div>
                <div><small class="text-muted">Atas nama:</small> {{ detail.payment.payment_method.account_behalf || "-" }}</div>
                <div><small class="text-muted">Nomor rekening:</small> {{ detail.payment.payment_method.account_number || "-" }}</div>
                <div><small class="text-muted">ID metode:</small> {{ detail.payment.payment_method.id }}</div>
              </template>
              <div v-else class="text-muted">Informasi metode pembayaran tidak ditemukan.</div>
            </div>
          </b-col>
          <b-col cols="12" md="6">
            <div class="border rounded p-3 h-100">
              <div class="fw-semibold mb-2">Rincian Transaksi</div>
              <div><small class="text-muted">Harga:</small> {{ formatCurrency(detail.payment?.price) }}</div>
              <div><small class="text-muted">Diskon:</small> {{ formatCurrency(detail.payment?.discount) }}</div>
              <div><small class="text-muted">Biaya aplikasi:</small> {{ formatCurrency(detail.payment?.application_fee) }}</div>
              <div><small class="text-muted">Fee tercatat:</small> {{ formatCurrency(detail.payment?.fee_detail) }}</div>
              <div><small class="text-muted">ID pihak ketiga:</small> {{ detail.payment?.third_party_id || "-" }}</div>
            </div>
          </b-col>
          <b-col v-if="detail.payment?.payment_detail" cols="12">
            <div class="border rounded p-3">
              <div class="fw-semibold mb-2">Informasi Pembayaran</div>
              <pre class="small text-break mb-0" style="white-space: pre-wrap">{{ detail.payment.payment_detail }}</pre>
            </div>
          </b-col>
        </b-row>

        <h6 class="fw-semibold text-muted text-uppercase mt-4 mb-2">Detail Transaction</h6>
        <div v-for="item in detail.transaction_details" :key="item.id" class="border rounded p-3 mb-2">
          <div class="fw-semibold mb-2">{{ item.program_name || `Detail #${item.id}` }}</div>
          <b-row class="g-2">
            <b-col cols="4"><small class="text-muted d-block">Gross</small><span>{{ formatCurrency(item.gross_nominal) }}</span></b-col>
            <b-col cols="4"><small class="text-muted d-block">Nominal</small><span>{{ formatCurrency(item.nominal) }}</span></b-col>
            <b-col cols="4"><small class="text-muted d-block">Jurnal Check</small><span>{{ item.jurnal_check === 1 ? "Sudah" : "Belum" }}</span></b-col>
            <b-col cols="4"><small class="text-muted d-block">Operasional</small><span>{{ formatCurrency(item.operasional) }}</span></b-col>
            <b-col cols="4"><small class="text-muted d-block">Komisi</small><span>{{ formatCurrency(item.komisi) }}</span></b-col>
            <b-col cols="4"><small class="text-muted d-block">Fee</small><span>{{ formatCurrency(item.fee) }}</span></b-col>
          </b-row>
        </div>

        <h6 class="fw-semibold text-muted text-uppercase mt-4 mb-2">Penjurnalan Terkait</h6>
        <b-row class="g-2 mb-3">
          <b-col cols="6">
            <div class="border rounded p-2">
              <small class="text-muted d-block">Total Tipe D (100%)</small>
              <span class="fw-bold text-primary">{{ formatCurrency(detail.debit_total) }}</span>
            </div>
          </b-col>
          <b-col cols="6">
            <div class="border rounded p-2">
              <small class="text-muted d-block">Total Tipe K (100%)</small>
              <span class="fw-bold text-warning">{{ formatCurrency(detail.credit_total) }}</span>
            </div>
          </b-col>
        </b-row>
        <div v-if="detail.journals.length" class="table-responsive">
          <table class="table table-sm align-middle">
            <thead>
              <tr>
                <th>ID</th>
                <th>Tipe</th>
                <th>Nominal</th>
                <th>Keterangan</th>
                <th>Pair ID</th>
                <th>% dari Tipe</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="journal in detail.journals" :key="journal.id" :class="{ 'table-danger': journal.deleted }">
                <td class="font-monospace">{{ journal.id }}</td>
                <td><b-badge :variant="journal.type === 'D' ? 'primary' : 'warning'">{{ journal.type }}</b-badge></td>
                <td>{{ formatCurrency(journal.nominal) }}</td>
                <td>{{ journal.keterangan || "-" }}</td>
                <td class="font-monospace">{{ journal.pair_id || "-" }}</td>
                <td>
                  <span class="fw-semibold">{{ formatPercentage(journal.percentage) }}</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div v-else class="text-muted">Tidak ada jurnal yang memiliki nota sama dengan invoice.</div>
      </div>
    </b-offcanvas>

    <b-card class="mb-3">
      <template #header>
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2">
          <h5 class="mb-0">
            <i class="bx bx-check-shield me-1"></i>Pemeriksa Pairing Mutasi
          </h5>
          <div class="d-flex flex-wrap gap-2">
            <b-button variant="outline-secondary" :disabled="isDownloading" @click="downloadTemplate">
              <i class="bx bx-download me-1"></i>Template Excel
            </b-button>
            <label class="btn btn-outline-primary mb-0" :class="{ disabled: isImporting }">
              <i class="bx bx-upload me-1"></i>Cek dari Excel
              <input type="file" accept=".xlsx,.xls" hidden :disabled="isImporting" @change="importFile" />
            </label>
            <b-button
              variant="danger"
              :disabled="isBatchRepairing || isScanning || batchRepairIds.length === 0"
              @click="repairBatch"
            >
              <b-spinner v-if="isBatchRepairing" small class="me-1" />
              <i v-else class="bx bx-wrench me-1"></i>
              Auto Repair Error ({{ Math.min(batchRepairIds.length, 500) }})
            </b-button>
            <b-button variant="primary" :disabled="isScanning" @click="scan">
              <b-spinner v-if="isScanning" small class="me-1" />
              <i v-else class="bx bx-radar me-1"></i>Scan Otomatis
            </b-button>
          </div>
        </div>
      </template>

      <b-row class="g-3">
        <b-col cols="12" md="3">
          <label class="form-label fw-semibold">Tanggal dari</label>
          <b-form-input v-model="dateFrom" type="date" />
        </b-col>
        <b-col cols="12" md="3">
          <label class="form-label fw-semibold">Tanggal sampai</label>
          <b-form-input v-model="dateTo" type="date" />
        </b-col>
        <b-col cols="12" md="3">
          <label class="form-label fw-semibold">Maksimal transaksi</label>
          <b-form-input v-model.number="limit" type="number" min="1" max="5000" />
        </b-col>
        <b-col cols="12" md="3">
          <label class="form-label fw-semibold">Hasil scan</label>
          <b-form-select v-model="scanMode">
            <option value="all">Semua hasil</option>
            <option value="errors">Yang belum benar saja</option>
          </b-form-select>
        </b-col>
        <b-col cols="12" md="3">
          <label class="form-label fw-semibold">Jenis pemeriksaan</label>
          <b-form-select v-model="caseTypeFilter">
            <option value="">Semua jenis</option>
            <option value="PAIR_ID">Pair ID salah</option>
            <option value="RECEIPT">Penerimaan / invoice</option>
            <option value="ALLOCATION">Pembagian persentase</option>
            <option value="BALANCE">Total debit-kredit</option>
          </b-form-select>
        </b-col>
      </b-row>
    </b-card>

    <b-row v-if="result" class="g-3 mb-3">
      <b-col cols="12" md="4">
        <b-card class="text-center"><small class="text-muted">Diperiksa</small><h3 class="mb-0">{{ result.scanned }}</h3></b-card>
      </b-col>
      <b-col cols="12" md="4">
        <b-card class="text-center border-success"><small class="text-muted">Pemeriksaan benar</small><h3 class="mb-0 text-success">{{ result.correct }}</h3></b-card>
      </b-col>
      <b-col cols="12" md="4">
        <b-card class="text-center border-danger"><small class="text-muted">Perlu Koreksi</small><h3 class="mb-0 text-danger">{{ result.wrong }}</h3></b-card>
      </b-col>
    </b-row>

    <b-card>
      <template #header>
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2">
          <h5 class="mb-0"><i class="bx bx-list-check me-1"></i>Hasil Verifikasi</h5>
          <div class="d-flex align-items-center gap-2">
            <small v-if="result" class="text-muted">
              {{ result.findings.length }} temuan · {{ scanMode === "errors" ? "belum benar saja" : "semua hasil" }}
            </small>
          </div>
        </div>
      </template>
      <div v-if="isScanning || isImporting" class="text-center py-5">
        <b-spinner variant="primary" />
        <div class="mt-2 text-muted">Memeriksa data...</div>
      </div>
      <div v-else-if="!result" class="text-center py-5 text-muted">
        Jalankan scan otomatis atau upload Excel temuan untuk memulai pemeriksaan.
      </div>
      <div v-else class="table-responsive">
        <table class="table table-hover align-middle mb-0">
          <thead>
            <tr>
              <th>Status</th>
              <th>Jenis kasus</th>
              <th>Sumber</th>
              <th>Transaction / Invoice</th>
              <th>Jurnal Debit</th>
              <th>Jurnal Kredit</th>
              <th>Perkiraan Kesalahan</th>
              <th>Saran</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(finding, index) in visibleFindings" :key="index">
              <td>
                <b-badge :variant="finding.status === 'CORRECT' ? 'success' : 'danger'">
                  {{ finding.status === "CORRECT" ? "BENAR" : "BELUM BENAR" }}
                </b-badge>
              </td>
              <td>{{ caseTypeLabel(finding.case_type) }}</td>
              <td>{{ finding.source }}</td>
              <td>
                <button
                  v-if="finding.transaction_id"
                  type="button"
                  class="btn btn-link p-0 text-start"
                  @click="openDetail(finding.transaction_id)"
                >
                  TX #{{ finding.transaction_id }}
                </button>
                <div class="text-muted">{{ finding.invoice || "-" }}</div>
              </td>
              <td>{{ finding.debit_journal_id || "-" }}</td>
              <td>{{ finding.credit_journal_id || "-" }}</td>
              <td>{{ finding.problem }}</td>
              <td>{{ finding.suggestion }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </b-card>
  </VerticalLayout>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { toast } from "vue3-toastify";
import VerticalLayout from "@/layouts/VerticalLayout.vue";
import {
  scanMutationPairChecks,
  importMutationPairCheck,
  getMutationPairCheckTemplate,
  getMutationPairTransactionDetail,
  repairMutationPairTransaction,
  repairMutationPairBatch,
} from "@/services/financeJournalService";

type Finding = {
  status: "CORRECT" | "WRONG";
  source: "AUTOSCAN" | "EXCEL";
  case_type?: "PAIR_ID" | "RECEIPT" | "ALLOCATION" | "BALANCE";
  transaction_id?: number;
  invoice?: string;
  debit_journal_id?: number;
  credit_journal_id?: number;
  problem: string;
  suggestion: string;
};

const dateFrom = ref("");
const dateTo = ref("");
const limit = ref(500);
const isScanning = ref(false);
const isImporting = ref(false);
const isDownloading = ref(false);
const isBatchRepairing = ref(false);
const scanMode = ref<"all" | "errors">("all");
const caseTypeFilter = ref("");
const result = ref<{ scanned: number; correct: number; wrong: number; findings: Finding[] } | null>(null);
const visibleFindings = computed(() => result.value?.findings ?? []);
const batchRepairIds = computed(() =>
  (result.value?.findings ?? [])
    .flatMap((finding) =>
      finding.source === "AUTOSCAN" &&
      finding.status === "WRONG" &&
      finding.case_type === "PAIR_ID" &&
      finding.transaction_id
        ? [finding.transaction_id]
        : [],
    ),
);
const showDetail = ref(false);
const isDetailLoading = ref(false);
const isRepairing = ref(false);
const detail = ref<any>(null);
const canRepairDetail = computed(() =>
  (detail.value?.jurnal_findings ?? []).some(
    (finding: Finding) => finding.case_type === "PAIR_ID" && finding.status === "WRONG",
  ),
);

const caseTypeLabel = (caseType?: string) => {
  const labels: Record<string, string> = {
    PAIR_ID: "Pair ID",
    RECEIPT: "Penerimaan / invoice",
    ALLOCATION: "Pembagian persentase",
    BALANCE: "Total debit-kredit",
  };
  return caseType ? labels[caseType] || caseType : "Pemeriksaan";
};

const formatCurrency = (value: number | null | undefined) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

const formatPercentage = (value: number | null | undefined) =>
  `${Number(value || 0).toFixed(2)}%`;

const formatDate = (value: string | null | undefined) =>
  value
    ? new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" }).format(new Date(`${value}T00:00:00`))
    : "-";

const openDetail = async (transactionId: number) => {
  showDetail.value = true;
  isDetailLoading.value = true;
  detail.value = null;
  try {
    detail.value = await getMutationPairTransactionDetail(transactionId);
  } catch (error: any) {
    toast.error(error?.response?.data?.message || "Gagal memuat detail transaction");
  } finally {
    isDetailLoading.value = false;
  }
};

const repairDetail = async (transactionId: number) => {
  if (!window.confirm("Auto repair akan mengubah pair_id jurnal pada transaction Paid ini. Lanjutkan?")) {
    return;
  }
  isRepairing.value = true;
  try {
    const result = await repairMutationPairTransaction(transactionId);
    if (result.status === "REPAIRED") {
      toast.success("Pairing mutasi berhasil diperbaiki");
      detail.value = await getMutationPairTransactionDetail(transactionId);
    } else {
      toast.warning(result.message || "Auto repair tidak menemukan pasangan yang aman");
    }
  } catch (error: any) {
    toast.error(error?.response?.data?.message || "Gagal menjalankan auto repair");
  } finally {
    isRepairing.value = false;
  }
};

const repairBatch = async () => {
  const transactionIds = [...new Set(batchRepairIds.value)].slice(0, 500);
  if (!transactionIds.length) return;
  if (!window.confirm(`Auto repair hanya memperbaiki pair_id pada ${transactionIds.length} transaction Paid. Kasus penerimaan, pembagian nominal, atau pasangan yang ambigu akan dilewati. Lanjutkan?`)) {
    return;
  }
  isBatchRepairing.value = true;
  try {
    const batch = await repairMutationPairBatch(transactionIds);
    toast.success(
      `Batch selesai: ${batch.repaired} diperbaiki, ${batch.not_repaired} tidak berhasil, ${batch.skipped} dilewati.`,
    );
    await scan();
  } catch (error: any) {
    toast.error(error?.response?.data?.message || "Gagal menjalankan batch auto repair");
  } finally {
    isBatchRepairing.value = false;
  }
};

const scan = async () => {
  isScanning.value = true;
  try {
    const params: Record<string, any> = { limit: limit.value };
    if (dateFrom.value) params.date_from = dateFrom.value;
    if (dateTo.value) params.date_to = dateTo.value;
    params.errors_only = scanMode.value === "errors";
    if (caseTypeFilter.value) params.case_type = caseTypeFilter.value;
    result.value = await scanMutationPairChecks(params);
  } catch (error: any) {
    toast.error(error?.response?.data?.message || "Gagal menjalankan scan");
  } finally {
    isScanning.value = false;
  }
};

const importFile = async (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  isImporting.value = true;
  try {
    result.value = await importMutationPairCheck(file);
  } catch (error: any) {
    toast.error(error?.message || "Gagal memeriksa Excel");
  } finally {
    isImporting.value = false;
    input.value = "";
  }
};

const downloadTemplate = async () => {
  isDownloading.value = true;
  try {
    const blob = await getMutationPairCheckTemplate();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "template_pemeriksaan_pairing_mutasi.xlsx";
    link.click();
    URL.revokeObjectURL(url);
  } catch {
    toast.error("Gagal mengunduh template");
  } finally {
    isDownloading.value = false;
  }
};
</script>
