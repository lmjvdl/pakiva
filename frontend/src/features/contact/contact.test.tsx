import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ChannelCard } from "@/features/contact/components/channel-card";
import { ChannelIcon } from "@/features/contact/components/channel-icon";
import { CHANNEL_KINDS } from "@/features/contact/lib/channels";
import { contactJsonLd } from "@/features/contact/lib/contact-seo";
import { groupChannels } from "@/features/contact/lib/group-channels";
import type { ContactChannel, ContactPage } from "@/features/contact/schemas";

const channel = (id: number, kind: ContactChannel["kind"], value: string, href: string): ContactChannel => ({ id, kind, label: "", description: "", value, href });

const page: ContactPage = {
  title: "ارتباط با ما", intro: "", address: "تهران", postal_code: "1234567890", working_hours: "", map_url: "", latitude: null, longitude: null,
  channels: [
    channel(1, "telegram", "shop", "https://t.me/shop"),
    channel(2, "eitaa", "shop", "https://eitaa.com/shop"),
    channel(3, "phone", "02112345678", "tel:02112345678"),
    channel(4, "whatsapp", "09121234567", "https://wa.me/989121234567"),
  ],
};

describe("contact channels", () => {
  it("draws an icon for every supported kind, including Iranian messengers", () => {
    for (const kind of CHANNEL_KINDS) {
      const { container, unmount } = render(<ChannelIcon kind={kind} />);
      expect(container.querySelector("svg")?.childElementCount, kind).toBeGreaterThan(0);
      unmount();
    }
    expect(CHANNEL_KINDS).toEqual(expect.arrayContaining(["eitaa", "rubika", "bale", "soroush", "igap", "gap", "aparat"]));
  });

  it("groups channels by direct, Iranian and global and skips empty groups", () => {
    const sections = groupChannels(page.channels);
    expect(sections.map((section) => section.id)).toEqual(["direct", "iranian", "global"]);
    expect(groupChannels([channel(1, "email", "a@b.ir", "mailto:a@b.ir")]).map((section) => section.id)).toEqual(["direct"]);
  });

  it("renders external links safely and plain text when there is no link", () => {
    render(<ul><ChannelCard index={0} channel={{ ...channel(1, "telegram", "shop", "https://t.me/shop"), description: "پاسخ سریع" }} /><ChannelCard index={1} channel={channel(2, "wechat", "wx", "")} /></ul>);
    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", "https://t.me/shop");
    expect(link).toHaveAttribute("rel", expect.stringContaining("noopener"));
    expect(screen.getByText("wx")).toBeInTheDocument();
    expect(screen.getByText("پاسخ سریع")).toBeInTheDocument();
    expect(screen.getByText("شروع گفتگو")).toBeInTheDocument();
  });

  it("builds ContactPage JSON-LD with phones and sameAs links only", () => {
    const data = contactJsonLd(page);
    const entity = data.mainEntity as Record<string, unknown>;
    expect(data["@type"]).toBe("ContactPage");
    expect(entity.sameAs).toEqual(["https://t.me/shop", "https://eitaa.com/shop"]);
    expect(entity.contactPoint).toMatchObject({ telephone: ["02112345678"] });
  });
});
