import { useState, useRef, useCallback, useEffect } from 'react';
import { ChevronDown } from 'lucide-react';

interface Field {
  id: string;
  name: string;
  checked?: boolean;
  type?: 'key' | 'regular' | 'foreign';
}

interface Entity {
  id: string;
  name: string;
  fields: Field[];
  position: { x: number; y: number };
}

interface Connection {
  id: string;
  fromEntity: string;
  fromField: string;
  toEntity: string;
  toField: string;
}

export function ERDiagram() {
  const canvasRef = useRef<HTMLDivElement>(null);
  const [entities, setEntities] = useState<Entity[]>([
    {
      id: 'employee',
      name: 'Сотрудник',
      fields: [
        { id: 'emp_id', name: 'ID', type: 'key' },
        { id: 'emp_login', name: 'Логин', type: 'regular' },
        { id: 'emp_fio', name: 'ФИО', checked: true, type: 'regular' },
      ],
      position: { x: 100, y: 150 },
    },
    {
      id: 'company',
      name: 'Компания',
      fields: [
        { id: 'comp_id', name: 'ID', type: 'key' },
        { id: 'comp_name', name: 'Название', checked: true, type: 'regular' },
        { id: 'comp_integrator', name: 'Интегратор: Партнер', type: 'foreign' },
        { id: 'comp_responsible', name: 'Ответственный: Сотрудник', type: 'foreign' },
        { id: 'comp_status', name: 'Статус компании', type: 'regular' },
      ],
      position: { x: 450, y: 150 },
    },
  ]);

  const [connections, setConnections] = useState<Connection[]>([
    {
      id: 'conn1',
      fromEntity: 'employee',
      fromField: 'emp_id',
      toEntity: 'company',
      toField: 'comp_responsible',
    },
  ]);

  const [draggingEntity, setDraggingEntity] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [connectingFrom, setConnectingFrom] = useState<{
    entity: string;
    field: string;
  } | null>(null);

  const handleMouseDown = (
    e: React.MouseEvent,
    entityId: string,
    isHeader: boolean
  ) => {
    if (!isHeader) return;
    
    const entity = entities.find((ent) => ent.id === entityId);
    if (!entity) return;

    setDraggingEntity(entityId);
    setDragOffset({
      x: e.clientX - entity.position.x,
      y: e.clientY - entity.position.y,
    });
  };

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!draggingEntity) return;

      const container = canvasRef.current;
      if (!container) return;

      const rect = container.getBoundingClientRect();
      const x = Math.max(0, Math.min(e.clientX - rect.left - dragOffset.x, rect.width - 280));
      const y = Math.max(0, Math.min(e.clientY - rect.top - dragOffset.y, rect.height - 300));

      setEntities((prev) =>
        prev.map((entity) =>
          entity.id === draggingEntity
            ? { ...entity, position: { x, y } }
            : entity
        )
      );
    },
    [draggingEntity, dragOffset]
  );

  const handleMouseUp = useCallback(() => {
    setDraggingEntity(null);
  }, []);

  useEffect(() => {
    if (draggingEntity) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [draggingEntity, handleMouseMove, handleMouseUp]);

  const handleFieldClick = (entityId: string, fieldId: string) => {
    if (connectingFrom) {
      if (connectingFrom.entity !== entityId) {
        const newConnection: Connection = {
          id: `conn_${Date.now()}`,
          fromEntity: connectingFrom.entity,
          fromField: connectingFrom.field,
          toEntity: entityId,
          toField: fieldId,
        };
        setConnections((prev) => [...prev, newConnection]);
      }
      setConnectingFrom(null);
    } else {
      setConnectingFrom({ entity: entityId, field: fieldId });
    }
  };

  const getFieldPosition = (entityId: string, fieldId: string) => {
    const entity = entities.find((e) => e.id === entityId);
    if (!entity) return { x: 0, y: 0 };

    const fieldIndex = entity.fields.findIndex((f) => f.id === fieldId);
    const x = entity.position.x + 260;
    const y = entity.position.y + 40 + fieldIndex * 36 + 18;

    return { x, y };
  };

  return (
    <div
      ref={canvasRef}
      className="flex-1 bg-[#f5f5f5] border border-gray-300 overflow-hidden relative"
    >
      <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ zIndex: 0 }}>
        <defs>
          <marker
            id="arrowhead"
            markerWidth="10"
            markerHeight="10"
            refX="9"
            refY="3"
            orient="auto"
          >
            <polygon points="0 0, 10 3, 0 6" fill="#666" />
          </marker>
        </defs>

        {connections.map((conn) => {
          const from = getFieldPosition(conn.fromEntity, conn.fromField);
          const to = getFieldPosition(conn.toEntity, conn.toField);

          return (
            <g key={conn.id}>
              <line
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                stroke="#1976d2"
                strokeWidth="2"
                markerEnd="url(#arrowhead)"
              />
              <circle cx={from.x} cy={from.y} r={4} fill="#1976d2" />
            </g>
          );
        })}
      </svg>

      {entities.map((entity) => (
        <div
          key={entity.id}
          className="absolute border-2 border-[#1976d2] bg-white shadow-lg rounded"
          style={{
            left: `${entity.position.x}px`,
            top: `${entity.position.y}px`,
            width: '260px',
            zIndex: draggingEntity === entity.id ? 10 : 1,
          }}
        >
          <div
            className="bg-[#1976d2] text-white px-3 py-2 font-semibold text-center cursor-move select-none"
            onMouseDown={(e) => handleMouseDown(e, entity.id, true)}
          >
            {entity.name}
          </div>
          <div className="divide-y divide-gray-200">
            {entity.fields.map((field) => (
              <div
                key={field.id}
                className="px-3 py-2 flex items-center gap-2 hover:bg-blue-50 cursor-pointer transition-colors"
                onClick={() => handleFieldClick(entity.id, field.id)}
                style={{
                  backgroundColor:
                    connectingFrom?.entity === entity.id &&
                    connectingFrom?.field === field.id
                      ? '#e3f2fd'
                      : undefined,
                }}
              >
                {field.checked !== undefined && (
                  <input
                    type="checkbox"
                    checked={field.checked}
                    onChange={() => {}}
                    className="w-4 h-4"
                    onClick={(e) => e.stopPropagation()}
                  />
                )}
                <span className="text-sm flex-1">{field.name}</span>
                {field.type === 'key' && (
                  <span className="text-xs text-gray-500">🔑</span>
                )}
                {field.type === 'foreign' && (
                  <span className="text-xs text-blue-600">🔗</span>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}

      {connectingFrom && (
        <div className="absolute top-4 left-4 bg-yellow-100 border border-yellow-400 px-3 py-2 rounded text-sm">
          Выберите поле для создания связи...
          <button
            className="ml-2 text-red-600 hover:text-red-800"
            onClick={() => setConnectingFrom(null)}
          >
            ✕
          </button>
        </div>
      )}

      <div className="absolute bottom-4 right-4 text-xs text-gray-500 bg-white px-3 py-2 rounded shadow border border-gray-300">
        💡 Перетаскивайте объекты за заголовок. Кликайте по полям для создания связей.
      </div>
    </div>
  );
}
