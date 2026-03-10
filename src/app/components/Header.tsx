import {
  X,
  Plus,
  RefreshCw,
  Search,
  Minus,
} from "lucide-react";

interface Tab {
  id: string;
  label: string;
  closeable?: boolean;
  dot?: string;
}

export function Header({
  tabs,
  activeTab,
  onTabChange,
  onTabClose,
  onNavClose,
}: {
  tabs: Tab[];
  activeTab: string;
  onTabChange: (id: string) => void;
  onTabClose?: (id: string) => void;
  onNavClose?: () => void;
}) {
  return (
    <header className="flex-shrink-0 flex flex-col">
      {/* ── Row 1: blue — Logo · Refresh + Avatar ── */}
      <div
        className="flex items-center justify-between px-3 flex-shrink-0"
        style={{ height: 36, background: "#1976d2" }}
      >
        {/* Logo */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {/* Shield */}
          <svg
            width="22"
            height="26"
            viewBox="0 0 22 26"
            fill="none"
          >
            <path
              d="M11 0L0 5V13C0 19.63 4.81 25.74 11 27C17.19 25.74 22 19.63 22 13V5L11 0Z"
              fill="white"
              fillOpacity="0.25"
            />
            <path
              d="M11 2.8L2.2 7V13C2.2 18.1 5.9 22.7 11 24.1C16.1 22.7 19.8 18.1 19.8 13V7L11 2.8Z"
              fill="white"
              fillOpacity="0.15"
            />
            <text
              x="11"
              y="17.5"
              textAnchor="middle"
              fill="white"
              fontSize="8"
              fontWeight="900"
              fontFamily="-apple-system,Arial,sans-serif"
            >
              SU
            </text>
          </svg>
          {/* Title */}
          <div style={{ lineHeight: 1.1 }}>
            <div
              className="text-white font-bold"
              style={{ fontSize: 13, letterSpacing: "0.04em" }}
            >
              SILA
            </div>
            <div
              className="text-white/60"
              style={{
                fontSize: 7,
                letterSpacing: "0.20em",
                textTransform: "uppercase",
              }}
            >
              UNION
            </div>
          </div>
        </div>

        {/* Right: Refresh + Avatar */}
        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            className="w-7 h-7 flex items-center justify-center rounded hover:bg-white/15 text-white/70 hover:text-white transition-colors"
            title="Обновить"
          >
            <RefreshCw size={14} />
          </button>
          <button
            className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 hover:opacity-90 transition-opacity"
            style={{ background: "#e65100" }}
            title="Профиль"
          >
            <span
              className="text-white font-bold select-none"
              style={{
                fontSize: 10.5,
                letterSpacing: "0.03em",
              }}
            >
              ДА
            </span>
          </button>
        </div>
      </div>

      {/* ── Row 2: white — Navigator controls · Tabs ── */}
      <div
        className="flex items-stretch border-b border-gray-200 flex-shrink-0"
        style={{ height: 30, background: "#ffffff" }}
      >
        {/* Navigator label + icon buttons */}
        <div className="flex items-center flex-shrink-0 border-r border-gray-200 pl-3 pr-1">
          <span
            className="text-gray-700 select-none mr-2"
            style={{ fontSize: 12.5 }}
          >
            Навигатор
          </span>

          {/* — */}
          <button
            className="w-6 h-6 flex items-center justify-center rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
            title="Свернуть"
          >
            <Minus size={11} />
          </button>

          {/* Q */}
          <button
            className="w-6 h-6 flex items-center justify-center rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
            title="Поиск"
          >
            <Search size={11} />
          </button>

          {/* ≡ */}
          <button
            className="w-6 h-6 flex items-center justify-center rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
            title="Список"
          >
            <svg
              width="11"
              height="11"
              viewBox="0 0 11 11"
              fill="none"
            >
              <line
                x1="0.5"
                y1="2"
                x2="10.5"
                y2="2"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <line
                x1="0.5"
                y1="5.5"
                x2="10.5"
                y2="5.5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <line
                x1="0.5"
                y1="9"
                x2="10.5"
                y2="9"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </button>

          {/* × */}
          <button
            onClick={onNavClose}
            className="w-6 h-6 flex items-center justify-center rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
            title="Закрыть навигатор"
          >
            <X size={11} />
          </button>
        </div>

        {/* Tabs */}
        <div
          className="flex items-end flex-1 min-w-0 overflow-x-auto px-1"
          style={{ scrollbarWidth: "none" }}
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            const dotColor =
              tab.dot === "blue"
                ? "#1976d2"
                : tab.dot === "green"
                  ? "#43a047"
                  : tab.dot === "orange"
                    ? "#f57c00"
                    : null;
            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`
                  flex items-center gap-1.5 px-3 whitespace-nowrap flex-shrink-0
                  select-none transition-colors self-end relative
                  ${
                    isActive
                      ? "text-gray-800 border-t border-l border-r border-gray-200 bg-white rounded-t"
                      : "text-gray-500 hover:text-gray-700 hover:bg-gray-50 rounded-t"
                  }
                `}
                style={{
                  height: 26,
                  fontSize: 12,
                  marginBottom: isActive ? "-1px" : 0,
                }}
              >
                {dotColor && (
                  <span
                    className="w-2 h-2 rounded-full flex-shrink-0"
                    style={{ background: dotColor }}
                  />
                )}
                <span
                  className="truncate"
                  style={{ maxWidth: 200 }}
                >
                  {tab.label}
                </span>
                {tab.closeable && (
                  <span
                    className={`w-3.5 h-3.5 flex items-center justify-center rounded flex-shrink-0
                      ${isActive ? "hover:bg-gray-200" : "hover:bg-gray-200"}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onTabClose?.(tab.id);
                    }}
                  >
                    <X size={10} />
                  </span>
                )}
              </button>
            );
          })}

          {/* + new tab */}
          <button
            className="flex items-center justify-center w-6 self-center ml-0.5 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600 flex-shrink-0 transition-colors"
            style={{ height: 22 }}
            title="Новая вкладка"
          >
            <Plus size={12} />
          </button>
        </div>
      </div>
    </header>
  );
}