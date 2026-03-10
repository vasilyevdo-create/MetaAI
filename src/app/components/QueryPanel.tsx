import { X, Plus, ChevronDown } from 'lucide-react';
import { Button } from './ui/button';

interface QueryCondition {
  id: string;
  entity: string;
  field: string;
  value: string;
  additionalFields?: string[];
}

export function QueryPanel() {
  const conditions: QueryCondition[] = [
    {
      id: '1',
      entity: 'Сотрудник',
      field: 'ФИО',
      value: 'равно',
      additionalFields: [''],
    },
    {
      id: '2',
      entity: 'Компания',
      field: 'Название',
      value: 'Содержит',
      additionalFields: [''],
    },
  ];

  return (
    <div className="w-80 bg-white border-l border-gray-300 flex flex-col">
      <div className="px-3 py-2 border-b border-gray-300 bg-gray-50">
        <h3 className="font-semibold text-sm text-gray-700">Запрос</h3>
      </div>
      
      <div className="p-4 border-b border-gray-300 space-y-4">
        <div>
          <label className="block text-xs font-medium mb-1 text-gray-700">
            Наименование запроса
          </label>
          <input
            type="text"
            className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder=""
          />
        </div>

        <div>
          <label className="block text-xs font-medium mb-2 text-gray-700">Условия</label>
          
          <div className="space-y-2">
            {conditions.map((condition) => (
              <div key={condition.id} className="border border-gray-300 rounded p-2">
                <div className="flex items-start gap-2">
                  <input type="checkbox" checked className="mt-1 w-4 h-4" onChange={() => {}} />
                  <div className="flex-1 space-y-1.5">
                    <div className="flex items-center gap-2">
                      <select className="flex-1 text-xs border border-gray-300 rounded px-2 py-1">
                        <option>{condition.entity}</option>
                      </select>
                      <button className="text-gray-400 hover:text-gray-600">
                        <ChevronDown className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <select className="flex-1 text-xs border border-gray-300 rounded px-2 py-1">
                        <option>{condition.field}</option>
                      </select>
                    </div>
                    <div className="flex items-center gap-2">
                      <select className="flex-1 text-xs border border-gray-300 rounded px-2 py-1">
                        <option>{condition.value}</option>
                      </select>
                    </div>
                    <input
                      type="text"
                      className="w-full text-xs border border-gray-300 rounded px-2 py-1"
                      placeholder="Значение"
                    />
                  </div>
                </div>
              </div>
            ))}
            
            <button className="w-full border-2 border-dashed border-gray-300 rounded py-2 text-sm text-gray-500 hover:border-blue-400 hover:text-blue-600 flex items-center justify-center gap-1">
              <Plus className="w-4 h-4" />
              Добавить условие
            </button>
          </div>
        </div>

        <div className="flex gap-2">
          <Button className="flex-1 bg-[#1976d2] hover:bg-[#1565c0] text-white text-xs h-8">
            Предпросмотр
          </Button>
          <Button className="flex-1 bg-green-600 hover:bg-green-700 text-white text-xs h-8">
            Выполнить
          </Button>
          <Button variant="outline" className="px-2 text-xs h-8">
            Сброс
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="px-3 py-2 border-b border-gray-300 bg-gray-50 flex items-center justify-between">
          <h3 className="font-semibold text-sm text-gray-700">История запросов</h3>
          <button className="text-gray-400 hover:text-gray-600">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 space-y-2">
          <div className="border border-gray-300 rounded overflow-hidden">
            <div className="bg-gray-50 px-2 py-1 text-xs font-medium text-gray-700 border-b border-gray-300">
              Наименование
            </div>
            <div className="px-2 py-1.5 text-xs">
              <div className="text-blue-600 hover:underline cursor-pointer">Менеджер</div>
              <div className="text-gray-600">Продажа 1</div>
            </div>
            
            <div className="bg-gray-50 px-2 py-1 text-xs font-medium text-gray-700 border-b border-t border-gray-300">
              Дата/время
            </div>
            <div className="px-2 py-1.5 text-xs text-gray-600">
              01.02.2026
            </div>
            
            <div className="bg-gray-50 px-2 py-1 text-xs font-medium text-gray-700 border-b border-t border-gray-300">
              Автор
            </div>
            <div className="px-2 py-1.5 flex items-center gap-2 text-xs">
              <span className="text-blue-600">vasilyincb</span>
              <span className="text-green-600 text-lg leading-none">●</span>
              <button className="hover:bg-gray-100 p-0.5 rounded" title="Копировать">📋</button>
              <button className="hover:bg-gray-100 p-0.5 rounded" title="Скачать">⬇️</button>
              <button className="hover:bg-gray-100 p-0.5 rounded" title="Удалить">🗑️</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}