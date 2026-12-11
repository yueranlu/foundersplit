// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

// The spy records calls and says whether the server action should fail; the
// mock throws outside the spy, since vitest reports an error thrown by a spy
// as a test failure even when the component catches it.
const removeExpense = vi.fn<(formData: FormData) => "ok" | "fail">();
vi.mock("./actions", () => ({
  removeExpense: async (fd: FormData) => {
    if (removeExpense(fd) === "fail") throw new Error("db down");
  },
}));

import { DeleteExpenseButton } from "./delete-expense-button";

function renderButton() {
  render(
    <DeleteExpenseButton expenseId="e1" description="Domain (miluo.ca)" amount="$50.58" />,
  );
}

describe("<DeleteExpenseButton />", () => {
  beforeEach(() => removeExpense.mockReset());

  it("asks before deleting, and Cancel deletes nothing", async () => {
    const user = userEvent.setup();
    renderButton();
    await user.click(screen.getByRole("button", { name: "Delete Domain (miluo.ca)" }));
    expect(screen.getByText("Delete this expense?")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(removeExpense).not.toHaveBeenCalled();
  });

  it("deletes exactly that expense once confirmed", async () => {
    removeExpense.mockReturnValue("ok");
    const user = userEvent.setup();
    renderButton();
    await user.click(screen.getByRole("button", { name: "Delete Domain (miluo.ca)" }));
    await user.click(screen.getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(removeExpense).toHaveBeenCalledTimes(1));
    expect(removeExpense.mock.calls[0][0].get("id")).toBe("e1");
  });

  it("shows an error and stays open when the delete fails", async () => {
    removeExpense.mockReturnValue("fail");
    const user = userEvent.setup();
    renderButton();
    await user.click(screen.getByRole("button", { name: "Delete Domain (miluo.ca)" }));
    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't delete it");
    expect(screen.getByText("Delete this expense?")).toBeInTheDocument();
  });
});
