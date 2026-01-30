/**
 * Custom Hook for Water Rate Management
 * Extracts all business logic from component
 * Uses actions layer for all data operations
 */

import { useState, useMemo } from "react";
import useSWR from "swr";
import { WaterRate } from "@/lib/constants/waterRates";
import { waterRateActions } from "@/app/water-master/waterRateActions";
import { toast } from "sonner";

interface UseRateManagementReturn {
  rates: WaterRate[];
  filteredRates: WaterRate[];
  paginatedRates: WaterRate[];
  stats: {
    total: number;
    meter: number;
    nonMeter: number;
    active: number;
  };
  currentPage: number;
  totalPages: number;
  entriesPerPage: number;
  selectedRows: number[];
  searchQuery: string;
  selectedCategory: string;
  selectedConnectionType: string;
  selectedTapSize: string;
  isLoading: boolean;
  setSearchQuery: (query: string) => void;
  setSelectedCategory: (category: string) => void;
  setSelectedConnectionType: (type: string) => void;
  setSelectedTapSize: (size: string) => void;
  setCurrentPage: (page: number | ((prev: number) => number)) => void;
  setEntriesPerPage: (entries: number) => void;
  setSelectedRows: (rows: number[] | ((prev: number[]) => number[])) => void;
  addRate: (rate: Omit<WaterRate, "id">) => Promise<void>;
  updateRate: (id: number, rate: Partial<WaterRate>) => Promise<void>;
  deleteRate: (id: number) => Promise<void>;
  deleteSelectedRates: () => Promise<void>;
  toggleStatus: (id: number) => Promise<void>;
  clearFilters: () => void;
  selectAllOnPage: () => void;
  selectRow: (id: number) => void;
  refreshRates: () => Promise<void>;
  exportToCSV: () => Promise<void>;
}

export function useRateManagement(): UseRateManagementReturn {
  const [currentPage, setCurrentPage] = useState(1);
  const [entriesPerPage, setEntriesPerPage] = useState(10);
  const [selectedRows, setSelectedRows] = useState<number[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedConnectionType, setSelectedConnectionType] = useState("");
  const [selectedTapSize, setSelectedTapSize] = useState("");

  // SWR for fetching rates
  const fetchRates = async () => {
    const result = await waterRateActions.fetchRates();
    if (result.success && result.data) {
      return result.data;
    }
    return [];
  };
  const { data: rates = [], isLoading, mutate } = useSWR("water-rates", fetchRates, { revalidateOnFocus: false });
  
    // Use WaterRate from constants, which includes all required fields

  // Memoized filtered rates
  const filteredRates = useMemo(() => {
    return rates.filter((rate) => {
      const matchesSearch =
        (rate.category?.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
        (rate.connectionType?.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
        (rate.tapSize?.toLowerCase() || '').includes(searchQuery.toLowerCase());

      const matchesCategory = !selectedCategory || rate.category === selectedCategory;
      const matchesConnectionType = !selectedConnectionType || rate.connectionType === selectedConnectionType;
      const matchesTapSize = !selectedTapSize || rate.tapSize === selectedTapSize;

      return matchesSearch && matchesCategory && matchesConnectionType && matchesTapSize;
    });
  }, [rates, searchQuery, selectedCategory, selectedConnectionType, selectedTapSize]);

  // Memoized stats
  const stats = useMemo(() => {
    const activeRates = rates.filter((r) => r.status === "Active");
    const avgRate = rates.length > 0 
      ? Math.round(rates.reduce((sum, r) => sum + r.ratePerKL, 0) / rates.length)
      : 0;
    const uniqueCategories = new Set(rates.map(r => r.category));
    return {
      total: rates.length,
      meter: rates.filter((r) => r.connectionType === "Meter").length,
      nonMeter: rates.filter((r) => r.connectionType === "No Meter").length,
      active: activeRates.length,
      avgRate,
      categories: uniqueCategories.size,
    };
  }, [rates]);

  // Refresh rates using SWR mutate
  const refreshRates = async () => {
    await mutate();
  };

  // Pagination
  const totalPages = Math.ceil(filteredRates.length / entriesPerPage);
  const startIndex = (currentPage - 1) * entriesPerPage;
  const paginatedRates = filteredRates.slice(startIndex, startIndex + entriesPerPage);

  // Rate operations using actions, using SWR mutate for revalidation
  const addRate = async (rate: Omit<WaterRate, "id">) => {
    const result = await waterRateActions.createRate(rate);
    if (result.success && result.data) {
      await mutate();
    }
  };

  const updateRate = async (id: number, updates: Partial<WaterRate>) => {
    const result = await waterRateActions.updateRate(id, updates);
    if (result.success && result.data) {
      await mutate();
    }
  };

  const deleteRate = async (id: number) => {
    const result = await waterRateActions.deleteRate(id);
    if (result.success) {
      setSelectedRows((prev) => prev.filter((rowId) => rowId !== id));
      await mutate();
    }
  };

  const deleteSelectedRates = async () => {
    if (selectedRows.length === 0) {
      toast.error("Please select at least one record");
      return;
    }
    const result = await waterRateActions.deleteMultipleRates(selectedRows);
    if (result.success) {
      setSelectedRows([]);
      await mutate();
    }
  };

  const toggleStatus = async (id: number) => {
    const result = await waterRateActions.toggleRateStatus(id);
    if (result.success && result.data) {
      await mutate();
    }
  };

  const exportToCSV = async () => {
    await waterRateActions.exportToCSV(filteredRates);
  };

  const clearFilters = () => {
    setSelectedCategory("");
    setSelectedConnectionType("");
    setSelectedTapSize("");
    setSearchQuery("");
    setCurrentPage(1);
    toast.info("All filters cleared");
  };

  const selectAllOnPage = () => {
    if (selectedRows.length === paginatedRates.length && paginatedRates.length > 0) {
      setSelectedRows([]);
    } else {
      setSelectedRows(paginatedRates.map((r) => r.id));
    }
  };

  const selectRow = (id: number) => {
    setSelectedRows((prev) =>
      prev.includes(id) ? prev.filter((rowId) => rowId !== id) : [...prev, id]
    );
  };

  return {
    rates,
    filteredRates,
    paginatedRates,
    stats,
    currentPage,
    totalPages,
    entriesPerPage,
    selectedRows,
    searchQuery,
    selectedCategory,
    selectedConnectionType,
    selectedTapSize,
    isLoading,
    setSearchQuery,
    setSelectedCategory,
    setSelectedConnectionType,
    setSelectedTapSize,
    setCurrentPage,
    setEntriesPerPage,
    setSelectedRows,
    addRate,
    updateRate,
    deleteRate,
    deleteSelectedRates,
    toggleStatus,
    clearFilters,
    selectAllOnPage,
    selectRow,
    refreshRates,
    exportToCSV,
  };
}
