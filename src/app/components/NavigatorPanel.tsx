import {
  ChevronRight, ChevronDown, X, RefreshCw, Search,
  Clipboard, Link, Edit2, Shield, Info, Trash2, Star,
  Wrench, ChevronUp, Plus, Download, Upload, Folder,
  Minus,
} from 'lucide-react';
import { useState, useRef, useCallback, useEffect } from 'react';

// ─── Tree data ────────────────────────────────────────────────────────────────

type DotColor = 'blue' | 'cyan' | 'yellow' | 'gray';

interface TreeNode {
  id: string;
  label: string;
  dot?: DotColor;
  children?: TreeNode[];
  defaultOpen?: boolean;
}

const treeData: TreeNode[] = [
  {
    id: 'root',
    label: 'https://next.silaunion.ru/',
    dot: 'blue',
    defaultOpen: true,
    children: [
      { id: '1',  label: 'IERP SILA&Next',         dot: 'blue' },
      { id: '2',  label: '[Корп. архитект...',      dot: 'cyan' },
      { id: '3',  label: '[РАЗРАБОТКА...',          dot: 'cyan' },
      { id: '4',  label: '[Силикн] Разра...',       dot: 'cyan' },
      { id: '5',  label: 'HR',                      dot: 'blue' },
      { id: '6',  label: 'UML',                     dot: 'blue' },
      { id: '7',  label: 'Внутренние фа...',        dot: 'blue' },
      { id: '8',  label: 'Демо база',               dot: 'blue' },
      { id: '9',  label: 'Информация',              dot: 'blue' },
      { id: '10', label: 'Карта требований',        dot: 'blue' },
      { id: '11', label: 'Карта требований',        dot: 'blue' },
      { id: '12', label: 'PCXE',                    dot: 'blue' },
      { id: '13', label: 'Тестирование...',         dot: 'blue' },
      { id: '14', label: 'Управление...',           dot: 'yellow' },
      { id: '15', label: 'Файлы',                   dot: 'blue' },
      {
        id: 'admin',
        label: 'Администрирование',
        dot: 'blue',
        defaultOpen: true,
        children: [
          { id: '10-1',  label: 'Безопасность',           dot: 'blue' },
          { id: '10-2',  label: 'Лицензии',               dot: 'blue' },
          { id: '10-3',  label: 'Мониторинг',             dot: 'blue' },
          { id: '10-4',  label: 'Настройка обработки',    dot: 'blue' },
          { id: '10-5',  label: 'Настройка методологии',  dot: 'blue' },
          { id: '10-6',  label: 'Настройка сервера',      dot: 'blue' },
          { id: '10-7',  label: 'Опубликование мод...',   dot: 'blue' },
          { id: '10-8',  label: 'Согласования',           dot: 'blue' },
          { id: '10-9',  label: 'Уведомления',            dot: 'blue' },
          { id: '10-10', label: 'Управление польз...',    dot: 'blue' },
          { id: '10-11', label: 'Шаблоны интерфейса',   dot: 'blue' },
        ],
      },
    ],
  },
];

// ─── Dot component ────────────────────────────────────────────────────────────

const DOT_FILL: Record<DotColor, string> = {
  blue:   '#1976d2',
  cyan:   '#00acc1',
  yellow: '#f59e0b',
  gray:   '#9e9e9e',
};

function Dot({ color }: { color?: DotColor }) {
  const fill = DOT_FILL[color ?? 'blue'];
  return (
    <svg width="8" height="8" viewBox="0 0 8 8" className="flex-shrink-0">
      <circle cx="4" cy="4" r="4" fill={fill} />
    </svg>
  );
}

// ─── Context Menu ─────────────────────────────────────────────────────────────

interface CtxMenuProps {
  x: number; y: number; nodeId: string;
  onClose: () => void;
  onOpenSearch: (nodeId: string) => void;
  onItemSelect?: (id: string) => void;
}

function ContextMenu({ x, y, nodeId, onClose, onOpenSearch, onItemSelect }: CtxMenuProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const down  = (e: MouseEvent)   => { if (ref.current && !ref.current.contains(e.target as Node)) onClose(); };
    const esc   = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('mousedown', down);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', down); document.removeEventListener('keydown', esc); };
  }, [onClose]);

  const menuW = 252, menuH = 470;
  const left = Math.min(x, window.innerWidth  - menuW - 8);
  const top  = Math.min(y, window.innerHeight - menuH - 8);

  const Row = ({ icon, label, onClick, disabled, arrow, danger }: {
    icon: React.ReactNode; label: string;
    onClick?: () => void; disabled?: boolean; arrow?: boolean; danger?: boolean;
  }) => (
    <button
      disabled={disabled}
      className={`w-full flex items-center gap-3 px-3 py-[5px] text-left text-sm transition-colors
        ${disabled ? 'opacity-35 cursor-default' : danger ? 'hover:bg-red-50 text-red-600' : 'hover:bg-blue-50 text-gray-700'}`}
      onClick={() => { if (!disabled && onClick) { onClick(); onClose(); } }}
    >
      <span className={`w-4 h-4 flex items-center justify-center flex-shrink-0 ${danger ? 'text-red-400' : 'text-gray-400'}`}>{icon}</span>
      <span className="flex-1 truncate">{label}</span>
      {arrow && <ChevronRight size={13} className="text-gray-400 flex-shrink-0" />}
    </button>
  );
  const Sep = () => <div className="my-1 border-t border-gray-100" />;

  return (
    <div
      ref={ref}
      className="fixed bg-white border border-gray-200 rounded shadow-xl z-[9999] py-1 select-none"
      style={{ left, top, width: menuW }}
      onContextMenu={e => e.preventDefault()}
    >
      <Row icon={<Plus size={14} />}       label="Создать"                     arrow />
      <Row icon={<Download size={14} />}   label="Импорт"                      arrow />
      <Row icon={<Upload size={14} />}     label="Экспорт"                     arrow />
      <Row icon={<Folder size={14} className="text-blue-400" />} label="Скрипт" arrow />
      <Sep />
      <Row icon={<RefreshCw size={14} />}  label="Обновить"  onClick={() => onItemSelect?.(nodeId)} />
      <Row icon={<Search size={14} className="text-[#1976d2]" />} label="Поиск" onClick={() => onOpenSearch(nodeId)} />
      <Row icon={<Search size={14} />}     label="Поиск удалённых" />
      <Sep />
      <Row icon={<Clipboard size={14} />}  label="Вставить"  disabled />
      <Sep />
      <Row icon={<Link size={14} />}       label="Копировать ссылку" />
      <Row icon={<Edit2 size={14} />}      label="Переименовать" />
      <Row icon={<Shield size={14} />}     label="Управление доступом" />
      <Row icon={<Info size={14} />}       label="Свойства" />
      <Sep />
      <Row icon={<Trash2 size={14} />}     label="Удалить"   danger />
      <Sep />
      <Row icon={<Star size={14} />}       label="Добавить в избранное" />
      <Row icon={<Wrench size={14} />}     label="Дополнительные инструменты" arrow />
      <Row icon={<ChevronUp size={14} />}  label="Свернуть" />
    </div>
  );
}

// ─── TreeItem ─────────────────────────────────────────────────────────────────

function TreeItem({
  node, level = 0, selectedId, onSelect, onCtx,
}: {
  node: TreeNode; level?: number; selectedId: string | null;
  onSelect: (id: string) => void;
  onCtx: (e: React.MouseEvent, id: string) => void;
}) {
  const [open, setOpen] = useState(node.defaultOpen ?? false);
  const hasKids   = !!node.children?.length;
  const isSelected = selectedId === node.id;
  const indent = level * 14 + 4;

  return (
    <div>
      <div
        className={`flex items-center gap-1 py-[3px] cursor-pointer select-none
          ${isSelected ? 'bg-[#dbeafe]' : 'hover:bg-[#f0f7ff]'}`}
        style={{ paddingLeft: indent, paddingRight: 4 }}
        onClick={() => { if (hasKids) setOpen(o => !o); onSelect(node.id); }}
        onContextMenu={e => { e.preventDefault(); onCtx(e, node.id); }}
      >
        {/* Chevron */}
        {hasKids ? (
          <span className="w-4 h-4 flex items-center justify-center text-gray-400 flex-shrink-0">
            {open ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
          </span>
        ) : (
          <span className="w-4 flex-shrink-0" />
        )}
        {/* Dot */}
        <Dot color={node.dot} />
        {/* Label */}
        <span className={`text-xs ml-1 truncate flex-1 ${isSelected ? 'text-blue-800' : 'text-gray-700'}`}>
          {node.label}
        </span>
      </div>
      {hasKids && open && (
        <div>
          {node.children!.map(child => (
            <TreeItem key={child.id} node={child} level={level + 1}
              selectedId={selectedId} onSelect={onSelect} onCtx={onCtx} />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── NavigatorPanel ───────────────────────────────────────────────────────────

interface NavigatorPanelProps {
  width: number;
  onWidthChange: (w: number) => void;
  onClose: () => void;
  onItemSelect?: (id: string) => void;
  onOpenSearch?: (nodeId: string) => void;
}

const MIN_WIDTH = 140, MAX_WIDTH = 480;

export function NavigatorPanel({ width, onWidthChange, onClose, onItemSelect, onOpenSearch }: NavigatorPanelProps) {
  const [selectedId, setSelectedId] = useState<string | null>('10-5');
  const [ctxMenu,    setCtxMenu]    = useState<{ x: number; y: number; nodeId: string } | null>(null);

  const resizing = useRef(false), startX = useRef(0), startW = useRef(width);

  const onMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault(); resizing.current = true; startX.current = e.clientX; startW.current = width;
  }, [width]);

  useEffect(() => {
    const move = (e: MouseEvent) => {
      if (!resizing.current) return;
      onWidthChange(Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, startW.current + e.clientX - startX.current)));
    };
    const up = () => { resizing.current = false; };
    document.addEventListener('mousemove', move);
    document.addEventListener('mouseup', up);
    return () => { document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up); };
  }, [onWidthChange]);

  const handleSelect = (id: string) => { setSelectedId(id); onItemSelect?.(id); };
  const handleCtx = (e: React.MouseEvent, id: string) => { e.preventDefault(); setCtxMenu({ x: e.clientX, y: e.clientY, nodeId: id }); };

  return (
    <div
      className="relative bg-white border-r border-gray-200 flex flex-col flex-shrink-0 overflow-hidden"
      style={{ width }}
    >
      {/* ── Tree ── */}
      <div className="flex-1 overflow-y-auto py-0.5">
        {treeData.map(node => (
          <TreeItem key={node.id} node={node} level={0}
            selectedId={selectedId} onSelect={handleSelect} onCtx={handleCtx} />
        ))}
      </div>

      {/* ── Resize handle ── */}
      <div
        className="absolute top-0 right-0 w-1 h-full cursor-ew-resize hover:bg-blue-400 transition-colors z-10"
        onMouseDown={onMouseDown}
      />

      {/* ── Context menu ── */}
      {ctxMenu && (
        <ContextMenu
          x={ctxMenu.x} y={ctxMenu.y} nodeId={ctxMenu.nodeId}
          onClose={() => setCtxMenu(null)}
          onOpenSearch={id => { setCtxMenu(null); onOpenSearch?.(id); }}
          onItemSelect={onItemSelect}
        />
      )}
    </div>
  );
}