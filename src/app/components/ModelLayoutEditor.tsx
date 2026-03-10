import { useState, useRef, useCallback, useEffect } from 'react';
import {
  Plus, Database, X, Search, MoreVertical, Link2,
  ChevronUp, ChevronDown, GripHorizontal, Trash2,
} from 'lucide-react';
import { Button } from './ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from './ui/dialog';

// ─── Types ────────────────────────────────────────────────────────────────────

type Side = 'top' | 'bottom' | 'left' | 'right';
type ResizeSide =
  | 'top' | 'bottom' | 'left' | 'right'
  | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

interface Field {
  id: string;
  name: string;
  type?: 'key' | 'regular' | 'foreign';
  selected?: boolean;
}

interface Entity {
  id: string;
  name: string;
  fields: Field[];
  availableAttributes: Field[];
  position: { x: number; y: number };
  collapsed: boolean;
  baseType: string;
  width?: number;
  height?: number;
}

interface ConnectionPoint {
  x: number;
  y: number;
  side: Side;
  entityId: string;
  fieldId?: string;
  isHeader: boolean;
}

interface Connection {
  id: string;
  fromEntity: string;
  toEntity: string;
  fromField?: string;
  toField?: string;
  fromSide: Side;
  toSide: Side;
  type: 'attribute' | 'nested' | 'graphic';
  bendOffset: number;
}

interface PresetConnection {
  id: string;
  sourceBaseType: string;
  targetBaseType: string;
  targetFieldId?: string;
  label: string;
  type: 'attribute' | 'nested' | 'graphic';
}

interface AvailableObject {
  id: string;
  name: string;
  icon: string;
  attributes: Field[];
  selected?: boolean;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const ENTITY_WIDTH = 260;
const ENTITY_HEADER_HEIGHT = 40;
const FIELD_HEIGHT = 32;
const MIN_ENTITY_WIDTH = 140;
const MIN_ENTITY_HEIGHT = 44;
const CORNER_SIZE = 10; // px of corner handle

// ─── Preset connections ───────────────────────────────────────────────────────

const PRESET_CONNECTIONS: PresetConnection[] = [
  {
    id: 'position_org_unit',
    sourceBaseType: 'position',
    targetBaseType: 'org_unit',
    label: 'Является частью',
    type: 'graphic',
  },
  {
    id: 'employee_company_responsible',
    sourceBaseType: 'employee',
    targetBaseType: 'company',
    targetFieldId: 'comp_responsible',
    label: 'Ответственный',
    type: 'attribute',
  },
  {
    id: 'employee_company_graphic',
    sourceBaseType: 'employee',
    targetBaseType: 'company',
    label: 'Является частью',
    type: 'graphic',
  },
  {
    id: 'employee_company_nested',
    sourceBaseType: 'employee',
    targetBaseType: 'company',
    label: 'Вложенность',
    type: 'nested',
  },
  {
    id: 'company_contract',
    sourceBaseType: 'company',
    targetBaseType: 'contract',
    targetFieldId: 'contract_company',
    label: 'Компания',
    type: 'attribute',
  },
  {
    id: 'contract_license',
    sourceBaseType: 'contract',
    targetBaseType: 'license',
    label: 'Вложенность',
    type: 'nested',
  },
  {
    id: 'position_employee',
    sourceBaseType: 'position',
    targetBaseType: 'employee',
    targetFieldId: 'emp_position',
    label: 'Должность',
    type: 'attribute',
  },
  {
    id: 'contract_tp',
    sourceBaseType: 'contract',
    targetBaseType: 'tp',
    label: 'Вложенность',
    type: 'nested',
  },
  {
    id: 'company_contract_position',
    sourceBaseType: 'company',
    targetBaseType: 'contract',
    targetFieldId: 'contract_position',
    label: 'Должность',
    type: 'attribute',
  },
];

// ─── Available objects ────────────────────────────────────────────────────────

const availableObjects: AvailableObject[] = [
  {
    id: 'employee',
    name: 'Сотрудник',
    icon: '👤',
    selected: false,
    attributes: [
      { id: 'emp_id', name: 'ID', type: 'key', selected: true },
      { id: 'emp_login', name: 'Логин', type: 'regular', selected: true },
      { id: 'emp_fio', name: 'ФИО', type: 'regular', selected: true },
      { id: 'emp_position', name: 'Должность: Должность', type: 'foreign', selected: true },
    ],
  },
  {
    id: 'indicator_plan',
    name: 'Показатель (план)',
    icon: '📊',
    selected: false,
    attributes: [
      { id: 'ind_plan_id', name: 'ID', type: 'key', selected: true },
      { id: 'ind_plan_employee', name: 'Сотрудник: Сотрудник', type: 'foreign', selected: true },
      { id: 'ind_plan_sales_count', name: 'Количество продаж', type: 'regular', selected: true },
      { id: 'ind_plan_sales_volume', name: 'Объем продаж', type: 'regular', selected: true },
      { id: 'ind_plan_leads_count', name: 'Количество лидов', type: 'regular', selected: true },
    ],
  },
  {
    id: 'indicator_fact',
    name: 'Показатель (факт)',
    icon: '📈',
    selected: false,
    attributes: [
      { id: 'ind_fact_id', name: 'ID', type: 'key', selected: true },
      { id: 'ind_fact_employee', name: 'Сотрудник: Сотрудник', type: 'foreign', selected: true },
      { id: 'ind_fact_sales_count', name: 'Количество продаж', type: 'regular', selected: true },
      { id: 'ind_fact_sales_volume', name: 'Объем продаж', type: 'regular', selected: true },
      { id: 'ind_fact_leads_count', name: 'Количество лидов', type: 'regular', selected: true },
    ],
  },
  {
    id: 'partner',
    name: 'Партнер',
    icon: '🤝',
    selected: false,
    attributes: [
      { id: 'partner_id', name: 'ID', type: 'key', selected: true },
      { id: 'partner_type', name: 'Тип', type: 'regular', selected: true },
    ],
  },
  {
    id: 'company',
    name: 'Компания',
    icon: '🏢',
    selected: false,
    attributes: [
      { id: 'comp_id', name: 'ID', type: 'key', selected: true },
      { id: 'comp_name', name: 'Название', type: 'regular', selected: true },
      { id: 'comp_integrator', name: 'Интегратор: Партнер', type: 'foreign', selected: true },
      { id: 'comp_responsible', name: 'Ответственный: Сотрудник', type: 'foreign', selected: true },
      { id: 'comp_status', name: 'Статус компании', type: 'regular', selected: true },
    ],
  },
  {
    id: 'project',
    name: 'Проект',
    icon: '📋',
    selected: false,
    attributes: [
      { id: 'proj_id', name: 'ID', type: 'key', selected: true },
      { id: 'proj_sales_manager', name: 'Менеджер продаж: Сотрудник', type: 'foreign', selected: true },
      { id: 'proj_customer', name: 'Заказчик: Компания', type: 'foreign', selected: true },
      { id: 'proj_name', name: 'Название', type: 'regular', selected: true },
    ],
  },
  {
    id: 'license',
    name: 'Лицензия',
    icon: '📜',
    selected: false,
    attributes: [
      { id: 'lic_id', name: 'ID', type: 'key', selected: true },
      { id: 'lic_project', name: 'Проект: Проект', type: 'foreign', selected: true },
      { id: 'lic_license_type', name: 'Тип лицензии', type: 'regular', selected: true },
      { id: 'lic_quantity', name: 'Количество', type: 'regular', selected: true },
      { id: 'lic_cost_1year', name: 'Стоимость 1 ед.', type: 'regular', selected: true },
      { id: 'lic_sales_volume', name: 'Объем продаж', type: 'regular', selected: true },
    ],
  },
  {
    id: 'tp',
    name: 'ТП',
    icon: '⚙️',
    selected: false,
    attributes: [
      { id: 'tp_id', name: 'ID', type: 'key', selected: true },
      { id: 'tp_project', name: 'Проект: Проект', type: 'foreign', selected: true },
      { id: 'tp_quantity', name: 'Количество', type: 'regular', selected: true },
      { id: 'tp_cost_1year', name: 'Стоимость 1 ед.', type: 'regular', selected: true },
      { id: 'tp_sales_volume', name: 'Объем продаж', type: 'regular', selected: true },
    ],
  },
  {
    id: 'org_unit',
    name: 'Организационная единица',
    icon: '🏛️',
    selected: false,
    attributes: [
      { id: 'org_unit_id', name: 'ID', type: 'key', selected: true },
      { id: 'org_unit_name', name: 'Название', type: 'regular', selected: true },
      { id: 'org_unit_code', name: 'Код', type: 'regular', selected: false },
      { id: 'org_unit_parent', name: 'Вышестоящая единица', type: 'foreign', selected: false },
    ],
  },
  {
    id: 'position',
    name: 'Должность',
    icon: '💼',
    selected: false,
    attributes: [
      { id: 'position_id', name: 'ID', type: 'key', selected: true },
      { id: 'position_name', name: 'Название', type: 'regular', selected: true },
      { id: 'position_level', name: 'Уровень', type: 'regular', selected: false },
      { id: 'position_org_unit', name: 'Орг. единица', type: 'foreign', selected: false },
    ],
  },
  {
    id: 'contract',
    name: 'Договор',
    icon: '📄',
    selected: false,
    attributes: [
      { id: 'contract_id', name: 'ID', type: 'key', selected: true },
      { id: 'contract_number', name: 'Номер договора', type: 'regular', selected: true },
      { id: 'contract_date', name: 'Дата заключения', type: 'regular', selected: true },
      { id: 'contract_company', name: 'Компания: Компания', type: 'foreign', selected: true },
      { id: 'contract_position', name: 'Должность: Должность', type: 'foreign', selected: false },
      { id: 'contract_amount', name: 'Сумма договора', type: 'regular', selected: false },
      { id: 'contract_status', name: 'Статус', type: 'regular', selected: false },
    ],
  },
];

// ─── Pure helpers ─────────────────────────────────────────────────────────────

const getEntityWidth = (e: Entity) => e.width || ENTITY_WIDTH;

const getConnectionStyle = (type: 'attribute' | 'nested' | 'graphic') => {
  switch (type) {
    case 'attribute': return { stroke: '#1976d2', strokeWidth: 2, strokeDasharray: '' };
    case 'nested':    return { stroke: '#f57c00', strokeWidth: 2, strokeDasharray: '' };
    case 'graphic':   return { stroke: '#388e3c', strokeWidth: 2, strokeDasharray: '6,4' };
  }
};

const getRoutingType = (fromSide: string, toSide: string): 'HVH' | 'VHV' => {
  const h = ['left', 'right'];
  if (h.includes(fromSide) && h.includes(toSide)) return 'HVH';
  if (!h.includes(fromSide) && !h.includes(toSide)) return 'VHV';
  return 'HVH';
};

const getConnectionPath = (
  from: { x: number; y: number },
  to: { x: number; y: number },
  routing: 'HVH' | 'VHV',
  bendOffset: number
): string => {
  if (routing === 'HVH') {
    const bx = (from.x + to.x) / 2 + bendOffset;
    return `M ${from.x} ${from.y} L ${bx} ${from.y} L ${bx} ${to.y} L ${to.x} ${to.y}`;
  }
  const by = (from.y + to.y) / 2 + bendOffset;
  return `M ${from.x} ${from.y} L ${from.x} ${by} L ${to.x} ${by} L ${to.x} ${to.y}`;
};

const getBendHandlePos = (
  from: { x: number; y: number },
  to: { x: number; y: number },
  routing: 'HVH' | 'VHV',
  bendOffset: number
) => {
  if (routing === 'HVH') {
    const bx = (from.x + to.x) / 2 + bendOffset;
    return { x: bx, y: (from.y + to.y) / 2 };
  }
  const by = (from.y + to.y) / 2 + bendOffset;
  return { x: (from.x + to.x) / 2, y: by };
};

const connTypeLabel = (type: 'attribute' | 'nested' | 'graphic') => {
  if (type === 'attribute') return 'Атрибутивная';
  if (type === 'nested') return 'Вложенность';
  return 'Графическая';
};

const calcHeaderPoints = (entity: Entity) => {
  const w = getEntityWidth(entity);
  return [
    { x: entity.position.x + w / 2, y: entity.position.y, side: 'top' as Side },
    { x: entity.position.x + w / 2, y: entity.position.y + ENTITY_HEADER_HEIGHT, side: 'bottom' as Side },
    { x: entity.position.x, y: entity.position.y + ENTITY_HEADER_HEIGHT / 2, side: 'left' as Side },
    { x: entity.position.x + w, y: entity.position.y + ENTITY_HEADER_HEIGHT / 2, side: 'right' as Side },
  ];
};

const getNearestPointsForPreset = (
  source: Entity,
  target: Entity,
  preset: PresetConnection
): { fromSide: Side; toSide: Side; toField?: string } => {
  const srcPts = calcHeaderPoints(source);
  const tw = getEntityWidth(target);
  let tgtPts: { x: number; y: number; side: Side; fieldId?: string }[];

  if (preset.type === 'attribute' && preset.targetFieldId) {
    const fi = target.fields.findIndex((f) => f.id === preset.targetFieldId);
    if (fi >= 0) {
      const fy = target.position.y + ENTITY_HEADER_HEIGHT + fi * FIELD_HEIGHT + FIELD_HEIGHT / 2;
      tgtPts = [
        { x: target.position.x, y: fy, side: 'left', fieldId: preset.targetFieldId },
        { x: target.position.x + tw, y: fy, side: 'right', fieldId: preset.targetFieldId },
      ];
    } else {
      tgtPts = calcHeaderPoints(target);
    }
  } else {
    tgtPts = calcHeaderPoints(target);
  }

  let minDist = Infinity;
  let bestFromSide: Side = 'right';
  let bestToSide: Side = 'left';
  let bestToField: string | undefined;

  for (const sp of srcPts) {
    for (const tp of tgtPts) {
      const dist = Math.hypot(sp.x - tp.x, sp.y - tp.y);
      if (dist < minDist) {
        minDist = dist;
        bestFromSide = sp.side;
        bestToSide = tp.side;
        bestToField = tp.fieldId;
      }
    }
  }
  return { fromSide: bestFromSide, toSide: bestToSide, toField: bestToField };
};

// ─── Component ────────────────────────────────────────────────────────────────

export function ModelLayoutEditor() {
  const canvasRef = useRef<HTMLDivElement>(null);

  // Drag refs
  const draggingEntityRef = useRef<string | null>(null);
  const dragOffsetRef = useRef({ x: 0, y: 0 });
  const draggingBendRef = useRef<{
    connId: string;
    routing: 'HVH' | 'VHV';
    startOffset: number;
    startClientX: number;
    startClientY: number;
  } | null>(null);
  const resizingEntityRef = useRef<{
    id: string;
    side: ResizeSide;
    startWidth: number;
    startHeight: number;
    startX: number;
    startY: number;
    startClientX: number;
    startClientY: number;
  } | null>(null);

  // Legend drag
  const legendDragRef = useRef<{ startX: number; startY: number; startLX: number; startLY: number } | null>(null);

  // ── State ───────────────────────────────────────────────────────────────────
  const [entities, setEntities] = useState<Entity[]>([
    {
      id: 'employee',
      name: 'Сотрудник',
      baseType: 'employee',
      fields: [
        { id: 'emp_id', name: 'ID', type: 'key', selected: false },
        { id: 'emp_login', name: 'Логин', type: 'regular', selected: false },
        { id: 'emp_fio', name: 'ФИО', type: 'regular', selected: false },
        { id: 'emp_position', name: 'Должность: Должность', type: 'foreign', selected: false },
      ],
      availableAttributes: [],
      position: { x: 100, y: 100 },
      collapsed: false,
    },
    {
      id: 'company',
      name: 'Компания',
      baseType: 'company',
      fields: [
        { id: 'comp_id', name: 'ID', type: 'key', selected: false },
        { id: 'comp_name', name: 'Название', type: 'regular', selected: false },
        { id: 'comp_responsible', name: 'Ответственный: Сотрудник', type: 'foreign', selected: false },
      ],
      availableAttributes: [
        { id: 'comp_integrator', name: 'Интегратор: Партнер', type: 'foreign' },
        { id: 'comp_status', name: 'Статус компании', type: 'regular' },
      ],
      position: { x: 500, y: 300 },
      collapsed: false,
    },
  ]);

  const [connections, setConnections] = useState<Connection[]>([]);
  const [selectedEntityIds, setSelectedEntityIds] = useState<string[]>([]);
  const [selectedConnectionId, setSelectedConnectionId] = useState<string | null>(null);
  const [draggingEntity, setDraggingEntity] = useState<string | null>(null);
  const [hoveredEntity, setHoveredEntity] = useState<string | null>(null);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [connectingFrom, setConnectingFrom] = useState<{
    entityId: string;
    fieldId?: string;
    side: Side;
    isHeader: boolean;
  } | null>(null);
  const [pendingConnection, setPendingConnection] = useState<{
    fromEntity: string;
    toEntity: string;
    fromSide: Side;
    toSide: Side;
  } | null>(null);
  const [selectedConnectionType, setSelectedConnectionType] = useState<'nested' | 'graphic'>('nested');

  // Manual connection preset selection
  const [manualPendingConn, setManualPendingConn] = useState<{
    fromEntity: string;
    toEntity: string;
    fromSide: Side;
    toSide: Side;
  } | null>(null);
  const [manualPresetOptions, setManualPresetOptions] = useState<PresetConnection[]>([]);
  const [showManualPresetDialog, setShowManualPresetDialog] = useState(false);
  const [checkedManualPresets, setCheckedManualPresets] = useState<string[]>([]);

  // ── Create-from-preset wizard ─────────────────────────────────────────────
  const [showCreateWizard, setShowCreateWizard] = useState(false);
  const [createWizardStep, setCreateWizardStep] = useState<1 | 2 | 3>(1);
  const [createWizardObjects, setCreateWizardObjects] = useState<AvailableObject[]>([]);
  const [createWizardConnTypes, setCreateWizardConnTypes] = useState<Array<'attribute' | 'nested' | 'graphic'>>([]);
  const [createWizardCheckedPresets, setCreateWizardCheckedPresets] = useState<string[]>([]);
  const [createWizardSearch, setCreateWizardSearch] = useState('');

  // Entity context menu rendered on canvas (outside entity card)
  const [entityMenuData, setEntityMenuData] = useState<{
    entityId: string;
    x: number;
    y: number;
  } | null>(null);

  // Dialog states
  const [objectsList, setObjectsList] = useState(availableObjects);
  const [showObjectDialog, setShowObjectDialog] = useState(false);
  const [showPresetConnectionsDialog, setShowPresetConnectionsDialog] = useState(false);
  const [showConnectionTypeDialog, setShowConnectionTypeDialog] = useState(false);
  const [showAddAttributeDialog, setShowAddAttributeDialog] = useState(false);
  const [showConnectionMenu, setShowConnectionMenu] = useState<string | null>(null);
  const [connectionMenuPosition, setConnectionMenuPosition] = useState({ x: 0, y: 0 });
  const [searchQuery, setSearchQuery] = useState('');
  const [presetSearchQuery, setPresetSearchQuery] = useState('');
  const [checkedPresets, setCheckedPresets] = useState<string[]>([]);
  const [selectedEntityForAttributes, setSelectedEntityForAttributes] = useState<string | null>(null);
  const [selectedAttributesForAdd, setSelectedAttributesForAdd] = useState<string[]>([]);

  // Legend
  const [legendCollapsed, setLegendCollapsed] = useState(false);
  const [legendPos, setLegendPos] = useState({ x: -1, y: -1 }); // -1 = not yet computed (bottom-right default)

  // ── Helpers ─────────────────────────────────────────────────────────────────

  const isConnectionInPreset = useCallback(
    (conn: Connection): boolean => {
      const fromEnt = entities.find((e) => e.id === conn.fromEntity);
      const toEnt = entities.find((e) => e.id === conn.toEntity);
      if (!fromEnt || !toEnt) return false;
      return PRESET_CONNECTIONS.some(
        (p) =>
          p.sourceBaseType === fromEnt.baseType &&
          p.targetBaseType === toEnt.baseType &&
          p.type === conn.type &&
          (!p.targetFieldId || p.targetFieldId === conn.toField)
      );
    },
    [entities]
  );

  const isPresetAlreadyAdded = (preset: PresetConnection): boolean => {
    const se = entities.find((e) => e.baseType === preset.sourceBaseType && selectedEntityIds.includes(e.id));
    const te = entities.find((e) => e.baseType === preset.targetBaseType && selectedEntityIds.includes(e.id));
    if (!se || !te) return false;
    return connections.some(
      (c) =>
        c.fromEntity === se.id &&
        c.toEntity === te.id &&
        c.type === preset.type &&
        (!preset.targetFieldId || c.toField === preset.targetFieldId)
    );
  };

  // Find the matching preset for a connection (for label lookup)
  const getConnPreset = useCallback(
    (conn: Connection): PresetConnection | undefined => {
      const fromEnt = entities.find((e) => e.id === conn.fromEntity);
      const toEnt = entities.find((e) => e.id === conn.toEntity);
      if (!fromEnt || !toEnt) return undefined;
      return PRESET_CONNECTIONS.find(
        (p) =>
          p.sourceBaseType === fromEnt.baseType &&
          p.targetBaseType === toEnt.baseType &&
          p.type === conn.type &&
          (!p.targetFieldId || p.targetFieldId === conn.toField)
      );
    },
    [entities]
  );

  const getPointPosition = useCallback(
    (entityId: string, side: string, fieldId?: string): { x: number; y: number } => {
      const entity = entities.find((e) => e.id === entityId);
      if (!entity) return { x: 0, y: 0 };
      const w = getEntityWidth(entity);

      // When entity is collapsed, all connections attach to the header centre
      if (fieldId && !entity.collapsed) {
        const fi = entity.fields.findIndex((f) => f.id === fieldId);
        if (fi < 0) {
          return side === 'right'
            ? { x: entity.position.x + w, y: entity.position.y + ENTITY_HEADER_HEIGHT / 2 }
            : { x: entity.position.x, y: entity.position.y + ENTITY_HEADER_HEIGHT / 2 };
        }
        const fy = entity.position.y + ENTITY_HEADER_HEIGHT + fi * FIELD_HEIGHT + FIELD_HEIGHT / 2;
        return side === 'left'
          ? { x: entity.position.x, y: fy }
          : { x: entity.position.x + w, y: fy };
      }

      switch (side) {
        case 'top':    return { x: entity.position.x + w / 2, y: entity.position.y };
        case 'bottom': return { x: entity.position.x + w / 2, y: entity.position.y + ENTITY_HEADER_HEIGHT };
        case 'left':   return { x: entity.position.x, y: entity.position.y + ENTITY_HEADER_HEIGHT / 2 };
        case 'right':  return { x: entity.position.x + w, y: entity.position.y + ENTITY_HEADER_HEIGHT / 2 };
        default:       return { x: 0, y: 0 };
      }
    },
    [entities]
  );

  const getConnectionPoints = (entityId: string, fieldId?: string): ConnectionPoint[] => {
    const entity = entities.find((e) => e.id === entityId);
    if (!entity) return [];
    const w = getEntityWidth(entity);

    if (!fieldId) {
      return [
        { x: entity.position.x + w / 2, y: entity.position.y, side: 'top', entityId, isHeader: true },
        { x: entity.position.x + w / 2, y: entity.position.y + ENTITY_HEADER_HEIGHT, side: 'bottom', entityId, isHeader: true },
        { x: entity.position.x, y: entity.position.y + ENTITY_HEADER_HEIGHT / 2, side: 'left', entityId, isHeader: true },
        { x: entity.position.x + w, y: entity.position.y + ENTITY_HEADER_HEIGHT / 2, side: 'right', entityId, isHeader: true },
      ];
    }
    const fi = entity.fields.findIndex((f) => f.id === fieldId);
    const fy = entity.position.y + ENTITY_HEADER_HEIGHT + fi * FIELD_HEIGHT + FIELD_HEIGHT / 2;
    return [
      { x: entity.position.x, y: fy, side: 'left', entityId, fieldId, isHeader: false },
      { x: entity.position.x + w, y: fy, side: 'right', entityId, fieldId, isHeader: false },
    ];
  };

  // ── Resize ──────────────────────────────────────────────────────────────────

  const startResize = (e: React.MouseEvent, entityId: string, side: ResizeSide) => {
    e.stopPropagation();
    e.preventDefault();
    const entity = entities.find((ent) => ent.id === entityId);
    if (!entity) return;
    const w = getEntityWidth(entity);
    const h = entity.height ?? (ENTITY_HEADER_HEIGHT + entity.fields.length * FIELD_HEIGHT);
    resizingEntityRef.current = {
      id: entityId,
      side,
      startWidth: w,
      startHeight: h,
      startX: entity.position.x,
      startY: entity.position.y,
      startClientX: e.clientX,
      startClientY: e.clientY,
    };
  };

  // ── Mouse handlers ──────────────────────────────────────────────────────────

  const handleMouseDown = (e: React.MouseEvent, entityId: string) => {
    if (e.target instanceof HTMLElement && e.target.closest('button')) return;

    if (e.ctrlKey || e.metaKey) {
      setSelectedEntityIds((prev) =>
        prev.includes(entityId) ? prev.filter((id) => id !== entityId) : [...prev, entityId]
      );
      setSelectedConnectionId(null);
      return;
    }

    setSelectedEntityIds([entityId]);
    setSelectedConnectionId(null);

    const entity = entities.find((ent) => ent.id === entityId);
    if (!entity) return;
    const container = canvasRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    draggingEntityRef.current = entityId;
    dragOffsetRef.current = {
      x: e.clientX - rect.left - entity.position.x,
      y: e.clientY - rect.top - entity.position.y,
    };
    setDraggingEntity(entityId);
  };

  const handleMouseMove = useCallback((e: MouseEvent) => {
    const container = canvasRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    setMousePosition({ x: e.clientX - rect.left, y: e.clientY - rect.top });

    // Legend drag
    if (legendDragRef.current) {
      const ld = legendDragRef.current;
      setLegendPos({
        x: ld.startLX + (e.clientX - ld.startX),
        y: ld.startLY + (e.clientY - ld.startY),
      });
      return;
    }

    if (resizingEntityRef.current) {
      const r = resizingEntityRef.current;
      const dx = e.clientX - r.startClientX;
      const dy = e.clientY - r.startClientY;

      setEntities((prev) =>
        prev.map((ent) => {
          if (ent.id !== r.id) return ent;
          let newW = ent.width ?? ENTITY_WIDTH;
          let newH = ent.height ?? (ENTITY_HEADER_HEIGHT + ent.fields.length * FIELD_HEIGHT);
          let newX = ent.position.x;
          let newY = ent.position.y;

          const s = r.side;

          // Width adjustments
          if (s === 'right' || s === 'top-right' || s === 'bottom-right') {
            newW = Math.max(MIN_ENTITY_WIDTH, r.startWidth + dx);
          }
          if (s === 'left' || s === 'top-left' || s === 'bottom-left') {
            newW = Math.max(MIN_ENTITY_WIDTH, r.startWidth - dx);
            newX = r.startX + (r.startWidth - newW);
          }

          // Height adjustments
          if (s === 'bottom' || s === 'bottom-left' || s === 'bottom-right') {
            newH = Math.max(MIN_ENTITY_HEIGHT, r.startHeight + dy);
          }
          if (s === 'top' || s === 'top-left' || s === 'top-right') {
            newH = Math.max(MIN_ENTITY_HEIGHT, r.startHeight - dy);
            newY = r.startY + (r.startHeight - newH);
          }

          return { ...ent, width: newW, height: newH, position: { x: newX, y: newY } };
        })
      );
      return;
    }

    if (draggingEntityRef.current) {
      const x = e.clientX - rect.left - dragOffsetRef.current.x;
      const y = e.clientY - rect.top - dragOffsetRef.current.y;
      setEntities((prev) =>
        prev.map((ent) =>
          ent.id === draggingEntityRef.current ? { ...ent, position: { x, y } } : ent
        )
      );
    }

    if (draggingBendRef.current) {
      const bend = draggingBendRef.current;
      const delta =
        bend.routing === 'HVH' ? e.clientX - bend.startClientX : e.clientY - bend.startClientY;
      setConnections((prev) =>
        prev.map((c) =>
          c.id === bend.connId ? { ...c, bendOffset: bend.startOffset + delta } : c
        )
      );
    }
  }, []);

  const handleMouseUp = useCallback(() => {
    draggingEntityRef.current = null;
    draggingBendRef.current = null;
    resizingEntityRef.current = null;
    legendDragRef.current = null;
    setDraggingEntity(null);
  }, []);

  useEffect(() => {
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [handleMouseMove, handleMouseUp]);

  useEffect(() => {
    const handleClick = () => {
      setShowConnectionMenu(null);
      setEntityMenuData(null);
    };
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, []);

  // ── Connection interaction ──────────────────────────────────────────────────

  const handleConnectionPointClick = (point: ConnectionPoint) => {
    if (connectingFrom) {
      if (connectingFrom.entityId === point.entityId) {
        setConnectingFrom(null);
        return;
      }
      if (connectingFrom.isHeader && point.isHeader) {
        const fromEnt = entities.find((e) => e.id === connectingFrom.entityId);
        const toEnt = entities.find((e) => e.id === point.entityId);
        // Find matching presets for these two entities (either direction)
        const matchingPresets = PRESET_CONNECTIONS.filter(
          (p) =>
            (p.sourceBaseType === fromEnt?.baseType && p.targetBaseType === toEnt?.baseType) ||
            (p.sourceBaseType === toEnt?.baseType && p.targetBaseType === fromEnt?.baseType)
        );

        if (matchingPresets.length > 1) {
          // Multiple preset options → show preset selection dialog
          setManualPendingConn({
            fromEntity: connectingFrom.entityId,
            toEntity: point.entityId,
            fromSide: connectingFrom.side,
            toSide: point.side,
          });
          setManualPresetOptions(matchingPresets);
          setCheckedManualPresets([]);
          setShowManualPresetDialog(true);
          setConnectingFrom(null);
        } else if (matchingPresets.length === 1) {
          // Exactly one preset → create it directly using nearest points
          const preset = matchingPresets[0];
          const se = fromEnt?.baseType === preset.sourceBaseType ? fromEnt : toEnt;
          const te = fromEnt?.baseType === preset.targetBaseType ? fromEnt : toEnt;
          if (se && te) {
            const { fromSide, toSide, toField } = getNearestPointsForPreset(se, te, preset);
            const newConn: Connection = {
              id: `conn_${Date.now()}`,
              fromEntity: se.id,
              toEntity: te.id,
              fromSide,
              toSide,
              toField,
              type: preset.type,
              bendOffset: 0,
            };
            setConnections((prev) => [...prev, newConn]);
          }
          setConnectingFrom(null);
        } else {
          // No matching preset → generic type dialog
          setPendingConnection({
            fromEntity: connectingFrom.entityId,
            toEntity: point.entityId,
            fromSide: connectingFrom.side,
            toSide: point.side,
          });
          setShowConnectionTypeDialog(true);
          setConnectingFrom(null);
        }
      } else if (connectingFrom.isHeader && !point.isHeader) {
        const newConn: Connection = {
          id: `conn_${Date.now()}`,
          fromEntity: connectingFrom.entityId,
          toEntity: point.entityId,
          toField: point.fieldId,
          fromSide: connectingFrom.side,
          toSide: point.side,
          type: 'attribute',
          bendOffset: 0,
        };
        setConnections((prev) => [...prev, newConn]);
        setConnectingFrom(null);
      } else {
        setConnectingFrom(null);
      }
    } else {
      setConnectingFrom(point);
    }
  };

  const handleConnectionRightClick = (e: React.MouseEvent, connId: string) => {
    e.preventDefault();
    e.stopPropagation();
    setConnectionMenuPosition({ x: e.clientX, y: e.clientY });
    setShowConnectionMenu(connId);
  };

  const handleDeleteConnection = (connId: string) => {
    setConnections((prev) => prev.filter((c) => c.id !== connId));
    setShowConnectionMenu(null);
    setSelectedConnectionId(null);
  };

  const handleConfirmManualPreset = () => {
    if (!manualPendingConn) return;
    checkedManualPresets.forEach((presetId) => {
      const preset = manualPresetOptions.find((p) => p.id === presetId);
      if (!preset) return;
      const fromEnt = entities.find((e) => e.id === manualPendingConn.fromEntity);
      const toEnt = entities.find((e) => e.id === manualPendingConn.toEntity);
      if (!fromEnt || !toEnt) return;
      const se = fromEnt.baseType === preset.sourceBaseType ? fromEnt : toEnt;
      const te = fromEnt.baseType === preset.targetBaseType ? fromEnt : toEnt;
      if (!se || !te) return;
      const { fromSide, toSide, toField } = getNearestPointsForPreset(se, te, preset);
      const newConn: Connection = {
        id: `conn_manual_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
        fromEntity: se.id,
        toEntity: te.id,
        fromSide,
        toSide,
        toField,
        type: preset.type,
        bendOffset: 0,
      };
      setConnections((prev) => [...prev, newConn]);
    });
    setShowManualPresetDialog(false);
    setManualPendingConn(null);
    setManualPresetOptions([]);
    setCheckedManualPresets([]);
  };

  const handleCreateConnection = () => {
    if (!pendingConnection) return;
    const newConn: Connection = {
      id: `conn_${Date.now()}`,
      fromEntity: pendingConnection.fromEntity,
      toEntity: pendingConnection.toEntity,
      fromSide: pendingConnection.fromSide,
      toSide: pendingConnection.toSide,
      type: selectedConnectionType,
      bendOffset: 0,
    };
    setConnections((prev) => [...prev, newConn]);
    setShowConnectionTypeDialog(false);
    setPendingConnection(null);
  };

  // ── Entity management ───────────────────────────────────────────────────────

  const toggleObjectSelection = (objectId: string) =>
    setObjectsList((prev) =>
      prev.map((obj) => (obj.id === objectId ? { ...obj, selected: !obj.selected } : obj))
    );

  const handleAddSelectedObjects = () => {
    objectsList.filter((o) => o.selected).forEach((obj, idx) => {
      const selAttrs = obj.attributes.filter((a) => a.selected);
      const availAttrs = obj.attributes.filter((a) => !a.selected);
      const newEntity: Entity = {
        id: `${obj.id}_${Date.now()}_${idx}`,
        name: obj.name,
        baseType: obj.id,
        fields: selAttrs.map((a) => ({ ...a, selected: false })),
        availableAttributes: availAttrs,
        position: { x: 200 + idx * 70, y: 200 + idx * 70 },
        collapsed: false,
      };
      setEntities((prev) => [...prev, newEntity]);
    });
    setObjectsList((prev) => prev.map((o) => ({ ...o, selected: false })));
    setShowObjectDialog(false);
    setSearchQuery('');
  };

  const toggleFieldSelection = (entityId: string, fieldId: string) =>
    setEntities((prev) =>
      prev.map((e) =>
        e.id !== entityId
          ? e
          : { ...e, fields: e.fields.map((f) => (f.id === fieldId ? { ...f, selected: !f.selected } : f)) }
      )
    );

  const handleToggleCollapse = (entityId: string) =>
    setEntities((prev) =>
      prev.map((e) => (e.id === entityId ? { ...e, collapsed: !e.collapsed } : e))
    );

  const handleDeleteEntity = (entityId: string) => {
    setEntities((prev) => prev.filter((e) => e.id !== entityId));
    setConnections((prev) => prev.filter((c) => c.fromEntity !== entityId && c.toEntity !== entityId));
    setSelectedEntityIds((prev) => prev.filter((id) => id !== entityId));
    setEntityMenuData(null);
  };

  const handleDeleteSelectedAttributes = (entityId: string) => {
    setEntities((prev) =>
      prev.map((e) => {
        if (e.id !== entityId) return e;
        const sel = e.fields.filter((f) => f.selected);
        return {
          ...e,
          fields: e.fields.filter((f) => !f.selected),
          availableAttributes: [...e.availableAttributes, ...sel.map((f) => ({ ...f, selected: false }))],
        };
      })
    );
    setEntityMenuData(null);
  };

  const handleOpenAddAttributeDialog = (entityId: string) => {
    setSelectedEntityForAttributes(entityId);
    setSelectedAttributesForAdd([]);
    setShowAddAttributeDialog(true);
    setEntityMenuData(null);
  };

  const toggleAttributeForAdd = (attrId: string) =>
    setSelectedAttributesForAdd((prev) =>
      prev.includes(attrId) ? prev.filter((id) => id !== attrId) : [...prev, attrId]
    );

  const handleAddAttributes = () => {
    if (!selectedEntityForAttributes || selectedAttributesForAdd.length === 0) return;
    setEntities((prev) =>
      prev.map((e) => {
        if (e.id !== selectedEntityForAttributes) return e;
        const add = e.availableAttributes.filter((a) => selectedAttributesForAdd.includes(a.id));
        return {
          ...e,
          fields: [...e.fields, ...add.map((a) => ({ ...a, selected: false }))],
          availableAttributes: e.availableAttributes.filter((a) => !selectedAttributesForAdd.includes(a.id)),
        };
      })
    );
    setShowAddAttributeDialog(false);
    setSelectedEntityForAttributes(null);
    setSelectedAttributesForAdd([]);
  };

  const hasSelectedAttributes = (entityId: string) =>
    entities.find((e) => e.id === entityId)?.fields.some((f) => f.selected) || false;

  // ── Preset connections ──────────────────────────────────────────────────────

  const getEntityNameByBaseType = (bt: string) => {
    const e = entities.find((ent) => ent.baseType === bt);
    if (e) return e.name;
    return availableObjects.find((o) => o.id === bt)?.name || bt;
  };

  const getAvailablePresets = () => {
    const selBaseTypes = entities
      .filter((e) => selectedEntityIds.includes(e.id))
      .map((e) => e.baseType);
    return PRESET_CONNECTIONS.filter(
      (p) => selBaseTypes.includes(p.sourceBaseType) && selBaseTypes.includes(p.targetBaseType)
    );
  };

  const filteredPresets = getAvailablePresets().filter((p) => {
    if (!presetSearchQuery) return true;
    const q = presetSearchQuery.toLowerCase();
    return (
      p.label.toLowerCase().includes(q) ||
      getEntityNameByBaseType(p.sourceBaseType).toLowerCase().includes(q) ||
      getEntityNameByBaseType(p.targetBaseType).toLowerCase().includes(q)
    );
  });

  const togglePreset = (id: string) =>
    setCheckedPresets((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const handleAddPresetConnections = () => {
    checkedPresets.forEach((presetId) => {
      const preset = PRESET_CONNECTIONS.find((p) => p.id === presetId);
      if (!preset) return;
      const se = entities.find((e) => e.baseType === preset.sourceBaseType && selectedEntityIds.includes(e.id));
      const te = entities.find((e) => e.baseType === preset.targetBaseType && selectedEntityIds.includes(e.id));
      if (!se || !te) return;

      const { fromSide, toSide, toField } = getNearestPointsForPreset(se, te, preset);
      const newConn: Connection = {
        id: `conn_preset_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
        fromEntity: se.id,
        toEntity: te.id,
        fromSide,
        toSide,
        toField,
        type: preset.type,
        bendOffset: 0,
      };
      setConnections((prev) => [...prev, newConn]);
    });
    setShowPresetConnectionsDialog(false);
    setPresetSearchQuery('');
    setCheckedPresets([]);
  };

  const makeEndpointLabel = (entityId: string, fieldId?: string): string => {
    const entity = entities.find((e) => e.id === entityId);
    if (!entity) return '';
    if (!fieldId) return entity.name;
    const field = entity.fields.find((f) => f.id === fieldId);
    return field ? `${entity.name} ${field.name}` : entity.name;
  };

  // ── Filtered lists ──────────────────────────────────────────────────────────

  const filteredObjects = objectsList.filter((obj) =>
    obj.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const allFilteredSelected = filteredObjects.length > 0 && filteredObjects.every((o) => o.selected);
  const someFilteredSelected = filteredObjects.some((o) => o.selected) && !allFilteredSelected;

  const toggleSelectAll = () => {
    const shouldSelect = !allFilteredSelected;
    const filteredIds = new Set(filteredObjects.map((o) => o.id));
    setObjectsList((prev) =>
      prev.map((obj) => (filteredIds.has(obj.id) ? { ...obj, selected: shouldSelect } : obj))
    );
  };

  // ── Selected entity for attributes name ────────────────────────────────────
  const selectedEntityName = entities.find((e) => e.id === selectedEntityForAttributes)?.name || '';

  // ── Corner cursor helper ────────────────────────────────────────────────────
  const cornerCursor = (side: ResizeSide) => {
    if (side === 'top-left' || side === 'bottom-right') return 'nwse-resize';
    return 'nesw-resize';
  };

  // ── Create-from-preset wizard helpers ────────────────────────────────────
  const openCreateWizard = () => {
    setCreateWizardObjects(availableObjects.map((o) => ({ ...o, selected: false })));
    setCreateWizardConnTypes([]);
    setCreateWizardCheckedPresets([]);
    setCreateWizardSearch('');
    setCreateWizardStep(1);
    setShowCreateWizard(true);
  };

  const closeCreateWizard = () => {
    setShowCreateWizard(false);
    setCreateWizardStep(1);
    setCreateWizardObjects([]);
    setCreateWizardConnTypes([]);
    setCreateWizardCheckedPresets([]);
    setCreateWizardSearch('');
  };

  const toggleCreateWizardObject = (objId: string) =>
    setCreateWizardObjects((prev) =>
      prev.map((o) => (o.id === objId ? { ...o, selected: !o.selected } : o))
    );

  const toggleCreateWizardConnType = (t: 'attribute' | 'nested' | 'graphic') =>
    setCreateWizardConnTypes((prev) =>
      prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]
    );

  const getWizardAvailablePresets = (): PresetConnection[] => {
    const selIds = new Set(createWizardObjects.filter((o) => o.selected).map((o) => o.id));
    return PRESET_CONNECTIONS.filter(
      (p) =>
        selIds.has(p.sourceBaseType) &&
        selIds.has(p.targetBaseType) &&
        (createWizardConnTypes.length === 0 || createWizardConnTypes.includes(p.type))
    );
  };

  const wizardFilteredPresets = getWizardAvailablePresets();

  const allWizardPresetsSelected =
    wizardFilteredPresets.length > 0 &&
    wizardFilteredPresets.every((p) => createWizardCheckedPresets.includes(p.id));

  const toggleWizardSelectAllPresets = () => {
    if (allWizardPresetsSelected) {
      setCreateWizardCheckedPresets([]);
    } else {
      setCreateWizardCheckedPresets(wizardFilteredPresets.map((p) => p.id));
    }
  };

  // ── Smart layout: assign columns via topological BFS, rows by stack ─────────
  const computeWizardLayout = (
    selectedObjs: AvailableObject[],
    selectedPresetIds: string[],
  ): Record<string, { x: number; y: number }> => {
    const ids = selectedObjs.map((o) => o.id);

    // Build directed edges from selected presets
    const edges: Array<[string, string]> = [];
    selectedPresetIds.forEach((pid) => {
      const p = PRESET_CONNECTIONS.find((pc) => pc.id === pid);
      if (!p) return;
      if (ids.includes(p.sourceBaseType) && ids.includes(p.targetBaseType)) {
        const key: [string, string] = [p.sourceBaseType, p.targetBaseType];
        if (!edges.some(([s, t]) => s === key[0] && t === key[1])) edges.push(key);
      }
    });

    // Compute in-degrees and adjacency
    const inDeg: Record<string, number> = {};
    const children: Record<string, string[]> = {};
    ids.forEach((id) => { inDeg[id] = 0; children[id] = []; });
    edges.forEach(([s, t]) => {
      inDeg[t] = (inDeg[t] || 0) + 1;
      if (!children[s].includes(t)) children[s].push(t);
    });

    // BFS topological layer assignment (longest path from sources)
    const col: Record<string, number> = {};
    const visited = new Set<string>();
    const queue = ids.filter((id) => inDeg[id] === 0);
    queue.forEach((id) => { col[id] = 0; visited.add(id); });
    if (queue.length === 0) ids.forEach((id) => { col[id] = 0; visited.add(id); queue.push(id); });

    let qi = 0;
    while (qi < queue.length) {
      const cur = queue[qi++];
      children[cur].forEach((next) => {
        col[next] = Math.max(col[next] ?? 0, (col[cur] ?? 0) + 1);
        if (!visited.has(next)) { visited.add(next); queue.push(next); }
      });
    }
    ids.forEach((id) => { if (col[id] === undefined) col[id] = 0; });

    // Group nodes by column, preserving original order
    const cols: Record<number, string[]> = {};
    ids.forEach((id) => {
      const c = col[id];
      if (!cols[c]) cols[c] = [];
      cols[c].push(id);
    });

    // If only one column and multiple nodes — split into two balanced columns
    const numCols = Object.keys(cols).length;
    if (numCols === 1 && ids.length > 2) {
      const half = Math.ceil(ids.length / 2);
      cols[0] = ids.slice(0, half);
      cols[1] = ids.slice(half);
    }

    // Estimate entity card height
    const estimateH = (obj: AvailableObject) =>
      ENTITY_HEADER_HEIGHT + obj.attributes.filter((a) => a.selected !== false).length * FIELD_HEIGHT;

    const GAP_X = 100;
    const GAP_Y = 50;
    const START_X = 60;
    const START_Y = 60;
    const COL_W = ENTITY_WIDTH + GAP_X;

    // Balance column heights: find tallest column, center shorter ones vertically
    const colHeights: Record<number, number> = {};
    Object.entries(cols).forEach(([cStr, cIds]) => {
      const c = Number(cStr);
      const totalH = cIds.reduce((acc, id) => {
        const obj = selectedObjs.find((o) => o.id === id);
        return acc + (obj ? estimateH(obj) : 200) + GAP_Y;
      }, 0) - GAP_Y;
      colHeights[c] = totalH;
    });
    const maxH = Math.max(...Object.values(colHeights));

    const positions: Record<string, { x: number; y: number }> = {};
    Object.entries(cols).forEach(([cStr, cIds]) => {
      const c = Number(cStr);
      // Center column vertically relative to tallest column
      const vOffset = Math.round((maxH - colHeights[c]) / 2);
      let y = START_Y + vOffset;
      cIds.forEach((id) => {
        const obj = selectedObjs.find((o) => o.id === id);
        positions[id] = { x: START_X + c * COL_W, y };
        const h = obj ? estimateH(obj) : 200;
        y += h + GAP_Y;
      });
    });

    return positions;
  };

  const handleClearAll = () => {
    if (entities.length === 0 && connections.length === 0) return;
    if (!window.confirm('Очистить холст? Все объекты и связи будут удалены.')) return;
    setEntities([]);
    setConnections([]);
    setSelectedEntityIds([]);
    setSelectedConnectionId(null);
    setEntityMenuData(null);
  };

  const handleCreateFromPreset = () => {
    const selectedObjs = createWizardObjects.filter((o) => o.selected);
    const positions = computeWizardLayout(selectedObjs, createWizardCheckedPresets);

    const ts = Date.now();
    const newEntities: Entity[] = selectedObjs.map((obj, idx) => {
      const selAttrs = obj.attributes.filter((a) => a.selected !== false);
      const availAttrs = obj.attributes.filter((a) => a.selected === false);
      const pos = positions[obj.id] ?? { x: 60 + idx * 360, y: 60 + idx * 60 };
      return {
        id: `${obj.id}_${ts}_${idx}`,
        name: obj.name,
        baseType: obj.id,
        fields: selAttrs.map((a) => ({ ...a, selected: false })),
        availableAttributes: availAttrs,
        position: pos,
        collapsed: false,
      };
    });

    setEntities((prev) => [...prev, ...newEntities]);

    const newConnections: Connection[] = [];
    createWizardCheckedPresets.forEach((presetId) => {
      const preset = PRESET_CONNECTIONS.find((p) => p.id === presetId);
      if (!preset) return;
      const se = newEntities.find((e) => e.baseType === preset.sourceBaseType);
      const te = newEntities.find((e) => e.baseType === preset.targetBaseType);
      if (!se || !te) return;
      const { fromSide, toSide, toField } = getNearestPointsForPreset(se, te, preset);
      newConnections.push({
        id: `conn_wizard_${ts}_${Math.random().toString(36).substr(2, 6)}`,
        fromEntity: se.id,
        toEntity: te.id,
        fromSide,
        toSide,
        toField,
        type: preset.type,
        bendOffset: 0,
      });
    });

    setConnections((prev) => [...prev, ...newConnections]);
    closeCreateWizard();
  };

  // ── Entity context menu position (to the left of entity) ──────────────────
  const ENTITY_MENU_WIDTH = 208; // w-52 = 208px
  const openEntityMenu = (e: React.MouseEvent, entityId: string) => {
    e.stopPropagation();
    const entity = entities.find((ent) => ent.id === entityId);
    if (!entity || !canvasRef.current) return;
    const canvasRect = canvasRef.current.getBoundingClientRect();
    // Position menu to the left of the entity card
    const menuX = entity.position.x + canvasRect.left + canvasRef.current.scrollLeft - ENTITY_MENU_WIDTH - 6;
    const menuY = entity.position.y + canvasRect.top + canvasRef.current.scrollTop;
    setEntityMenuData(entityMenuData?.entityId === entityId ? null : { entityId, x: menuX, y: menuY });
  };

  // ── Legend default position (bottom-right of canvas) ──────────────────────
  const getLegendStyle = () => {
    if (legendPos.x >= 0) {
      return { left: `${legendPos.x}px`, top: `${legendPos.y}px` };
    }
    // Default: bottom-right corner
    return { right: '16px', bottom: '16px' };
  };

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="bg-gray-50 border-b border-gray-300 px-4 py-3 flex items-center justify-end gap-2">
        <Button
          onClick={() => setShowObjectDialog(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Добавить объект
        </Button>

        <Button
          onClick={handleClearAll}
          variant="outline"
          disabled={entities.length === 0 && connections.length === 0}
          className={`flex items-center gap-1 transition-colors ${
            entities.length === 0 && connections.length === 0
              ? 'text-gray-300 border-gray-200 cursor-not-allowed'
              : 'text-red-500 border-red-200 hover:bg-red-50 hover:border-red-400'
          }`}
          title="Очистить холст"
        >
          <Trash2 className="w-4 h-4" />
        </Button>

        <Button
          onClick={() => setShowPresetConnectionsDialog(true)}
          disabled={selectedEntityIds.length === 0}
          variant="outline"
          className={`flex items-center gap-2 transition-colors ${
            selectedEntityIds.length === 0
              ? 'text-gray-300 border-gray-200 cursor-not-allowed'
              : 'text-gray-700 border-gray-300 hover:bg-gray-50'
          }`}
        >
          <Link2 className="w-4 h-4" />
          Связи из пресета
        </Button>

        <Button variant="outline" className="flex items-center gap-2" onClick={openCreateWizard}>
          <Database className="w-4 h-4" />
          Создать из пресета
        </Button>
      </div>

      {/* Canvas */}
      <div
        ref={canvasRef}
        className="flex-1 bg-[#f5f5f5] overflow-auto relative"
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            setSelectedEntityIds([]);
            setSelectedConnectionId(null);
            setEntityMenuData(null);
          }
        }}
      >
        {/* SVG layer */}
        <svg
          className="absolute inset-0 pointer-events-none"
          style={{ zIndex: 3, width: '100%', height: '100%', overflow: 'visible' }}
        >
          <defs>
            <marker id="arrow-blue" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
              <path d="M 0 0 L 6 3 L 0 6 Z" fill="#1976d2" />
            </marker>
            <marker id="arrow-blue-sel" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
              <path d="M 0 0 L 7 3.5 L 0 7 Z" fill="#1565c0" />
            </marker>
            <marker id="arrow-orange" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
              <path d="M 0 0 L 6 3 L 0 6 Z" fill="#f57c00" />
            </marker>
            <marker id="arrow-orange-sel" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
              <path d="M 0 0 L 7 3.5 L 0 7 Z" fill="#e65100" />
            </marker>
            <marker id="arrow-green" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
              <path d="M 0 0 L 6 3 L 0 6 Z" fill="#388e3c" />
            </marker>
            <marker id="arrow-green-sel" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
              <path d="M 0 0 L 7 3.5 L 0 7 Z" fill="#1b5e20" />
            </marker>
            <marker id="arrow-gray" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
              <path d="M 0 0 L 6 3 L 0 6 Z" fill="#9e9e9e" />
            </marker>
            <marker id="arrow-gray-sel" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
              <path d="M 0 0 L 7 3.5 L 0 7 Z" fill="#757575" />
            </marker>
          </defs>

          {/* Connections */}
          {connections.map((conn) => {
            const inPreset = isConnectionInPreset(conn);
            const from = getPointPosition(conn.fromEntity, conn.fromSide, conn.fromField);
            const to = getPointPosition(conn.toEntity, conn.toSide, conn.toField);
            const style = inPreset
              ? getConnectionStyle(conn.type)
              : { stroke: '#9e9e9e', strokeWidth: 1.5, strokeDasharray: '6,4' };
            const routing = getRoutingType(conn.fromSide, conn.toSide);
            const pathData = getConnectionPath(from, to, routing, conn.bendOffset);
            const handlePos = getBendHandlePos(from, to, routing, conn.bendOffset);
            const isSelected = selectedConnectionId === conn.id;
            const colorKey = !inPreset
              ? 'gray'
              : conn.type === 'attribute' ? 'blue' : conn.type === 'nested' ? 'orange' : 'green';
            const markerId = isSelected ? `arrow-${colorKey}-sel` : `arrow-${colorKey}`;
            const strokeColor = isSelected
              ? !inPreset ? '#757575'
                : conn.type === 'attribute' ? '#1565c0'
                : conn.type === 'nested' ? '#e65100' : '#1b5e20'
              : style.stroke;

            return (
              <g key={conn.id}>
                <circle cx={from.x} cy={from.y} r={4} fill={style.stroke} style={{ pointerEvents: 'none' }} />
                {isSelected && (
                  <path d={pathData} stroke={style.stroke} strokeWidth={8} fill="none" opacity={0.15} style={{ pointerEvents: 'none' }} />
                )}
                <path
                  d={pathData}
                  stroke={strokeColor}
                  strokeWidth={isSelected ? style.strokeWidth + 1 : style.strokeWidth}
                  strokeDasharray={style.strokeDasharray || undefined}
                  fill="none"
                  markerEnd={`url(#${markerId})`}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{ pointerEvents: 'none' }}
                />
                <path
                  d={pathData}
                  stroke="transparent"
                  strokeWidth={14}
                  fill="none"
                  style={{ pointerEvents: 'stroke', cursor: 'pointer' }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedConnectionId(isSelected ? null : conn.id);
                    setSelectedEntityIds([]);
                  }}
                  onContextMenu={(e) => handleConnectionRightClick(e as unknown as React.MouseEvent, conn.id)}
                />
                {isSelected && (
                  <circle
                    cx={handlePos.x}
                    cy={handlePos.y}
                    r={6}
                    fill="white"
                    stroke={strokeColor}
                    strokeWidth={2}
                    style={{ pointerEvents: 'all', cursor: routing === 'HVH' ? 'ew-resize' : 'ns-resize' }}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      draggingBendRef.current = {
                        connId: conn.id,
                        routing,
                        startOffset: conn.bendOffset,
                        startClientX: e.clientX,
                        startClientY: e.clientY,
                      };
                    }}
                  />
                )}
              </g>
            );
          })}

          {/* Drawing preview */}
          {connectingFrom && (() => {
            const startPos = getPointPosition(connectingFrom.entityId, connectingFrom.side, connectingFrom.fieldId);
            return (
              <>
                <circle cx={startPos.x} cy={startPos.y} r={5} fill="#1976d2" style={{ pointerEvents: 'none' }} />
                <line
                  x1={startPos.x} y1={startPos.y}
                  x2={mousePosition.x} y2={mousePosition.y}
                  stroke="#1976d2" strokeWidth={2} strokeDasharray="5,5"
                  style={{ pointerEvents: 'none' }}
                />
              </>
            );
          })()}
        </svg>

        {/* Entity cards */}
        {entities.map((entity) => {
          const isEntitySelected = selectedEntityIds.includes(entity.id);
          const entityW = getEntityWidth(entity);
          const naturalH = ENTITY_HEADER_HEIGHT + entity.fields.length * FIELD_HEIGHT;
          const entityH = entity.collapsed
            ? ENTITY_HEADER_HEIGHT
            : (entity.height ?? naturalH);

          return (
            <div
              key={entity.id}
              className={`absolute bg-white shadow-lg rounded border-2 ${
                isEntitySelected ? 'border-blue-400' : 'border-[#1976d2]'
              }`}
              style={{
                left: `${entity.position.x}px`,
                top: `${entity.position.y}px`,
                width: `${entityW}px`,
                height: `${entityH}px`,
                zIndex: draggingEntity === entity.id ? 10 : 1,
                outline: isEntitySelected ? '2px solid #93c5fd' : 'none',
                outlineOffset: '2px',
                overflow: 'hidden',
              }}
              onMouseEnter={() => setHoveredEntity(entity.id)}
              onMouseLeave={() => setHoveredEntity(null)}
            >
              {/* Header */}
              <div
                className={`text-white px-2 py-2 text-sm cursor-move select-none flex items-center gap-1 relative flex-shrink-0 ${
                  isEntitySelected ? 'bg-blue-500' : 'bg-[#1976d2]'
                }`}
                style={{ height: `${ENTITY_HEADER_HEIGHT}px` }}
                onMouseDown={(e) => handleMouseDown(e, entity.id)}
              >
                {/* Three-dots menu button */}
                <button
                  onClick={(e) => openEntityMenu(e, entity.id)}
                  className="hover:bg-white/20 p-0.5 rounded flex-shrink-0"
                >
                  <MoreVertical className="w-4 h-4" />
                </button>

                <span className="font-semibold truncate flex-1 min-w-0">{entity.name}</span>

                {/* Collapse button */}
                <button
                  onClick={(e) => { e.stopPropagation(); handleToggleCollapse(entity.id); }}
                  className="hover:bg-white/20 p-0.5 rounded flex-shrink-0"
                  title={entity.collapsed ? 'Развернуть' : 'Свернуть'}
                >
                  {entity.collapsed
                    ? <ChevronDown className="w-3.5 h-3.5" />
                    : <ChevronUp className="w-3.5 h-3.5" />}
                </button>

                {/* Header connection dots */}
                {(hoveredEntity === entity.id || connectingFrom?.entityId === entity.id) &&
                  getConnectionPoints(entity.id).map((pt, idx) => (
                    <div
                      key={idx}
                      className="absolute w-3 h-3 bg-blue-400 rounded-full border-2 border-white cursor-crosshair hover:scale-125 transition-transform"
                      style={{
                        left: pt.side === 'left' ? '-6px' : pt.side === 'right' ? 'calc(100% - 6px)' : '50%',
                        top: pt.side === 'top' ? '-6px' : pt.side === 'bottom' ? 'calc(100% - 6px)' : '50%',
                        transform: (pt.side === 'left' || pt.side === 'right') ? 'translateY(-50%)' : 'translateX(-50%)',
                        zIndex: 20,
                      }}
                      onMouseDown={(e) => { e.stopPropagation(); handleConnectionPointClick(pt); }}
                    />
                  ))}
              </div>

              {/* Fields */}
              {!entity.collapsed && (
                <div
                  className="divide-y divide-gray-200 overflow-hidden"
                  style={{ height: `${entityH - ENTITY_HEADER_HEIGHT}px` }}
                >
                  {entity.fields.map((field) => (
                    <div
                      key={field.id}
                      className="px-3 py-2 flex items-center gap-2 text-xs hover:bg-gray-50 relative"
                      style={{ height: `${FIELD_HEIGHT}px` }}
                    >
                      <input
                        type="checkbox"
                        checked={field.selected}
                        onChange={() => toggleFieldSelection(entity.id, field.id)}
                        className="w-3 h-3 cursor-pointer flex-shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      />
                      <span className="flex-1 truncate">{field.name}</span>
                      {field.type === 'key' && <span className="flex-shrink-0">🔑</span>}
                      {field.type === 'foreign' && <span className="text-blue-600 flex-shrink-0">→</span>}

                      {/* Field connection dots */}
                      {(hoveredEntity === entity.id || connectingFrom?.entityId === entity.id) &&
                        getConnectionPoints(entity.id, field.id).map((pt, idx) => (
                          <div
                            key={idx}
                            className="absolute w-3 h-3 bg-blue-400 rounded-full border-2 border-white cursor-crosshair hover:scale-125 transition-transform"
                            style={{ left: pt.side === 'left' ? '-6px' : 'calc(100% - 6px)', top: '50%', transform: 'translateY(-50%)', zIndex: 20 }}
                            onMouseDown={(e) => { e.stopPropagation(); handleConnectionPointClick(pt); }}
                          />
                        ))}
                    </div>
                  ))}
                </div>
              )}

              {/* ── Resize handles: edges ── */}
              <div className="absolute top-0 right-0 w-1.5 h-full cursor-ew-resize hover:bg-blue-400/30" style={{ zIndex: 15 }} onMouseDown={(e) => startResize(e, entity.id, 'right')} />
              <div className="absolute top-0 left-0 w-1.5 h-full cursor-ew-resize hover:bg-blue-400/30" style={{ zIndex: 15 }} onMouseDown={(e) => startResize(e, entity.id, 'left')} />
              {!entity.collapsed && (
                <>
                  <div className="absolute bottom-0 left-0 w-full h-1.5 cursor-ns-resize hover:bg-blue-400/30" style={{ zIndex: 15 }} onMouseDown={(e) => startResize(e, entity.id, 'bottom')} />
                  <div className="absolute top-0 left-0 w-full h-1.5 cursor-ns-resize hover:bg-blue-400/30" style={{ zIndex: 15 }} onMouseDown={(e) => startResize(e, entity.id, 'top')} />
                </>
              )}

              {/* ── Resize handles: corners ── */}
              {!entity.collapsed && (
                <>
                  {/* Top-left */}
                  <div className="absolute bg-transparent hover:bg-blue-400/40"
                    style={{ top: 0, left: 0, width: CORNER_SIZE, height: CORNER_SIZE, cursor: 'nwse-resize', zIndex: 16 }}
                    onMouseDown={(e) => startResize(e, entity.id, 'top-left')} />
                  {/* Top-right */}
                  <div className="absolute bg-transparent hover:bg-blue-400/40"
                    style={{ top: 0, right: 0, width: CORNER_SIZE, height: CORNER_SIZE, cursor: cornerCursor('top-right'), zIndex: 16 }}
                    onMouseDown={(e) => startResize(e, entity.id, 'top-right')} />
                  {/* Bottom-left */}
                  <div className="absolute bg-transparent hover:bg-blue-400/40"
                    style={{ bottom: 0, left: 0, width: CORNER_SIZE, height: CORNER_SIZE, cursor: cornerCursor('bottom-left'), zIndex: 16 }}
                    onMouseDown={(e) => startResize(e, entity.id, 'bottom-left')} />
                  {/* Bottom-right */}
                  <div className="absolute bg-transparent hover:bg-blue-400/40"
                    style={{ bottom: 0, right: 0, width: CORNER_SIZE, height: CORNER_SIZE, cursor: 'nwse-resize', zIndex: 16 }}
                    onMouseDown={(e) => startResize(e, entity.id, 'bottom-right')} />
                </>
              )}
            </div>
          );
        })}

        {/* Entity context menu — rendered at canvas level, to the left of the entity */}
        {entityMenuData && (
          <div
            className="fixed bg-white border border-gray-300 rounded shadow-lg z-50 py-1 w-52"
            style={{ left: `${entityMenuData.x}px`, top: `${entityMenuData.y}px` }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => handleDeleteEntity(entityMenuData.entityId)}
              className="w-full px-4 py-2 text-left text-sm hover:bg-red-50 text-red-600"
            >
              Удалить объект
            </button>
            <button
              onClick={() => handleDeleteSelectedAttributes(entityMenuData.entityId)}
              disabled={!hasSelectedAttributes(entityMenuData.entityId)}
              className={`w-full px-4 py-2 text-left text-sm ${
                hasSelectedAttributes(entityMenuData.entityId)
                  ? 'hover:bg-gray-100 text-gray-700'
                  : 'text-gray-300 cursor-not-allowed'
              }`}
            >
              Удалить атрибуты
            </button>
            <button
              onClick={() => handleOpenAddAttributeDialog(entityMenuData.entityId)}
              className="w-full px-4 py-2 text-left text-sm hover:bg-gray-100 text-gray-700"
            >
              Добавить атрибуты
            </button>
          </div>
        )}

        {/* Selected connection tooltip */}
        {selectedConnectionId && !showConnectionMenu && (() => {
          const conn = connections.find((c) => c.id === selectedConnectionId);
          if (!conn) return null;
          const from = getPointPosition(conn.fromEntity, conn.fromSide, conn.fromField);
          const to = getPointPosition(conn.toEntity, conn.toSide, conn.toField);
          const routing = getRoutingType(conn.fromSide, conn.toSide);
          const mid = getBendHandlePos(from, to, routing, conn.bendOffset);
          const inPreset = isConnectionInPreset(conn);
          const connPreset = getConnPreset(conn);

          let displayLabel: string;
          if (inPreset && connPreset) {
            displayLabel = connPreset.label;
          } else if (conn.type === 'attribute') {
            const targetEnt = entities.find((e) => e.id === conn.toEntity);
            const field = conn.toField ? targetEnt?.fields.find((f) => f.id === conn.toField) : undefined;
            displayLabel = field?.name ?? conn.toField ?? 'Атрибут';
          } else {
            displayLabel = connTypeLabel(conn.type);
          }

          return (
            <div
              className="absolute bg-white border border-gray-300 rounded shadow-lg px-3 py-2 text-xs z-50 pointer-events-none whitespace-nowrap"
              style={{ left: `${mid.x + 14}px`, top: `${mid.y - 46}px` }}
            >
              <div className={inPreset ? 'text-gray-700' : 'text-orange-500'}>
                {displayLabel}
                {!inPreset && <span className="ml-1">(отсутствует в пресете)</span>}
              </div>
            </div>
          );
        })()}

        {/* Connecting mode hint */}
        {connectingFrom && (
          <div className="absolute top-4 left-4 bg-blue-100 border border-blue-400 px-3 py-2 rounded text-sm flex items-center gap-2 z-50">
            <span>Кликните точку другого объекта для связи</span>
            <button className="text-red-600 hover:text-red-800" onClick={() => setConnectingFrom(null)}>
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Selection badge */}
        {selectedEntityIds.length > 0 && (
          <div className="absolute top-4 right-4 bg-blue-50 border border-blue-300 px-3 py-1.5 rounded text-xs text-blue-700 z-10">
            Выбрано: {selectedEntityIds.length} объект(а)
            <button className="ml-2 text-gray-400 hover:text-gray-600" onClick={() => setSelectedEntityIds([])}>×</button>
          </div>
        )}

        {/* Connection context menu */}
        {showConnectionMenu && (
          <div
            className="fixed bg-white border border-gray-300 rounded shadow-lg z-50 py-1 min-w-[120px]"
            style={{ left: `${connectionMenuPosition.x}px`, top: `${connectionMenuPosition.y}px` }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => handleDeleteConnection(showConnectionMenu)}
              className="w-full px-4 py-2 text-left text-sm hover:bg-red-50 text-red-600"
            >
              Удалить
            </button>
          </div>
        )}

        {/* ── Legend (movable + collapsible) ── */}
        <div
          className="absolute bg-white rounded shadow-md border border-gray-300 z-20 select-none"
          style={{ ...getLegendStyle(), minWidth: '160px' }}
        >
          {/* Legend header (drag handle) */}
          <div
            className="flex items-center justify-between px-3 py-1.5 bg-gray-50 rounded-t border-b border-gray-200 cursor-grab active:cursor-grabbing"
            onMouseDown={(e) => {
              e.preventDefault();
              const currentX = legendPos.x >= 0 ? legendPos.x : (canvasRef.current?.clientWidth ?? 600) - 180;
              const currentY = legendPos.y >= 0 ? legendPos.y : (canvasRef.current?.clientHeight ?? 400) - 160;
              // If still in default (right/bottom) position, compute actual pixel position
              if (legendPos.x < 0 && canvasRef.current) {
                const canvasW = canvasRef.current.clientWidth;
                const canvasH = canvasRef.current.clientHeight;
                setLegendPos({ x: canvasW - 180, y: canvasH - 200 });
                legendDragRef.current = {
                  startX: e.clientX,
                  startY: e.clientY,
                  startLX: canvasW - 180,
                  startLY: canvasH - 200,
                };
              } else {
                legendDragRef.current = {
                  startX: e.clientX,
                  startY: e.clientY,
                  startLX: currentX,
                  startLY: currentY,
                };
              }
            }}
          >
            <div className="flex items-center gap-1.5">
              <GripHorizontal className="w-3 h-3 text-gray-400" />
              <span className="text-xs font-semibold text-gray-700">Легенда</span>
            </div>
            <button
              className="p-0.5 hover:bg-gray-200 rounded text-gray-400 hover:text-gray-600"
              onClick={() => setLegendCollapsed((v) => !v)}
              title={legendCollapsed ? 'Развернуть' : 'Свернуть'}
            >
              {legendCollapsed ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
            </button>
          </div>

          {!legendCollapsed && (
            <div className="px-3 py-2 space-y-1.5 text-xs">
              <div className="flex items-center gap-2">
                <div className="w-8 flex-shrink-0" style={{ height: '2px', backgroundColor: '#1976d2' }} />
                <span>Атрибутивная</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-8 flex-shrink-0" style={{ height: '2px', backgroundColor: '#f57c00' }} />
                <span>Вложенность</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-8 flex-shrink-0" style={{ height: '2px', borderTop: '2px dashed #388e3c' }} />
                <span>Графическая</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-8 flex-shrink-0" style={{ height: '2px', borderTop: '2px dashed #9e9e9e' }} />
                <span className="text-gray-400">Отсутствует в пресете</span>
              </div>
              <div className="pt-1 border-t border-gray-100 text-gray-400">Ctrl+клик — выбор нескольких</div>
            </div>
          )}
        </div>
      </div>

      {/* ── Add Object Dialog ──────────────────────────────────────────────────── */}
      <Dialog open={showObjectDialog} onOpenChange={setShowObjectDialog}>
        <DialogContent className="max-w-2xl max-h-[80vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>Добавление объектов</DialogTitle>
            <DialogDescription>Выберите объекты для добавления на модель</DialogDescription>
          </DialogHeader>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Поиск..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
          </div>

          <div className="grid grid-cols-[auto_1fr_auto] gap-4 px-4 py-2 bg-gray-50 border-y border-gray-200 font-medium text-sm items-center">
            <input
              type="checkbox"
              checked={allFilteredSelected}
              ref={(el) => { if (el) el.indeterminate = someFilteredSelected; }}
              onChange={toggleSelectAll}
              className="w-4 h-4 cursor-pointer"
              title="Выбрать все"
            />
            <span className="flex items-center gap-1">
              Название <span className="text-gray-400 font-normal text-xs">(Выбрать все)</span>
            </span>
            <div />
          </div>

          <div className="flex-1 overflow-y-auto border border-gray-200 rounded">
            {filteredObjects.map((obj) => (
              <div
                key={obj.id}
                className="grid grid-cols-[auto_1fr_auto] gap-4 px-4 py-3 hover:bg-gray-50 border-b border-gray-100 items-center cursor-pointer"
                onClick={() => toggleObjectSelection(obj.id)}
              >
                <input
                  type="checkbox"
                  checked={obj.selected}
                  onChange={() => toggleObjectSelection(obj.id)}
                  className="w-4 h-4"
                  onClick={(e) => e.stopPropagation()}
                />
                <span className="text-sm">{obj.name}</span>
                <span className="text-xl">{obj.icon}</span>
              </div>
            ))}
          </div>

          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => { setShowObjectDialog(false); setSearchQuery(''); }}>
              Отмена
            </Button>
            <Button
              onClick={handleAddSelectedObjects}
              className="bg-blue-600 hover:bg-blue-700"
              disabled={!objectsList.some((o) => o.selected)}
            >
              Добавить
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Preset Connections Dialog ──────────────────────────────────────────── */}
      <Dialog open={showPresetConnectionsDialog} onOpenChange={setShowPresetConnectionsDialog}>
        <DialogContent className="max-w-3xl max-h-[80vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>Связи из пресета</DialogTitle>
            <DialogDescription>Выберите готовые связи между выбранными объектами</DialogDescription>
          </DialogHeader>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Поиск связей..."
              value={presetSearchQuery}
              onChange={(e) => setPresetSearchQuery(e.target.value)}
              className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
          </div>

          <div className="grid grid-cols-[32px_1fr_180px_1fr] gap-3 px-3 py-2 bg-gray-50 border-y border-gray-200 text-sm font-medium text-gray-700">
            <div /><div>Источник</div><div>Тип связи</div><div>Цель</div>
          </div>

          <div className="flex-1 overflow-y-auto border border-gray-200 rounded min-h-[120px]">
            {filteredPresets.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full py-10 text-gray-400 text-sm">
                <Link2 className="w-8 h-8 mb-2 opacity-30" />
                {getAvailablePresets().length === 0
                  ? 'Выберите оба объекта связи на холсте (Ctrl+клик)'
                  : 'Нет результатов поиска'}
              </div>
            ) : (
              filteredPresets.map((preset) => {
                const alreadyAdded = isPresetAlreadyAdded(preset);
                const st = getConnectionStyle(preset.type);
                return (
                  <div
                    key={preset.id}
                    className={`grid grid-cols-[32px_1fr_180px_1fr] gap-3 px-3 py-4 border-b border-gray-100 items-center ${
                      alreadyAdded ? 'opacity-50 bg-gray-50 cursor-not-allowed' : 'hover:bg-gray-50 cursor-pointer'
                    }`}
                    onClick={() => { if (!alreadyAdded) togglePreset(preset.id); }}
                  >
                    <input
                      type="checkbox"
                      checked={checkedPresets.includes(preset.id)}
                      disabled={alreadyAdded}
                      onChange={() => { if (!alreadyAdded) togglePreset(preset.id); }}
                      className="w-4 h-4 disabled:cursor-not-allowed"
                      onClick={(e) => e.stopPropagation()}
                    />
                    {/* Source — full name, no truncate */}
                    <div className="bg-gray-200 rounded px-3 py-2 text-sm font-medium text-gray-700 text-center">
                      {getEntityNameByBaseType(preset.sourceBaseType)}
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <span className="text-xs text-gray-600 text-center leading-tight">{preset.label}</span>
                      <svg width="36" height="14" viewBox="0 0 36 14" className="flex-shrink-0">
                        <defs>
                          <marker id={`pm-${preset.id}`} markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto">
                            <path d="M 0 0 L 5 2.5 L 0 5 Z" fill={st.stroke} />
                          </marker>
                        </defs>
                        <line x1="2" y1="7" x2="30" y2="7" stroke={st.stroke} strokeWidth={2} strokeDasharray={st.strokeDasharray || undefined} markerEnd={`url(#pm-${preset.id})`} />
                      </svg>
                      {alreadyAdded && <span className="text-xs text-green-600">✓ добавлена</span>}
                    </div>
                    {/* Target — full name, no truncate */}
                    <div className="bg-gray-200 rounded px-3 py-2 text-sm font-medium text-gray-700 text-center">
                      {getEntityNameByBaseType(preset.targetBaseType)}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => { setShowPresetConnectionsDialog(false); setPresetSearchQuery(''); setCheckedPresets([]); }}>
              Отмена
            </Button>
            <Button
              onClick={handleAddPresetConnections}
              className="bg-blue-600 hover:bg-blue-700"
              disabled={checkedPresets.length === 0}
            >
              Добавить ({checkedPresets.length})
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Add Attributes Dialog ──────────────────────────────────────────────── */}
      <Dialog open={showAddAttributeDialog} onOpenChange={setShowAddAttributeDialog}>
        <DialogContent className="max-w-md max-h-[80vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>
              Добавить атрибуты
              {selectedEntityName && (
                <span className="ml-2 text-blue-600">— {selectedEntityName}</span>
              )}
            </DialogTitle>
            <DialogDescription>Выберите атрибуты для добавления в объект</DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto">
            <div className="space-y-2 border border-gray-200 rounded p-2">
              {selectedEntityForAttributes &&
                entities
                  .find((e) => e.id === selectedEntityForAttributes)
                  ?.availableAttributes.map((attr) => (
                    <div
                      key={attr.id}
                      onClick={() => toggleAttributeForAdd(attr.id)}
                      className="w-full px-4 py-3 hover:bg-blue-50 border border-gray-200 rounded flex items-center gap-3 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedAttributesForAdd.includes(attr.id)}
                        onChange={() => toggleAttributeForAdd(attr.id)}
                        className="w-4 h-4"
                        onClick={(e) => e.stopPropagation()}
                      />
                      <span className="flex-1 font-medium text-sm">{attr.name}</span>
                      {attr.type === 'key' && <span>🔑</span>}
                      {attr.type === 'foreign' && <span className="text-blue-600">→</span>}
                    </div>
                  ))}
            </div>
          </div>
          <DialogFooter className="mt-4">
            <Button
              variant="outline"
              onClick={() => { setShowAddAttributeDialog(false); setSelectedEntityForAttributes(null); setSelectedAttributesForAdd([]); }}
            >
              Отмена
            </Button>
            <Button
              onClick={handleAddAttributes}
              className="bg-blue-600 hover:bg-blue-700"
              disabled={selectedAttributesForAdd.length === 0}
            >
              Добавить
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Manual Preset Selection Dialog ────────────────────────────────────── */}
      <Dialog open={showManualPresetDialog} onOpenChange={(open) => {
        if (!open) { setShowManualPresetDialog(false); setManualPendingConn(null); setManualPresetOptions([]); setCheckedManualPresets([]); }
      }}>
        <DialogContent className="max-w-2xl max-h-[70vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>Выберите тип связи из пресета</DialogTitle>
            <DialogDescription>Доступно несколько вариантов связи между этими объектами</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-[32px_1fr_160px_1fr] gap-3 px-3 py-2 bg-gray-50 border-y border-gray-200 text-sm font-medium text-gray-700">
            <div /><div>Источник</div><div>Тип связи</div><div>Цель</div>
          </div>
          <div className="flex-1 overflow-y-auto border border-gray-200 rounded min-h-[100px]">
            {manualPresetOptions.map((preset) => {
              const st = getConnectionStyle(preset.type);
              const fromEntName = getEntityNameByBaseType(preset.sourceBaseType);
              const toEntName = getEntityNameByBaseType(preset.targetBaseType);
              const checked = checkedManualPresets.includes(preset.id);
              // Check if this preset connection is already on the canvas
              const se = entities.find((e) => e.baseType === preset.sourceBaseType);
              const te = entities.find((e) => e.baseType === preset.targetBaseType);
              const alreadyAdded = !!(se && te && connections.some(
                (c) =>
                  c.fromEntity === se.id &&
                  c.toEntity === te.id &&
                  c.type === preset.type &&
                  (!preset.targetFieldId || c.toField === preset.targetFieldId)
              ));
              return (
                <div
                  key={preset.id}
                  className={`grid grid-cols-[32px_1fr_160px_1fr] gap-3 px-3 py-4 border-b border-gray-100 items-center ${
                    alreadyAdded
                      ? 'opacity-50 bg-gray-50 cursor-not-allowed'
                      : 'hover:bg-gray-50 cursor-pointer'
                  }`}
                  onClick={() => {
                    if (alreadyAdded) return;
                    setCheckedManualPresets((prev) =>
                      prev.includes(preset.id) ? prev.filter(x => x !== preset.id) : [...prev, preset.id]
                    );
                  }}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={alreadyAdded}
                    onChange={() => {
                      if (alreadyAdded) return;
                      setCheckedManualPresets((prev) =>
                        prev.includes(preset.id) ? prev.filter(x => x !== preset.id) : [...prev, preset.id]
                      );
                    }}
                    className="w-4 h-4 disabled:cursor-not-allowed"
                    onClick={(e) => e.stopPropagation()}
                  />
                  <div className="bg-gray-200 rounded px-3 py-2 text-sm font-medium text-gray-700 text-center">{fromEntName}</div>
                  <div className="flex flex-col items-center gap-1">
                    <span className="text-xs text-gray-600 text-center leading-tight">{preset.label}</span>
                    <svg width="36" height="14" viewBox="0 0 36 14">
                      <defs>
                        <marker id={`mpm-${preset.id}`} markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto">
                          <path d="M 0 0 L 5 2.5 L 0 5 Z" fill={st.stroke} />
                        </marker>
                      </defs>
                      <line x1="2" y1="7" x2="30" y2="7" stroke={st.stroke} strokeWidth={2} strokeDasharray={st.strokeDasharray || undefined} markerEnd={`url(#mpm-${preset.id})`} />
                    </svg>
                    {alreadyAdded && <span className="text-xs text-green-600">✓ добавлена</span>}
                  </div>
                  <div className="bg-gray-200 rounded px-3 py-2 text-sm font-medium text-gray-700 text-center">{toEntName}</div>
                </div>
              );
            })}
          </div>
          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => { setShowManualPresetDialog(false); setManualPendingConn(null); setManualPresetOptions([]); setCheckedManualPresets([]); }}>
              Отмена
            </Button>
            <Button onClick={handleConfirmManualPreset} className="bg-blue-600 hover:bg-blue-700" disabled={checkedManualPresets.length === 0}>
              Создать ({checkedManualPresets.length})
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Create From Preset Wizard ─────────────────────────────────────────── */}
      <Dialog open={showCreateWizard} onOpenChange={(open) => { if (!open) closeCreateWizard(); }}>
        <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col">
          {/* Step indicator */}
          <DialogHeader>
            <DialogTitle>
              Создать из пресета
              <span className="ml-3 text-sm font-normal text-gray-400">Шаг {createWizardStep} из 3</span>
            </DialogTitle>
            <DialogDescription>
              {createWizardStep === 1 && 'Выберите объекты для добавления на холст'}
              {createWizardStep === 2 && 'Выберите типы связей'}
              {createWizardStep === 3 && 'Выберите связи для создания'}
            </DialogDescription>
          </DialogHeader>

          {/* Step progress bar */}
          <div className="flex gap-1 px-1">
            {[1, 2, 3].map((s) => (
              <div
                key={s}
                className={`h-1 flex-1 rounded-full transition-colors ${
                  s <= createWizardStep ? 'bg-blue-600' : 'bg-gray-200'
                }`}
              />
            ))}
          </div>

          {/* ── Step 1: Select objects ── */}
          {createWizardStep === 1 && (
            <>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Поиск объектов..."
                  value={createWizardSearch}
                  onChange={(e) => setCreateWizardSearch(e.target.value)}
                  className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                />
              </div>
              <div className="grid grid-cols-[auto_1fr_auto] gap-4 px-4 py-2 bg-gray-50 border-y border-gray-200 font-medium text-sm items-center">
                <input
                  type="checkbox"
                  checked={createWizardObjects.filter((o) => o.name.toLowerCase().includes(createWizardSearch.toLowerCase())).length > 0 &&
                    createWizardObjects.filter((o) => o.name.toLowerCase().includes(createWizardSearch.toLowerCase())).every((o) => o.selected)}
                  onChange={() => {
                    const filtered = createWizardObjects.filter((o) => o.name.toLowerCase().includes(createWizardSearch.toLowerCase()));
                    const allSel = filtered.every((o) => o.selected);
                    const ids = new Set(filtered.map((o) => o.id));
                    setCreateWizardObjects((prev) => prev.map((o) => ids.has(o.id) ? { ...o, selected: !allSel } : o));
                  }}
                  className="w-4 h-4 cursor-pointer"
                  title="Выбрать все"
                />
                <span className="flex items-center gap-1">
                  Название <span className="text-gray-400 font-normal text-xs">(Выбрать все)</span>
                </span>
                <div />
              </div>
              <div className="flex-1 overflow-y-auto border border-gray-200 rounded">
                {createWizardObjects
                  .filter((o) => o.name.toLowerCase().includes(createWizardSearch.toLowerCase()))
                  .map((obj) => (
                    <div
                      key={obj.id}
                      className="grid grid-cols-[auto_1fr_auto] gap-4 px-4 py-3 hover:bg-gray-50 border-b border-gray-100 items-center cursor-pointer"
                      onClick={() => toggleCreateWizardObject(obj.id)}
                    >
                      <input
                        type="checkbox"
                        checked={obj.selected}
                        onChange={() => toggleCreateWizardObject(obj.id)}
                        className="w-4 h-4"
                        onClick={(e) => e.stopPropagation()}
                      />
                      <span className="text-sm">{obj.name}</span>
                      <span className="text-xl">{obj.icon}</span>
                    </div>
                  ))}
              </div>
            </>
          )}

          {/* ── Step 2: Select connection types ── */}
          {createWizardStep === 2 && (
            <div className="flex-1 flex flex-col gap-3 py-2">
              {(
                [
                  { type: 'attribute' as const, label: 'Атрибутивная', desc: 'Связь через поле-атрибут объекта', color: '#1976d2', dash: '4 2' },
                  { type: 'nested' as const, label: 'Вложенная', desc: 'Иерархическая вложенность объектов', color: '#f57c00', dash: '' },
                  { type: 'graphic' as const, label: 'Графическая', desc: 'Визуальная связь без атрибутов', color: '#388e3c', dash: '6 3' },
                ] as const
              ).map(({ type, label, desc, color, dash }) => (
                <button
                  key={type}
                  onClick={() => toggleCreateWizardConnType(type)}
                  className={`w-full px-4 py-4 text-left border-2 rounded flex items-center gap-4 transition-colors ${
                    createWizardConnTypes.includes(type)
                      ? 'border-blue-600 bg-blue-50'
                      : 'border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={createWizardConnTypes.includes(type)}
                    onChange={() => toggleCreateWizardConnType(type)}
                    className="w-4 h-4 flex-shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  />
                  <svg width="40" height="14" viewBox="0 0 40 14" className="flex-shrink-0">
                    <defs>
                      <marker id={`wiz-${type}`} markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto">
                        <path d="M 0 0 L 5 2.5 L 0 5 Z" fill={color} />
                      </marker>
                    </defs>
                    <line x1="2" y1="7" x2="34" y2="7" stroke={color} strokeWidth={2} strokeDasharray={dash || undefined} markerEnd={`url(#wiz-${type})`} />
                  </svg>
                  <div>
                    <div className="font-medium text-sm">{label}</div>
                    <div className="text-xs text-gray-500">{desc}</div>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* ── Step 3: Select connections ── */}
          {createWizardStep === 3 && (
            <>
              <div className="grid grid-cols-[32px_1fr_180px_1fr] gap-3 px-3 py-2 bg-gray-50 border-y border-gray-200 text-sm font-medium text-gray-700 items-center">
                <input
                  type="checkbox"
                  checked={allWizardPresetsSelected}
                  ref={(el) => { if (el) el.indeterminate = createWizardCheckedPresets.length > 0 && !allWizardPresetsSelected; }}
                  onChange={toggleWizardSelectAllPresets}
                  className="w-4 h-4 cursor-pointer"
                  title="Выбрать все"
                />
                <div>Источник</div><div>Тип связи</div><div>Цель</div>
              </div>
              <div className="flex-1 overflow-y-auto border border-gray-200 rounded min-h-[120px]">
                {wizardFilteredPresets.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full py-10 text-gray-400 text-sm">
                    <Link2 className="w-8 h-8 mb-2 opacity-30" />
                    <span>Нет доступных связей для выбранных объектов и типов</span>
                  </div>
                ) : (
                  wizardFilteredPresets.map((preset) => {
                    const st = getConnectionStyle(preset.type);
                    const srcName = availableObjects.find((o) => o.id === preset.sourceBaseType)?.name || preset.sourceBaseType;
                    const tgtName = availableObjects.find((o) => o.id === preset.targetBaseType)?.name || preset.targetBaseType;
                    return (
                      <div
                        key={preset.id}
                        className="grid grid-cols-[32px_1fr_180px_1fr] gap-3 px-3 py-4 border-b border-gray-100 items-center hover:bg-gray-50 cursor-pointer"
                        onClick={() =>
                          setCreateWizardCheckedPresets((prev) =>
                            prev.includes(preset.id) ? prev.filter((x) => x !== preset.id) : [...prev, preset.id]
                          )
                        }
                      >
                        <input
                          type="checkbox"
                          checked={createWizardCheckedPresets.includes(preset.id)}
                          onChange={() =>
                            setCreateWizardCheckedPresets((prev) =>
                              prev.includes(preset.id) ? prev.filter((x) => x !== preset.id) : [...prev, preset.id]
                            )
                          }
                          className="w-4 h-4"
                          onClick={(e) => e.stopPropagation()}
                        />
                        <div className="bg-gray-200 rounded px-3 py-2 text-sm font-medium text-gray-700 text-center">{srcName}</div>
                        <div className="flex flex-col items-center gap-1">
                          <span className="text-xs text-gray-600 text-center leading-tight">{preset.label}</span>
                          <svg width="36" height="14" viewBox="0 0 36 14" className="flex-shrink-0">
                            <defs>
                              <marker id={`wz3-${preset.id}`} markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto">
                                <path d="M 0 0 L 5 2.5 L 0 5 Z" fill={st.stroke} />
                              </marker>
                            </defs>
                            <line x1="2" y1="7" x2="30" y2="7" stroke={st.stroke} strokeWidth={2} strokeDasharray={st.strokeDasharray || undefined} markerEnd={`url(#wz3-${preset.id})`} />
                          </svg>
                        </div>
                        <div className="bg-gray-200 rounded px-3 py-2 text-sm font-medium text-gray-700 text-center">{tgtName}</div>
                      </div>
                    );
                  })
                )}
              </div>
            </>
          )}

          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={closeCreateWizard}>
              Отмена
            </Button>
            {createWizardStep < 3 && (
              <Button
                className="bg-blue-600 hover:bg-blue-700"
                disabled={
                  createWizardStep === 1
                    ? !createWizardObjects.some((o) => o.selected)
                    : false
                }
                onClick={() => {
                  if (createWizardStep === 1) { setCreateWizardSearch(''); setCreateWizardStep(2); }
                  else if (createWizardStep === 2) { setCreateWizardStep(3); }
                }}
              >
                Далее
              </Button>
            )}
            {createWizardStep === 3 && (
              <Button
                className="bg-blue-600 hover:bg-blue-700"
                disabled={!createWizardObjects.some((o) => o.selected)}
                onClick={handleCreateFromPreset}
              >
                Создать
                {createWizardCheckedPresets.length > 0 && ` (${createWizardCheckedPresets.length} связей)`}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Connection Type Dialog ─────────────────────────────────────────────── */}
      <Dialog open={showConnectionTypeDialog} onOpenChange={setShowConnectionTypeDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Тип связи</DialogTitle>
            <DialogDescription>Выберите тип связи между объектами</DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-3">
            {(['nested', 'graphic'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setSelectedConnectionType(t)}
                className={`w-full px-4 py-3 text-left border-2 rounded flex items-center gap-4 transition-colors ${
                  selectedConnectionType === t ? 'border-blue-600 bg-blue-50' : 'border-gray-300 hover:bg-gray-50'
                }`}
              >
                <div
                  className="w-10 flex-shrink-0"
                  style={t === 'nested' ? { height: '2px', backgroundColor: '#f57c00' } : { height: '2px', borderTop: '2px dashed #388e3c' }}
                />
                <div>
                  <div className="font-medium text-sm">{t === 'nested' ? 'Вложенность' : 'Графическая связь'}</div>
                  <div className="text-xs text-gray-500">{t === 'nested' ? 'Иерархическая связь' : 'Визуальная связь без атрибутов'}</div>
                </div>
              </button>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setShowConnectionTypeDialog(false); setPendingConnection(null); }}>
              Отмена
            </Button>
            <Button onClick={handleCreateConnection} className="bg-blue-600 hover:bg-blue-700">
              Создать связь
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
