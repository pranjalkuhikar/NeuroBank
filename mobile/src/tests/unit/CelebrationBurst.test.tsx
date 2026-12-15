import React from "react";
import { render } from "@testing-library/react-native";
import { describe, expect, it } from "@jest/globals";
import CelebrationBurst from "../../../components/CelebrationBurst";

describe("CelebrationBurst", () => {
  it("renders the congratulation sticker and cheering emojis", async () => {
    const { getByText, getAllByText } = await render(<CelebrationBurst />);

    expect(getByText("Congratulations!")).toBeTruthy();
    expect(getAllByText("🥳").length).toBeGreaterThanOrEqual(1);
    expect(getAllByText("🎉").length).toBeGreaterThanOrEqual(1);
  });
});
