import { beforeEach, describe, expect, it, vi } from "vitest";

import * as api from "@/lib/api/gen/groups";
import {
  createGroup,
  getInviteCode,
  joinGroup,
  leaveGroup,
  listGroups,
  listHouseholdMembers,
  removeMember,
} from "@/lib/groups";

vi.mock("@/lib/api/gen/groups", () => ({
  createGroup: vi.fn(),
  joinGroup: vi.fn(),
  getInviteCode: vi.fn(),
  listGroups: vi.fn(),
  listMembers: vi.fn(),
  removeMember: vi.fn(),
  leaveGroup: vi.fn(),
}));

vi.mock("@/lib/session", () => ({
  CURRENT_USER: {
    id: 1,
    name: "Test User",
    email: "test@example.com",
  },
}));

describe("Group client", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("creates a group after trimming the name", async () => {
    vi.mocked(api.createGroup).mockResolvedValue({
      message: "created",
      invite_code: "ABC123",
      group_id: 9,
    });

    const result = await createGroup("  Maple House  ");

    expect(api.createGroup).toHaveBeenCalledWith({ name: "Maple House" });
    expect(result.group_id).toBe(9);
    expect(result.invite_code).toBe("ABC123");
  });

  it("rejects an empty group name", async () => {
    await expect(createGroup("   ")).rejects.toThrow("Enter a group name.");
    expect(api.createGroup).not.toHaveBeenCalled();
  });

  it("joins a group with a normalized invite code", async () => {
    vi.mocked(api.joinGroup).mockResolvedValue({
      message: "joined",
      group_id: 1,
    });

    const result = await joinGroup(" ab12cd ");

    expect(api.joinGroup).toHaveBeenCalledWith({ invite_code: "AB12CD" });
    expect(result.group_id).toBe(1);
  });

  it("rejects an invalid invite code", async () => {
    await expect(joinGroup("short")).rejects.toThrow(
      "Invite codes are 6 letters or numbers.",
    );
    expect(api.joinGroup).not.toHaveBeenCalled();
  });

  it("lists groups and converts API responses", async () => {
    vi.mocked(api.listGroups).mockResolvedValue([
      { id: 1, name: "Team Oriole", role: "owner", member_count: 7 },
      { id: 2, name: "Oak House", role: "member", member_count: 2 },
    ] as never);

    const result = await listGroups();

    expect(result).toEqual([
      { id: 1, name: "Team Oriole", role: "owner", memberCount: 7 },
      { id: 2, name: "Oak House", role: "member", memberCount: 2 },
    ]);
  });

  it("fetches an invite code", async () => {
    vi.mocked(api.getInviteCode).mockResolvedValue({ invite_code: "ORIOLE" });

    const result = await getInviteCode(1);

    expect(api.getInviteCode).toHaveBeenCalledWith({ group_id: 1 });
    expect(result.invite_code).toBe("ORIOLE");
  });

  it("lists household members with roles", async () => {
    vi.mocked(api.listMembers).mockResolvedValue([
      { id: 1, name: "Test User", points: 40, role: "owner" },
      { id: 2, name: "Nathan", points: 50, role: "member" },
    ] as never);

    const result = await listHouseholdMembers(1);

    expect(api.listMembers).toHaveBeenCalledWith(1);
    expect(result).toEqual([
      { id: 1, name: "Test User", points: 40, role: "owner" },
      { id: 2, name: "Nathan", points: 50, role: "member" },
    ]);
  });

  it("removes a member and leaves a group", async () => {
    vi.mocked(api.removeMember).mockResolvedValue(undefined);
    vi.mocked(api.leaveGroup).mockResolvedValue(undefined);

    await removeMember(1, 2);
    await leaveGroup(1);

    expect(api.removeMember).toHaveBeenCalledWith(1, 2);
    expect(api.leaveGroup).toHaveBeenCalledWith(1);
  });
});
