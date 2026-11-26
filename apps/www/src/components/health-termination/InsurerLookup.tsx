import { useEffect, useRef, useState } from "react";
import type { TerminationContact } from "@coverview/api-client/termination-contacts";
import { terminationDirectory as copy } from "../../content/fr/termination-directory";
const normalize = (value: string) =>
  value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase().trim();
export function InsurerLookup({
  apiUrl,
  value,
  onChange,
  onSelect,
}: {
  apiUrl: string;
  value: string;
  onChange: (value: string) => void;
  onSelect: (contact: TerminationContact) => void;
}) {
  const edited = useRef(false);
  const [contacts, setContacts] = useState<TerminationContact[]>([]);
  const [state, setState] = useState("loading");
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<TerminationContact | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    void import("@coverview/api-client/termination-contacts")
      .then((api) => api.loadTerminationContacts(apiUrl, controller.signal))
      .then((data) => {
        setContacts(data.contacts);
        setState("ready");
      })
      .catch(() => {
        if (!controller.signal.aborted) setState("failed");
      });
    return () => controller.abort();
  }, [apiUrl]);
  useEffect(() => {
    if (selected || !edited.current || !value.trim()) return;
    const exact = contacts.filter((contact) =>
      [contact.name, ...contact.aliases].some((name) => normalize(name) === normalize(value)),
    );
    if (exact.length === 1 && exact[0]) {
      setSelected(exact[0]);
      setOpen(false);
      onSelect(exact[0]);
    }
  }, [contacts, value, selected, onSelect]);
  const query = normalize(value);
  const matches =
    query.length > 0
      ? contacts
          .filter((contact) =>
            [contact.name, ...contact.aliases].some((name) => normalize(name).includes(query)),
          )
          .slice(0, 8)
      : [];
  function select(contact: TerminationContact) {
    setSelected(contact);
    setOpen(false);
    onSelect(contact);
  }
  function change(text: string) {
    edited.current = true;
    setSelected(null);
    onChange(text);
    setOpen(true);
    const exact = contacts.filter((contact) =>
      [contact.name, ...contact.aliases].some((name) => normalize(name) === normalize(text)),
    );
    if (exact.length === 1 && exact[0]) select(exact[0]);
  }
  return (
    <div className="termination-field termination-directory">
      <label htmlFor="termination-insurer">{copy.label}</label>
      <input
        id="termination-insurer"
        autoComplete="off"
        maxLength={100}
        value={value}
        onFocus={() => setOpen(true)}
        onChange={(event) => change(event.target.value)}
        aria-describedby="insurer-help"
        aria-controls={open && matches.length ? "insurer-options" : undefined}
        onKeyDown={(event) => {
          if (event.key === "Escape") setOpen(false);
          if (event.key === "ArrowDown" && matches.length) {
            event.preventDefault();
            document.querySelector<HTMLButtonElement>("#insurer-options button")?.focus();
          }
        }}
      />
      {open && matches.length > 0 && (
        <ul id="insurer-options" className="termination-options" aria-label={copy.results}>
          {matches.map((contact) => (
            <li key={contact.id}>
              <button type="button" onClick={() => select(contact)}>
                <strong>{contact.name}</strong>
                <span>
                  {contact.postalCode} {contact.city}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p id="insurer-help" className="termination-field-help" role="status">
        {state === "failed"
          ? copy.unavailable
          : state === "loading"
            ? copy.loading
            : selected
              ? copy.filled
              : copy.help}
      </p>
      {selected && (
        <a
          className="termination-source"
          href={selected.sourceUrl}
          target="_blank"
          rel="noreferrer"
        >
          {selected.addressKind === "termination" ? copy.terminationSource : copy.officialSource} ↗
        </a>
      )}
    </div>
  );
}
