import { beforeEach, describe, expect, it, vi } from "vitest";

const { captureServerEvent } = vi.hoisted(() => ({ captureServerEvent: vi.fn() }));

vi.mock("@/lib/posthog-server", () => ({ captureServerEvent }));

import { POST } from "@/app/api/public/skills/[slug]/request-download/route";
import {
  BOVEDA_DM_PATH,
  SKOOL_COMMUNITY_URL,
  SKOOL_INVITE_PLACEMENTS,
  bovedaCampaignPath,
} from "@/lib/community";

const VISITOR_ID = "01938a6e-7c1f-7d2a-9b3c-4e5f6a7b8c9d";

function download(slug: string, body?: unknown) {
  return POST(
    new Request(`https://www.crececonia.cl/api/public/skills/${slug}/request-download`, {
      method: "POST",
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
    }),
    { params: Promise.resolve({ slug }) },
  );
}

describe("biblioteca de skills · enlaces del embudo", () => {
  it("el DM de BOVEDA lleva a la biblioteca con su campaña", () => {
    expect(BOVEDA_DM_PATH).toBe("/centro/skills?utm_source=instagram&utm_medium=dm&utm_campaign=boveda");
  });

  it("arma enlaces de campaña para otros canales sin datos personales", () => {
    expect(bovedaCampaignPath("story")).toBe(
      "/centro/skills?utm_source=instagram&utm_medium=story&utm_campaign=boveda",
    );
    expect(bovedaCampaignPath("dm", "captaclientes")).toBe(
      "/skills/captaclientes?utm_source=instagram&utm_medium=dm&utm_campaign=boveda",
    );
  });

  it("apunta a la comunidad oficial de Skool", () => {
    expect(SKOOL_COMMUNITY_URL).toBe("https://www.skool.com/crececonia-4683/about");
    expect(SKOOL_INVITE_PLACEMENTS).toEqual(["skills_index", "skill_detail", "skill_post_download"]);
  });
});

describe("biblioteca de skills · descarga unida a la visita", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("usa el visitante anónimo y las UTM de la visita", async () => {
    const response = await download("captaclientes", {
      distinct_id: VISITOR_ID,
      attribution: { utm_source: "instagram", utm_medium: "dm", utm_campaign: "boveda" },
    });

    expect(response.status).toBe(200);
    expect(captureServerEvent).toHaveBeenCalledWith(
      "skill_download_succeeded",
      VISITOR_ID,
      expect.objectContaining({
        slug: "captaclientes",
        utm_source: "instagram",
        utm_medium: "dm",
        utm_campaign: "boveda",
      }),
    );
  });

  it("descarta identificadores y atribuciones que no son seguras", async () => {
    await download("captaclientes", {
      distinct_id: "persona@correo.cl",
      attribution: { utm_source: "persona@correo.cl", utm_campaign: "https://otro.sitio", utm_medium: "dm" },
    });

    const [, distinctId, properties] = captureServerEvent.mock.calls[0];
    expect(distinctId).not.toBe("persona@correo.cl");
    expect(properties).toEqual(expect.objectContaining({ utm_medium: "dm" }));
    expect(properties).not.toHaveProperty("utm_source");
    expect(properties).not.toHaveProperty("utm_campaign");
  });

  it("ignora un contexto de visita demasiado grande sin bloquear la descarga", async () => {
    const response = await download("captaclientes", {
      distinct_id: VISITOR_ID,
      attribution: { utm_campaign: "boveda" },
      relleno: "x".repeat(4_000),
    });
    expect(response.status).toBe(200);
    const [, distinctId, properties] = captureServerEvent.mock.calls[0];
    expect(distinctId).not.toBe(VISITOR_ID);
    expect(properties).not.toHaveProperty("utm_campaign");
  });

  it("acepta cuerpos vacíos o inválidos sin bloquear la descarga", async () => {
    expect((await download("captaclientes")).status).toBe(200);
    expect((await download("captaclientes", "{no es json")).status).toBe(200);
    expect(captureServerEvent).toHaveBeenCalledTimes(2);
  });
});
