<template>
  <VerticalLayout>
    <UIComponentCard title="Anomali Nomor Telepon">
      <p class="text-muted mb-3">
        Nomor yang belum berformat 08xxxxxxxxxx. Perbaikan otomatis hanya
        tersedia jika format asal dapat dinormalisasi dan nomor belum digunakan
        user lain.
      </p>

      <b-input-group class="mb-3">
        <span class="input-group-text"><i class="bx bx-search"></i></span>
        <b-form-input
          v-model="search"
          placeholder="Cari nama atau nomor telepon..."
          @update:model-value="page = 1"
        />
      </b-input-group>

      <div v-if="isLoading" class="text-center p-4">
        <b-spinner variant="primary" />
        <p class="mt-2">Memuat anomali nomor telepon...</p>
      </div>
      <div v-else-if="isError" class="alert alert-danger">
        Gagal memuat data: {{ error?.message || "Coba lagi." }}
      </div>
      <div v-else-if="!items.length" class="alert alert-success mb-0">
        Tidak ada anomali nomor telepon pada halaman ini.
      </div>
      <template v-else>
        <div class="table-responsive">
          <table class="table table-striped table-hover align-middle">
            <thead>
              <tr>
                <th>User</th>
                <th>Nomor tersimpan</th>
                <th>Hasil normalisasi</th>
                <th class="text-end">Aksi</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in items" :key="item.id">
                <td>
                  <div class="fw-semibold">{{ item.name || "-" }}</div>
                  <small class="text-muted">ID {{ item.id }}</small>
                </td>
                <td class="font-monospace">{{ item.phone || "-" }}</td>
                <td class="font-monospace">
                  {{ item.repairable ? item.suggested_phone : "Tidak dapat dinormalisasi" }}
                </td>
                <td class="text-end">
                  <b-button
                    variant="outline-primary"
                    size="sm"
                    :disabled="!item.repairable || repairingId === item.id"
                    @click="repair(item)"
                  >
                    <b-spinner v-if="repairingId === item.id" small class="me-1" />
                    <i v-else class="bx bx-wrench me-1"></i>
                    Perbaiki
                  </b-button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="d-flex justify-content-between align-items-center">
          <small class="text-muted">
            Total {{ total }} nomor · Halaman {{ page }} dari {{ lastPage }}
          </small>
          <b-pagination
            v-model="page"
            :total-rows="total"
            :per-page="limit"
            prev-text="Sebelumnya"
            next-text="Selanjutnya"
            align="right"
          />
        </div>
      </template>
    </UIComponentCard>
  </VerticalLayout>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { useQuery, useQueryClient } from "@tanstack/vue-query";
import { toast } from "vue3-toastify";
import "vue3-toastify/dist/index.css";
import Swal from "sweetalert2/dist/sweetalert2.js";
import "sweetalert2/dist/sweetalert2.css";
import VerticalLayout from "@/layouts/VerticalLayout.vue";
import UIComponentCard from "@/components/UIComponentCard.vue";
import {
  getPhoneAnomalies,
  repairPhoneAnomaly,
  type PhoneAnomaly,
} from "@/services/phoneAnomalyService";

const page = ref(1);
const limit = 20;
const search = ref("");
const repairingId = ref<number | null>(null);
const queryClient = useQueryClient();

const { data, isLoading, isError, error } = useQuery({
  queryKey: computed(() => ["phone-anomalies", page.value, search.value]),
  queryFn: () =>
    getPhoneAnomalies({
      page: page.value,
      limit,
      search: search.value.trim() || undefined,
    }),
});

const items = computed(() => data.value?.data ?? []);
const total = computed(() => data.value?.meta.total ?? 0);
const lastPage = computed(() => data.value?.meta.last_page ?? 1);

const repair = async (item: PhoneAnomaly) => {
  const confirmation = await Swal.fire({
    title: "Perbaiki nomor telepon?",
    text: `${item.phone} akan disimpan sebagai ${item.suggested_phone}.`,
    icon: "question",
    showCancelButton: true,
    confirmButtonText: "Perbaiki",
    cancelButtonText: "Batal",
  });
  if (!confirmation.isConfirmed) return;

  repairingId.value = item.id;
  try {
    await repairPhoneAnomaly(item.id);
    toast.success("Nomor telepon berhasil dinormalisasi.");
    await queryClient.invalidateQueries({
      queryKey: ["phone-anomalies"],
      exact: false,
    });
  } catch (repairError: any) {
    toast.error(
      repairError?.response?.data?.message || "Gagal memperbaiki nomor telepon.",
    );
  } finally {
    repairingId.value = null;
  }
};
</script>
