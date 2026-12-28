import HttpClient from "@/helpers/http-client";
import type { CrmCardActionRequest } from "@/types/crm";

// CRM Pipeline
export const getPipeline = async (params = {}) => {
  try {
    const res = await HttpClient.get("/crm/pipeline-stages", { params });
    return res.data.data;
  } catch (error) {
    console.error("Error fetching crm pipeline:", error);
    return [];
  }
};

// CRM Donors — pipeline cases (donasi masuk yang berjalan di kanban)
export const getDonorCases = async (params: Record<string, any> = {}) => {
  try {
    const res = await HttpClient.get("/crm/donors", { params });
    return res.data.data;
  } catch (error) {
    console.error("Error fetching crm donors:", error);
    return { data: [], meta: { total: 0, last_page: 1 } };
  }
};

export const performCrmCardAction = async (data: CrmCardActionRequest) => {
  try {
    const res = await HttpClient.post("/crm/cards/action", data);
    return res.data.data;
  } catch (error) {
    console.error("Error performing CRM card action:", error);
    throw error;
  }
};

// CRM Donor detail — profil lengkap donatur beserta follow up & chat
export const getDonorDetail = async (id: number) => {
  try {
    const res = await HttpClient.get(`/crm/donors/${id}`);
    return res.data.data;
  } catch (error) {
    console.error("Error fetching crm donor detail:", error);
    return null;
  }
};

// transaction detail by invoice
export const getCrmTransactionById = async (id: number) => {
  try {
    const res = await HttpClient.get(`/admin/transactions/${id}`);
    return res.data.data;
  } catch (error) {
    console.error(`Error fetching transaction ${id}:`, error);
    return null;
  }
};

// list project by id user
export const getCrmProjects = async (params = {}) => {
  try {
    const res = await HttpClient.get("/program/projects", { params });
    return res.data.data;
  } catch (error) {
    console.error("Error fetching projects:", error);
    return { data: [], meta: { total: 0, last_page: 1 } };
  }
};

// list kegiatan filter by projectid
export const getCrmKegiatans = async (params = {}) => {
  try {
    const res = await HttpClient.get("/program/kegiatan", { params });
    return res.data.data;
  } catch (error) {
    console.error("Error fetching kegiatans:", error);
    return { data: [], meta: { total: 0, last_page: 1 } };
  }
};

// list report filter by projectid
export const getCrmReports = async (params = {}) => {
  try {
    const res = await HttpClient.get("/program/project-laporan", { params });
    return res.data.data;
  } catch (error) {
    console.error("Error fetching reports:", error);
    return { data: [], meta: { total: 0, last_page: 1 } };
  }
};

// list riwayat transaction by userId
export const getCrmTransactions = async (params = {}) => {
  try {
    const res = await HttpClient.get("/admin/transactions", { params });
    return res.data.data;
  } catch (error) {
    console.error("Error fetching transactions:", error);
    return { data: [], meta: { total: 0, last_page: 1 } };
  }
};

// list template chat crm
export const getCrmChatTemplates = async (params = {}) => {
  try {
    const res = await HttpClient.get("/crm/whatsapp-templates", { params });
    return res.data.data;
  } catch (error) {
    console.error("Error fetching chat templates:", error);
    return { data: [], meta: { total: 0, last_page: 1 } };
  }
};

// detail template chat crm
export const getCrmChatTemplateDetail = async (id: number) => {
  try {
    const res = await HttpClient.get(`/crm/whatsapp-templates/${id}`);
    return res.data.data;
  } catch (error) {
    console.error(`Error fetching chat template ${id}:`, error);
    return null;
  }
};

export type WhacasterTemplate = {
  name: string;
  status?: string;
  language?: string;
  category?: string;
};

export const getWhacasterTemplates = async (): Promise<WhacasterTemplate[]> => {
  const res = await HttpClient.get(
    "/crm/whatsapp-templates/whacaster/templates",
  );
  return res.data.data;
};

// buat template chat baru (khusus type "crm")
export const createCrmChatTemplate = async (data: any) => {
  try {
    const res = await HttpClient.post("/crm/whatsapp-templates", data);
    return res.data.data;
  } catch (error) {
    console.error("Error creating chat template:", error);
    throw error;
  }
};

// update template chat
export const updateCrmChatTemplate = async (id: number, data: any) => {
  try {
    const res = await HttpClient.put(`/crm/whatsapp-templates/${id}`, data);
    return res.data.data;
  } catch (error) {
    console.error(`Error updating chat template ${id}:`, error);
    throw error;
  }
};

// hapus template chat
export const deleteCrmChatTemplate = async (id: number) => {
  try {
    await HttpClient.delete(`/crm/whatsapp-templates/${id}`);
    return true;
  } catch (error) {
    console.error(`Error deleting chat template ${id}:`, error);
    throw error;
  }
};

// template by stage pipeline
export const getCrmChatTemplatesByStage = async (stageId: number) => {
  try {
    const res = await HttpClient.get(
      `/crm/whatsapp-templates/by-pipeline/${stageId}`,
    );
    return res.data.data;
  } catch (error) {
    console.error("Error fetching chat templates by stage:", error);
    return [];
  }
};

// render template chat by template id
export const getCrmChatTemplateById = async (
  templateId: number,
  params = {},
) => {
  try {
    const res = await HttpClient.post(
      `/crm/whatsapp-templates/${templateId}/render`,
      params,
    );
    return res.data.data;
  } catch (error) {
    console.error("Error fetching chat template by id:", error);
    return null;
  }
};

// send chat to donor
export const sendCrmChatToDonor = async (
  id: number,
  data: Record<string, any> | FormData,
) => {
  try {
    let payload = data;
    if (!(data instanceof FormData)) {
      const formData = new FormData();
      Object.entries(data).forEach(([key, value]) => {
        if (value !== null && value !== undefined) {
          formData.append(key, value);
        }
      });
      payload = formData;
    }

    const res = await HttpClient.post(`/crm/donors/${id}/chat`, payload, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return res.data.data;
  } catch (error) {
    console.error("Error sending chat to donor:", error);
    throw error;
  }
};
// jadwalkan Follow Up
export const createFollowUp = async (data: Record<string, any>) => {
  try {
    const res = await HttpClient.post("/crm/follow-ups", data);
    return res.data.data;
  } catch (error) {
    console.error("Error creating follow up:", error);
    throw error;
  }
};

// update status follow up
export const updateStatusFollowUp = async (
  id: number,
  data: Record<string, any>,
) => {
  try {
    const res = await HttpClient.patch(`/crm/follow-ups/${id}/status`, data);
    return res.data.data;
  } catch (error) {
    console.error(`Error updating follow up ${id}:`, error);
    throw error;
  }
};
