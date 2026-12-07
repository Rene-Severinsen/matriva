import React, { useState } from "react";
import { createRoot } from "react-dom/client";
// Exported for this bundle by the review loader; the app's public exports stay unchanged.
import { MoreScreen, SharingScreen, WelcomeScreen, DocumentsScreen, MaintenanceScreen, CompletionNoteModal, HouseDefaultCheckbox, TaskRow } from "../../apps/mobile/src/App";
import { PreviewAlerts } from "./native";

const noop = () => {};
const delay = () => new Promise(resolve => setTimeout(resolve, 600));
const reviewHouse = { id: "house_ui_fixture", addressLabel: "Eksempelvej 1" };
const reviewInvitation = { id: "invite_ui_fixture", addressLabel: "Eksempelvej 2", inviterName: "Alex Jensen" };
const reviewSharingClient = { listHouseMembers: async () => ({ members: [], invitations: [], canManage: true }), inviteHouseMember: noop };
const initialTask = { id: "task_ui_fixture", title: "Kontrollér vinduer", status: "active", source: "user_created", description: "Se efter utætheder.", timing: { type: "none" }, recurrence: null, priceAmountMinor: null, priceCurrency: "DKK", originCatalogKey: null, guideVersionId: null };
function Review() {
  const [mode, setMode] = useState("task");
  const [fail, setFail] = useState(true);
  const [sharingEnabled, setSharingEnabled] = useState(true);
  const [showSharing, setShowSharing] = useState(false);
  const [hasInvitation, setHasInvitation] = useState(false);
  const [busy, setBusy] = useState(false);
  const [task, setTask] = useState(initialTask);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [documents, setDocuments] = useState<any[]>([]);
  const [note, setNote] = useState("");
  const [noteOpen, setNoteOpen] = useState(true);
  const [checked, setChecked] = useState(false);
  const [result, setResult] = useState("");
  const save = async () => { setBusy(true); await delay(); setBusy(false); return !fail; };
  return <>
    <header><h1>Matriva · lokal UI-kontrol</h1><p>Faktiske mobilkomponenter med syntetiske data. Ingen API-, konto-, fil- eller butikshandlinger.</p>
      <label>Visning <select value={mode} onChange={event => { setMode(event.target.value); setShowSharing(false); setError(null); setNoteOpen(true); }}><option value="more">Mere</option><option value="welcome">Velkomst</option><option value="task">Opgaveredigering</option><option value="documents">Dokumenter</option><option value="note">Udført-note</option><option value="targets">Trykfelter</option></select></label>
      {mode === "more"
        ? <><label><input type="checkbox" checked={sharingEnabled} onChange={event => setSharingEnabled(event.target.checked)} />Deling inkluderet</label>
          <label><input type="checkbox" checked={hasInvitation} onChange={event => setHasInvitation(event.target.checked)} />Modtaget invitation</label></>
        : <label><input type="checkbox" checked={fail} onChange={event => setFail(event.target.checked)} />Simulér netværksfejl</label>}
      <p><a href="?appearance=light">Lys</a> · <a href="?appearance=dark">Mørk</a> · <a href="?appearance=dark&width=320&scale=1.8">Mørk, smal og stor tekst</a></p>
      <button onClick={async () => { setResult("Kører…"); try { await runChecks(); setResult("PASS: gemmefejl, ventende gemning, genforsøg og kassér-beskyttelse"); } catch (error) { setResult(`FAIL: ${String(error)}`); } }}>Kør regression</button><output>{result}</output>
    </header>
    <main>
      {mode === "more" && showSharing ? <SharingScreen house={reviewHouse} apiClient={reviewSharingClient}
        sharingEnabled={sharingEnabled} ownerPendingClaims={[]} onResolveOwnerClaim={noop}
        pendingHouseInvitations={hasInvitation ? [reviewInvitation] : []} onAcceptInvitation={() => setHasInvitation(false)}
        onBack={() => setShowSharing(false)} /> : null}
      {mode === "more" && !showSharing ? <MoreScreen profileName="Alex Jensen" isLoggingOut={false} attentionCount={hasInvitation ? 1 : 0}
        sharingEnabled={sharingEnabled}
        onOpenProfile={noop} onOpenSettings={noop} onOpenSharing={() => setShowSharing(true)} onOpenSubscription={noop}
        onOpenGuides={noop} onOpenAbout={noop} onLogout={noop} /> : null}
      {mode === "welcome" ? <div style={{ position: "relative", display: "flex", flexDirection: "column", width: "100%", aspectRatio: "853 / 1844", overflow: "hidden" }}>
        <WelcomeScreen onLogin={noop} onCreateProfile={noop} />
      </div> : null}
      {mode === "task" ? <MaintenanceScreen {...({ house: { id: "house_ui_fixture" }, currentUserId: "user_ui_fixture", tasks: [task], history: [], historyDetail: null, selectedTask: task, recommendations: [], filter: "all", historyYearFilter: null, view: "taskDetail", catalogItems: [], selectedCatalogItem: null, houseFacts: null, onBackToMaintenance: noop, onUpdateTask: async (_: any, patch: any) => { const ok = await save(); if (ok) setTask({ ...task, ...patch }); return ok; }, onDeleteTask: noop, isSaving: busy, isEnrichmentSaving: false, showForm: false, title: "", description: "", deadline: "", price: "", recurrenceInterval: "", onOpenGuideForTask: noop } as any)} /> : null}
      {mode === "documents" ? <DocumentsScreen {...({ documents, error, isSaving: busy, isPicking: false, fileName, onOpenDocument: noop, onDeleteDocument: noop, onPickSource: () => { setFileName("Eksempel.pdf"); setError(null); }, onStartAddDocument: () => { setError(null); return true; }, onClearPickedFile: () => setFileName(null), onSaveDocument: async (metadata: any) => { setError(null); const ok = await save(); if (!ok) setError("Dokumentet kunne ikke gemmes. Prøv igen."); else setDocuments([...documents, { ...metadata, id: "document_ui_fixture", originalFilename: fileName, mimeType: "application/pdf", createdAt: new Date().toISOString(), sizeBytes: 1200 }]); return ok; } } as any)} /> : null}
      {mode === "note" ? <><button onClick={() => setNoteOpen(true)}>Åbn note</button><CompletionNoteModal visible={noteOpen} note={note} doNotAskAgain={checked} isSaving={busy} error={error} onNoteChange={setNote} onDoNotAskAgainChange={setChecked} onCancel={() => { setNoteOpen(false); setNote(""); }} onSave={async () => { const ok = await save(); if (ok) setNoteOpen(false); else setError("Opgaven blev ikke gemt. Prøv igen."); }} /></> : null}
      {mode === "targets" ? <><HouseDefaultCheckbox checked={checked} onPress={() => setChecked(!checked)} /><TaskRow {...({ task, currentUserId: "user_ui_fixture", completing: false, onComplete: noop, onOpen: noop, onEdit: noop, onDelete: noop, openRowId: null, onSwipeOpen: noop } as any)} /></> : null}
    </main><PreviewAlerts />
  </>;
}
const wait = (ms = 50) => new Promise(resolve => setTimeout(resolve, ms));
const assert = (value: unknown, message: string) => { if (!value) throw new Error(message); };
function button(text: string) { const result = [...document.querySelectorAll<HTMLButtonElement>("button")].find(item => item.textContent?.trim() === text); assert(result, `Mangler knap: ${text}`); return result!; }
function enter(element: HTMLInputElement | HTMLTextAreaElement, value: string) { Object.getOwnPropertyDescriptor(element instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, "value")!.set!.call(element, value); element.dispatchEvent(new Event("input", { bubbles: true })); }
async function runChecks() {
  const select = document.querySelector("select")!;
  select.value = "task"; select.dispatchEvent(new Event("change", { bubbles: true })); await wait();
  const failToggle = document.querySelector<HTMLInputElement>('header input[type="checkbox"]')!;
  if (!failToggle.checked) failToggle.click();
  button("Rediger").click(); await wait();
  const input = document.querySelector<HTMLInputElement>('input[aria-label="Titel"]')!; enter(input, "Ændret opgave"); await wait();
  button("Gem").click(); await wait();
  assert(document.querySelector('input[aria-label="Titel"]'), "Redigering forsvandt under ventende gemning");
  await wait(700);
  assert(document.querySelector<HTMLInputElement>('input[aria-label="Titel"]')?.value === "Ændret opgave", "Gemmefejl mistede kladden");
  assert(document.querySelector('[role="alert"]'), "Gemmefejl blev ikke vist i redigeringen");
  failToggle.click(); await wait(); button("Gem").click(); await wait(700);
  assert(!document.querySelector('input[aria-label="Titel"]'), "Bekræftet gemning afsluttede ikke redigeringen");
  button("Rediger").click(); await wait(); enter(document.querySelector<HTMLInputElement>('input[aria-label="Titel"]')!, "Ugemt opgave"); await wait();
  button("Annuller").click(); await wait(); assert(document.querySelector('[role="alertdialog"]'), "Annuller mistede ændringer uden advarsel");
  button("Fortsæt redigering").click(); await wait(); assert(document.querySelector<HTMLInputElement>('input[aria-label="Titel"]')?.value === "Ugemt opgave", "Fortsæt redigering mistede ændringer");
  button("Annuller").click(); await wait(); button("Kassér ændringer").click(); await wait();
}
createRoot(document.getElementById("root")!).render(<Review />);
