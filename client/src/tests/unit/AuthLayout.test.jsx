import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import AuthLayout from "../../components/AuthLayout";

describe("AuthLayout", () => {
  it("renders its title, subtitle, and nested form content", () => {
    render(
      <AuthLayout title="Welcome back" subtitle="Sign in securely.">
        <button type="button">Continue</button>
      </AuthLayout>,
    );

    expect(
      screen.getByRole("heading", { name: "Welcome back" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Sign in securely.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Continue" })).toBeInTheDocument();
  });
});
