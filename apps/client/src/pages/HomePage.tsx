import { lazy, Suspense } from "react";
import { IdentityBoundary } from "../features/identity/IdentityBoundary";
import { useWalletProfileScope } from "../features/profile/use-wallet-profile-scope";
import { AccountPage } from "./AccountPage";

const Nitro = lazy(() => import("../features/nitro/Wallet"));
export function HomePage() {
  const { profileId } = useWalletProfileScope();
  if (import.meta.env.VITE_WALLET_NITRO === "false") return <AccountPage />;
  return (
    <IdentityBoundary>
      {(identity) => (
        <Suspense fallback={<div role="status">Chargement…</div>}>
          <Nitro
            key={identity.user.id + "." + identity.session.id}
            identity={identity}
            initial={profileId ?? "self"}
          />
        </Suspense>
      )}
    </IdentityBoundary>
  );
}
