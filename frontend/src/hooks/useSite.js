import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
export const useSite = () => useQuery({ queryKey: ["site"], queryFn: () => api("/public/site"), staleTime: 60_000 });
