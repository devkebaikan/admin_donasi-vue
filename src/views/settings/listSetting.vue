<template>
  <VerticalLayout>
    <!-- Filter Section -->
    <b-card class="mb-3">
      <template #header>
        <div class="d-flex justify-content-between align-items-center">
          <h5 class="mb-0"><i class="bx bx-filter-alt me-1"></i>Filter</h5>
          <b-button
            v-if="hasActiveFilters"
            size="sm"
            variant="outline-danger"
            @click="clearFilters"
          >
            <i class="bx bx-reset me-1"></i>Reset Filter
          </b-button>
        </div>
      </template>

      <b-row>
        <!-- Search -->
        <b-col cols="12" md="4" class="mb-3">
          <label class="form-label fw-semibold">Search</label>
          <b-input-group>
            <span class="input-group-text">
              <i class="bx bx-search"></i>
            </span>
            <b-form-input
              v-model="searchQuery"
              type="text"
              placeholder="Cari nama setting..."
              debounce="500"
              @update:model-value="resetPage"
          /></b-input-group>
        </b-col>
      </b-row>
    </b-card>

    <!-- Table -->
    <b-row>
      <b-col>
        <UIComponentCard id="basic" title="Settings">
          <!-- <div class="d-flex justify-content-end mb-3">
            <b-button
              variant="primary"
              @click="router.push('/settings/create')"
            >
              <i class="bx bx-plus fs-16 me-1"></i>Create New Setting
            </b-button>
          </div> -->

          <!-- Type Tabs -->
          <b-tabs
            v-model="activeTab"
            content-class="pt-0 mb-3"
            class="mt-1"
            pills
            @update:model-value="onTabChange"
            nav-wrapper-class="d-flex"
            justified
          >
            <b-tab v-for="tab in tabs" :key="tab.id" :id="tab.id">
              <template #title>
                <span class="d-none d-sm-block">
                  {{ tab.label }}
                </span>
              </template>
            </b-tab>
          </b-tabs>

          <div v-if="isLoading" class="text-center p-4">
            <b-spinner variant="primary" />
            <p class="mt-2">Loading settings...</p>
          </div>

          <div v-else-if="isError" class="alert alert-danger">
            Error loading settings: {{ error?.message || "Please try again." }}
          </div>

          <div v-else>
            <!-- Active Filters -->
            <div
              v-if="hasActiveFilters"
              class="mb-3 d-flex flex-wrap gap-2 align-items-center"
            >
              <span class="text-muted small">Active filters:</span>

              <b-badge
                v-if="selectedType"
                variant="primary"
                class="d-flex align-items-center gap-1"
              >
                Type: {{ selectedType }}
                <i class="bx bx-x cursor-pointer" @click="resetTypeTab"></i>
              </b-badge>

              <b-badge
                v-if="searchQuery"
                variant="primary"
                class="d-flex align-items-center gap-1"
              >
                Search: "{{ searchQuery }}"
                <i class="bx bx-x cursor-pointer" @click="searchQuery = ''"></i>
              </b-badge>
            </div>

            <GridJsTable
              id="table-gridjs"
              :key="tableKeyString"
              :options="tableOptions"
            />

            <div class="d-flex justify-content-between align-items-center mt-3">
              <div class="text-muted">
                Showing page {{ currentPage }} of {{ totalPages }} (Total:
                {{ totalRows }} settings)
              </div>
              <b-pagination
                v-model="currentPage"
                :total-rows="totalRows"
                :per-page="perPageItem"
                prev-text="Previous"
                next-text="Next"
                align="right"
              />
            </div>

            <div v-if="isFetching" class="text-center mt-2">
              <small class="text-muted">
                <b-spinner small class="me-1" />Updating...
              </small>
            </div>
          </div>
        </UIComponentCard>
      </b-col>
    </b-row>

    <!-- Modal Edit Setting -->
    <b-modal
      v-model="showEditModal"
      title="Edit Setting"
      centered
      :ok-disabled="isSubmitting"
      ok-title="Simpan"
      cancel-title="Batal"
      ok-variant="primary"
      size="lg"
      @ok.prevent="handleSaveSetting"
    >
      <form @submit.prevent="handleSaveSetting">
        <b-row class="g-3">
          <!-- Setting Name (Read-only) -->
          <b-col cols="12">
            <b-form-group label="Nama Setting" label-for="setting-name">
              <b-form-input
                id="setting-name"
                :model-value="selectedSetting?.name"
                readonly
                disabled
              />
            </b-form-group>
          </b-col>

          <!-- Setting Value (Editable) -->
          <b-col cols="12">
            <b-form-group label="Value" label-for="setting-value">
              <b-form-checkbox
                v-if="settingValueType === 'boolean'"
                id="setting-value"
                v-model="editBooleanValue"
                switch
                :disabled="isSubmitting"
              >
                {{ editBooleanValue ? "Aktif (true)" : "Tidak aktif (false)" }}
              </b-form-checkbox>

              <b-form-input
                v-else-if="settingValueType === 'date'"
                id="setting-value"
                v-model="editValue"
                type="date"
                :disabled="isSubmitting"
              />

              <b-form-select
                v-else-if="settingValueType === 'program_id'"
                id="setting-value"
                v-model="editProgramId"
                :disabled="isSubmitting"
              >
                <b-form-select-option :value="null">
                  Pilih program
                </b-form-select-option>
                <b-form-select-option
                  v-for="program in programOptions"
                  :key="program.id"
                  :value="String(program.id)"
                >
                  {{ program.name || program.title || program.judul || `Program ${program.id}` }}
                </b-form-select-option>
              </b-form-select>

              <b-form-input
                v-else-if="settingValueType === 'number' || settingValueType === 'integer'"
                id="setting-value"
                v-model="editValue"
                type="number"
                :disabled="isSubmitting"
              />

              <div v-else-if="settingValueType === 'json'">
                <b-form-textarea
                  id="setting-value"
                  v-model="editValue"
                  rows="4"
                  placeholder="Masukkan JSON..."
                  :disabled="isSubmitting"
                  :class="{ 'is-invalid': jsonError }"
                />
                <small v-if="jsonError" class="text-danger">
                  {{ jsonError }}
                </small>
              </div>

              <b-form-input
                v-else
                id="setting-value"
                v-model="editValue"
                :disabled="isSubmitting"
              />
            </b-form-group>
          </b-col>
        </b-row>
      </form>

      <template #footer="{ cancel }">
        <b-button
          variant="secondary"
          @click="cancel()"
          :disabled="isSubmitting"
        >
          Batal
        </b-button>
        <b-button
          variant="primary"
          @click="handleSaveSetting"
          :disabled="isSubmitting"
        >
          <b-spinner v-if="isSubmitting" small class="me-1" />
          {{ isSubmitting ? "Menyimpan..." : "Simpan" }}
        </b-button>
      </template>
    </b-modal>

   
  </VerticalLayout>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from "vue";
import { useMutation, useQueryClient } from "@tanstack/vue-query";
import Swal from "sweetalert2/dist/sweetalert2.js";
import "sweetalert2/dist/sweetalert2.css";
import VerticalLayout from "@/layouts/VerticalLayout.vue";
import UIComponentCard from "@/components/UIComponentCard.vue";
import GridJsTable from "@/components/GridJsTable.vue";
import { useSettingsTable } from "./components/data";
import { editSettings } from "@/services/settingService";
import { getAllPrograms } from "@/services/programService";

const tabs = [
  { id: "tab-all", label: "All", type: "" },
  { id: "tab-company", label: "Company", type: "company" },
  { id: "tab-apiKey", label: "API_Key", type: "apiKey" },
  { id: "tab-default", label: "Default", type: "default" },
  { id: "tab-migration", label: "Migration", type: "migration" },
  { id: "tab-crm", label: "CRM", type: "crm" },
];

const activeTab = ref(0);
const queryClient = useQueryClient();

const showEditModal = ref(false);
const selectedSetting = ref<{
  id: number;
  name: string;
  value: string;
  type: string;
  value_type?: string;
  parsed_value?: any;
} | null>(null);
const editValue = ref<string | number>("");
const editBooleanValue = ref(false);
const editProgramId = ref<string | null>(null);
const programOptions = ref<Array<{ id: number; name?: string; title?: string; judul?: string }>>([]);

const settingValueType = computed(
  () => selectedSetting.value?.value_type?.toLowerCase() || "string",
);

const jsonError = computed(() => {
  if (settingValueType.value !== "json") return "";
  if (!String(editValue.value).trim()) return "JSON tidak boleh kosong.";

  try {
    JSON.parse(String(editValue.value));
    return "";
  } catch {
    return "Format JSON tidak valid.";
  }
});

const {
  tableOptions,
  tableKeyString,
  tableKey,
  tableData,
  refetch,
  isLoading,
  isError,
  error,
  isFetching,
  selectedType,
  searchQuery,
  currentPage,
  perPageItem,
  totalRows,
  totalPages,
  resetPage,
  handleDelete,
} = useSettingsTable();

const { mutate: doEditSetting, isPending: isSubmitting } = useMutation({
  mutationFn: (payload: Record<string, any>) => editSettings(payload),
  onSuccess: async () => {
    await queryClient.invalidateQueries({ queryKey: ["settings"] });
    tableKey.value++;
    refetch();
    showEditModal.value = false;
    Swal.fire({
      title: "Berhasil!",
      text: "Setting berhasil diperbarui.",
      icon: "success",
      confirmButtonColor: "#ff6c2f",
    });
  },
  onError: (err: any) => {
    console.error("Error updating setting:", err);
    Swal.fire({
      title: "Gagal!",
      text:
        err?.response?.data?.message ||
        err?.message ||
        "Terjadi kesalahan saat memperbarui setting.",
      icon: "error",
      confirmButtonColor: "#ff6c2f",
    });
  },
});

const handleEdit = (id: number) => {
  const item = tableData.value.find((s: any) => s.id == id);
  if (!item) return;
  selectedSetting.value = item;

  const valueType = String(item.value_type || "string").toLowerCase();
  if (valueType === "boolean") {
    editBooleanValue.value =
      item.parsed_value === true ||
      String(item.value).toLowerCase() === "true" ||
      item.value === true;
  } else if (valueType === "program_id") {
    const programId =
      item.parsed_value?.id ??
      item.parsed_value ??
      item.value;
    editProgramId.value = programId ? String(programId) : null;
  } else if (valueType === "date") {
    const dateValue = String(item.parsed_value ?? item.value ?? "");
    editValue.value =
      /^\d{4}-\d{2}-\d{2}/.test(dateValue)
        ? dateValue.slice(0, 10)
        : "";
  } else if (valueType === "json") {
    if (item.parsed_value !== undefined && item.parsed_value !== null) {
      editValue.value =
        typeof item.parsed_value === "string"
          ? item.parsed_value
          : JSON.stringify(item.parsed_value, null, 2);
    } else {
      try {
        const parsed = JSON.parse(item.value);
        editValue.value = JSON.stringify(parsed, null, 2);
      } catch {
        editValue.value = item.value ?? "";
      }
    }
  } else {
    editValue.value = item.parsed_value ?? item.value ?? "";
  }

  showEditModal.value = true;
};

const handleSaveSetting = () => {
  if (!selectedSetting.value) return;

  let value: string | number | boolean | null;
  if (settingValueType.value === "boolean") {
    value = editBooleanValue.value;
  } else if (settingValueType.value === "program_id") {
    value = editProgramId.value ? Number(editProgramId.value) : null;
  } else if (settingValueType.value === "number" || settingValueType.value === "integer") {
    value = editValue.value === "" ? "" : Number(editValue.value);
  } else if (settingValueType.value === "json") {
    if (jsonError.value) return;
    value = JSON.parse(String(editValue.value));
  } else {
    value = String(editValue.value);
  }

  const payload = {
    [selectedSetting.value.name]: value,
  };
  doEditSetting(payload);
};

const onTabChange = (index: number) => {
  selectedType.value = tabs[index]?.type ?? "";
  resetPage();
};

const resetTypeTab = () => {
  activeTab.value = 0;
  onTabChange(0);
};

const hasActiveFilters = computed(
  () => !!(selectedType.value || searchQuery.value),
);

const clearFilters = () => {
  searchQuery.value = "";
  resetTypeTab();
};

const handleGlobalClick = (event: Event) => {
  const target = event.target as HTMLElement;

  const editBtn = target.closest<HTMLElement>(
    '#table-gridjs .edit-btn[data-action="edit"]',
  );
  const deleteBtn = target.closest<HTMLElement>(
    '#table-gridjs .delete-btn[data-action="delete"]',
  );

  if (editBtn) {
    event.preventDefault();
    const id = editBtn.getAttribute("data-id");
    if (id) handleEdit(Number(id));
    return;
  }

  if (deleteBtn) {
    event.preventDefault();
    const id = deleteBtn.getAttribute("data-id");
    if (id) handleDelete(Number(id));
  }
};

onMounted(async () => {
  document.addEventListener("click", handleGlobalClick);
  try {
    programOptions.value = await getAllPrograms();
  } catch {
    programOptions.value = [];
  }
});
onBeforeUnmount(() => document.removeEventListener("click", handleGlobalClick));
</script>
