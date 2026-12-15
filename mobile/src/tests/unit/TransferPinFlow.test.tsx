import React from "react";
import { fireEvent, render } from "@testing-library/react-native";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import Transfer from "../../../app/(tabs)/transfer";

const mockCreateTransition = jest.fn();
const mockSetPin = jest.fn();
const mockDispatch = jest.fn();
let mockHasPin = true;

jest.mock("lucide-react-native", () =>
  new Proxy(
    {},
    {
      get: () => () => null,
    },
  ),
);

jest.mock("react-redux", () => ({
  useDispatch: () => mockDispatch,
}));

jest.mock("expo-router", () => ({
  router: { push: jest.fn() },
}));

jest.mock("../../../context/ThemePreferences", () => ({
  useThemePreferences: () => ({ colorScheme: "light" }),
}));

jest.mock("../../../services/auth.api.js", () => ({
  useProfileQuery: () => ({
    data: { user: { _id: "u1", hasPin: mockHasPin } },
  }),
  useSetPinMutation: () => [mockSetPin, { isLoading: false }],
}));

jest.mock("../../../services/account.api.js", () => ({
  accountApi: { util: { invalidateTags: (tags: string[]) => ({ type: "invalidate", tags }) } },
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

jest.mock("../../../services/transition.api.js", () => ({
  useCreateTransitionMutation: () => [
    mockCreateTransition,
    { isLoading: false, data: { transition: { _id: "tx-mobile-123" } } },
  ],
  useGetHistoryQuery: () => ({ data: { transitions: [] } }),
}));

describe("Mobile Transfer PIN & celebration flow", () => {
  beforeEach(() => {
    mockCreateTransition.mockReset();
    mockSetPin.mockReset();
    mockDispatch.mockReset();
    mockHasPin = true;
  });

  it("opens PIN creation modal when user has not added a PIN yet", async () => {
    mockHasPin = false;

    const { getByPlaceholderText, getAllByText, findByText } = await render(
      <Transfer />,
    );

    await fireEvent.changeText(
      getByPlaceholderText("Enter account number"),
      "987699998888",
    );
    await fireEvent.changeText(getByPlaceholderText("0.00"), "250");
    const reviewButtons = getAllByText("Review");
    await fireEvent.press(reviewButtons[reviewButtons.length - 1]);

    expect(await findByText("Create your 4-digit PIN")).toBeTruthy();
  });

  it("submits transfer with PIN and note, then shows Congratulations sticker and cheering emojis", async () => {
    mockCreateTransition.mockReturnValue({
      unwrap: jest.fn().mockResolvedValue({ transition: { _id: "tx-mobile-123" } }),
    });

    const { getByPlaceholderText, getByText, getAllByText, findByText } =
      await render(<Transfer />);

    await fireEvent.changeText(
      getByPlaceholderText("Enter account number"),
      "987699998888",
    );
    await fireEvent.changeText(getByPlaceholderText("0.00"), "250");
    await fireEvent.changeText(getByPlaceholderText("What's this for?"), "Lunch");
    const reviewButtons = getAllByText("Review");
    await fireEvent.press(reviewButtons[reviewButtons.length - 1]);

    expect(await findByText("Enter 4-digit Transaction PIN")).toBeTruthy();

    await fireEvent.changeText(getByPlaceholderText("••••"), "1234");
    await fireEvent.press(getByText("Confirm transfer"));

    expect(mockCreateTransition).toHaveBeenCalledWith(
      expect.objectContaining({
        fromAccount: "acc1",
        toAccount: "987699998888",
        amount: 250,
        note: "Lunch",
        pin: "1234",
      }),
    );

    expect(await findByText("Transfer complete")).toBeTruthy();
    expect(getByText("Congratulations!")).toBeTruthy();
    expect(getAllByText("🥳").length).toBeGreaterThanOrEqual(1);
    expect(getAllByText("🎉").length).toBeGreaterThanOrEqual(1);
  });
});
