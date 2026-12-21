import { beforeEach, describe, expect, it, vi } from "vitest";

const send = vi.fn();
vi.mock("resend", () => ({
  Resend: class {
    emails = { send };
  },
}));

import { fromHeader, sendEmail } from "@/lib/email/send";

describe("fromHeader", () => {
  beforeEach(() => {
    vi.stubEnv("EMAIL_FROM", "hola@fitnessmode.app");
  });

  it("uses the localized sender name", () => {
    expect(fromHeader("en")).toBe("Cris from Fitnessmode <hola@fitnessmode.app>");
    expect(fromHeader("es")).toBe("Cris de Fitnessmode <hola@fitnessmode.app>");
  });

  it("extracts the address when EMAIL_FROM has a display name", () => {
    vi.stubEnv("EMAIL_FROM", "Whatever <hi@x.com>");
    expect(fromHeader("en")).toBe("Cris from Fitnessmode <hi@x.com>");
  });
});

describe("sendEmail", () => {
  beforeEach(() => {
    vi.stubEnv("RESEND_API_KEY", "re_test");
    vi.stubEnv("EMAIL_FROM", "hola@fitnessmode.app");
    send.mockReset();
  });

  it("sends via resend and returns true", async () => {
    send.mockResolvedValue({ data: { id: "1" }, error: null });
    const ok = await sendEmail({ to: "a@b.c", subject: "Hi", text: "Body", locale: "es" });
    expect(ok).toBe(true);
    expect(send).toHaveBeenCalledWith({
      from: "Cris de Fitnessmode <hola@fitnessmode.app>",
      to: "a@b.c",
      subject: "Hi",
      text: "Body",
    });
  });

  it("returns false instead of throwing on API errors", async () => {
    send.mockResolvedValue({ data: null, error: { message: "boom" } });
    await expect(sendEmail({ to: "a@b.c", subject: "Hi", text: "Body" })).resolves.toBe(false);
    send.mockRejectedValue(new Error("network"));
    await expect(sendEmail({ to: "a@b.c", subject: "Hi", text: "Body" })).resolves.toBe(false);
  });
});
