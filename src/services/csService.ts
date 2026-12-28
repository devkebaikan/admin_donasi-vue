import HttpClient from "@/helpers/http-client";

export type CSItem = {
  id: number;
  cs?: string;
  wa?: string;
  status?: string;
  nama?: string;
  is_official: boolean;
  accepts_new_donors: boolean;
  new_donor_priority: number;
  donor_count: number;
  has_api_key: boolean;
  has_watzap_key: boolean;
  has_filovasia_key: boolean;
};

export type CSRequest = {
  cs?: string;
  wa?: string;
  status?: string;
  nama?: string;
  api_key?: string;
  watzap_key?: string;
  filovasia_key?: string;
  is_official: boolean;
  accepts_new_donors: boolean;
  new_donor_priority: number;
};

export const getCSList = async (): Promise<CSItem[]> => {
  const res = await HttpClient.get("/cs");
  return res.data.data;
};

export const createCS = async (payload: CSRequest) => {
  const res = await HttpClient.post("/cs", payload);
  return res.data.data;
};

export const updateCS = async (id: number, payload: CSRequest) => {
  const res = await HttpClient.put(`/cs/${id}`, payload);
  return res.data.data;
};

export const deleteCS = async (id: number) => {
  await HttpClient.delete(`/cs/${id}`);
};
