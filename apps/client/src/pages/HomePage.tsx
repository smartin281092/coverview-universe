import { useNavigate } from "@tanstack/react-router";
import type { WalletEntry } from "../features/nitro/routes";
import { lazy, Suspense } from "react";
import { IdentityBoundary } from "../features/identity/IdentityBoundary";
import { useWalletProfileScope } from "../features/profile/use-wallet-profile-scope";

const Nitro = lazy(() => import("../features/nitro/Wallet"));
export function HomePage({
  entry = "home",
  action = null,
}: { entry?: WalletEntry; action?: string | null } = {}) {
  const navigate = useNavigate();
  const { profileId } = useWalletProfileScope();
  return (
    <IdentityBoundary>
      {(identity) => (
        <Suspense fallback={<div role="status">Chargement…</div>}>
          <Nitro
            key={identity.user.id + "." + identity.session.id}
            identity={identity}
            initial={profileId ?? "self"}
            entry={entry}
            selectProfile={(profile) =>
              void navigate({ to: "/", search: { profile }, replace: true })
            }
            leave={() => {
              if (action)
                void navigate({
                  to: "/actions/$actionId",
                  params: { actionId: action },
                  search: { profile: profileId ?? "self" },
                });
              else
                void navigate({ to: "/", search: { profile: profileId ?? "self" }, replace: true });
            }}
          />
        </Suspense>
      )}
    </IdentityBoundary>
  );
}
