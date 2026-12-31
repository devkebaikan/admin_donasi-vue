import HttpClient from "@/helpers/http-client";

export interface PhoneAnomaly {
  id: number;
  name: string;
  phone: string;
  suggested_phone: string;
  repairable: boolean;
}

export interface PhoneAnomalyPage {
  data: PhoneAnomaly[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

export const getPhoneAnomalies = async (params: {
  page: number;
  limit: number;
  search?: string;
}): Promise<PhoneAnomalyPage> => {
  const res = await HttpClient.get("/admin/users/phone-anomalies", { params });
  return res.data.data;
};

export const repairPhoneAnomaly = async (id: number) => {
  const res = await HttpClient.put(`/admin/users/${id}/phone/repair`);
  return res.data;
};
