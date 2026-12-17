/**
 * Bridge stand-in for the Forge runtime, injected via addInitScript.
 * getConfig/getGrant point the UI at the local API; the Jira calls are
 * faked (no Jira credentials in automation) but mirror resolver shapes.
 */
export interface BridgeArgs {
  apiBase: string;
  masterToken: string;
}

export function installBridge({ apiBase, masterToken }: BridgeArgs) {
  const store: Record<string, { mediaId: string; key: string; url: string }[]> = {};
  let counter = 100;

  async function mintGrant(): Promise<{ grant: string; expiresAt: string }> {
    const response = await fetch(`${apiBase}/api/grants`, {
      method: "POST",
      headers: { Authorization: `Bearer ${masterToken}` },
    });
    if (!response.ok) throw new Error(`Grant mint failed (${response.status}).`);
    return response.json();
  }

  (window as unknown as { __vcBridge: unknown }).__vcBridge = {
    invoke: async (name: string, payload?: Record<string, string>) => {
      if (name === "getConfig") return { apiBase };
      if (name === "getGrant") return mintGrant();
      if (name === "getProjects") {
        return { projects: [{ key: "MAINT", name: "Maintenance Demo" }] };
      }
      if (name === "getCreatedIssues") {
        return { issues: store[payload?.inspectionId ?? ""] ?? [] };
      }
      if (name === "createIssues") {
        const inspectionId = payload?.inspectionId ?? "";
        if (store[inspectionId]) return { issues: store[inspectionId] };
        const { grant } = await mintGrant();
        const inspection = await fetch(`${apiBase}/api/submissions/${inspectionId}`, {
          headers: { "x-vergecare-grant": grant },
        }).then((r) => r.json());
        const defects = Array.isArray(inspection?.defects) ? inspection.defects : [];
        const issues = defects.map((d: { mediaId: string }) => {
          counter += 1;
          return {
            mediaId: d.mediaId,
            key: `MAINT-${counter}`,
            url: `https://example.atlassian.net/browse/MAINT-${counter}`,
          };
        });
        store[inspectionId] = issues;
        return { issues };
      }
      throw new Error(`Unexpected invoke: ${name}`);
    },
    // Attachments always "succeed" — the UI then reports evidence attached.
    requestJira: async () => ({ ok: true }),
  };
}
