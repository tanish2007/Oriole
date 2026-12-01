import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import GroupsPage from "@/app/(main)/groups/page";
import { createGroup, joinGroup } from "@/lib/groups";

const { notify, refreshGroups, router, searchParams, groupsState, writeText } = vi.hoisted(() => ({
  notify: vi.fn(),
  refreshGroups: vi.fn().mockResolvedValue(undefined),
  router: { replace: vi.fn(), push: vi.fn() },
  writeText: vi.fn().mockResolvedValue(undefined),
  searchParams: { current: new URLSearchParams() },
  groupsState: {
    groups: [
      { id: 7, name: "Test Group", role: "owner" as const, memberCount: 3 },
      { id: 8, name: "Oak House", role: "member" as const, memberCount: 2 },
    ],
    ready: true,
  },
}));

vi.mock("@/components/app-shell", () => ({
  useNotify: () => notify,
  useGroups: () => ({
    groups: groupsState.groups,
    ready: groupsState.ready,
    refreshGroups,
  }),
}));

vi.mock("@/lib/groups", () => ({
  createGroup: vi.fn(),
  joinGroup: vi.fn(),
}));

vi.mock("@/lib/session", () => ({
  householdPath: (groupId: number) => `/groups/${groupId}`,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => router,
  useSearchParams: () => searchParams.current,
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string;
    children: React.ReactNode;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

beforeEach(() => {
  vi.clearAllMocks();
  searchParams.current = new URLSearchParams();
  groupsState.ready = true;
  groupsState.groups = [
    { id: 7, name: "Test Group", role: "owner", memberCount: 3 },
    { id: 8, name: "Oak House", role: "member", memberCount: 2 },
  ];
  writeText.mockClear();
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText },
  });
});

describe("Groups page", () => {
  it("lists households", () => {
    render(<GroupsPage />);

    expect(screen.getByRole("heading", { name: "Groups" })).toBeInTheDocument();
    expect(screen.getByText("Test Group")).toBeInTheDocument();
    expect(screen.getByText("Oak House")).toBeInTheDocument();
    expect(screen.getByText("Owner")).toBeInTheDocument();
    expect(screen.getByText("Member")).toBeInTheDocument();
  });

  it("shows an empty message when there are no groups", () => {
    groupsState.groups = [];
    render(<GroupsPage />);

    expect(
      screen.getByText(
        "You're not in a group yet. Create one, or join with an invite code.",
      ),
    ).toBeInTheDocument();
  });

  it("creates a group and shows the invite code", async () => {
    searchParams.current = new URLSearchParams("panel=create");
    vi.mocked(createGroup).mockResolvedValue({
      message: "created",
      invite_code: "MAPLE1",
      group_id: 12,
    });

    const user = userEvent.setup();
    render(<GroupsPage />);

    const dialog = screen.getByRole("dialog");
    await user.type(within(dialog).getByLabelText("Group name"), "Maple House");
    await user.click(within(dialog).getByRole("button", { name: "Create group" }));

    expect(createGroup).toHaveBeenCalledWith("Maple House");
    expect(await screen.findByText("MAPLE1")).toBeInTheDocument();
    expect(notify).toHaveBeenCalledWith("Created Maple House");
    expect(refreshGroups).toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Open group" }));
    expect(router.push).toHaveBeenCalledWith("/groups/12");
  });

  it("does not create a group with an empty name", async () => {
    searchParams.current = new URLSearchParams("panel=create");
    const user = userEvent.setup();
    render(<GroupsPage />);

    const dialog = screen.getByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Create group" }));

    expect(within(dialog).getByText("Enter a group name.")).toBeInTheDocument();
    expect(createGroup).not.toHaveBeenCalled();
  });

  it("joins a group with an invite code", async () => {
    searchParams.current = new URLSearchParams("panel=join");
    vi.mocked(joinGroup).mockResolvedValue({
      message: "joined",
      group_id: 7,
    });

    const user = userEvent.setup();
    render(<GroupsPage />);

    const dialog = screen.getByRole("dialog");
    await user.type(within(dialog).getByLabelText("Invite code"), "oriole");
    await user.click(within(dialog).getByRole("button", { name: "Join group" }));

    expect(joinGroup).toHaveBeenCalledWith("ORIOLE");
    expect(router.push).toHaveBeenCalledWith("/groups/7");
    expect(notify).toHaveBeenCalledWith("Joined group");
  });

  it("rejects an invalid invite code in the join modal", async () => {
    searchParams.current = new URLSearchParams("panel=join");
    const user = userEvent.setup();
    render(<GroupsPage />);

    const dialog = screen.getByRole("dialog");
    await user.type(within(dialog).getByLabelText("Invite code"), "ab");
    await user.click(within(dialog).getByRole("button", { name: "Join group" }));

    expect(
      within(dialog).getByText("Invite codes are 6 letters or numbers."),
    ).toBeInTheDocument();
    expect(joinGroup).not.toHaveBeenCalled();
  });
});
