import type { ComponentProps } from "react";
import { SelectField } from "@coverview/ui";

export default function ScSelectField(props: ComponentProps<typeof SelectField>) {
  return <SelectField {...props} defaultOpen />;
}
