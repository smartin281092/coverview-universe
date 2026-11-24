import { useTranslation } from "react-i18next";
import { SignaturePad as SharedSignaturePad } from "@coverview/ui/signature-pad";
import type { ComponentProps } from "react";
export function SignaturePad(props: Omit<ComponentProps<typeof SharedSignaturePad>, "labels">) {
  const { t } = useTranslation("authorizations");
  return (
    <SharedSignaturePad
      {...props}
      labels={{
        drawHelp: t("signing.drawHelp"),
        keyboardHelp: t("signing.keyboardHelp"),
        drawLabel: t("signing.drawLabel"),
        penDown: t("signing.penDown"),
        penUp: t("signing.penUp"),
        clear: t("signing.clear"),
      }}
    />
  );
}
