/// <reference types="npm:@types/react@18.3.1" />
import * as React from 'npm:react@18.3.1'

export interface TemplateEntry {
  component: React.ComponentType<any>
  subject: string | ((data: Record<string, any>) => string)
  to?: string
  displayName?: string
  previewData?: Record<string, any>
}

import { template as newTicketIt } from './new-ticket-it.tsx'
import { template as ticketResolved } from './ticket-resolved.tsx'
import { template as ticketAssigned } from './ticket-assigned.tsx'

export const TEMPLATES: Record<string, TemplateEntry> = {
  'new-ticket-it': newTicketIt,
  'ticket-resolved': ticketResolved,
  'ticket-assigned': ticketAssigned,
}
