// Copyright © 2026 Atharv Hatwar. AGPL-3.0-only
import { useRef, useState } from "react";
import qr from "../resources/branding/support-upi.png";

export function Support() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [status, setStatus] = useState("");
  const upi = "hatwaratharv@ybl";
  return (
    <>
      <button
        onClick={() => {
          setStatus("");
          dialog.current?.showModal();
        }}
      >
        Support TRIKAAL
      </button>
      <dialog ref={dialog} aria-labelledby="support-title">
        <h2 id="support-title">Support TRIKAAL</h2>
        <p>
          Scan with your UPI app to donate to Atharv Hatwar. Choose the amount
          in your payment app.
        </p>
        <img
          src={qr}
          width="220"
          height="220"
          alt="Donation QR for Atharv Hatwar"
        />
        <p>
          <b>{upi}</b>
        </p>
        <div className="row">
          <button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(upi);
                setStatus("UPI ID copied.");
              } catch {
                setStatus("Select and copy the UPI ID above.");
              }
            }}
          >
            Copy UPI ID
          </button>
          <button onClick={() => dialog.current?.close()}>Close</button>
        </div>
        <small role="status">{status}</small>
      </dialog>
    </>
  );
}
