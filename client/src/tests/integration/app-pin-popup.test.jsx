import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import App from "../../App";
import { ThemeProvider } from "../../context/ThemeContext";
import History from "../../pages/History";
import ProfilePage from "../../pages/ProfilePage";

const mocks = vi.hoisted(() => ({
  hasPin: false,
  setPin: vi.fn(),
  logout: vi.fn(),
  dispatch: vi.fn(),
}));

vi.mock("react-redux", () => ({
  useDispatch: () => mocks.dispatch,
}));

vi.mock("../../services/auth.api", () => ({
  authApi: { util: { resetApiState: () => ({ type: "reset" }) } },
  useProfileQuery: () => ({
    data: {
      user: {
        _id: "u1",
        email: "ada@example.com",
        fullName: { firstName: "Ada", lastName: "Lovelace" },
        hasPin: mocks.hasPin,
        createdAt: "2026-01-01T00:00:00.000Z",
      },
    },
    isLoading: false,
    error: null,
  }),
  useSetPinMutation: () => [mocks.setPin, { isLoading: false }],
  useLogoutMutation: () => [mocks.logout, { isLoading: false }],
  useLoginMutation: () => [vi.fn(), { isLoading: false, error: null }],
  useRegisterMutation: () => [vi.fn(), { isLoading: false }],
}));

vi.mock("../../services/account.api", () => ({
  accountApi: {
    util: {
      resetApiState: () => ({ type: "reset" }),
      invalidateTags: (tags) => ({ type: "invalidate", tags }),
    },
  },
  useGetAccountQuery: () => ({
    data: {
      account: {
        _id: "acc1",
        accountNumber: "987600001111",
        balance: 4500,
        currency: "INR",
        status: "active",
        accountType: "saving",
      },
    },
    isLoading: false,
  }),
  useCreateAccountMutation: () => [vi.fn(), { isLoading: false }],
}));

vi.mock("../../services/transition.api", () => ({
  transitionApi: { util: { resetApiState: () => ({ type: "reset" }) } },
  useGetHistoryQuery: () => ({
    data: {
      transitions: [
        {
          _id: "tx1",
          fromAccount: { _id: "acc1", accountNumber: "987600001111" },
          toAccount: { _id: "acc2", accountNumber: "987600002222" },
          amount: 250,
          note: "Book club",
          status: "completed",
          createdAt: "2026-02-01T10:00:00.000Z",
        },
      ],
    },
    isLoading: false,
    isFetching: false,
    refetch: vi.fn(),
  }),
  useCreateTransitionMutation: () => [vi.fn(), { isLoading: false }],
}));

describe("Web PIN popup, Profile PIN status, and History note rendering", () => {
  beforeEach(() => {
    mocks.hasPin = false;
    mocks.setPin.mockReset();
  });

  it("shows the 4-digit PIN setup popup automatically when user has no PIN", async () => {
    window.history.pushState({}, "", "/dashboard");
    render(
      <ThemeProvider>
        <App />
      </ThemeProvider>,
    );

    expect(
      await screen.findByRole("heading", { name: "Create your 4-digit PIN" }),
    ).toBeInTheDocument();
  });

  it("displays persisted transaction notes in History", () => {
    render(
      <MemoryRouter initialEntries={["/history"]}>
        <Routes>
          <Route path="/history" element={<History />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText(/Book club/)).toBeInTheDocument();
    expect(screen.getByText(/ID: #tx1/)).toBeInTheDocument();
  });

  it("shows PIN status and opens PIN modal from ProfilePage", async () => {
    mocks.hasPin = true;
    render(
      <ThemeProvider>
        <ProfilePage />
      </ThemeProvider>,
    );

    expect(screen.getByText("PIN active")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Change PIN" }));

    expect(
      await screen.findByRole("heading", { name: "Change 4-digit PIN" }),
    ).toBeInTheDocument();
  });
});
