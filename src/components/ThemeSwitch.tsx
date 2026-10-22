import { MoonIcon, SunIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

/** One button: switches between light and dark (the OS setting is the default). */
export function ThemeSwitch({ effective, onToggle }: { effective: 'light' | 'dark'; onToggle: () => void }) {
  const label = effective === 'dark' ? 'Helle Darstellung' : 'Dunkle Darstellung'
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={label} onClick={onToggle}>
          {effective === 'dark' ? <SunIcon /> : <MoonIcon />}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}
