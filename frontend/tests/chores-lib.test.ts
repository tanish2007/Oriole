import { beforeEach, describe, expect, it, vi } from "vitest";

import * as api from "@/lib/api/gen/chores";
import * as groupsApi from "@/lib/api/gen/groups";
import {
  claimChore,
  completeChore,
  createChore,
  deleteChore,
  listChores,
  listMembers,
  updateChore,
} from "@/lib/chores";

vi.mock("@/lib/api/gen/chores", () => ({
  listChores: vi.fn(),
  createChore: vi.fn(),
  updateChore: vi.fn(),
  deleteChore: vi.fn(),
  claimChore: vi.fn(),
  completeChore: vi.fn(),
}));

vi.mock("@/lib/api/gen/groups", () => ({
  listMembers: vi.fn(),
}));

vi.mock("@/lib/session", () => ({
  CURRENT_USER: {
    id: 1,
    name: "Test User",
    email: "test@example.com",
  },
}));

describe("Chore client", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("lists chores and converts API responses", async () => {
    vi.mocked(api.listChores).mockResolvedValue([
      {
        id: 1,
        group_id: 7,
        created_by: 1,
        title: "Take out recycling",
        description: "Bins by the door",
        points: 10,
        status: "available",
        assignee_id: null,
        due: "2026-12-15T00:00:00Z",
      },
    ] as never);

    const result = await listChores(7);

    expect(api.listChores).toHaveBeenCalledWith({ group_id: 7 });
    expect(result).toEqual([
      {
        id: 1,
        groupId: 7,
        title: "Take out recycling",
        detail: "Bins by the door",
        points: 10,
        due: "2026-12-15",
        assigneeId: null,
        createdBy: 1,
        status: "available",
      },
    ]);
  });

  it("lists members", async () => {
    vi.mocked(groupsApi.listMembers).mockResolvedValue([
      { id: 1, name: "Test User", points: 40, role: "owner" },
    ] as never);

    const result = await listMembers(7);

    expect(groupsApi.listMembers).toHaveBeenCalledWith(7);
    expect(result).toEqual([{ id: 1, name: "Test User", points: 40 }]);
  });

  it("creates a chore", async () => {
    vi.mocked(api.createChore).mockResolvedValue({
      id: 9,
      group_id: 7,
      created_by: 1,
      title: "Sweep porch",
      description: "Front and back",
      points: 12,
      status: "available",
      assignee_id: null,
      due: "2026-12-20",
    } as never);

    const result = await createChore({
      groupId: 7,
      title: "  Sweep porch  ",
      detail: "Front and back",
      points: 12,
      due: "2026-12-20",
    });

    expect(api.createChore).toHaveBeenCalledWith({
      group_id: 7,
      title: "Sweep porch",
      description: "Front and back",
      points: 12,
      due: "2026-12-20",
    });
    expect(result.title).toBe("Sweep porch");
    expect(result.groupId).toBe(7);
  });

  it("updates a chore", async () => {
    vi.mocked(api.updateChore).mockResolvedValue({
      id: 9,
      group_id: 7,
      created_by: 1,
      title: "Sweep porch again",
      description: "Updated",
      points: 14,
      status: "available",
      assignee_id: null,
      due: "2026-12-21",
    } as never);

    const result = await updateChore(9, {
      title: "Sweep porch again",
      detail: "Updated",
      points: 14,
      due: "2026-12-21",
    });

    expect(api.updateChore).toHaveBeenCalledWith(9, {
      title: "Sweep porch again",
      description: "Updated",
      points: 14,
      due: "2026-12-21",
    });
    expect(result.points).toBe(14);
  });

  it("claims and completes a chore", async () => {
    vi.mocked(api.claimChore).mockResolvedValue({
      id: 1,
      group_id: 7,
      created_by: 1,
      title: "Take out recycling",
      description: "",
      points: 10,
      status: "in_progress",
      assignee_id: 1,
      due: "2026-12-15",
    } as never);
    vi.mocked(api.completeChore).mockResolvedValue({
      chore: {
        id: 1,
        group_id: 7,
        created_by: 1,
        title: "Take out recycling",
        description: "",
        points: 10,
        status: "completed",
        assignee_id: 1,
        due: "2026-12-15",
      },
      points: 50,
    } as never);

    const claimed = await claimChore(1);
    const completed = await completeChore(1);

    expect(api.claimChore).toHaveBeenCalledWith(1);
    expect(claimed.status).toBe("in_progress");
    expect(api.completeChore).toHaveBeenCalledWith(1);
    expect(completed).toEqual({
      chore: expect.objectContaining({ status: "completed" }),
      points: 50,
    });
  });

  it("deletes a chore", async () => {
    vi.mocked(api.deleteChore).mockResolvedValue(undefined);

    await expect(deleteChore(2)).resolves.toBeUndefined();
    expect(api.deleteChore).toHaveBeenCalledWith(2);
  });

  it("rejects an empty chore title", async () => {
    await expect(
      createChore({
        groupId: 7,
        title: "  ",
        detail: "",
        points: 5,
        due: "2026-12-20",
      }),
    ).rejects.toThrow("Enter a chore title.");

    expect(api.createChore).not.toHaveBeenCalled();
  });

  it("rejects invalid points", async () => {
    await expect(
      createChore({
        groupId: 7,
        title: "Sweep",
        detail: "",
        points: 0,
        due: "2026-12-20",
      }),
    ).rejects.toThrow("Enter whole points, 1 or more.");
  });

  it("rejects a missing due date", async () => {
    await expect(
      createChore({
        groupId: 7,
        title: "Sweep",
        detail: "",
        points: 5,
        due: "12/20/2026",
      }),
    ).rejects.toThrow("Pick a due date.");
  });
});
