import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import Login from "../../pages/Login";
import Register from "../../pages/Register";

const apiMocks = vi.hoisted(() => ({
  login: vi.fn(),
  register: vi.fn(),
}));

vi.mock("../../services/auth.api", () => ({
  useLoginMutation: () => [apiMocks.login, { isLoading: false, error: null }],
  useRegisterMutation: () => [apiMocks.register, { isLoading: false }],
}));

function renderAuthRoutes(initialEntry = "/login") {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard" element={<h1>Dashboard loaded</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("web authentication flow", () => {
  beforeEach(() => {
    apiMocks.login.mockReset();
    apiMocks.register.mockReset();
  });

  it("signs in and navigates to the dashboard", async () => {
    apiMocks.login.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({ user: { email: "ada@example.com" } }),
    });

    renderAuthRoutes();
    fireEvent.change(screen.getByLabelText("Email address"), {
      target: { value: "ada@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "correct-horse" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(apiMocks.login).toHaveBeenCalledWith({
      email: "ada@example.com",
      password: "correct-horse",
    });
    expect(await screen.findByRole("heading", { name: "Dashboard loaded" }))
      .toBeInTheDocument();
  });

  it("submits valid registration details to the auth API", () => {
    apiMocks.register.mockReturnValue({
      unwrap: vi.fn().mockResolvedValue({}),
    });

    renderAuthRoutes("/register");
    fireEvent.change(screen.getByLabelText("First name"), {
      target: { value: "Ada" },
    });
    fireEvent.change(screen.getByLabelText("Last name"), {
      target: { value: "Lovelace" },
    });
    fireEvent.change(screen.getByLabelText("Email address"), {
      target: { value: "ada@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "correct-horse" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    expect(apiMocks.register).toHaveBeenCalledWith({
      fullName: { firstName: "Ada", lastName: "Lovelace" },
      email: "ada@example.com",
      password: "correct-horse",
    });
  });
});
