import { nitro } from "../../content/fr/nitro";

export const phone = "tel:" + nitro.phone.replaceAll(" ", "");
export function mail(topic: keyof typeof nitro.mail) {
  const { subject, body } = nitro.mail[topic];
  return `mailto:${nitro.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
