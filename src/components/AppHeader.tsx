"use client";

import { useState, type FormEvent, type KeyboardEvent } from "react";
import { MapPin, Search } from "lucide-react";

type AppHeaderProps = {
  onSearch?: (query: string) => void;
  initialQuery?: string;
};

function LogoPin() {
  return (
    <svg viewBox="0 0 120 144" width="28" height="34" aria-hidden="true" focusable="false">
      <path d="M60 0C27 0 0 26 0 58c0 40 60 86 60 86s60-46 60-86C120 26 93 0 60 0z" fill="#0FA66B" />
      <rect x="49" y="28" width="22" height="60" rx="6" fill="#fff" />
      <rect x="30" y="47" width="60" height="22" rx="6" fill="#fff" />
    </svg>
  );
}

export default function AppHeader({ onSearch, initialQuery = "" }: AppHeaderProps) {
  const [query, setQuery] = useState(initialQuery);
  const [cityPickerOpen, setCityPickerOpen] = useState(false);

  const submit = () => {
    const q = query.trim();
    if (onSearch) onSearch(q);
    else window.dispatchEvent(new CustomEvent("pharmap:search", { detail: q }));
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    submit();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      submit();
    }
  };

  return (
    <header
      className="tw-w-full tw-bg-gradient-to-b tw-from-pm-header-from tw-to-pm-header-to"
      style={{ padding: "24px 20px 20px" }}
    >
      <div className="tw-mx-auto tw-flex tw-w-full tw-max-w-[430px] tw-flex-col">
        <div className="tw-flex tw-items-center tw-justify-between tw-gap-3">
          <div className="tw-flex tw-min-w-0 tw-items-center" style={{ gap: 12 }}>
            <div
              className="tw-flex tw-shrink-0 tw-items-center tw-justify-center tw-bg-white"
              style={{ width: 52, height: 52, borderRadius: 16, boxShadow: "0 6px 16px rgba(10,77,58,.12)" }}
              aria-hidden="true"
            >
              <LogoPin />
            </div>
            <div className="tw-min-w-0">
              <p
                className="tw-m-0 tw-truncate tw-font-extrabold"
                style={{ fontSize: 24, lineHeight: 1.1, letterSpacing: "-0.5px", margin: 0 }}
              >
                <span style={{ color: "#0A4D3A" }}>Phar</span>
                <span style={{ color: "#14A36A" }}>Map</span>
              </p>
              <p className="tw-m-0" style={{ margin: "4px 0 0", fontSize: 13, fontWeight: 500, color: "#4A5A52", lineHeight: 1.3 }}>
                Santé près de toi
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Choisir la ville"
            aria-expanded={cityPickerOpen}
            onClick={() => {
              setCityPickerOpen((v) => !v);
              console.log("city selector: open");
            }}
            className="tw-inline-flex tw-shrink-0 tw-items-center tw-bg-white tw-font-sans focus-visible:tw-outline focus-visible:tw-outline-[3px] focus-visible:tw-outline-offset-2"
            style={{
              height: 44,
              paddingLeft: 16,
              paddingRight: 16,
              borderRadius: 9999,
              gap: 8,
              border: "none",
              boxShadow: "0 4px 12px rgba(10,77,58,.10)",
              cursor: "pointer",
              color: "#0D1F18",
              fontSize: 14,
              fontWeight: 700,
              outlineColor: "#0A4D3A",
            }}
          >
            <MapPin size={18} strokeWidth={2} color="#0A4D3A" aria-hidden="true" />
            <span>Tivaouane</span>
          </button>
        </div>

        <form
          role="search"
          onSubmit={handleSubmit}
          className="tw-flex tw-w-full tw-items-center tw-bg-white"
          style={{
            marginTop: 20,
            height: 60,
            borderRadius: 9999,
            boxShadow: "0 8px 20px rgba(10,77,58,.10)",
            padding: 10,
            gap: 14,
            boxSizing: "border-box",
          }}
        >
          <button
            type="submit"
            aria-label="Rechercher"
            className="tw-inline-flex tw-shrink-0 tw-items-center tw-justify-center focus-visible:tw-outline focus-visible:tw-outline-[3px] focus-visible:tw-outline-offset-2"
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              border: "none",
              background: "linear-gradient(180deg, #12A06B 0%, #0A6B49 100%)",
              cursor: "pointer",
              padding: 0,
              outlineColor: "#0A4D3A",
            }}
          >
            <Search size={20} strokeWidth={2} color="#FFFFFF" aria-hidden="true" />
          </button>
          <label htmlFor="pharmap-search" className="tw-sr-only">
            Rechercher un lieu de santé
          </label>
          <input
            id="pharmap-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Pharmacie, centre de santé, quartier"
            className="tw-min-w-0 tw-flex-1 tw-bg-transparent tw-font-sans focus-visible:tw-outline focus-visible:tw-outline-[3px] focus-visible:tw-outline-offset-2"
            style={{
              border: "none",
              background: "transparent",
              fontSize: 15,
              color: "#0D1F18",
              padding: 0,
              margin: 0,
              minWidth: 0,
              width: "100%",
              textOverflow: "ellipsis",
              outlineColor: "#0A4D3A",
            }}
          />
        </form>
      </div>
    </header>
  );
}
