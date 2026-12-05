import { ImageResponse } from "next/og";
import { eventConfig } from "@/config/event";
import { offers, offerPriceLabel } from "@/config/offers";

const offer = offers.consultation;

export const alt = `${offer.name} by ${eventConfig.organiser} – Book for ${offerPriceLabel(offer)}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "radial-gradient(circle at 25% 0%, rgba(16,185,129,0.35), transparent 55%), #050814",
          color: "white",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", fontSize: 26, letterSpacing: 6, color: "#6EE7B7", fontWeight: 700 }}>
          {eventConfig.organiser.toUpperCase()} · 1:1 CONSULTATION
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 76, fontWeight: 800, lineHeight: 1.05 }}>Get Expert Clarity on Your Business Growth</div>
          <div style={{ fontSize: 34, marginTop: 20, color: "#CBD5E1", maxWidth: 950 }}>
            A private 60-minute online session focused entirely on your business.
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div
            style={{
              display: "flex",
              padding: "16px 32px",
              borderRadius: 999,
              background: "linear-gradient(135deg,#6EE7B7,#10B981)",
              color: "#050814",
              fontSize: 34,
              fontWeight: 800,
            }}
          >
            Book for {offerPriceLabel(offer)}
          </div>
          <div style={{ fontSize: 26, color: "#94A3B8" }}>Online video call · 60 minutes</div>
        </div>
      </div>
    ),
    size,
  );
}
