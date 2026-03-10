import { X } from 'lucide-react';

interface ResultRow {
  employee: { name: string; surname: string };
  company: string;
  project: { name: string; location?: string };
}

export function ResultsPanel() {
  const results: ResultRow[] = [
    {
      employee: { name: 'Иванов Иван', surname: 'Иванович' },
      company: 'ПАО Рыжков',
      project: { name: 'Сила в Риторике' },
    },
  ];

  return (
    <div className="h-48 bg-white border-t border-gray-300 flex flex-col">
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-300 bg-gray-50">
        <h3 className="font-semibold text-sm text-gray-700">Результат</h3>
        <button className="text-gray-400 hover:text-gray-600">
          <X className="w-4 h-4" />
        </button>
      </div>
      
      <div className="overflow-auto flex-1">
        <table className="w-full text-xs">
          <thead className="bg-gray-50 sticky top-0">
            <tr className="border-b border-gray-300">
              <th className="px-3 py-2 text-left w-10">
                <input type="checkbox" className="w-3.5 h-3.5" />
              </th>
              <th className="px-3 py-2 text-left font-medium text-gray-700">Сотрудник: ФИО</th>
              <th className="px-3 py-2 text-left font-medium text-gray-700">Компания: Название</th>
              <th className="px-3 py-2 text-left font-medium text-gray-700">Проект: Название</th>
            </tr>
          </thead>
          <tbody>
            {results.map((row, idx) => (
              <tr key={idx} className="border-b border-gray-200 hover:bg-blue-50">
                <td className="px-3 py-2">
                  <input type="checkbox" className="w-3.5 h-3.5" />
                </td>
                <td className="px-3 py-2 text-gray-700">
                  <div>{row.employee.name}</div>
                  <div className="text-gray-500">{row.employee.surname}</div>
                </td>
                <td className="px-3 py-2 text-gray-700">{row.company}</td>
                <td className="px-3 py-2 text-gray-700">
                  <div>{row.project.name}</div>
                  {row.project.location && <div className="text-gray-500">{row.project.location}</div>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}