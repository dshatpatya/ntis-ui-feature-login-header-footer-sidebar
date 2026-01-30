
import useSWR from 'swr';
import apiService from "@/lib/api/apiService";

export interface Ward {
  wardID: number;
  description: string;
  descriptionEnglish: string;
  zoneID: number;
  sequenceNo: number;
  isActive: boolean;
  createdBy: number;
  createdDate: string;
  updatedBy?: number;
  updatedDate?: string;
}

export function useWards() {
  const { data, error, isLoading } = useSWR('wards', async () => {
    const data = await apiService.getWards({ pageNumber: 1, pageSize: 1000 });
    const items = Array.isArray(data?.items) ? data.items : [];
    return items.map((w: any) => ({
      wardID: w.wardID,
      description: w.description || w.wardName || "",
      descriptionEnglish: w.descriptionEnglish || w.wardCode || "",
      zoneID: w.zoneID,
      sequenceNo: w.sequenceNo || w.SequenceNo || 0,
      isActive: typeof w.isActive === 'boolean' ? w.isActive : (w.isActive ?? true),
      createdBy: w.createdBy,
      createdDate: w.createdDate,
      updatedBy: w.updatedBy,
      updatedDate: w.updatedDate,
    }));
  });
  return { wards: data || [], loading: isLoading, error };
}

