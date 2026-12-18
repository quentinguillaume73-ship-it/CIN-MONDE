"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const statuses = [
  ["watchlist", "À voir"],
  ["watching", "En cours"],
  ["completed", "Terminé"],
  ["paused", "En pause"],
  ["dropped", "Abandonné"],
] as const;

export default function LibraryItemActions({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  const [nextStatus, setNextStatus] = useState(status);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function updateStatus() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/bibliotheque", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: nextStatus }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Modification impossible.");
      setMessage("Statut mis à jour.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Une erreur est survenue.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteItem() {
    if (!window.confirm("Supprimer définitivement ce titre de votre bibliothèque ?")) return;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/bibliotheque", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Suppression impossible.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Une erreur est survenue.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="library-item-actions">
      <select aria-label="Modifier le statut" value={nextStatus} onChange={(event) => setNextStatus(event.target.value)} disabled={busy}>
        {statuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
      <button type="button" onClick={updateStatus} disabled={busy || nextStatus === status}>{busy ? "…" : "Enregistrer"}</button>
      <button type="button" className="library-delete" onClick={deleteItem} disabled={busy}>Supprimer</button>
      {message && <small className="library-action-message" role="status">{message}</small>}
    </div>
  );
}
