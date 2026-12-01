// Component test (React Testing Library). Written but NOT executed in the authoring sandbox.
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Empty, ErrorState } from "./States";

describe("state components", () => {
  it("ErrorState announces the error and offers retry", async () => {
    const retry = vi.fn();
    render(<ErrorState message="Boom" onRetry={retry} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Boom");
    await userEvent.click(screen.getByRole("button", { name: /try again/i }));
    expect(retry).toHaveBeenCalledTimes(1);
  });
  it("Empty shows its title", () => { render(<Empty title="Nothing here" />); expect(screen.getByText("Nothing here")).toBeInTheDocument(); });
});
