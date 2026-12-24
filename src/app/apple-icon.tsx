import { ImageResponse } from "next/og"

export const size = {
  width: 180,
  height: 180,
}

export const contentType = "image/png"

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#c2410c",
          borderRadius: 40,
        }}
      >
        <div
          style={{
            width: 96,
            height: 120,
            background: "#fdfbf7",
            borderRadius: 12,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "20px 16px",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div
              style={{
                width: "100%",
                height: 10,
                borderRadius: 5,
                background: "#1f1b16",
              }}
            />
            <div
              style={{
                width: "68%",
                height: 10,
                borderRadius: 5,
                background: "#7b7266",
              }}
            />
          </div>
          <div
            style={{
              width: "100%",
              borderTop: "4px dashed #c2410c",
            }}
          />
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 10,
            }}
          >
            <div
              style={{
                width: 24,
                height: 10,
                borderRadius: 5,
                background: "#1f1b16",
              }}
            />
            <div
              style={{
                width: 24,
                height: 10,
                borderRadius: 5,
                background: "#c2410c",
              }}
            />
          </div>
        </div>
      </div>
    ),
    { ...size }
  )
}
