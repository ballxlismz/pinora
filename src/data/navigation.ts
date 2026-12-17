import {
  CheckSquare,
  FileText,
  Image as ImageIcon,
  Layers,
  Link2,
  PlayCircle,
  StickyNote,
} from 'lucide-react'
import type { ItemFilter } from '../types/pinora'

export const QUICK_FILTER_ITEMS: Array<{
  id: ItemFilter
  label: string
  icon: typeof Layers
}> = [
  { id: 'all', label: 'All Items', icon: Layers },
  { id: 'image', label: 'Images', icon: ImageIcon },
  { id: 'video', label: 'Videos', icon: PlayCircle },
  { id: 'file', label: 'Files', icon: FileText },
  { id: 'link', label: 'Links', icon: Link2 },
  { id: 'note', label: 'Notes', icon: StickyNote },
  { id: 'task', label: 'Tasks', icon: CheckSquare },
]
