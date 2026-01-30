import useSWR from 'swr';

export interface Zone {
  ZoneID: number;
  Description: string;
  DescriptionEnglish: string;
  SequenceNo: number;
  IsActive: boolean;
}
const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ;
export function useZones() {
  const { data, error, isLoading } = useSWR('zones', async () => {
    const res = await fetch(`${BASE_URL}/zone-master`);
    if (!res.ok) throw new Error("Failed to fetch zones");
    const data = await res.json();
    return Array.isArray(data.items) ? data.items : [];
  });
  return { zones: data || [], loading: isLoading, error };
}
