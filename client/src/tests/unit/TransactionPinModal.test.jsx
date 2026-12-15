import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import TransactionPinModal from "../../components/TransactionPinModal";

const pinMocks = vi.hoisted(() => ({
  setPin: vi.fn(),
}));

vi.mock("../../services/auth.api", () => ({
  useSetPinMutation: () => [pinMocks.setPin, { isLoading: false }],
}));

describe("TransactionPinModal", () => {
  beforeEach(() => {
    pinMocks.setPin.mockReset();
  });

  it("validates matching 4-digit PINs and saves a common PIN like 1234", async () => {
    const onSuccess = vi.fn();
    pinMocks.setPin.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({ hasPin: true }),
    });

    render(<TransactionPinModal isOpen mode="setup" onSuccess={onSuccess} />);

    fireEvent.change(screen.getByLabelText("4-digit PIN"), {
      target: { value: "1234" },
    });
    fireEvent.change(screen.getByLabelText("Confirm 4-digit PIN"), {
      target: { value: "9999" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save 4-digit PIN" }));

    expect(
      await screen.findByText("PIN and confirmation do not match."),
    ).toBeInTheDocument();
    expect(pinMocks.setPin).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Confirm 4-digit PIN"), {
      target: { value: "1234" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save 4-digit PIN" }));

    expect(pinMocks.setPin).toHaveBeenCalledWith({ pin: "1234" });
  });
});
