import {
  supplementaryCantons,
  type SupplementaryCanton,
  type SupplementaryCatalog,
} from "@coverview/api-client/supplementary-insurance";
import { supplementaryCopy as copy } from "../../content/fr/supplementary";
import { interpolate, type Profile } from "./supplementary-model";
import { ScSelect } from "./ScSelect";

export type ProfileSetting = "birth" | "sex" | "canton";
const years = Array.from({ length: 2026 - 1927 + 1 }, (_, index) => 2026 - index);

// Opens a profile setting from elsewhere (an assistant's assumption): focus, then the list.
export function openProfileSetting(prefix: string, setting: ProfileSetting) {
  const select = document.getElementById(`${prefix}-${setting}`);
  if (!(select instanceof HTMLButtonElement) && !(select instanceof HTMLSelectElement)) return;
  select.scrollIntoView({ block: "center", behavior: "smooth" });
  select.focus({ preventScroll: true });
  // Open the shared combobox through the same handler as its ArrowDown keyboard action.
  select.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
}

/**
 * The price profile as pills using Wallet's select. Without a choice, the default is named
 * as such. In a panel or a form, « rows »
 * lays the same selects out as a settings list: label on the left, value on the right.
 */
export function ProfilePills({
  prefix,
  profile,
  onChange,
  localities,
  tone = "dark",
  title = true,
  layout = "pills",
}: {
  prefix: string;
  profile: Profile;
  onChange: (profile: Profile) => void;
  localities: SupplementaryCatalog["localities"] | undefined;
  tone?: "dark" | "light";
  title?: boolean;
  layout?: "pills" | "rows";
}) {
  const rows = layout === "rows";
  const locality = (canton: SupplementaryCanton) =>
    localities?.find((item) => item.canton === canton)?.locality ?? copy.profile.cantons[canton];
  return (
    <div
      className={`sc-profile is-${tone}${rows ? " is-rows" : ""}`}
      role="group"
      aria-label={copy.profile.title}
    >
      {title && <span className="sc-profile-title">{copy.profile.title}</span>}
      <div className="sc-profile-pills">
        <div className="sc-pill">
          <span className="sc-pill-label">
            {rows ? copy.profile.birthYear : copy.profile.birthYearShort}
          </span>
          <ScSelect
            id={`${prefix}-birth`}
            label={copy.profile.birthYear}
            value={String(profile.birthYear ?? "")}
            onChange={(value) =>
              onChange({
                ...profile,
                birthYear: value ? Number(value) : null,
              })
            }
            options={[
              { value: "", label: copy.profile.birthYearDefault },
              ...years.map((year) => ({ value: String(year), label: String(year) })),
            ]}
          />
        </div>
        <div className="sc-pill">
          <span className="sc-pill-label">{copy.profile.sex}</span>
          <ScSelect
            id={`${prefix}-sex`}
            label={copy.profile.sex}
            value={profile.sex ?? ""}
            onChange={(value) =>
              onChange({
                ...profile,
                sex: value === "female" || value === "male" ? value : null,
              })
            }
            options={[
              { value: "", label: copy.profile.sexUnset },
              { value: "female", label: copy.profile.sexOptions.female },
              { value: "male", label: copy.profile.sexOptions.male },
            ]}
          />
        </div>
        <div className="sc-pill">
          <span className="sc-pill-label">{copy.profile.canton}</span>
          <ScSelect
            id={`${prefix}-canton`}
            label={copy.profile.canton}
            value={profile.canton ?? ""}
            onChange={(value) =>
              onChange({
                ...profile,
                canton: supplementaryCantons.find((item) => item === value) ?? null,
              })
            }
            options={[
              { value: "", label: copy.profile.cantonDefault },
              ...supplementaryCantons.map((canton) => ({
                value: canton,
                label: interpolate(copy.profile.cantonOption, {
                  canton: copy.profile.cantons[canton],
                  locality: locality(canton),
                }),
              })),
            ]}
          />
        </div>
      </div>
    </div>
  );
}
