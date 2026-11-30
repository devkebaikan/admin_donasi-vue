import HttpClient from "@/helpers/http-client";

export type DashboardSummaryFilters = {
  transaction_type: string;
  start_date: string;
  end_date: string;
};

export const getDashboardSummary = async (filters: DashboardSummaryFilters) => {
  const response = await HttpClient.get<unknown>("/dashboard/summary", {
    params: filters,
  });
  return response.data;
};
