import { useState, useEffect } from 'react';
import {
  Search, ChevronRight, ChevronDown, ChevronUp,
  Database, Server, X, Plus, Download, Copy, Folder,
} from 'lucide-react';
import filterIconGrey from '../../assets/51893e8dfc6cd5a711812e7c45af05b64bfcb0ad.png';
import filterIconBlue from '../../assets/05a2f379097a69193ea885ad465a35b02f2d5468.png';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from './ui/dialog';

// ─── Types ───────────────────────────────────────────────────────────────────

type ConnType = 'attribute' | 'nested' | 'graphic';
type Side     = 'top' | 'right' | 'bottom' | 'left';

interface QField  { id: string; name: string; type: 'key' | 'regular' | 'foreign' }
interface QEntity { id: string; name: string; position: { x: number; y: number }; fields: QField[] }
interface QConn   { id: string; from: string; to: string; fromSide: Side; toSide: Side; type: ConnType; label: string; toFieldId?: string }
interface Metamodel   { id: string; name: string; entities: QEntity[]; connections: QConn[] }
interface FilterCond  { id: string; attribute: string; condition: string; value: string }
interface SampleRecord { id: string; name: string; attrs: Record<string, string> }
interface TableCol    { fieldId: string; fieldName: string; entityId: string; entityName: string }
interface TreeItem    { id: string; name: string; children?: TreeItem[] }
interface DBDef       { id: string; name: string; allowedFor: string[]; tree: TreeItem[] }

// ─── Canvas math ─────────────────────────────────────────────────────────────

const EW  = 220;
const EHH = 36;
const EHF = 28;

const entityH = (e: QEntity, col: boolean) => col ? EHH : EHH + e.fields.length * EHF;

const headerPt = (e: QEntity, side: Side): { x: number; y: number } => {
  switch (side) {
    case 'left':   return { x: e.position.x,           y: e.position.y + EHH / 2 };
    case 'right':  return { x: e.position.x + EW,      y: e.position.y + EHH / 2 };
    case 'top':    return { x: e.position.x + EW / 2,  y: e.position.y };
    case 'bottom': return { x: e.position.x + EW / 2,  y: e.position.y + EHH };
  }
};

const fieldOrHeaderPt = (e: QEntity, side: Side, col: boolean, fieldId?: string): { x: number; y: number } => {
  if (fieldId && !col) {
    const fi = e.fields.findIndex(f => f.id === fieldId);
    if (fi >= 0) {
      const fy = e.position.y + EHH + fi * EHF + EHF / 2;
      return side === 'left' ? { x: e.position.x, y: fy } : { x: e.position.x + EW, y: fy };
    }
  }
  return headerPt(e, side);
};

const connPath = (f: { x: number; y: number }, t: { x: number; y: number }, fSide: Side, tSide: Side): string => {
  const { x: x1, y: y1 } = f, { x: x2, y: y2 } = t;
  if ((fSide === 'right' || fSide === 'left') && (tSide === 'left' || tSide === 'right')) {
    const mx = (x1 + x2) / 2;
    return `M ${x1} ${y1} H ${mx} V ${y2} H ${x2}`;
  }
  const my = (y1 + y2) / 2;
  return `M ${x1} ${y1} V ${my} H ${x2} V ${y2}`;
};

const cStyle = (type: ConnType, hl: boolean) => {
  if (hl) return { stroke: '#e65100', dash: '', w: 3 };
  switch (type) {
    case 'attribute': return { stroke: '#1976d2', dash: '',    w: 2 };
    case 'nested':    return { stroke: '#f57c00', dash: '',    w: 2 };
    case 'graphic':   return { stroke: '#388e3c', dash: '6 3', w: 2 };
  }
};

// ─── Metamodel data ──────────────────────────────────────────────────────────

const SALES_MM: Metamodel = {
  id: 'sales', name: 'Отдел продаж',
  entities: [
    { id: 'e_pos',   name: 'Должность',                 position: { x: 40,   y: 140 }, fields: [
      { id: 'pos_id', name: 'ID',       type: 'key'     },
      { id: 'pos_nm', name: 'Название', type: 'regular' },
    ]},
    { id: 'e_emp',   name: 'Сотрудник',                 position: { x: 330,  y: 20  }, fields: [
      { id: 'em_id',  name: 'ID',                   type: 'key'     },
      { id: 'em_lgn', name: 'Логин',                type: 'regular' },
      { id: 'em_fio', name: 'ФИО',                  type: 'regular' },
      { id: 'em_pos', name: 'Должность: Должность', type: 'foreign' },
    ]},
    { id: 'e_org',   name: 'Организационная единица',   position: { x: 330,  y: 240 }, fields: [
      { id: 'org_id', name: 'ID',       type: 'key'     },
      { id: 'org_nm', name: 'Название', type: 'regular' },
    ]},
    { id: 'e_comp',  name: 'Компания',                  position: { x: 620,  y: 80  }, fields: [
      { id: 'co_id',  name: 'ID',                       type: 'key'     },
      { id: 'co_nm',  name: 'Название',                 type: 'regular' },
      { id: 'co_int', name: 'Интегратор: Партнер',      type: 'foreign' },
      { id: 'co_res', name: 'Ответственный: Сотрудник', type: 'foreign' },
      { id: 'co_st',  name: 'Статус компании',          type: 'regular' },
    ]},
    { id: 'e_contr', name: 'Договор',                   position: { x: 910,  y: 100 }, fields: [
      { id: 'ct_id',  name: 'ID',                 type: 'key'     },
      { id: 'ct_num', name: 'Номер договора',     type: 'regular' },
      { id: 'ct_dt',  name: 'Дата заключения',   type: 'regular' },
      { id: 'ct_co',  name: 'Компания: Компания', type: 'foreign' },
    ]},
    { id: 'e_lic',   name: 'Лицензия',                  position: { x: 1200, y: 20  }, fields: [
      { id: 'li_id',  name: 'ID',              type: 'key'     },
      { id: 'li_pr',  name: 'Проект: Проект',  type: 'foreign' },
      { id: 'li_tp',  name: 'Тип лицензии',    type: 'regular' },
      { id: 'li_qty', name: 'Количество',      type: 'regular' },
      { id: 'li_p1',  name: 'Стоимость 1 ед.', type: 'regular' },
      { id: 'li_vol', name: 'Объем продаж',    type: 'regular' },
    ]},
    { id: 'e_tp',    name: 'ТП',                         position: { x: 1200, y: 260 }, fields: [
      { id: 'tp_id',  name: 'ID',              type: 'key'     },
      { id: 'tp_pr',  name: 'Проект: Проект',  type: 'foreign' },
      { id: 'tp_qty', name: 'Количество',      type: 'regular' },
      { id: 'tp_p1',  name: 'Стоимость 1 ед.', type: 'regular' },
      { id: 'tp_vol', name: 'Объем продаж',    type: 'regular' },
    ]},
  ],
  connections: [
    { id: 'c1', from: 'e_pos',   to: 'e_emp',   fromSide: 'right', toSide: 'left', type: 'attribute', label: 'Должность',   toFieldId: 'em_pos' },
    { id: 'c2', from: 'e_pos',   to: 'e_org',   fromSide: 'right', toSide: 'left', type: 'graphic',   label: 'Орг. единица' },
    { id: 'c3', from: 'e_emp',   to: 'e_comp',  fromSide: 'right', toSide: 'left', type: 'attribute', label: 'Сотрудник',   toFieldId: 'co_res' },
    { id: 'c4', from: 'e_comp',  to: 'e_contr', fromSide: 'right', toSide: 'left', type: 'attribute', label: 'Компания',    toFieldId: 'ct_co'  },
    { id: 'c5', from: 'e_contr', to: 'e_lic',   fromSide: 'right', toSide: 'left', type: 'nested',    label: 'Вложенность' },
    { id: 'c6', from: 'e_contr', to: 'e_tp',    fromSide: 'right', toSide: 'left', type: 'nested',    label: 'Вложенность' },
  ],
};

const PROJECT_MM: Metamodel = { id: 'project', name: 'Проектный офис', entities: [], connections: [] };
const METAMODELS: Record<string, Metamodel> = { sales: SALES_MM, project: PROJECT_MM };

// ─── Sample data ─────────────────────────────────────────────────────────────

const SAMPLE_DATA: Record<string, SampleRecord[]> = {
  e_pos: [
    { id: 'pos1', name: 'Директор по продажам',      attrs: { pos_nm: 'Директор по продажам' } },
    { id: 'pos2', name: 'Менеджер по продажам',       attrs: { pos_nm: 'Менеджер по продажам' } },
    { id: 'pos3', name: 'Старший менеджер',            attrs: { pos_nm: 'Старший менеджер по клиентам' } },
    { id: 'pos4', name: 'Руководитель отдела продаж', attrs: { pos_nm: 'Руководитель отдела продаж' } },
    { id: 'pos5', name: 'Аналитик данных продаж',     attrs: { pos_nm: 'Аналитик данных продаж' } },
  ],
  e_emp: [
    { id: 'emp1', name: 'Иванов И.И.',   attrs: { em_lgn: 'ivanov',   em_fio: 'Иванов Иван Иванович',          em_pos: 'Директор по продажам' } },
    { id: 'emp2', name: 'Петрова М.С.',  attrs: { em_lgn: 'petrova',  em_fio: 'Петрова Мария Сергеевна',       em_pos: 'Менеджер по продажам' } },
    { id: 'emp3', name: 'Сидоров А.В.', attrs: { em_lgn: 'sidorov',  em_fio: 'Сидоров Алексей Владимирович',  em_pos: 'Старший менеджер' } },
    { id: 'emp4', name: 'Козлова Е.Н.', attrs: { em_lgn: 'kozlova',  em_fio: 'Козлова Елена Николаевна',      em_pos: 'Аналитик данных продаж' } },
    { id: 'emp5', name: 'Новиков Д.А.', attrs: { em_lgn: 'novikov',  em_fio: 'Новиков Дмитрий Александрович', em_pos: 'Руководитель отдела продаж' } },
  ],
  e_org: [
    { id: 'org1', name: 'Отдел продаж',        attrs: { org_nm: 'Отдел продаж' } },
    { id: 'org2', name: 'Отдел маркетинга',     attrs: { org_nm: 'Отдел маркетинга' } },
    { id: 'org3', name: 'Клиентский сервис',    attrs: { org_nm: 'Департамент клиентского сервиса' } },
    { id: 'org4', name: 'Региональный СПб',     attrs: { org_nm: 'Региональный отдел Санкт-Петербург' } },
    { id: 'org5', name: 'Группа поддержки',     attrs: { org_nm: 'Группа технической поддержки продаж' } },
  ],
  e_comp: [
    { id: 'comp1', name: 'ООО «Альфа»',    attrs: { co_nm: 'ООО «Альфа»',    co_int: 'ИТ-Партнер',   co_res: 'Иванов Иван Иванович',         co_st: 'Активный'      } },
    { id: 'comp2', name: 'АО «Бета»',      attrs: { co_nm: 'АО «Бета»',      co_int: 'ТехноГрупп',   co_res: 'Петрова Мария Сергеевна',      co_st: 'Активный'      } },
    { id: 'comp3', name: 'ООО «Гамма»',    attrs: { co_nm: 'ООО «Гамма»',    co_int: '—',             co_res: 'Сидоров Алексей Владимирович', co_st: 'Потенциальный' } },
    { id: 'comp4', name: 'ЗАО «Дельта»',  attrs: { co_nm: 'ЗАО «Дельта»',  co_int: 'СофтМастер',   co_res: 'Козлова Елена Николаевна',     co_st: 'Неактивный'    } },
    { id: 'comp5', name: 'ООО «Эпсилон»', attrs: { co_nm: 'ООО «Эпсилон»', co_int: '—',             co_res: 'Новиков Дмитрий Александрович',co_st: 'Активный'      } },
  ],
  e_contr: [
    { id: 'ct1', name: 'ДГ-2024-001', attrs: { ct_num: 'ДГ-2024-001', ct_dt: '15.01.2024', ct_co: 'ООО «Альфа»'   } },
    { id: 'ct2', name: 'ДГ-2024-002', attrs: { ct_num: 'ДГ-2024-002', ct_dt: '22.02.2024', ct_co: 'АО «Бета»'     } },
    { id: 'ct3', name: 'ДГ-2024-003', attrs: { ct_num: 'ДГ-2024-003', ct_dt: '10.03.2024', ct_co: 'ООО «Гамма»'   } },
    { id: 'ct4', name: 'ДГ-2024-004', attrs: { ct_num: 'ДГ-2024-004', ct_dt: '05.04.2024', ct_co: 'ЗАО «Дельта»' } },
    { id: 'ct5', name: 'ДГ-2024-005', attrs: { ct_num: 'ДГ-2024-005', ct_dt: '18.05.2024', ct_co: 'ООО «Эпсилон»'} },
  ],
  e_lic: [
    { id: 'li1', name: 'ЛЦ-2024-001', attrs: { li_pr: 'Проект Альфа',   li_tp: 'Базовая',          li_qty: '10', li_p1: '5 000 ₽',  li_vol: '50 000 ₽'  } },
    { id: 'li2', name: 'ЛЦ-2024-002', attrs: { li_pr: 'Проект Бета',    li_tp: 'Профессиональная', li_qty: '5',  li_p1: '15 000 ₽', li_vol: '75 000 ₽'  } },
    { id: 'li3', name: 'ЛЦ-2024-003', attrs: { li_pr: 'Проект Гамма',   li_tp: 'Корпоративная',    li_qty: '20', li_p1: '8 000 ₽',  li_vol: '160 000 ₽' } },
    { id: 'li4', name: 'ЛЦ-2024-004', attrs: { li_pr: 'Проект Дельта',  li_tp: 'Базовая',          li_qty: '3',  li_p1: '5 000 ₽',  li_vol: '15 000 ₽'  } },
    { id: 'li5', name: 'ЛЦ-2024-005', attrs: { li_pr: 'Проект Эпсилон', li_tp: 'Профессиональная', li_qty: '8',  li_p1: '15 000 ₽', li_vol: '120 000 ₽' } },
  ],
  e_tp: [
    { id: 'tp1', name: 'ТП-2024-001', attrs: { tp_pr: 'Проект Альфа',   tp_qty: '2', tp_p1: '25 000 ₽', tp_vol: '50 000 ₽' } },
    { id: 'tp2', name: 'ТП-2024-002', attrs: { tp_pr: 'Проект Бета',    tp_qty: '1', tp_p1: '50 000 ₽', tp_vol: '50 000 ₽' } },
    { id: 'tp3', name: 'ТП-2024-003', attrs: { tp_pr: 'Проект Гамма',   tp_qty: '4', tp_p1: '18 000 ₽', tp_vol: '72 000 ₽' } },
    { id: 'tp4', name: 'ТП-2024-004', attrs: { tp_pr: 'Проект Дельта',  tp_qty: '3', tp_p1: '20 000 ₽', tp_vol: '60 000 ₽' } },
    { id: 'tp5', name: 'ТП-2024-005', attrs: { tp_pr: 'Проект Эпсилон', tp_qty: '5', tp_p1: '12 000 ₽', tp_vol: '60 000 ₽' } },
  ],
};

// ─── Database definitions ─────────────────────────────────────────────────────
// "Данные" folder is inside the "Продажи" database

const DATABASES: DBDef[] = [
  { id: 'hr', name: 'HR', allowedFor: [], tree: [
    { id: 'hr_f1', name: 'Персонал', children: [
      { id: 'hr_e1', name: 'Сотрудник' }, { id: 'hr_e2', name: 'Должность' },
    ]},
    { id: 'hr_f2', name: 'Структура', children: [
      { id: 'hr_e3', name: 'Организационная единица' },
    ]},
  ]},
  { id: 'sales', name: 'Продажи', allowedFor: ['sales'], tree: [
    { id: 'sl_f1', name: 'Справочники', children: [
      { id: 'sl_e1', name: 'Должность' },
    ]},
    { id: 'sl_f2', name: 'Персонал', children: [
      { id: 'sl_e2', name: 'Сотрудник' }, { id: 'sl_e3', name: 'Организационная единица' },
    ]},
    { id: 'sl_f3', name: 'Партнеры', children: [
      { id: 'sl_e4', name: 'Компания' },
    ]},
    { id: 'sl_f4', name: 'Контракты', children: [
      { id: 'sl_e5', name: 'Договор' }, { id: 'sl_e6', name: 'Лицензия' }, { id: 'sl_e7', name: 'ТП' },
    ]},
    // Данные — перенесено из раздела метамодели
    { id: 'sl_data', name: 'Данные', children: [
      { id: 'sl_d_pos', name: 'Должность', children: [
        { id: 'sl_d_pos1', name: 'Директор по продажам' },
        { id: 'sl_d_pos2', name: 'Менеджер по продажам' },
        { id: 'sl_d_pos3', name: 'Старший менеджер по клиентам' },
        { id: 'sl_d_pos4', name: 'Руководитель отдела продаж' },
        { id: 'sl_d_pos5', name: 'Аналитик данных продаж' },
      ]},
      { id: 'sl_d_emp', name: 'Сотрудник', children: [
        { id: 'sl_d_emp1', name: 'Иваов Иван Иванович' },
        { id: 'sl_d_emp2', name: 'Петрова Мария Сергеевна' },
        { id: 'sl_d_emp3', name: 'Сидоров Алексей Владимирович' },
        { id: 'sl_d_emp4', name: 'Козлова Елена Николаевна' },
        { id: 'sl_d_emp5', name: 'Новиков Дмитрий Александрович' },
      ]},
      { id: 'sl_d_org', name: 'Организационная единица', children: [
        { id: 'sl_d_org1', name: 'Отдел продаж' },
        { id: 'sl_d_org2', name: 'Отдел маркетинга' },
        { id: 'sl_d_org3', name: 'Департамент клиентского сервиса' },
        { id: 'sl_d_org4', name: 'Региональный отдел Санкт-Петербург' },
        { id: 'sl_d_org5', name: 'Группа технической поддержки' },
      ]},
      { id: 'sl_d_comp', name: 'Компания', children: [
        { id: 'sl_d_comp1', name: 'ООО «Альфа»' },
        { id: 'sl_d_comp2', name: 'АО «Бета»' },
        { id: 'sl_d_comp3', name: 'ООО «Гамма»' },
        { id: 'sl_d_comp4', name: 'ЗАО «Дельта»' },
        { id: 'sl_d_comp5', name: 'ООО «Эпсилон»' },
      ]},
      { id: 'sl_d_contr', name: 'Договор', children: [
        { id: 'sl_d_ct1', name: 'ДГ-2024-001' }, { id: 'sl_d_ct2', name: 'ДГ-2024-002' },
        { id: 'sl_d_ct3', name: 'ДГ-2024-003' }, { id: 'sl_d_ct4', name: 'ДГ-2024-004' },
        { id: 'sl_d_ct5', name: 'ДГ-2024-005' },
      ]},
      { id: 'sl_d_lic', name: 'Лицензия', children: [
        { id: 'sl_d_li1', name: 'ЛЦ-2024-001' }, { id: 'sl_d_li2', name: 'ЛЦ-2024-002' },
        { id: 'sl_d_li3', name: 'ЛЦ-2024-003' }, { id: 'sl_d_li4', name: 'ЛЦ-2024-004' },
        { id: 'sl_d_li5', name: 'ЛЦ-2024-005' },
      ]},
      { id: 'sl_d_tp', name: 'ТП', children: [
        { id: 'sl_d_tp1', name: 'ТП-2024-001' }, { id: 'sl_d_tp2', name: 'ТП-2024-002' },
        { id: 'sl_d_tp3', name: 'ТП-2024-003' }, { id: 'sl_d_tp4', name: 'ТП-2024-004' },
        { id: 'sl_d_tp5', name: 'ТП-2024-005' },
      ]},
    ]},
  ]},
  { id: 'po',        name: 'ПО',        allowedFor: ['project'], tree: [
    { id: 'po_f1', name: 'Проекты', children: [] },
    { id: 'po_f2', name: 'Задачи',  children: [] },
  ]},
  { id: 'analytics', name: 'Аналитика', allowedFor: ['project'], tree: [
    { id: 'an_f1', name: 'Отчеты',   children: [] },
    { id: 'an_f2', name: 'Дашборды', children: [] },
  ]},
  { id: 'demo', name: 'Демо база', allowedFor: [], tree: [
    { id: 'dm_f1', name: 'Демо данные', children: [
      { id: 'dm_e1', name: 'Сотрудник' },
      { id: 'dm_e2', name: 'Компания'  },
      { id: 'dm_e3', name: 'Договор'   },
    ]},
  ]},
];

const CONDITION_OPTIONS = ['Заполнен', 'Не заполнен', 'Равно', 'Не равно', 'Содержит', 'Начинается с', 'Заканчивается на'];
const NO_VALUE_CONDS    = new Set(['Заполнен', 'Не заполнен']);

// Join keys: how to match records between connected entities
// fromField = the identifying field in the FROM entity
// toField   = the foreign-key field in the TO entity that stores fromField's value
const CONN_JOIN_KEYS: Record<string, { fromField: string; toField: string }> = {
  c1: { fromField: 'pos_nm', toField: 'em_pos' }, // Должность.pos_nm ↔ Сотрудник.em_pos
  c3: { fromField: 'em_fio', toField: 'co_res' }, // Сотрудник.em_fio ↔ Компания.co_res (Ответственный)
  c4: { fromField: 'co_nm',  toField: 'ct_co'  }, // Компания.co_nm  ↔ Договор.ct_co
};

const dbEnabled = (db: DBDef, mmId: string | null) =>
  !mmId ? true : db.allowedFor.length > 0 && db.allowedFor.includes(mmId);

const tog = (prev: Set<string>, key: string): Set<string> => {
  const n = new Set(prev);
  n.has(key) ? n.delete(key) : n.add(key);
  return n;
};

// ─── ComboSelect ──────────────────────────────────────────────────────────────

function ComboSelect({ value, onChange, options, placeholder }: {
  value: string; onChange: (v: string) => void; options: string[]; placeholder?: string;
}) {
  return (
    <div className="flex items-center border border-gray-300 rounded bg-white min-w-0 overflow-hidden">
      <select value={value} onChange={e => onChange(e.target.value)}
        className="flex-1 text-sm py-1.5 pl-2 bg-transparent border-none outline-none min-w-0 cursor-pointer"
        style={{ WebkitAppearance: 'none', appearance: 'none' }}>
        <option value="">{placeholder ?? '—'}</option>
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
      {value && (
        <button onMouseDown={e => { e.preventDefault(); onChange(''); }}
          className="text-gray-400 hover:text-gray-600 px-1 flex-shrink-0"><X size={12} /></button>
      )}
      <ChevronDown size={13} className="text-gray-400 mr-1.5 flex-shrink-0 pointer-events-none" />
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function AdvancedSearch() {

  // ── Path state ────────────────────────────────────────────────────────────
  const [showPathDlg, setShowPathDlg] = useState(false);
  const [selectedMM,  setSelectedMM]  = useState<string | null>(null);
  const [selectedDB,  setSelectedDB]  = useState<string | null>(null);
  const [tempMM,      setTempMM]      = useState<string | null>(null);
  const [tempDBs,     setTempDBs]     = useState<string[]>([]);

  // Dialog tree expand/check state
  const [mmOpen,           setMmOpen]           = useState(true);
  const [srvOpen,          setSrvOpen]           = useState(true);
  const [dlgExpandedMMs,   setDlgExpandedMMs]   = useState<Set<string>>(new Set());
  const [dlgExpandedDBs,   setDlgExpandedDBs]   = useState<Set<string>>(new Set());
  const [dlgExpandedItems, setDlgExpandedItems] = useState<Set<string>>(new Set());
  const [dlgChecked,       setDlgChecked]       = useState<Set<string>>(new Set());

  // ── Search state ──────────────────────────────────────────────────────────
  const [searchQuery,   setSearchQuery]   = useState('');
  const [hideDeleted,   setHideDeleted]   = useState('hide');
  const [filtersOpen,   setFiltersOpen]   = useState(false);
  const [filterConds,   setFilterConds]   = useState<FilterCond[]>([]);
  const [searchResults, setSearchResults] = useState<SampleRecord[] | null>(null);
  const [searchDone,    setSearchDone]    = useState(false);

  // ── Canvas state ──────────────────────────────────────────────────────────
  const [anchorId,      setAnchorId]      = useState<string | null>(null);
  const [pathIds,       setPathIds]       = useState<string[]>([]);
  const [hlConnIds,     setHlConnIds]     = useState<string[]>([]);
  const [manualConnIds, setManualConnIds] = useState<string[]>([]);
  const [outputFields,    setOutputFields]    = useState<Set<string>>(new Set());
  const [collapsed,       setCollapsed]       = useState<Set<string>>(new Set());
  const [canvasCollapsed, setCanvasCollapsed] = useState(false);

  const currentMM = selectedMM ? METAMODELS[selectedMM] : null;
  const currentDB = DATABASES.find(d => d.id === selectedDB) ?? null;
  const hasPath   = !!(selectedMM || selectedDB);
  const dbPath    = currentDB ? `https://next.silaunion.ru/${currentDB.name}` : null;
  const mmLabel   = selectedMM ? METAMODELS[selectedMM].name : null;

  // ── Auto-select DB when only one is enabled for selected metamodel ────────
  useEffect(() => {
    if (!tempMM) return;
    const enabledDBs = DATABASES.filter(db => dbEnabled(db, tempMM));
    if (enabledDBs.length === 1) setTempDBs([enabledDBs[0].id]);
  }, [tempMM]);

  // ── Auto-highlight ────────────────────────────────────────────────────────
    setPathIds(next ? [next] : []);
    setHlConnIds([]); setManualConnIds([]);
  };

  const handleEntityClick = (e: React.MouseEvent, id: string) => {
    if ((e.ctrlKey || e.metaKey) && id !== anchorId)
      setPathIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const handleConnClick = (e: React.MouseEvent, cid: string) => {
    if (e.ctrlKey || e.metaKey)
      setManualConnIds(prev => prev.includes(cid) ? prev.filter(x => x !== cid) : [...prev, cid]);
  };

  const toggleField = (fid: string) => setOutputFields(prev => tog(prev, fid) as Set<string>);

  const openPathDialog = () => {
    setTempMM(selectedMM); setTempDBs(selectedDB ? [selectedDB] : []);
    setShowPathDlg(true);
  };

  const confirmPath = () => {
    setSelectedMM(tempMM); setSelectedDB(tempDBs[0] ?? null);
    setShowPathDlg(false);
    setAnchorId(null); setPathIds([]); setHlConnIds([]); setManualConnIds([]);
    setOutputFields(new Set()); setCollapsed(new Set());
    setSearchResults(null); setSearchDone(false);
    setCanvasCollapsed(false);
  };

  const resetAll = () => {
    setAnchorId(null); setPathIds([]); setHlConnIds([]); setManualConnIds([]);
    setOutputFields(new Set()); setSearchResults(null); setSearchDone(false);
  };

  const handleSearch = () => {
    const eid = anchorId ?? currentMM?.entities[0]?.id ?? null;
    if (!eid || !currentMM) { setSearchResults([]); setSearchDone(true); return; }
    const data = SAMPLE_DATA[eid] ?? [];
    const q = searchQuery.toLowerCase();
    const filtered = q
      ? data.filter(r => r.name.toLowerCase().includes(q) || Object.values(r.attrs).some(v => v.toLowerCase().includes(q)))
      : data;

    // Join attributes from path entities via CONN_JOIN_KEYS
    const results: SampleRecord[] = filtered.map(record => {
      const joined: Record<string, string> = { ...record.attrs };
      for (const pid of pathIds.filter(id => id !== eid)) {
        const conn = currentMM.connections.find(c =>
          (c.from === pid && c.to === eid) || (c.from === eid && c.to === pid)
        );
        if (!conn) continue;
        const jk = CONN_JOIN_KEYS[conn.id];
        if (!jk) continue;
        const relData = SAMPLE_DATA[pid] ?? [];
        if (conn.to === eid) {
          // pid is FROM: anchor record's toField holds value to match pid's fromField
          const match = relData.find(r => r.attrs[jk.fromField] === record.attrs[jk.toField]);
          if (match) Object.assign(joined, match.attrs);
        } else {
          // pid is TO: find pid record where toField equals anchor's fromField value
          const match = relData.find(r => r.attrs[jk.toField] === record.attrs[jk.fromField]);
          if (match) Object.assign(joined, match.attrs);
        }
      }
      return { ...record, attrs: joined };
    });

    // ── Apply filter conditions ──────────────────────────────────────────────
    let finalResults = results;
    for (const cond of filterConds) {
      if (!cond.attribute || !cond.condition) continue;
      // Parse "EntityName — FieldName" format
      const sepIdx = cond.attribute.indexOf(' — ');
      if (sepIdx === -1) continue;
      const entName   = cond.attribute.slice(0, sepIdx);
      const fieldName = cond.attribute.slice(sepIdx + 3);
      const entity = currentMM.entities.find(e => e.name === entName);
      const field  = entity?.fields.find(f => f.name === fieldName);
      if (!field) continue;
      const fid = field.id;
      const val = cond.value.toLowerCase();

      finalResults = finalResults.filter(r => {
        const cellRaw = r.attrs[fid] ?? '';
        const cell    = cellRaw.toLowerCase();
        switch (cond.condition) {
          case 'Равно':           return cell === val;
          case 'Не равно':        return cell !== val;
          case 'Содержит':        return cell.includes(val);
          case 'Начинается с':    return cell.startsWith(val);
          case 'Заканчивается на':return cell.endsWith(val);
          case 'Заполнен':        return cellRaw.trim() !== '';
          case 'Не заполнен':     return cellRaw.trim() === '';
          default:                return true;
        }
      });
    }

    setSearchResults(finalResults);
    setSearchDone(true);
  };

  // ── Build structured path display (handles branching / parallel paths) ───
  const buildPathDisplay = (): string => {
    if (!currentMM || pathIds.length === 0) return '';
    if (pathIds.length === 1) return currentMM.entities.find(e => e.id === pathIds[0])?.name ?? '';
    const pathSet = new Set(pathIds);
    const conns   = currentMM.connections.filter(c => pathSet.has(c.from) && pathSet.has(c.to));
    const getName = (id: string) => currentMM.entities.find(e => e.id === id)?.name ?? id;
    const children: Record<string, string[]> = {};
    const hasParent = new Set<string>();
    for (const c of conns) {
      if (!children[c.from]) children[c.from] = [];
      if (!children[c.from].includes(c.to)) children[c.from].push(c.to);
      hasParent.add(c.to);
    }
    const roots = pathIds.filter(id => !hasParent.has(id));
    const buildNode = (id: string, visited = new Set<string>()): string => {
      if (visited.has(id)) return getName(id);
      visited.add(id);
      const kids = (children[id] ?? []).filter(k => pathSet.has(k));
      if (kids.length === 0) return getName(id);
      if (kids.length === 1) return `${getName(id)} → ${buildNode(kids[0], new Set(visited))}`;
      return `${getName(id)} → { ${kids.map(k => buildNode(k, new Set(visited))).join(' | ')} }`;
    };
    return roots.length > 0
      ? roots.map(r => buildNode(r)).join(', ')
      : pathIds.map(getName).join(' → ');
  };

  // ── Derived ───────────────────────────────────────────────────────────────
  const allHlIds     = [...new Set([...hlConnIds, ...manualConnIds])];
  const anchorEntity = currentMM?.entities.find(e => e.id === (anchorId ?? currentMM.entities[0]?.id));
  const anchorEid    = anchorId ?? currentMM?.entities[0]?.id ?? null;

  // Collect selected fields from ALL entities (multi-entity join columns)
  const rawCols: TableCol[] = currentMM
    ? currentMM.entities.flatMap(e =>
        e.fields
          .filter(f => outputFields.has(f.id))
          .map(f => ({ fieldId: f.id, fieldName: f.name, entityId: e.id, entityName: e.name }))
      )
    : [];
  // Fallback: if no fields selected, show all fields of anchor entity
  const tableCols: TableCol[] = rawCols.length > 0
    ? rawCols
    : (anchorEntity?.fields.map(f => ({ fieldId: f.id, fieldName: f.name, entityId: anchorEntity.id, entityName: anchorEntity.name })) ?? []);

  const filterAttrs      = currentMM?.entities.flatMap(e => e.fields.map(f => `${e.name} — ${f.name}`))
    ?? ['Автор', 'Дата создания', 'Дата изменения', 'Статус'];
  const outputFieldNames = currentMM ? currentMM.entities.flatMap(e => e.fields.filter(f => outputFields.has(f.id)).map(f => f.name)) : [];

  // ── Recursive tree item renderer for database tree ──────────────────────
  const renderTreeItem = (item: TreeItem, depth: number): React.ReactNode => {
    const key      = `itm-${item.id}`;
    const isFolder = Array.isArray(item.children);
    const isExp    = dlgExpandedItems.has(key);
    const isCh     = dlgChecked.has(key);
    const pl       = 40 + depth * 16;

    const handleCheck = () => setDlgChecked(p => tog(p, key) as Set<string>);
    const handleExp   = (e: React.MouseEvent) => { e.stopPropagation(); setDlgExpandedItems(p => tog(p, key) as Set<string>); };

    if (!isFolder) {
      // Leaf: data record
      return (
        <div key={item.id}
          className={`flex items-center gap-1.5 py-1 border-b border-gray-50 cursor-pointer hover:bg-blue-50 ${isCh ? 'bg-blue-50' : ''}`}
          style={{ paddingLeft: pl + 20, paddingRight: 8 }}
          onClick={handleCheck}>
          <input type="checkbox" checked={isCh} onChange={handleCheck} onClick={e => e.stopPropagation()}
            className="w-3.5 h-3.5 accent-blue-600 cursor-pointer flex-shrink-0" />
          <span className="text-blue-300 text-xs flex-shrink-0">⬡</span>
          <span className="text-xs text-gray-500">{item.name}</span>
        </div>
      );
    }

    // Folder node
    return (
      <div key={item.id}>
        <div className={`flex items-center gap-1.5 border-b border-gray-50 cursor-pointer hover:bg-gray-50 ${isCh ? 'bg-blue-50' : ''}`}
          style={{ paddingLeft: pl, paddingRight: 8, paddingTop: 6, paddingBottom: 6 }}
          onClick={handleCheck}>
          <button onClick={handleExp}
            className="flex-shrink-0 text-gray-400 hover:text-gray-600 w-4 h-4 flex items-center justify-center">
            {isExp ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          </button>
          <input type="checkbox" checked={isCh} onChange={handleCheck} onClick={e => e.stopPropagation()}
            className="w-3.5 h-3.5 accent-blue-600 cursor-pointer flex-shrink-0" />
          <Folder size={12} className={depth === 0 ? 'text-yellow-500 flex-shrink-0' : 'text-orange-400 flex-shrink-0'} />
          <span className="text-xs text-gray-600">{item.name}</span>
        </div>
        {isExp && (item.children ?? []).map(c => renderTreeItem(c, depth + 1))}
        {isExp && (item.children ?? []).length === 0 && (
          <div style={{ paddingLeft: pl + 36 }} className="py-1 text-xs text-gray-400 italic border-b border-gray-50">
            Нет объектов
          </div>
        )}
      </div>
    );
  };

  // ── Canvas render ─────────────────────────────────────────────────────────
  const renderCanvas = () => {
    if (!currentMM) return null;
    if (currentMM.entities.length === 0)
      return <div className="flex-1 bg-[#f5f5f5] flex items-center justify-center text-gray-400 text-sm">Метамодель не содержит объектов</div>;

    const maxX = Math.max(...currentMM.entities.map(e => e.position.x + EW)) + 80;
    const maxY = Math.max(...currentMM.entities.map(e => e.position.y + entityH(e, collapsed.has(e.id)))) + 80;
    const anchorSet = anchorId !== null;

    return (
      <div className="flex-1 overflow-auto bg-[#f5f5f5] relative" style={{ minHeight: 0 }}>
        <div className="relative" style={{ width: Math.max(maxX, 900), height: Math.max(maxY, 460), minWidth: '100%', minHeight: '100%' }}>
          <svg className="absolute inset-0 pointer-events-none"
            style={{ width: Math.max(maxX, 900), height: Math.max(maxY, 460), overflow: 'visible', zIndex: 2 }}>
            <defs>
              {(['attribute', 'nested', 'graphic'] as ConnType[]).map(t => {
                const s = cStyle(t, false);
                return <marker key={t} id={`qs-${t}`} markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                  <path d="M 0 0 L 6 3 L 0 6 Z" fill={s.stroke} />
                </marker>;
              })}
              <marker id="qs-hl" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                <path d="M 0 0 L 6 3 L 0 6 Z" fill="#e65100" />
              </marker>
            </defs>
            {currentMM.connections.map(conn => {
              const fromE = currentMM.entities.find(e => e.id === conn.from);
              const toE   = currentMM.entities.find(e => e.id === conn.to);
              if (!fromE || !toE) return null;
              const fp = headerPt(fromE, conn.fromSide);
              const tp = fieldOrHeaderPt(toE, conn.toSide, collapsed.has(toE.id), conn.toFieldId);
              const pd = connPath(fp, tp, conn.fromSide, conn.toSide);
              const hl = allHlIds.includes(conn.id);
              const st = cStyle(conn.type, hl);
              return (                <g key={conn.id} onClick={e => handleConnClick(e, conn.id)} className="pointer-events-auto cursor-pointer">
                  <path d={pd} fill="none" stroke="transparent" strokeWidth={10} />
                  <path d={pd} fill="none" stroke={st.stroke} strokeWidth={st.w}
                    strokeDasharray={st.dash || undefined}
                    markerEnd={`url(#qs-${hl ? 'hl' : conn.type})`} />

                </g>
              );
            })}
          </svg>
          {currentMM.entities.map(entity => {
            const isAnchor = anchorId === entity.id;
            const isInPath = pathIds.includes(entity.id);
            const isCol    = collapsed.has(entity.id);
            const dimmed   = anchorSet && !isAnchor && !isInPath;
            const borderCls = isAnchor ? 'border-blue-600 shadow-lg shadow-blue-200'
              : isInPath ? 'border-orange-400 shadow-md shadow-orange-100' : 'border-gray-300';
            const headerBg  = isAnchor ? 'bg-[#1565c0]' : isInPath ? 'bg-orange-500' : 'bg-[#1976d2]';
            return (
              <div key={entity.id}
                className={`absolute rounded border-2 overflow-hidden bg-white select-none ${borderCls}`}
                style={{ left: entity.position.x, top: entity.position.y, width: EW, opacity: dimmed ? 0.4 : 1, zIndex: 3 }}
                onClick={e => handleEntityClick(e, entity.id)}>
                <div className={`flex items-center gap-1.5 px-2 py-1.5 text-white ${headerBg}`}>
                  <input type="checkbox" checked={isAnchor} disabled={anchorSet && !isAnchor}
                    onChange={() => handleAnchorChange(entity.id)}
                    onClick={e => e.stopPropagation()}
                    className="w-3.5 h-3.5 flex-shrink-0 cursor-pointer accent-white disabled:opacity-30 disabled:cursor-not-allowed" />
                  <span className="flex-1 text-xs font-semibold truncate">{entity.name}</span>
                  <button onClick={e => { e.stopPropagation(); setCollapsed(p => tog(p, entity.id) as Set<string>); }}
                    className="hover:bg-white/20 rounded p-0.5 flex-shrink-0">
                    {isCol ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
                  </button>
                </div>
                {!isCol && entity.fields.map(field => {
                  const checked = outputFields.has(field.id);
                  return (
                    <div key={field.id}
                      className={`flex items-center gap-1.5 px-2 border-b border-gray-100 cursor-pointer ${checked ? 'bg-blue-50' : 'hover:bg-gray-50'}`}
                      style={{ height: EHF }}
                      onClick={e => { e.stopPropagation(); toggleField(field.id); }}>
                      <input type="checkbox" checked={checked} onChange={() => toggleField(field.id)} onClick={e => e.stopPropagation()}
                        className="w-3 h-3 flex-shrink-0 cursor-pointer" />
                      {field.type === 'key'     && <span className="text-yellow-500 text-xs flex-shrink-0">🔑</span>}
                      {field.type === 'foreign' && <span className="text-blue-400 font-bold text-xs flex-shrink-0">—</span>}
                      {field.type === 'regular' && <span className="w-3 flex-shrink-0" />}
                      <span className="text-xs text-gray-700 truncate">{field.name}</span>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col h-full overflow-hidden">

      {/* ── Search panel ───────────────────────────────────────────────────── */}
      <div className="bg-white border-b border-gray-200 px-4 pt-2 pb-0 flex-shrink-0">

        {/* Path row */}
        <div className="flex items-center gap-3 text-sm mb-2 flex-wrap min-h-[24px]">
          {!hasPath ? (
            <div className="flex items-center gap-2">
              <span className="text-gray-500 text-sm">Путь поиска:</span>
              <button onClick={openPathDialog} className="text-[#1976d2] hover:underline text-sm">
                Выбрать...
              </button>
            </div>
          ) : (
            <>
              {dbPath && (
                <div className="flex items-center gap-1.5">
                  <Database className="w-3.5 h-3.5 text-blue-400 flex-shrink-0" />
                  <span className="text-gray-500 flex-shrink-0">Путь:</span>
                  <button onClick={openPathDialog} className="text-[#1976d2] hover:underline">{dbPath}</button>
                </div>
              )}
              {dbPath && mmLabel && <span className="text-gray-300">|</span>}
              {mmLabel && (
                <div className="flex items-center gap-1.5">
                  <span className="text-blue-400 flex-shrink-0">⬡</span>
                  <span className="text-gray-500 flex-shrink-0">Метамодель:</span>
                  <span className="text-[#1976d2] font-medium">{mmLabel}</span>
                </div>
              )}
              {!dbPath && (
                <button onClick={openPathDialog} className="text-gray-500 hover:text-gray-700 text-xs underline-offset-2 hover:underline">
                  (Выбрать базу)
                </button>
              )}
            </>
          )}
        </div>

        {/* Search row */}
        <div className="flex items-center gap-2 pb-2 flex-wrap">
          <div className="relative flex-1 min-w-48 max-w-sm">
            <input type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
              placeholder="Введите символы для поиска"
              onKeyDown={e => e.key === 'Enter' && handleSearch()}
              className="w-full pl-3 pr-8 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
            <Search className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
          </div>
          <Button onClick={handleSearch}
            className="bg-[#1976d2] hover:bg-[#1565c0] text-white px-5 h-8 text-sm flex-shrink-0">
            Поиск
          </Button>
          <button className="p-1.5 border border-gray-300 rounded hover:bg-gray-50 flex-shrink-0" title="Экспорт">
            <Download className="w-4 h-4 text-gray-500" />
          </button>
          <select value={hideDeleted} onChange={e => setHideDeleted(e.target.value)}
            className="border border-gray-300 rounded px-3 py-1.5 text-sm text-gray-600 bg-white h-8 flex-shrink-0">
            <option value="hide">Не отображать удалённые</option>
            <option value="show">Отображать удалённые</option>
            <option value="only">Только удалённые</option>
          </select>
          {/* Filter toggle — fills button fully: blue when open, grey when closed */}
          <button
            onClick={() => setFiltersOpen(p => !p)}
            title={filtersOpen ? 'Скрыть фильтры' : 'Показать фильтры'}
            className={`rounded flex-shrink-0 overflow-hidden transition-all ${
              filtersOpen
                ? 'ring-2 ring-[#29b6f6]'
                : 'border border-gray-300 hover:border-gray-400'
            }`}
            style={{ width: 32, height: 32, padding: 0 }}>
            <img
              src={filtersOpen ? filterIconBlue : filterIconGrey}
              alt="filter"
              style={{ width: '100%', height: '100%', objectFit: 'fill', display: 'block' }}
            />
          </button>
          <select disabled={!!currentMM}
            className="border border-gray-300 rounded px-3 py-1.5 text-sm text-gray-600 bg-white h-8 flex-shrink-0 disabled:opacity-50 disabled:cursor-not-allowed">
            <option value="">Сущности для поиска:</option>
            {currentMM?.entities.map(e => <option key={e.id}>{e.name}</option>)}
          </select>
        </div>

        {/* Filter conditions */}
        {filtersOpen && (
          <div className="border-t border-gray-100 py-3">
            {filterConds.length > 0 && (
              <div className="grid grid-cols-3 gap-4 mb-1.5 px-1">
                <span className="text-xs text-gray-500 font-medium">Атрибут</span>
                <span className="text-xs text-gray-500 font-medium">Условие</span>
                <span className="text-xs text-gray-500 font-medium">Значение</span>
              </div>
            )}
            {filterConds.map(cond => (
              <div key={cond.id} className="grid grid-cols-3 gap-4 mb-2 px-1 items-center group">
                <ComboSelect value={cond.attribute} onChange={v => setFilterConds(p => p.map(c => c.id === cond.id ? { ...c, attribute: v } : c))}
                  options={filterAttrs} placeholder="Выберите атрибут" />
                <ComboSelect value={cond.condition} onChange={v => setFilterConds(p => p.map(c => c.id === cond.id ? { ...c, condition: v } : c))}
                  options={CONDITION_OPTIONS} placeholder="Выберите условие" />
                <div className="flex items-center gap-1">
                  <div className="flex-1 flex items-center border border-gray-300 rounded bg-gray-50 overflow-hidden">
                    <input type="text" value={cond.value}
                      onChange={e => setFilterConds(p => p.map(c => c.id === cond.id ? { ...c, value: e.target.value } : c))}
                      disabled={NO_VALUE_CONDS.has(cond.condition)}
                      placeholder={NO_VALUE_CONDS.has(cond.condition) ? '' : 'Значение'}
                      className="flex-1 text-sm px-2 py-1.5 bg-transparent outline-none disabled:cursor-not-allowed min-w-0" />
                    <button className="px-1.5 text-gray-400 hover:text-gray-600 flex-shrink-0"><Copy size={13} /></button>
                  </div>
                  <button onClick={() => setFilterConds(p => p.filter(c => c.id !== cond.id))}
                    className="text-gray-300 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity">
                    <X size={14} />
                  </button>
                </div>
              </div>
            ))}
            <button onClick={() => setFilterConds(p => [...p, { id: Date.now().toString(), attribute: '', condition: '', value: '' }])}
              className="flex items-center gap-1 text-[#1976d2] hover:text-[#1565c0] text-sm mt-1 px-1">
              <Plus size={14} /> Добавить условие
            </button>
          </div>
        )}
        {!filtersOpen && (
          <div className="pb-2">
            <button onClick={() => { setFilterConds(p => [...p, { id: Date.now().toString(), attribute: '', condition: '', value: '' }]); setFiltersOpen(true); }}
              className="flex items-center gap-1 text-[#1976d2] hover:text-[#1565c0] text-sm">
              <Plus size={14} /> Добавить условие
            </button>
          </div>
        )}
      </div>

      {/* ── Content ──────────────────────────────────────────────────────────── */}
      {hasPath ? (
        <>
          {/* Canvas section with header bar for collapse/expand controls */}
          {currentMM ? (
            <div className={`flex flex-col ${canvasCollapsed ? 'flex-shrink-0' : 'flex-1 min-h-0'}`}>
              {/* Canvas header bar — collapse / expand controls only, no duplicate metamodel label */}
              <div className="bg-gray-100 border-b border-gray-200 px-4 py-1.5 flex items-center justify-end flex-shrink-0">
                <div className="flex items-center gap-3">
                  {/* Collapse / expand all entities */}
                  <button
                    onClick={() => setCollapsed(prev => {
                      if (!currentMM) return prev;
                      return prev.size === currentMM.entities.length
                        ? new Set<string>()
                        : new Set(currentMM.entities.map(e => e.id));
                    })}
                    className="text-xs text-gray-400 hover:text-gray-700 flex items-center gap-1 transition-colors">
                    {collapsed.size === (currentMM?.entities.length ?? 0)
                      ? <><ChevronDown size={12} /> Развернуть все</>
                      : <><ChevronUp size={12} /> Свернуть все</>}
                  </button>
                  <span className="text-gray-300 text-xs">|</span>
                  {/* Hide / show the whole canvas */}
                  <button
                    onClick={() => setCanvasCollapsed(p => !p)}
                    className="text-xs text-gray-400 hover:text-[#1976d2] flex items-center gap-1 transition-colors">
                    {canvasCollapsed
                      ? <><ChevronDown size={12} /> Показать метамодель</>
                      : <><ChevronUp size={12} /> Скрыть метамодель</>}
                  </button>
                </div>
              </div>
              {!canvasCollapsed && renderCanvas()}
            </div>
          ) : (
            <div className="flex-1 bg-[#f5f5f5]" style={{ minHeight: 0 }} />
          )}

          {/* Summary bar */}
          {(anchorId || pathIds.length > 1 || outputFields.size > 0) && (
            <div className="bg-white border-t border-gray-200 px-4 py-1.5 flex flex-wrap items-center gap-4 text-xs flex-shrink-0">
              {anchorId && (
                <span>
                  <span className="text-gray-400 mr-1">Объект:</span>
                  <span className="font-medium text-blue-700">{currentMM?.entities.find(e => e.id === anchorId)?.name}</span>
                </span>
              )}
              {pathIds.length > 1 && (
                <span>
                  <span className="text-gray-400 mr-1">Путь:</span>
                  <span className="font-medium text-orange-700">{buildPathDisplay()}</span>
                </span>
              )}
              {outputFields.size > 0 && (
                <span>
                  <span className="text-gray-400 mr-1">Атрибуты:</span>
                  <span className="font-medium text-green-700">{outputFieldNames.join(', ')}</span>
                </span>
              )}
              {/* Reset shifted right with ml-auto but extra left margin to clear help icon */}
              <button onClick={resetAll} className="ml-auto mr-2 flex items-center gap-1 text-gray-400 hover:text-red-500 flex-shrink-0">
                <X size={13} /> Сбросить
              </button>
            </div>
          )}

          {/* Results table */}
          {searchDone && (
            <div className="flex-shrink-0 border-t border-gray-200 bg-white flex flex-col" style={{ maxHeight: 260 }}>
              <div className="flex items-center justify-between px-4 py-2 border-b border-gray-200 bg-gray-50 flex-shrink-0">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-gray-700">
                    Найдено: <span className="text-[#1976d2]">{searchResults?.length ?? 0}</span>
                  </span>
                  {filterConds.some(c => c.attribute && c.condition) && (
                    <span className="text-xs text-orange-600 px-2 py-0.5 bg-orange-50 border border-orange-100 rounded flex items-center gap-1">
                      <img src={filterIconBlue} alt="" style={{ width: 12, height: 12, objectFit: 'contain' }} />
                      Фильтр активен
                    </span>
                  )}
                </div>
                <button onClick={() => setSearchDone(false)} className="text-gray-400 hover:text-gray-600"><X size={14} /></button>
              </div>
              <div className="overflow-auto flex-1">
                {searchResults && searchResults.length > 0 ? (
                  <table className="w-full text-xs border-collapse">
                    <thead className="bg-gray-50 sticky top-0 z-10">
                      <tr>
                        <th className="px-3 py-2 text-left font-medium text-gray-600 border-b border-r border-gray-200 bg-gray-50 w-8">#</th>
                        <th className="px-3 py-2 text-left font-medium text-gray-600 border-b border-r border-gray-200 bg-gray-50">Наименование</th>
                        {tableCols.map(col => (
                          <th key={col.fieldId} className="px-3 py-2 text-left font-medium text-gray-600 border-b border-r border-gray-200 bg-gray-50">
                            {col.entityId !== anchorEid && (
                              <span className="text-gray-400 font-normal text-xs">{col.entityName}: </span>
                            )}
                            {col.fieldName}
                          </th>
                        ))}
                        <th className="px-3 py-2 border-b border-gray-200 bg-gray-50 w-20" />
                      </tr>
                    </thead>
                    <tbody>
                      {searchResults.map((row, idx) => (
                        <tr key={row.id} className={`hover:bg-blue-50/30 ${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50/40'}`}>
                          <td className="px-3 py-1.5 text-gray-400 border-b border-r border-gray-100">{idx + 1}</td>
                          <td className="px-3 py-1.5 border-b border-r border-gray-100">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[#1976d2] hover:underline cursor-pointer font-medium">{row.name}</span>
                              {anchorEntity && <span className="text-gray-400 text-xs px-1 py-0.5 bg-gray-100 rounded">{anchorEntity.name}</span>}
                            </div>
                          </td>
                          {tableCols.map(col => (
                            <td key={col.fieldId} className="px-3 py-1.5 text-gray-700 border-b border-r border-gray-100">{row.attrs[col.fieldId] ?? '—'}</td>
                          ))}
                          <td className="px-3 py-1.5 border-b border-gray-100 text-right">
                            <button className="text-[#1976d2] hover:text-[#1565c0] flex items-center gap-0.5 text-xs ml-auto whitespace-nowrap">
                              Перейти <ChevronRight size={12} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="flex items-center justify-center h-16 text-gray-400 text-sm">Нет данных по заданным критериям</div>
                )}
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center gap-3 text-gray-400">
          <Database className="w-10 h-10 opacity-20" />
          <span className="text-sm">Нет данных</span>
          <span className="text-xs">Выберите путь поиска, чтобы начать</span>
          <Button variant="outline" onClick={openPathDialog} className="mt-1 text-sm h-8">Путь поиска</Button>
        </div>
      )}

      {/* ── Path dialog ──────────────────────────────────────────────────────── */}
      <Dialog open={showPathDlg} onOpenChange={o => { if (!o) setShowPathDlg(false); }}>
        <DialogContent className="max-w-md max-h-[85vh] flex flex-col p-0 gap-0">
          <DialogHeader className="px-5 py-4 border-b border-gray-200">
            <DialogTitle>Путь поиска</DialogTitle>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto">

            {/* ── Metamodels ── */}
            <button onClick={() => setMmOpen(p => !p)}
              className="w-full flex items-center gap-2 px-4 py-3 hover:bg-gray-50 text-left border-b border-gray-100">
              {mmOpen ? <ChevronDown className="w-4 h-4 text-gray-400" /> : <ChevronRight className="w-4 h-4 text-gray-400" />}
              <span className="text-blue-400">⬡</span>
              <span className="text-sm font-medium">Метамодели</span>
            </button>

            {mmOpen && Object.values(METAMODELS).map(mm => {
              const mmExp = dlgExpandedMMs.has(mm.id);
              const isSel = tempMM === mm.id;
              const handleMMSelect = () => { setTempMM(p => p === mm.id ? null : mm.id); setTempDBs([]); };
              return (
                <div key={mm.id}>
                  <div
                    className={`flex items-center gap-2 px-6 py-2.5 border-b border-gray-50 cursor-pointer hover:bg-blue-50 ${isSel ? 'bg-blue-50' : ''}`}
                    onClick={handleMMSelect}>
                    <button                       onClick={e => { e.stopPropagation(); setDlgExpandedMMs(p => tog(p, mm.id) as Set<string>); }}
                      className="flex-shrink-0 text-gray-400 hover:text-gray-600 w-4 h-4 flex items-center justify-center">
                      {mmExp ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                    </button>
                    <input type="checkbox" checked={isSel}
                      onChange={handleMMSelect} onClick={e => e.stopPropagation()}
                      className="w-4 h-4 accent-blue-600 cursor-pointer flex-shrink-0" />
                    <span className="text-blue-400 flex-shrink-0">⬡</span>
                    <span className="text-sm">{mm.name}</span>
                  </div>
                  {mmExp && (
                    <div className="px-10 py-1.5 text-xs text-gray-400 italic border-b border-gray-50 bg-gray-50/50">
                      {mm.entities.length > 0 ? `${mm.entities.length} объектов` : 'Нет объектов'}
                    </div>
                  )}
                </div>
              );
            })}

            {/* ── Server / Databases ── */}
            <button onClick={() => setSrvOpen(p => !p)}
              className="w-full flex items-center gap-2 px-4 py-3 hover:bg-gray-50 text-left border-b border-gray-100 border-t">
              {srvOpen ? <ChevronDown className="w-4 h-4 text-gray-400" /> : <ChevronRight className="w-4 h-4 text-gray-400" />}
              <Server className="w-4 h-4 text-blue-400" />
              <span className="text-sm font-medium text-gray-700">https://next.silaunion.ru/</span>
            </button>

            {srvOpen && DATABASES.map(db => {
              const enabled = dbEnabled(db, tempMM);
              const checked = tempDBs.includes(db.id);
              const dbExp   = dlgExpandedDBs.has(db.id);
              const handleDBSelect = () => {
                if (!enabled) return;
                setTempDBs(prev => prev.includes(db.id) ? prev.filter(x => x !== db.id) : [...prev, db.id]);
              };
              return (
                <div key={db.id} className={!enabled ? 'opacity-40' : ''}>
                  <div
                    className={`flex items-center gap-2 px-6 py-2 border-b border-gray-50 ${enabled ? 'cursor-pointer hover:bg-gray-50' : 'cursor-not-allowed'} ${checked ? 'bg-blue-50' : ''}`}
                    onClick={handleDBSelect}>
                    <button
                      onClick={e => { e.stopPropagation(); if (enabled) setDlgExpandedDBs(p => tog(p, db.id) as Set<string>); }}
                      className="flex-shrink-0 text-gray-400 hover:text-gray-600 w-4 h-4 flex items-center justify-center"
                      disabled={!enabled}>
                      {dbExp ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                    </button>
                    <input type="checkbox" checked={checked} disabled={!enabled}
                      onChange={handleDBSelect} onClick={e => e.stopPropagation()}
                      className="w-4 h-4 accent-blue-600 cursor-pointer flex-shrink-0 disabled:cursor-not-allowed" />
                    <Database className="w-4 h-4 text-gray-400 flex-shrink-0" />
                    <span className="text-sm text-gray-700 flex-1">{db.name}</span>
                    {!enabled && tempMM && <span className="text-xs text-gray-400 pr-1">(недоступно)</span>}
                  </div>
                  {dbExp && db.tree.map(item => renderTreeItem(item, 0))}
                </div>
              );
            })}
          </div>

          <DialogFooter className="px-5 py-4 border-t border-gray-200 gap-2">
            <Button variant="outline" onClick={() => setShowPathDlg(false)}>Отменить</Button>
            <Button className="bg-[#1976d2] hover:bg-[#1565c0] text-white"
              disabled={!tempMM && tempDBs.length === 0} onClick={confirmPath}>
              Выбрать
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );