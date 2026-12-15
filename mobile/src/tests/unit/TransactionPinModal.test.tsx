import React from "react";
import { fireEvent, render } from "@testing-library/react-native";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import TransactionPinModal from "../../../components/TransactionPinModal";

const mockSetPin = jest.fn();

jest.mock("lucide-react-native", () =>
  new Proxy(
    {},
    {
      get: () => () => null,
    },
  ),
);

jest.mock("../../../context/ThemePreferences", () => ({
  useThemePreferences: () => ({ colorScheme: "light" }),
}));

jest.mock("../../../services/auth.api.js", () => ({
  useSetPinMutation: () => [mockSetPin, { isLoading: false }],
}));

describe("Mobile TransactionPinModal", () => {
  beforeEach(() => {
    mockSetPin.mockReset();
  });

  it("validates matching 4-digit PINs and saves 1234", async () => {
    const onSuccess = jest.fn();
    mockSetPin.mockReturnValue({
      unwrap: jest.fn().mockResolvedValue({ hasPin: true }),
    });

    const { getAllByPlaceholderText, getByLabelText, getByText, findByText } = await render(
      <TransactionPinModal visible mode="setup" allowDismiss onSuccess={onSuccess} />,
    );

    expect(getByLabelText("Close PIN setup")).toBeTruthy();

    const inputs = getAllByPlaceholderText("••••");
    await fireEvent.changeText(inputs[0], "1234");
    await fireEvent.changeText(inputs[1], "5678");
    await fireEvent.press(getByText("Save 4-digit PIN"));

    expect(await findByText("PIN and confirmation do not match.")).toBeTruthy();
    expect(mockSetPin).not.toHaveBeenCalled();

    await fireEvent.changeText(inputs[1], "1234");
    await fireEvent.press(getByText("Save 4-digit PIN"));

    expect(mockSetPin).toHaveBeenCalledWith({ pin: "1234" });
  });
});
