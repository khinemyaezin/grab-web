import { useCallback } from "react";
import type { HateoasLink } from "@khinemyaezin/seller-api";
import { useUpdateStorefrontMutation } from "@/features/storefront/api/use-storefronts";
import type {
  StorefrontResponse,
  UpdateStorefrontProfileRequest,
} from "@/features/storefront/types";

export type UseUpdateStorefrontCommandProps = {
  link?: HateoasLink;
};

export type UseUpdateStorefrontCommandResult = {
  execute: (payload: UpdateStorefrontProfileRequest) => Promise<StorefrontResponse>;
  reset: () => void;
  isPending: boolean;
  isSuccess: boolean;
  link: HateoasLink | undefined;
};

export function useUpdateStorefrontCommand({
  link,
}: UseUpdateStorefrontCommandProps = {}): UseUpdateStorefrontCommandResult {
  const { mutateAsync, reset, isPending, isSuccess } = useUpdateStorefrontMutation();

  const execute = useCallback(
    async (payload: UpdateStorefrontProfileRequest) => {
      if (!link) {
        throw new Error("Missing update link");
      }
      return mutateAsync({ link, request: payload });
    },
    [link, mutateAsync],
  );

  return { execute, reset, isPending, isSuccess, link };
}
