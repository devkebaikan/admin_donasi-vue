<template>
  <PipelineLayout>
    <UIComponentCard title="Kelola Customer Service">
      <div class="d-flex justify-content-between align-items-center mb-3">
        <p class="text-muted mb-0">
          Atur CS resmi, CS penerima donatur baru, dan jumlah donatur yang
          ditangani.
        </p>
        <b-button variant="primary" @click="openCreate">
          <i class="bx bx-plus me-1"></i>Tambah CS
        </b-button>
      </div>

      <div v-if="isLoading" class="text-center py-4">
        <b-spinner />
      </div>
      <div v-else-if="isError" class="alert alert-danger">
        Gagal memuat daftar CS.
      </div>
      <div v-else class="table-responsive">
        <table class="table table-striped align-middle">
          <thead>
            <tr>
              <th>Nama</th>
              <th>Nomor WA</th>
              <th>Donatur Ditangani</th>
              <th>WA Resmi</th>
              <th>Penerima Donatur Baru</th>
              <th>Prioritas</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in csList" :key="item.id">
              <td>
                <strong>{{ item.nama || "-" }}</strong>
                <small v-if="item.cs" class="d-block text-muted">{{
                  item.cs
                }}</small>
              </td>
              <td>{{ item.wa || "-" }}</td>
              <td>
                <b-badge variant="primary">{{ item.donor_count }}</b-badge>
              </td>
              <td>
                <b-badge :variant="item.is_official ? 'success' : 'secondary'">
                  {{ item.is_official ? "Ya" : "Tidak" }}
                </b-badge>
              </td>
              <td>
                <b-badge
                  :variant="
                    item.accepts_new_donors ? 'success' : 'secondary'
                  "
                >
                  {{ item.accepts_new_donors ? "Ya" : "Tidak" }}
                </b-badge>
              </td>
              <td>{{ item.new_donor_priority }}</td>
              <td>
                <b-button
                  size="sm"
                  variant="outline-primary"
                  class="me-1"
                  @click="openEdit(item)"
                >
                  Edit
                </b-button>
                <b-button
                  size="sm"
                  variant="outline-danger"
                  @click="remove(item)"
                >
                  Hapus
                </b-button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </UIComponentCard>

    <b-modal
      v-model="showModal"
      :title="editingId ? 'Edit CS' : 'Tambah CS'"
      ok-title="Simpan"
      cancel-title="Batal"
      @ok="save"
    >
      <b-form-group label="Nama" class="mb-3">
        <b-form-input v-model="form.nama" />
      </b-form-group>
      <b-form-group label="Kode CS" class="mb-3">
        <b-form-input v-model="form.cs" />
      </b-form-group>
      <b-form-group label="Nomor WA" class="mb-3">
        <b-form-input v-model="form.wa" />
      </b-form-group>
      <b-form-group label="Status" class="mb-3">
        <b-form-input v-model="form.status" />
      </b-form-group>
      <b-form-checkbox v-model="form.is_official" class="mb-3">
        CS nomor WhatsApp resmi
      </b-form-checkbox>
      <b-form-checkbox v-model="form.accepts_new_donors" class="mb-3">
        Terima donatur baru dari rotasi
      </b-form-checkbox>
      <b-form-group label="Prioritas rotasi" class="mb-3">
        <b-form-input v-model.number="form.new_donor_priority" type="number" />
        <small class="text-muted"
          >Nilai lebih besar dipilih lebih dulu sebelum jumlah donatur.</small
        >
      </b-form-group>
      <b-form-group label="API Key Whacaster" class="mb-3">
        <b-form-input
          v-model="form.api_key"
          type="password"
          placeholder="Kosongkan jika tidak ingin mengubah"
        />
      </b-form-group>
    </b-modal>
  </PipelineLayout>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from "vue";
import { useMutation, useQuery, useQueryClient } from "@tanstack/vue-query";
import { toast } from "vue3-toastify";
import PipelineLayout from "@/components/PipelineLayout.vue";
import UIComponentCard from "@/components/UIComponentCard.vue";
import {
  createCS,
  deleteCS,
  getCSList,
  updateCS,
  type CSItem,
  type CSRequest,
} from "@/services/csService";

const queryClient = useQueryClient();
const showModal = ref(false);
const editingId = ref<number | null>(null);
const form = reactive<CSRequest>({
  nama: "",
  cs: "",
  wa: "",
  status: "active",
  api_key: "",
  is_official: false,
  accepts_new_donors: false,
  new_donor_priority: 0,
});

const { data, isLoading, isError } = useQuery({
  queryKey: ["cs-list"],
  queryFn: getCSList,
});
const csList = computed(() => data.value ?? []);

const saveMutation = useMutation({
  mutationFn: (payload: CSRequest) =>
    editingId.value ? updateCS(editingId.value, payload) : createCS(payload),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ["cs-list"] });
    showModal.value = false;
    toast.success("Data CS berhasil disimpan");
  },
  onError: () => toast.error("Gagal menyimpan data CS"),
});

const deleteMutation = useMutation({
  mutationFn: deleteCS,
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ["cs-list"] });
    toast.success("CS berhasil dihapus");
  },
});

const resetForm = () => {
  editingId.value = null;
  Object.assign(form, {
    nama: "",
    cs: "",
    wa: "",
    status: "active",
    api_key: "",
    is_official: false,
    accepts_new_donors: false,
    new_donor_priority: 0,
  });
};

const openCreate = () => {
  resetForm();
  showModal.value = true;
};

const openEdit = (item: CSItem) => {
  editingId.value = item.id;
  Object.assign(form, {
    nama: item.nama ?? "",
    cs: item.cs ?? "",
    wa: item.wa ?? "",
    status: item.status ?? "",
    api_key: "",
    is_official: item.is_official,
    accepts_new_donors: item.accepts_new_donors,
    new_donor_priority: item.new_donor_priority,
  });
  showModal.value = true;
};

const save = () => saveMutation.mutate({ ...form });
const remove = (item: CSItem) => {
  if (window.confirm(`Hapus CS ${item.nama || item.id}?`)) {
    deleteMutation.mutate(item.id);
  }
};
</script>
