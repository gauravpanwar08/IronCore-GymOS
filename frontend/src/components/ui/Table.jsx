import { cn } from '@/utils/helpers'

export function Table({ children, className }) {
  return (
    <div className="overflow-x-auto">
      <table className={cn('w-full text-sm', className)}>
        {children}
      </table>
    </div>
  )
}

export function Thead({ children }) {
  return (
    <thead className="border-b border-surface-600">
      {children}
    </thead>
  )
}

export function Th({ children, className }) {
  return (
    <th className={cn(
      'px-4 py-3 text-left text-xs font-medium text-ink-400 uppercase tracking-wider whitespace-nowrap',
      className
    )}>
      {children}
    </th>
  )
}

export function Tbody({ children }) {
  return <tbody className="divide-y divide-surface-700">{children}</tbody>
}

export function Tr({ children, className, onClick }) {
  return (
    <tr
      className={cn(
        'group transition-colors duration-100',
        onClick ? 'cursor-pointer hover:bg-surface-700/50' : 'hover:bg-surface-700/30',
        className
      )}
      onClick={onClick}
    >
      {children}
    </tr>
  )
}

export function Td({ children, className }) {
  return (
    <td className={cn('px-4 py-3 text-ink-200 whitespace-nowrap', className)}>
      {children}
    </td>
  )
}
