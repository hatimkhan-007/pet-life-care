import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Site } from "@/lib/types";
export const useSite = () => useQuery({ queryKey: ["site"], queryFn: () => api<Site>("/public/site"), staleTime: 60_000 });
