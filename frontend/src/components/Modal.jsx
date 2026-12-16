import { useEffect } from "react";
import { X } from "lucide-react";

export default function Modal({ title, description, onClose, children, size = "medium" }) {
  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div className="sim-modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section className={`sim-modal sim-modal-${size}`} role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <header className="sim-modal-header">
          <div>
            <h2 id="modal-title">{title}</h2>
            {description && <p>{description}</p>}
          </div>
          <button type="button" className="sim-icon-button" aria-label="Close dialog" onClick={onClose}><X size={18} /></button>
        </header>
        <div className="sim-modal-content">{children}</div>
      </section>
    </div>
  );
}
