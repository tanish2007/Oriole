import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import ChoresPage from "@/app/(main)/groups/[groupId]/page";
import {
  claimChore,
  completeChore,
  createChore,
  deleteChore,
  listChores,
  listMembers,
  updateChore,
} from "@/lib/chores";
import { getLeaderboard } from "@/lib/leaderboard";
import { listRewards, redeemReward } from "@/lib/rewards";

const { notify, group, router, searchParams } = vi.hoisted(() => ({
  notify: vi.fn(),
  group: { id: 7, name: "Test Group", role: "owner" as const },
  router: { replace: vi.fn(), push: vi.fn() },
  searchParams: { current: new URLSearchParams() },
}));

vi.mock("@/components/app-shell", () => ({
  useNotify: () => notify,
  useGroup: () => group,
  useRefreshTick: () => 0,
}));

vi.mock("@/lib/chores", () => ({
  CURRENT_USER: {
    id: 1,
    name: "Test User",
    email: "test@example.com",
  },
  listChores: vi.fn(),
  listMembers: vi.fn(),
  claimChore: vi.fn(),
  completeChore: vi.fn(),
  createChore: vi.fn(),
  updateChore: vi.fn(),
  deleteChore: vi.fn(),
}));

vi.mock("@/lib/leaderboard", () => ({
  getLeaderboard: vi.fn(),
}));

vi.mock("@/lib/rewards", () => ({
  listRewards: vi.fn(),
  redeemReward: vi.fn(),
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

const availableChore = {
  id: 1,
  groupId: 7,
  title: "Take out recycling",
  detail: "Bins by the door",
  points: 10,
  due: "2026-12-15",
  assigneeId: null,
  createdBy: 1,
  status: "available" as const,
};

const mineChore = {
  id: 2,
  groupId: 7,
  title: "Vacuum living room",
  detail: "",
  points: 15,
  due: "2026-12-16",
  assigneeId: 1,
  createdBy: 1,
  status: "in_progress" as const,
};

const otherChore = {
  id: 3,
  groupId: 7,
  title: "Water plants",
  detail: "",
  points: 5,
  due: "2026-12-17",
  assigneeId: 2,
  createdBy: 2,
  status: "in_progress" as const,
};

function choreCard(title: string) {
  const matches = screen.getAllByText(title);
  const node = matches[0].closest("li") ?? matches[0].closest("tr");
  return node as HTMLElement;
}

async function renderPage() {
  const user = userEvent.setup();
  render(<ChoresPage />);
  await screen.findAllByText("Take out recycling");
  return user;
}

beforeEach(() => {
  vi.clearAllMocks();
  searchParams.current = new URLSearchParams();
  vi.mocked(listChores).mockResolvedValue([availableChore, mineChore, otherChore]);
  vi.mocked(listMembers).mockResolvedValue([
    { id: 1, name: "Test User", points: 100 },
    { id: 2, name: "Nathan", points: 50 },
  ]);
  vi.mocked(listRewards).mockResolvedValue([
    {
      id: 1,
      title: "Free coffee",
      cost: 30,
      scope: "Personal",
      createdBy: 1,
    },
  ]);
  vi.mocked(getLeaderboard).mockResolvedValue([
    { id: 1, name: "Test User", points: 28 },
    { id: 2, name: "Nathan", points: 46 },
  ]);
});

describe("Chores page", () => {
  it("loads chores, points, rewards, and the weekly board", async () => {
    await renderPage();

    expect(screen.getAllByText("Take out recycling").length).toBeGreaterThan(0);
    expect(screen.getByText("Your points:").parentElement).toHaveTextContent("100");
    expect(screen.getAllByText("Free coffee").length).toBeGreaterThan(0);
    expect(listChores).toHaveBeenCalledWith(7);
    expect(listMembers).toHaveBeenCalledWith(7);
    expect(listRewards).toHaveBeenCalledWith(7);
    expect(getLeaderboard).toHaveBeenCalledWith(7, "week");
  });

  it("shows an error if chores fail to load", async () => {
    vi.mocked(listChores).mockRejectedValue(new Error("Could not load chores"));

    render(<ChoresPage />);

    expect(await screen.findByText("Could not load chores")).toBeInTheDocument();
    expect(notify).toHaveBeenCalledWith("Could not load chores");
  });

  it("filters to available chores", async () => {
    const user = await renderPage();

    await user.click(screen.getByRole("tab", { name: "Available" }));

    expect(screen.getAllByText("Take out recycling").length).toBeGreaterThan(0);
    expect(screen.queryByText("Vacuum living room")).not.toBeInTheDocument();
    expect(screen.queryByText("Water plants")).not.toBeInTheDocument();
  });

  it("claims an available chore", async () => {
    vi.mocked(claimChore).mockResolvedValue({
      ...availableChore,
      status: "in_progress",
      assigneeId: 1,
    });

    const user = await renderPage();
    const row = choreCard("Take out recycling");
    await user.click(within(row).getAllByRole("button", { name: "Claim" })[0]);

    expect(claimChore).toHaveBeenCalledWith(1);
    expect(notify).toHaveBeenCalledWith("Chore claimed");
  });

  it("completes an in-progress chore and updates points", async () => {
    vi.mocked(completeChore).mockImplementation(async () => {
      vi.mocked(listMembers).mockResolvedValue([
        { id: 1, name: "Test User", points: 115 },
        { id: 2, name: "Nathan", points: 50 },
      ]);
      return { chore: { ...mineChore, status: "completed" }, points: 115 };
    });

    const user = await renderPage();
    const row = choreCard("Vacuum living room");
    await user.click(within(row).getAllByRole("button", { name: "Complete" })[0]);

    expect(completeChore).toHaveBeenCalledWith(2);
    expect(notify).toHaveBeenCalledWith("Completed. +15 points");
    await vi.waitFor(() => {
      expect(screen.getByText("Your points:").parentElement).toHaveTextContent("115");
    });
  });

  it("creates a chore from the add panel", async () => {
    searchParams.current = new URLSearchParams("panel=add");
    vi.mocked(createChore).mockImplementation(async () => {
      const created = {
        id: 9,
        groupId: 7,
        title: "Sweep porch",
        detail: "Front and back",
        points: 12,
        due: "2026-12-20",
        assigneeId: null,
        createdBy: 1,
        status: "available" as const,
      };
      vi.mocked(listChores).mockResolvedValue([
        availableChore,
        mineChore,
        otherChore,
        created,
      ]);
      return created;
    });

    const user = userEvent.setup();
    render(<ChoresPage />);
    await screen.findAllByText("Take out recycling");

    const dialog = screen.getByRole("dialog");
    await user.type(within(dialog).getByLabelText("Title"), "Sweep porch");
    await user.type(within(dialog).getByLabelText(/Description/), "Front and back");
    await user.type(within(dialog).getByLabelText("Points"), "12");
    await user.type(within(dialog).getByLabelText("Due date"), "2026-12-20");
    await user.click(within(dialog).getByRole("button", { name: "Add chore" }));

    expect(createChore).toHaveBeenCalledWith({
      groupId: 7,
      title: "Sweep porch",
      detail: "Front and back",
      points: 12,
      due: "2026-12-20",
    });
    expect(notify).toHaveBeenCalledWith("Chore added");
    expect(router.replace).toHaveBeenCalledWith("/groups/7", { scroll: false });
  });

  it("validates the add chore form", async () => {
    searchParams.current = new URLSearchParams("panel=add");
    const user = userEvent.setup();
    render(<ChoresPage />);
    await screen.findAllByText("Take out recycling");

    const dialog = screen.getByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Add chore" }));

    expect(within(dialog).getByText("Enter a chore title.")).toBeInTheDocument();
    expect(
      within(dialog).getByText("Enter whole points, 1 or more."),
    ).toBeInTheDocument();
    expect(within(dialog).getByText("Pick a due date.")).toBeInTheDocument();
    expect(createChore).not.toHaveBeenCalled();
  });

  it("edits a chore", async () => {
    vi.mocked(updateChore).mockResolvedValue({
      ...availableChore,
      title: "Recycling bins",
      points: 12,
    });

    const user = await renderPage();
    await user.click(screen.getAllByRole("button", { name: "Take out recycling" })[0]);

    const dialog = await screen.findByRole("dialog");
    const titleInput = within(dialog).getByLabelText("Title");
    await user.clear(titleInput);
    await user.type(titleInput, "Recycling bins");
    await user.click(within(dialog).getByRole("button", { name: "Save" }));

    expect(updateChore).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ title: "Recycling bins" }),
    );
    expect(notify).toHaveBeenCalledWith("Chore updated");
  });

  it("removes a chore after confirmation", async () => {
    vi.mocked(deleteChore).mockResolvedValue(undefined);
    const user = await renderPage();
    const row = choreCard("Take out recycling");

    await user.click(within(row).getAllByRole("button", { name: "Remove Take out recycling" })[0]);
    await user.click(
      within(row).getAllByRole("button", { name: "Confirm removing Take out recycling" })[0],
    );

    expect(deleteChore).toHaveBeenCalledWith(1);
    expect(notify).toHaveBeenCalledWith("Chore removed");
  });

  it("hides Remove for chores created by someone else", async () => {
    await renderPage();
    const row = choreCard("Water plants");

    expect(
      within(row).queryByRole("button", { name: "Remove Water plants" }),
    ).not.toBeInTheDocument();
  });

  it("redeems a reward from the sidebar", async () => {
    vi.mocked(redeemReward).mockImplementation(async () => {
      vi.mocked(listMembers).mockResolvedValue([
        { id: 1, name: "Test User", points: 70 },
        { id: 2, name: "Nathan", points: 50 },
      ]);
      return { id: 1, name: "Test User", points: 70 };
    });

    const user = await renderPage();
    await user.click(screen.getAllByRole("button", { name: "Redeem" })[0]);

    expect(redeemReward).toHaveBeenCalledWith(7, 1);
    expect(notify).toHaveBeenCalledWith("Redeemed: Free coffee");
  });
});
