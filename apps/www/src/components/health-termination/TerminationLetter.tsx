import type { HealthTerminationDetails } from "@coverview/api-client/health-termination";
import { healthTermination as copy } from "../../content/fr/health-termination";
import { letterContent } from "./letter";

export function TerminationLetter({
  values,
  issuedOn,
  drawing,
}: {
  values: HealthTerminationDetails;
  issuedOn: string;
  drawing: [number, number][][];
}) {
  const letter = letterContent(values, issuedOn);
  return (
    <article className="termination-letter" aria-label={copy.previewLabel}>
      <div className="termination-addresses">
        <address>
          {letter.sender.map((line, i) => (
            <span key={i}>{line}</span>
          ))}
        </address>
        <address>
          {letter.recipient.map((line, i) => (
            <span key={i}>{line}</span>
          ))}
        </address>
      </div>
      <p className="termination-letter-date">{letter.date}</p>
      <h2>{letter.subject}</h2>
      <p className="termination-reference">{letter.reference}</p>
      {letter.paragraphs.map((paragraph, i) => (
        <p key={i}>{paragraph}</p>
      ))}
      <div className="termination-letter-signature" aria-hidden="true">
        <svg viewBox="0 0 600 200">
          {drawing.map((stroke, i) => (
            <polyline
              key={i}
              points={stroke.map(([x, y]) => `${x * 600},${y * 200}`).join(" ")}
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
        </svg>
      </div>
      <p className="termination-signer">{letter.name}</p>
    </article>
  );
}
