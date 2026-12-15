import React from "react";
import { render } from "@testing-library/react-native";
import { describe, expect, it } from "@jest/globals";
import BrandLogo from "../../../components/BrandLogo";

describe("BrandLogo", () => {
  it("renders the NeuroBank wordmark", async () => {
    const { getByText } = await render(<BrandLogo />);

    expect(getByText("NeuroBank")).toBeTruthy();
  });

  it("omits the wordmark when only the mark is requested", async () => {
    const { queryByText } = await render(<BrandLogo markOnly />);

    expect(queryByText("NeuroBank")).toBeNull();
  });
});
