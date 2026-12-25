import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ProfileHeader } from "./profile-header";

const user = { id: 1, mobile: "09121234567", first_name: "علی", last_name: "رضایی", email: "", is_superuser: false, permissions: [] };

describe("ProfileHeader", () => {
  it("shows the full name, Persian mobile and initial", () => {
    render(<ProfileHeader user={user} />);
    expect(screen.getByText("علی رضایی")).toBeInTheDocument();
    expect(screen.getByText("۰۹۱۲۱۲۳۴۵۶۷")).toBeInTheDocument();
    expect(screen.getByText("ع")).toBeInTheDocument();
  });
});
