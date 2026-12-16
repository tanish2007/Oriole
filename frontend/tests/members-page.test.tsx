import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import MembersPage from "@/app/(main)/groups/[groupId]/members/page";
import {
  getInviteCode,
  leaveGroup,
  listHouseholdMembers,
  removeMember,
} from "@/lib/groups";

const { notify, refreshGroups, router, groupState, writeText } = vi.hoisted(() => ({
  notify: vi.fn(),
  refreshGroups: vi.fn().mockResolvedValue(undefined),
  router: { replace: vi.fn(), push: vi.fn() },
  writeText: vi.fn().mockResolvedValue(undefined),
  groupState: {
    id: 7,
    name: "Test Group",
    role: "owner" as "owner" | "member",
    memberCount: 2,
  },
}));

vi.mock("@/components/app-shell", () => ({
  useNotify: () => notify,
  useGroup: () => groupState,
  useGroups: () => ({ refreshGroups }),
  useRefreshTick: () => 0,
}));

vi.mock("@/lib/groups", () => ({
  getInviteCode: vi.fn(),
  listHouseholdMembers: vi.fn(),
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

vi.mock("next/navigation", () => ({
  useRouter: () => router,
}));

const members = [
  { id: 1, name: "Test User", points: 40, role: "owner" as const },
  { id: 2, name: "Nathan", points: 50, role: "member" as const },
];

async function renderPage() {
  const user = userEvent.setup();
  render(<MembersPage />);
  await screen.findByText("ORIOLE");
  return user;
}

beforeEach(() => {
  vi.clearAllMocks();
  groupState.role = "owner";
  groupState.memberCount = 2;
  vi.mocked(getInviteCode).mockResolvedValue({ invite_code: "ORIOLE" });
  vi.mocked(listHouseholdMembers).mockResolvedValue(members);
  writeText.mockClear();
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText },
  });
});

describe("Members page", () => {
  it("loads invite code and members", async () => {
    await renderPage();

    expect(screen.getByText("ORIOLE")).toBeInTheDocument();
    expect(screen.getByText(/Test User \(you\)/)).toBeInTheDocument();
    expect(screen.getByText("Nathan")).toBeInTheDocument();
    expect(getInviteCode).toHaveBeenCalledWith(7);
    expect(listHouseholdMembers).toHaveBeenCalledWith(7);
  });

  it("shows an error if members fail to load", async () => {
    vi.mocked(listHouseholdMembers).mockRejectedValue(
      new Error("Could not load members"),
    );

    render(<MembersPage />);

    expect(await screen.findByText("Could not load members")).toBeInTheDocument();
    expect(notify).toHaveBeenCalledWith("Could not load members");
  });

  it("copies the invite code", async () => {
    const user = await renderPage();

    await user.click(screen.getByRole("button", { name: "Copy" }));

    await vi.waitFor(() => {
      expect(notify).toHaveBeenCalled();
    });
    const message = notify.mock.calls.at(-1)?.[0];
    expect(message === "Invite code copied" || message === "Invite code: ORIOLE").toBe(
      true,
    );
  });

  it("removes a member after confirmation", async () => {
    vi.mocked(removeMember).mockImplementation(async () => {
      vi.mocked(listHouseholdMembers).mockResolvedValue([members[0]]);
    });
    const user = await renderPage();

    const row = screen.getByText("Nathan").closest("li") as HTMLElement;
    await user.click(within(row).getByRole("button", { name: "Remove Nathan" }));
    await user.click(
      within(row).getByRole("button", { name: "Confirm removing Nathan" }),
    );

    expect(removeMember).toHaveBeenCalledWith(7, 2);
    await vi.waitFor(() => {
      expect(screen.queryByText("Nathan")).not.toBeInTheDocument();
    });
    expect(notify).toHaveBeenCalledWith("Removed Nathan");
  });

  it("hides remove actions for non-owners", async () => {
    groupState.role = "member";
    await renderPage();

    expect(
      screen.queryByRole("button", { name: "Remove Nathan" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Leave household" }),
    ).toBeInTheDocument();
  });

  it("lets a non-owner leave after confirmation", async () => {
    groupState.role = "member";
    vi.mocked(leaveGroup).mockResolvedValue(undefined);
    const user = await renderPage();

    await user.click(screen.getByRole("button", { name: "Leave household" }));
    await user.click(screen.getByRole("button", { name: "Leave Test Group" }));

    expect(leaveGroup).toHaveBeenCalledWith(7);
    expect(notify).toHaveBeenCalledWith("You left Test Group");
    expect(refreshGroups).toHaveBeenCalled();
  });

  it("tells the owner they cannot leave", async () => {
    await renderPage();

    expect(
      screen.getByText("You own Test Group, so you can't leave it."),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Leave household" }),
    ).not.toBeInTheDocument();
  });
});
