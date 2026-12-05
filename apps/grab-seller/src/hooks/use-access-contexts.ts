import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../app/AuthContext";

export function useAccessContexts() {
  const { isAuthenticated, user, listAccessContexts } = useAuth();

  return useQuery({
    queryKey: [
      "identity",
      "access-contexts",
      user?.id ?? null,
      user?.currentAccessContext?.assignmentId ?? null,
    ],
    queryFn: listAccessContexts,
    enabled: isAuthenticated,
    staleTime: 60_000,
  });
}
