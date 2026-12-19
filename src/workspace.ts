import type { Draft } from "./model";
const last = "commerce-last-draft";
export function rememberDraft(id: string) {
  try {
    sessionStorage.setItem(last, id);
  } catch {
    /* Trình duyệt có thể chặn lưu phiên. */
  }
}
export function recentDraft(drafts: Draft[]) {
  try {
    return drafts.find((d) => d.id === sessionStorage.getItem(last));
  } catch {
    return undefined;
  }
}
function key(d: Draft) {
  return (
    "commerce-edit:" + JSON.stringify([d.id, d.code, d.updated, d.approved])
  );
}
export function recover(d: Draft) {
  try {
    return sessionStorage.getItem(key(d)) ?? d.body;
  } catch {
    return d.body;
  }
}
export function buffer(d: Draft, text: string) {
  try {
    if (text === d.body) sessionStorage.removeItem(key(d));
    else sessionStorage.setItem(key(d), text);
    return true;
  } catch {
    return false;
  }
}
export function clearWorkspace() {
  try {
    for (const k of Object.keys(sessionStorage))
      if (k === lastTeam || k === last || k.startsWith("commerce-edit:"))
        sessionStorage.removeItem(k);
  } catch {
    /* Không có quyền lưu phiên. */
  }
}

const lastTeam = "commerce-last-team";
export function rememberTeam(id: string) {
  try {
    sessionStorage.setItem(lastTeam, id);
  } catch {
    /* Không có quyền lưu phiên. */
  }
}
export function recentTeam() {
  try {
    return sessionStorage.getItem(lastTeam);
  } catch {
    return null;
  }
}
