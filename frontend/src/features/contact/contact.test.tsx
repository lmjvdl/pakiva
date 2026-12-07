import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ChannelCard } from "@/features/contact/components/channel-card";
import { ChannelIcon } from "@/features/contact/components/channel-icon";
import { contactJsonLd } from "@/features/contact/lib/contact-seo";
import { groupChannels } from "@/features/contact/lib/group-channels";
import type { ContactChannel, ContactPage } from "@/features/contact/schemas";

const channel = (id: number, group: number, action: ContactChannel["action"], value: string, href: string): ContactChannel => ({
  id, group, action, value, href, name: `نوع ${id}`, logo: `/media/contact/${id}.svg`, action_label: "شروع گفتگو", label: "", description: "",
});

const page: ContactPage = {
  title: "ارتباط با ما", intro: "", address: "تهران", postal_code: "1234567890", working_hours: "", map_url: "", latitude: null, longitude: null,
  groups: [{ id: 1, title: "تماس", description: "" }, { id: 2, title: "ایرانی", description: "" }, { id: 3, title: "خالی", description: "" }],
  channels: [
    channel(1, 2, "chat", "shop", "https://eitaa.com/shop"),
    channel(2, 1, "call", "02112345678", "tel:02112345678"),
    channel(3, 2, "visit", "shop", "https://aparat.com/shop"),
    channel(4, 1, "mail", "a@b.ir", "mailto:a@b.ir"),
  ],
};

describe("contact page", () => {
  it("draws the logo uploaded for the channel type", () => {
    const { container } = render(<ChannelIcon logo="/media/contact/eitaa.svg" />);
    expect(container.querySelector("img")?.getAttribute("src")).toContain("/media/contact/eitaa.svg");
  });

  it("keeps the backend group order and drops empty groups", () => {
    const sections = groupChannels(page.groups, page.channels);
    expect(sections.map((section) => section.title)).toEqual(["تماس", "ایرانی"]);
    expect(sections[1]?.channels.map((item) => item.id)).toEqual([1, 3]);
  });

  it("renders a safe external link with the admin's label, or plain text when there is no link", () => {
    render(<ul><ChannelCard index={0} channel={{ ...channel(1, 1, "chat", "shop", "https://t.me/shop"), description: "پاسخ سریع" }} /><ChannelCard index={1} channel={channel(2, 1, "none", "wx", "")} /></ul>);
    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", "https://t.me/shop");
    expect(link).toHaveAttribute("rel", expect.stringContaining("noopener"));
    expect(screen.getByText("wx")).toBeInTheDocument();
    expect(screen.getByText("پاسخ سریع")).toBeInTheDocument();
    expect(screen.getAllByText("شروع گفتگو")).toHaveLength(1);
  });

  it("builds ContactPage JSON-LD from channel actions", () => {
    const entity = contactJsonLd(page).mainEntity as Record<string, unknown>;
    expect(entity.sameAs).toEqual(["https://aparat.com/shop"]);
    expect(entity.contactPoint).toMatchObject({ telephone: ["02112345678"], email: "a@b.ir" });
  });
});
