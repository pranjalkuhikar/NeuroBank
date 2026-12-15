import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import Transfer from "../../pages/Transfer";

const mocks = vi.hoisted(() => ({
  createTransition: vi.fn(),
  dispatch: vi.fn(),
  hasPin: true,
}));

vi.mock("react-redux", () => ({
  useDispatch: () => mocks.dispatch,
}));

vi.mock("../../services/auth.api", () => ({
  useProfileQuery: () => ({
    data: { user: { _id: "u1", hasPin: mocks.hasPin } },
  }),
  useSetPinMutation: () => [vi.fn(), { isLoading: false }],
}));

vi.mock("../../services/account.api", () => ({
  accountApi: { util: { invalidateTags: (tags) => ({ type: "invalidate", tags }) } },
  useGetAccountQuery: () => ({
    data: {
      account: {
        _id: "acc1",
        accountNumber: "987600001111",
        balance: 5000,
        currency: "INR",
        status: "active",
        accountType: "saving",
      },
    },
    isLoading: false,
  }),
}));

vi.mock("../../services/transition.api", () => ({
  useCreateTransitionMutation: () => [
    mocks.createTransition,
    { isLoading: false, data: { transition: { _id: "tx123456" } } },
  ],
  useGetHistoryQuery: () => ({ data: { transitions: [] } }),
}));

describe("Transfer PIN & congratulation flow", () => {
  beforeEach(() => {
    mocks.createTransition.mockReset();
    mocks.dispatch.mockReset();
    mocks.hasPin = true;
  });

  it("requires 4-digit PIN setup popup when user has no PIN", async () => {
    mocks.hasPin = false;

    render(
      <MemoryRouter>
        <Transfer />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText("Recipient account number"), {
      target: { value: "987699998888" },
    });
    fireEvent.change(screen.getByLabelText("Transfer amount"), {
      target: { value: "250" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Review Transaction" }));

    expect(
      await screen.findByRole("heading", { name: "Create your 4-digit PIN" }),
    ).toBeInTheDocument();
  });

  it("verifies PIN, submits note, and shows congratulations sticker on completion", async () => {
    mocks.createTransition.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({ transition: { _id: "tx123456" } }),
    });

    render(
      <MemoryRouter>
        <Transfer />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText("Recipient account number"), {
      target: { value: "987699998888" },
    });
    fireEvent.change(screen.getByLabelText("Transfer amount"), {
      target: { value: "250" },
    });
    fireEvent.change(screen.getByLabelText("Transfer note"), {
      target: { value: "Dinner split" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Review Transaction" }));

    const pinInput = await screen.findByLabelText("Enter 4-digit Transaction PIN");
    fireEvent.change(pinInput, { target: { value: "1234" } });
    fireEvent.click(screen.getByRole("button", { name: "Confirm transfer" }));

    expect(mocks.createTransition).toHaveBeenCalledWith(
      expect.objectContaining({
        fromAccount: "acc1",
        toAccount: "987699998888",
        amount: 250,
        note: "Dinner split",
        pin: "1234",
      }),
    );

    expect(
      await screen.findByRole("heading", { name: "Transfer Complete" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Congratulations!")).toBeInTheDocument();
  });
});
