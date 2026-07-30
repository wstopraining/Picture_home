import { useState } from 'react'
import { Icon } from './Icon'

// 标签输入组件：支持输入回车添加、点击删除、建议补全
export function TagInput({
  value = [],
  onChange,
  suggestions = [],
  placeholder = '输入标签后回车',
}) {
  const [input, setInput] = useState('')

  const addTag = (tag) => {
    const trimmed = tag.trim()
    if (trimmed && !value.includes(trimmed)) {
      onChange?.([...value, trimmed])
    }
    setInput('')
  }

  const removeTag = (tag) => {
    onChange?.(value.filter((t) => t !== tag))
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      addTag(input)
    } else if (e.key === 'Backspace' && !input && value.length > 0) {
      removeTag(value[value.length - 1])
    }
  }

  const filteredSuggestions = suggestions
    .filter((s) => !value.includes(s.name))
    .filter((s) => !input || s.name.toLowerCase().includes(input.toLowerCase()))
    .slice(0, 8)

  return (
    <div className="relative">
      <div className="flex flex-wrap gap-2 p-2 min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-500/20 transition-all">
        {value.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 px-2 py-1 text-sm bg-brand-100 dark:bg-brand-900/40 text-brand-700 dark:text-brand-300 rounded-md"
          >
            {tag}
            <button
              type="button"
              onClick={() => removeTag(tag)}
              className="hover:text-brand-900 dark:hover:text-brand-100"
            >
              <Icon name="x" size={14} />
            </button>
          </span>
        ))}
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={() => input && addTag(input)}
          placeholder={value.length === 0 ? placeholder : ''}
          className="flex-1 min-w-[120px] bg-transparent outline-none text-sm text-slate-700 dark:text-slate-200 placeholder-slate-400"
        />
      </div>
      {filteredSuggestions.length > 0 && input && (
        <div className="absolute z-10 mt-1 w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg max-h-48 overflow-y-auto">
          {filteredSuggestions.map((s) => (
            <button
              key={s.id || s.name}
              type="button"
              onClick={() => addTag(s.name)}
              className="w-full text-left px-3 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2 text-slate-700 dark:text-slate-200"
            >
              <Icon name="tag" size={14} />
              {s.name}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
