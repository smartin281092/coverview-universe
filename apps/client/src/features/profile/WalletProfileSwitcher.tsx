import { useRef, useState } from "react";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Building2, Plus, UserRound, UsersRound } from "lucide-react";
import type { IdentityMe } from "@coverview/api-client";
import { WalletSelect } from "../nitro/WalletSelect";
import { Button } from "@coverview/ui";
import { api } from "../../api";
import { usePassiveIdentity } from "../identity/session-state";
import { ProfileCreateDialog } from "./ProfileCreateDialog";
import { useWalletProfileScope } from "./use-wallet-profile-scope";

function ProfileSwitcher({ identity }: { identity: IdentityMe }) {
  const { t } = useTranslation("profile");
  const { scope } = useWalletProfileScope();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const profiles = useQuery({
    queryKey: ["private", identity.user.id, identity.session.id, "managed-profiles"],
    queryFn: ({ signal }) => api.profiles({ signal }),
    gcTime: 0,
    staleTime: 0,
    retry: false,
    refetchOnWindowFocus: true,
    refetchInterval: (query) => (query.state.error ? false : 15_000),
  });
  const selected = profiles.data?.profiles.find((profile) => profile.id === scope);
  const name =
    scope === "all"
      ? t("scope.all")
      : selected?.isSelf
        ? t("scope.self", { name: selected.displayName })
        : selected?.displayName;
  const choose = (profile: string) => {
    if (profile === "create") {
      setCreating(true);
      return;
    }
    const to = pathname.startsWith("/insurance-requests/")
      ? "/insurance-requests"
      : pathname.startsWith("/documents/")
        ? "/documents"
        : pathname.startsWith("/actions/")
          ? "/actions"
          : pathname.startsWith("/authorizations/")
            ? "/account"
            : pathname;
    void navigate({ to, search: { profile } });
  };
  return (
    <>
      <div className="min-w-0 max-w-60 sm:max-w-72">
        <WalletSelect
          ref={trigger}
          label={t("scope.choose")}
          displayValue={name}
          placeholder={t(profiles.isPending ? "loading" : "scope.unavailable")}
          value={scope}
          disabled={profiles.isPending || profiles.isError}
          onValueChange={choose}
          options={[
            { value: "all", label: t("scope.all"), icon: <UsersRound /> },
            ...(profiles.data?.profiles ?? []).map((p) => ({
              value: p.id,
              label: p.isSelf ? t("scope.self", { name: p.displayName }) : p.displayName,
              icon: p.kind === "legal_entity" ? <Building2 /> : <UserRound />,
            })),
            {
              value: "create",
              label: t("scope.create"),
              icon: <Plus />,
              disabled: (profiles.data?.profiles.length ?? 50) >= 50,
            },
          ]}
        />
        {profiles.isError && (
          <Button
            variant="link"
            className="h-auto p-0 text-xs"
            onClick={() => void profiles.refetch()}
          >
            {t("retry")}
          </Button>
        )}
      </div>
      {creating && (
        <ProfileCreateDialog
          identity={identity}
          returnFocus={trigger}
          open
          onOpenChange={setCreating}
          onCreated={(profile) =>
            void navigate({ to: "/profile", search: { profile, person: profile } })
          }
        />
      )}
    </>
  );
}

export function WalletProfileSwitcher() {
  const identity = usePassiveIdentity();
  if (!identity.data || identity.isFetching || identity.isError) return null;
  return (
    <ProfileSwitcher
      key={`${identity.data.user.id}:${identity.data.session.id}`}
      identity={identity.data}
    />
  );
}
