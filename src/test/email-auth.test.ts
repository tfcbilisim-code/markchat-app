import { beforeEach, describe, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({ signUp: vi.fn(), signInWithPassword: vi.fn(), resetPasswordForEmail: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth } }));

import { requestPasswordReset, signInWithEmail, signUpWithEmail } from "@/lib/data";

describe("Email accounts", () => {
  beforeEach(() => vi.clearAllMocks());

  it("creates an account with a real email and same-origin redirect", async () => {
    const result = { data: { session: { user: { id: "real-user" } } }, error: null };
    auth.signUp.mockResolvedValue(result);
    expect(await signUpWithEmail(" player@example.com ", "safe-password", "https://mark-chat.live", { username: "kaan_07", avatar: "preset:player-blue" })).toBe(result);
    expect(auth.signUp).toHaveBeenCalledWith({ email: "player@example.com", password: "safe-password", options: { emailRedirectTo: "https://mark-chat.live", data: { username: "kaan_07", avatar: "preset:player-blue" } } });
  });

  it("preserves a missing session instead of pretending signup logged in", async () => {
    auth.signUp.mockResolvedValue({ data: { session: null }, error: null });
    expect((await signUpWithEmail("player@example.com", "safe-password", "https://mark-chat.live", { username: "kaan_07", avatar: "preset:player-blue" })).data.session).toBeNull();
  });

  it("signs existing email accounts in without changing the password", async () => {
    auth.signInWithPassword.mockResolvedValue({ data: { session: null }, error: { message: "invalid_credentials" } });
    const result = await signInWithEmail(" player@example.com ", "existing-password");
    expect(auth.signInWithPassword).toHaveBeenCalledWith({ email: "player@example.com", password: "existing-password" });
    expect(result.error?.message).toBe("invalid_credentials");
  });

  it("sends the forgotten-password link to the new-password page", async () => {
    auth.resetPasswordForEmail.mockResolvedValue({ data: {}, error: null });
    await requestPasswordReset(" player@example.com ", "https://mark-chat.live");
    expect(auth.resetPasswordForEmail).toHaveBeenCalledWith("player@example.com", { redirectTo: "https://mark-chat.live/sifre-yenile" });
  });
});
